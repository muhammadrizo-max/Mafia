import { ROLES_DATA } from '../data/roles';
import { ChatMessage, GameState, Role, RoomSummary } from '../types';

const STORAGE_KEY = 'mafiya_uz_rooms_v2';
const CHANNEL_NAME = 'mafiya_uz_sync';

interface StoredPlayer {
  id: string;
  name: string;
  numId: string;
  roleKey: string;
  isDead: boolean;
  isUser: boolean;
}

interface StoredRoom {
  id: string;
  name: string;
  type: string;
  badge: string;
  max_players: number;
  is_fast: boolean;
  phase: 'lobby' | 'night' | 'day';
  phase_end_time: number;
  duration_sec: number;
  players: StoredPlayer[];
  chat: ChatMessage[];
  night_actions: Record<string, string>;
  votes: Record<string, string>;
  last_event: string;
}

const BOT_NAMES = [
  'Anvar', 'Malika', 'Sardor', 'Jasur', 'Diyora', 'Bobur',
  'Nodira', 'Bekzod', 'Shahzoda', 'Otabek', 'Kamola', 'Rustam', 'Dilnoza', 'Farrukh',
];

const BOT_PHRASES_DAY = [
  "Meningcha {name} o'zini juda shubhali tutyapti!",
  "Men tinch aholiman, menga ovoz bermanglar!",
  "Komissar tunda kimni tekshirdi?",
  "Mening fikrimcha {name} mafiya bo'lishi mumkin.",
  "Ovoz berishda shoshilmaylik, dalillarni ko'raylik.",
  "Barcha mantiqan o'ylasin, xato qilmaylik!",
  "{name} nega jim o'tiribsiz? Sizdan shubhalanayapman.",
];

const DEFAULT_ROOMS: Record<string, StoredRoom> = {
  room_fast_1: {
    id: 'room_fast_1',
    name: 'Tezkor Xona #1',
    type: 'fast',
    badge: '⚡ TEZKOR',
    max_players: 10,
    is_fast: true,
    phase: 'lobby',
    phase_end_time: 0,
    duration_sec: 45,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: '',
  },
  room_fast_2: {
    id: 'room_fast_2',
    name: 'Tezkor Xona #2',
    type: 'fast',
    badge: '⚡ TEZKOR',
    max_players: 15,
    is_fast: true,
    phase: 'lobby',
    phase_end_time: 0,
    duration_sec: 45,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: '',
  },
  room_fast_3: {
    id: 'room_fast_3',
    name: 'Tezkor Xona #3',
    type: 'fast',
    badge: '⚡ TEZKOR',
    max_players: 20,
    is_fast: true,
    phase: 'lobby',
    phase_end_time: 0,
    duration_sec: 45,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: '',
  },
  room_std_1: {
    id: 'room_std_1',
    name: 'Standart Xona #1',
    type: 'standard',
    badge: 'STANDART',
    max_players: 15,
    is_fast: false,
    phase: 'lobby',
    phase_end_time: 0,
    duration_sec: 60,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: '',
  },
  room_std_2: {
    id: 'room_std_2',
    name: 'Standart Xona #2',
    type: 'standard',
    badge: 'STANDART',
    max_players: 25,
    is_fast: false,
    phase: 'lobby',
    phase_end_time: 0,
    duration_sec: 60,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: '',
  },
  room_std_3: {
    id: 'room_std_3',
    name: 'Standart Xona #3',
    type: 'standard',
    badge: 'STANDART',
    max_players: 50,
    is_fast: false,
    phase: 'lobby',
    phase_end_time: 0,
    duration_sec: 60,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: '',
  },
};

function cloneDefaults(): Record<string, StoredRoom> {
  return JSON.parse(JSON.stringify(DEFAULT_ROOMS));
}

function loadLocalRooms(): Record<string, StoredRoom> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const defaults = cloneDefaults();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = JSON.parse(raw) as Record<string, StoredRoom>;
    if (!parsed || typeof parsed !== 'object' || Object.keys(parsed).length === 0) {
      const defaults = cloneDefaults();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    return parsed;
  } catch {
    return cloneDefaults();
  }
}

function saveLocalRooms(rooms: Record<string, StoredRoom>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(CHANNEL_NAME);
      bc.postMessage({ type: 'sync' });
      bc.close();
    }
  } catch {
    // ignore storage errors
  }
}

function checkLocalVictory(room: StoredRoom): boolean {
  if (room.phase === 'lobby') return false;
  const alivePlayers = room.players.filter((p) => !p.isDead);

  if (alivePlayers.length === 0) {
    room.last_event = 'Barcha halok bo\'ldi! Durrang!';
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: 'Tizim',
      text: "🏆 BARCHA O'YINCHILAR HALOK BO'LDI! O'yin durrang bilan yakunlandi!",
      type: 'system',
      timestamp: Date.now() / 1000,
    });
    room.phase = 'lobby';
    room.phase_end_time = 0;
    return true;
  }

  const aliveMafia = alivePlayers.filter((p) => ROLES_DATA[p.roleKey]?.team === 'mafia');
  const aliveCitizens = alivePlayers.filter((p) => ROLES_DATA[p.roleKey]?.team === 'citizens');
  const aliveNeutrals = alivePlayers.filter((p) => ROLES_DATA[p.roleKey]?.team === 'neutral');

  if (aliveMafia.length === 0 && aliveCitizens.length > 0) {
    room.last_event = "Tinch Aholi g'olib bo'ldi!";
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: 'Tizim',
      text: "🏆 TINCH AHOLI G'OLIB BO'LDI! Shahardagi barcha mafiyalar batamom yo'q qilindi!",
      type: 'system',
      timestamp: Date.now() / 1000,
    });
    room.phase = 'lobby';
    room.phase_end_time = 0;
    return true;
  }

  if (aliveMafia.length >= aliveCitizens.length + aliveNeutrals.length && aliveMafia.length > 0) {
    room.last_event = "Mafiya guruh g'olib bo'ldi!";
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: 'Tizim',
      text: "🏆 MAFIYA GURUHI G'OLIB BO'LDI! Shahar ustidan to'liq nazorat o'rnatildi!",
      type: 'system',
      timestamp: Date.now() / 1000,
    });
    room.phase = 'lobby';
    room.phase_end_time = 0;
    return true;
  }

  if (alivePlayers.length === 1 && aliveNeutrals.length === 1) {
    const winner = alivePlayers[0];
    room.last_event = `${winner.name} g'olib bo'ldi!`;
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: 'Tizim',
      text: `🏆 ${winner.name} (${winner.numId}) G'OLIB BO'LDI! Shaharda faqat yolg'iz qotil omon qoldi!`,
      type: 'system',
      timestamp: Date.now() / 1000,
    });
    room.phase = 'lobby';
    room.phase_end_time = 0;
    return true;
  }

  return false;
}

function runLocalBotActions(room: StoredRoom) {
  const aliveBots = room.players.filter((p) => !p.isUser && !p.isDead);
  const aliveAll = room.players.filter((p) => !p.isDead);
  if (aliveBots.length === 0 || aliveAll.length < 2) return;

  if (room.phase === 'night') {
    for (const bot of aliveBots) {
      if ((bot.roleKey === 'DON' || bot.roleKey === 'MAFIA') && !room.night_actions['MAFIA_KILL']) {
        const targets = aliveAll.filter((p) => ROLES_DATA[p.roleKey]?.team !== 'mafia');
        if (targets.length > 0) {
          room.night_actions['MAFIA_KILL'] = targets[Math.floor(Math.random() * targets.length)].id;
        }
      } else if (bot.roleKey === 'DOKTOR' && !room.night_actions['DOCTOR_HEAL']) {
        const target = aliveAll[Math.floor(Math.random() * aliveAll.length)];
        room.night_actions['DOCTOR_HEAL'] = target.id;
        room.night_actions['DOCTOR_USER_ID'] = bot.id;
      } else if (bot.roleKey === 'MANYK' && !room.night_actions['MANYK_KILL']) {
        const targets = aliveAll.filter((p) => p.id !== bot.id);
        if (targets.length > 0) {
          room.night_actions['MANYK_KILL'] = targets[Math.floor(Math.random() * targets.length)].id;
        }
      }
    }
  } else if (room.phase === 'day') {
    for (const bot of aliveBots) {
      if (!room.votes[bot.id] && Math.random() < 0.45) {
        const targets = aliveAll.filter((p) => p.id !== bot.id);
        if (targets.length > 0) {
          const target = targets[Math.floor(Math.random() * targets.length)];
          room.votes[bot.id] = target.id;
          if (Math.random() < 0.35) {
            const phrase = BOT_PHRASES_DAY[Math.floor(Math.random() * BOT_PHRASES_DAY.length)].replace(
              '{name}',
              target.name
            );
            room.chat.push({
              id: Math.random().toString(36).substring(2),
              sender: bot.name,
              text: phrase,
              type: 'user',
              timestamp: Date.now() / 1000,
            });
          }
        }
      }
    }
  }
}

function advanceLocalRoomIfNeeded(room: StoredRoom) {
  const now = Math.floor(Date.now() / 1000);
  if ((room.phase !== 'night' && room.phase !== 'day') || room.phase_end_time <= 0) return false;

  if (now >= room.phase_end_time - 3 && now < room.phase_end_time) {
    runLocalBotActions(room);
    return true;
  }

  if (now < room.phase_end_time) return false;

  runLocalBotActions(room);

  if (room.phase === 'night') {
    const actions = room.night_actions;
    const mafiaTarget = actions['MAFIA_KILL'] || actions['DON_KILL'];
    let doctorHeal: string | undefined = actions['DOCTOR_HEAL'];
    const manyakTarget = actions['MANYK_KILL'];
    const komissarShoot = actions['KOMISSAR_SHOOT'];
    const madamBlock = actions['MADAM_BLOCK'];

    if (madamBlock && doctorHeal && madamBlock === actions['DOCTOR_USER_ID']) {
      doctorHeal = undefined;
    }

    const killedIds = new Set<string>();
    if (mafiaTarget && mafiaTarget !== doctorHeal) killedIds.add(mafiaTarget);
    if (manyakTarget && manyakTarget !== doctorHeal) killedIds.add(manyakTarget);
    if (komissarShoot && komissarShoot !== doctorHeal) killedIds.add(komissarShoot);

    const killedNames: string[] = [];
    for (const p of room.players) {
      if (killedIds.has(p.id) && !p.isDead) {
        p.isDead = true;
        killedNames.push(`${p.name} (${p.numId})`);
      }
    }

    room.phase = 'day';
    room.phase_end_time = now + (room.is_fast ? 60 : 90);
    room.night_actions = {};
    room.votes = {};

    if (killedNames.length > 0) {
      room.last_event = `${killedNames.join(', ')} o'ldirildi!`;
      room.chat.push({
        id: Math.random().toString(36).substring(2),
        sender: 'Tizim',
        text: `☀️ Quyosh chiqdi. Tunda halok bo'ldi: ${killedNames.join(', ')}`,
        type: 'system',
        timestamp: Date.now() / 1000,
      });
    } else {
      room.last_event = 'Tunda tinchlik saqlandi!';
      room.chat.push({
        id: Math.random().toString(36).substring(2),
        sender: 'Tizim',
        text: "☀️ Quyosh chiqdi. Tunda hech kim zarar ko'rmadi!",
        type: 'system',
        timestamp: Date.now() / 1000,
      });
    }

    checkLocalVictory(room);
    return true;
  }

  if (room.phase === 'day') {
    const voteCounts: Record<string, number> = {};
    for (const targetId of Object.values(room.votes)) {
      voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
    }

    let executed: StoredPlayer | null = null;
    let maxV = 0;
    for (const [pid, count] of Object.entries(voteCounts)) {
      if (count > maxV) {
        maxV = count;
        executed = room.players.find((p) => p.id === pid) || null;
      }
    }

    if (executed && maxV >= 1) {
      executed.isDead = true;
      const roleObj = ROLES_DATA[executed.roleKey];

      if (executed.roleKey === 'JOKER') {
        room.last_event = `${executed.name} (Joker) g'olib!`;
        room.chat.push({
          id: Math.random().toString(36).substring(2),
          sender: 'Tizim',
          text: `🃏 ${executed.name} (${executed.numId}) JOKER edi! U kunlik ovoz berishda o'zini qatl ettirdi va G'OLIB BO'LDI!`,
          type: 'system',
          timestamp: Date.now() / 1000,
        });
        room.phase = 'lobby';
        room.phase_end_time = 0;
        return true;
      }

      room.last_event = `${executed.name} qatl qilindi!`;
      room.chat.push({
        id: Math.random().toString(36).substring(2),
        sender: 'Tizim',
        text: `🏛️ Ko'pchilik ovozi bilan ${executed.name} (${executed.numId}) qatl qilindi! Roli: ${
          roleObj ? roleObj.name : "Noma'lum"
        }`,
        type: 'system',
        timestamp: Date.now() / 1000,
      });
    } else {
      room.last_event = 'Hech kim qatl qilinmadi';
      room.chat.push({
        id: Math.random().toString(36).substring(2),
        sender: 'Tizim',
        text: '🏛️ Ovoz berilmagani yoki teng kelgani sababli hech kim qatl qilinmadi.',
        type: 'system',
        timestamp: Date.now() / 1000,
      });
    }

    if (!checkLocalVictory(room)) {
      room.phase = 'night';
      room.phase_end_time = now + (room.is_fast ? 45 : 60);
      room.votes = {};
      room.night_actions = {};
      room.chat.push({
        id: Math.random().toString(36).substring(2),
        sender: 'Tizim',
        text: '🌙 Shaharga qayta tun tushdi. Maxsus rollar tungi tanlovni amalga oshirsin.',
        type: 'night-action',
        timestamp: Date.now() / 1000,
      });
    }
    return true;
  }

  return false;
}

// Track whether real Express backend is available (false on static Vercel hosting)
let backendAvailable: boolean | null = null;

async function tryApi<T>(url: string, options?: RequestInit): Promise<T | null> {
  if (backendAvailable === false) return null;
  try {
    const res = await fetch(url, options);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      backendAvailable = false;
      return null;
    }
    const data = await res.json();
    if (!res.ok && res.status === 404 && !data?.error) {
      backendAvailable = false;
      return null;
    }
    backendAvailable = true;
    return data as T;
  } catch {
    backendAvailable = false;
    return null;
  }
}

export const gameApi = {
  async getRoles(): Promise<Record<string, Role>> {
    const data = await tryApi<{ roles?: Record<string, Role> }>('/api/roles');
    if (data?.roles && Object.keys(data.roles).length > 0) {
      return data.roles;
    }
    return ROLES_DATA;
  },

  async getRooms(): Promise<RoomSummary[]> {
    const data = await tryApi<{ rooms?: RoomSummary[] }>('/api/rooms');
    if (data?.rooms) {
      return data.rooms;
    }
    const local = loadLocalRooms();
    return Object.values(local).map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type,
      badge: r.badge,
      max_players: r.max_players,
      current_players_count: r.players.length,
      is_fast: r.is_fast,
      phase: r.phase,
    }));
  },

  async createRoom(name: string, maxPlayers: number, type: string): Promise<{ success: boolean; room?: RoomSummary }> {
    const data = await tryApi<{ success: boolean; room?: RoomSummary }>('/api/rooms/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, max_players: maxPlayers, type }),
    });
    if (data?.success && data.room) {
      return data;
    }

    const rooms = loadLocalRooms();
    const clampedMax = Math.max(5, Math.min(50, Number(maxPlayers) || 10));
    const isFast = type === 'fast';
    const newId = `custom_${Math.random().toString(36).substring(2, 8)}`;
    const newRoom: StoredRoom = {
      id: newId,
      name: name.trim() || 'Maxsus Mafiya Xonasi',
      type,
      badge: isFast ? '⚡ TEZKOR' : 'MAXSUS',
      max_players: clampedMax,
      is_fast: isFast,
      phase: 'lobby',
      phase_end_time: 0,
      duration_sec: isFast ? 45 : 60,
      players: [],
      chat: [],
      night_actions: {},
      votes: {},
      last_event: '',
    };
    rooms[newId] = newRoom;
    saveLocalRooms(rooms);

    return {
      success: true,
      room: {
        id: newRoom.id,
        name: newRoom.name,
        type: newRoom.type,
        badge: newRoom.badge,
        max_players: newRoom.max_players,
        current_players_count: 0,
        is_fast: newRoom.is_fast,
        phase: newRoom.phase,
      },
    };
  },

  async joinRoom(roomId: string, userId: string, userName: string): Promise<{ success: boolean; error?: string }> {
    const data = await tryApi<{ success: boolean; error?: string }>('/api/rooms/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, userId, userName }),
    });
    if (data) return data;

    const rooms = loadLocalRooms();
    const room = rooms[roomId];
    if (!room) {
      return { success: false, error: 'Xona topilmadi' };
    }

    let existing = room.players.find((p) => p.id === userId);
    if (!existing) {
      if (room.players.length >= room.max_players) {
        return { success: false, error: "Xonada bo'sh joy qolmagan" };
      }
      const numId = `#${Math.floor(1000 + Math.random() * 9000)}`;
      const allKeys = Object.keys(ROLES_DATA);
      existing = {
        id: userId,
        name: userName,
        numId,
        roleKey: allKeys[Math.floor(Math.random() * allKeys.length)],
        isDead: false,
        isUser: true,
      };
      room.players.push(existing);
      room.chat.push({
        id: Math.random().toString(36).substring(2),
        sender: 'Tizim',
        text: `👋 ${userName} (${numId}) xonaga qo'shildi.`,
        type: 'system',
        timestamp: Date.now() / 1000,
      });
      saveLocalRooms(rooms);
    }

    return { success: true };
  },

  async getGameState(roomId: string, userId: string): Promise<GameState | null> {
    const data = await tryApi<GameState & { error?: string }>(
      `/api/game/state?roomId=${encodeURIComponent(roomId)}&userId=${encodeURIComponent(userId)}`
    );
    if (data && !data.error) {
      return data;
    }
    if (data?.error && backendAvailable === true) {
      return null;
    }

    const rooms = loadLocalRooms();
    const room = rooms[roomId];
    if (!room) return null;

    if (advanceLocalRoomIfNeeded(room)) {
      saveLocalRooms(rooms);
    }

    const now = Math.floor(Date.now() / 1000);
    const timeRemaining = room.phase_end_time > 0 ? Math.max(0, room.phase_end_time - now) : 0;
    const userPlayer = room.players.find((p) => p.id === userId);
    const userRoleKey = userPlayer ? userPlayer.roleKey : null;
    const userTeam = userRoleKey && ROLES_DATA[userRoleKey] ? ROLES_DATA[userRoleKey].team : null;

    const maskedPlayers = room.players.map((p) => {
      const pRoleInfo = ROLES_DATA[p.roleKey];
      const showRole =
        p.isDead || p.id === userId || (userTeam === 'mafia' && pRoleInfo && pRoleInfo.team === 'mafia');
      const voteCount = Object.values(room.votes).filter((v) => v === p.id).length;

      return {
        id: p.id,
        name: p.name,
        numId: p.numId,
        isDead: p.isDead,
        isUser: p.isUser,
        role: showRole && pRoleInfo ? pRoleInfo : { name: '???', icon: '👤', team: 'unknown' },
        votes: voteCount,
      };
    });

    return {
      roomId: room.id,
      roomName: room.name,
      isFast: room.is_fast,
      phase: room.phase,
      timeRemaining,
      lastEvent: room.last_event,
      players: maskedPlayers,
      chat: room.chat.slice(-50),
      userRole: userRoleKey ? ROLES_DATA[userRoleKey] : null,
    };
  },

  async startGame(roomId: string): Promise<void> {
    const data = await tryApi('/api/game/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId }),
    });
    if (data) return;

    const rooms = loadLocalRooms();
    const room = rooms[roomId];
    if (!room || room.players.length < 1) return;

    const N = room.players.length;
    let rolesToAssign: string[] = [];
    if (N <= 5) {
      rolesToAssign = ['MAFIA', 'KOMISSAR', 'DOKTOR', 'CITIZEN', 'CITIZEN'];
    } else if (N === 6) {
      rolesToAssign = ['DON', 'MAFIA', 'KOMISSAR', 'DOKTOR', 'SERJANT', 'CITIZEN'];
    } else if (N === 7) {
      rolesToAssign = ['DON', 'MAFIA', 'KOMISSAR', 'DOKTOR', 'SERJANT', 'MADAM', 'CITIZEN'];
    } else if (N === 8) {
      rolesToAssign = ['DON', 'MAFIA', 'ADVOKAT', 'KOMISSAR', 'DOKTOR', 'SERJANT', 'MADAM', 'CITIZEN'];
    } else if (N === 9) {
      rolesToAssign = ['DON', 'MAFIA', 'ADVOKAT', 'KOMISSAR', 'DOKTOR', 'SERJANT', 'MADAM', 'SHTIRLITZ', 'CITIZEN'];
    } else {
      rolesToAssign = [
        'DON', 'MAFIA', 'ADVOKAT', 'TERORIST', 'KOMISSAR', 'DOKTOR', 'SERJANT',
        'MADAM', 'SHTIRLITZ', 'SHAMAN', 'MANYK', 'JOKER', 'KATALANIYA',
      ];
      while (rolesToAssign.length < N) {
        rolesToAssign.push('CITIZEN');
      }
    }

    for (let i = rolesToAssign.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rolesToAssign[i], rolesToAssign[j]] = [rolesToAssign[j], rolesToAssign[i]];
    }

    room.players.forEach((player, idx) => {
      player.roleKey = rolesToAssign[idx % rolesToAssign.length];
      player.isDead = false;
    });

    room.phase = 'night';
    room.phase_end_time = Math.floor(Date.now() / 1000) + (room.is_fast ? 45 : 60);
    room.last_event = "O'yin boshlandi! Tun tushdi.";
    room.chat.push(
      {
        id: Math.random().toString(36).substring(2),
        sender: 'Tizim',
        text: `🎮 O'yin boshlandi! Xonadagi o'yinchilar: ${room.players.length} kishi.`,
        type: 'system',
        timestamp: Date.now() / 1000,
      },
      {
        id: Math.random().toString(36).substring(2),
        sender: 'Tizim',
        text: '🌙 Shaharga tun tushdi. Maxsus rollar tungi harakatini bajarsin.',
        type: 'night-action',
        timestamp: Date.now() / 1000,
      }
    );
    saveLocalRooms(rooms);
  },

  async restartGame(roomId: string): Promise<void> {
    const data = await tryApi('/api/game/restart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId }),
    });
    if (data) return;

    const rooms = loadLocalRooms();
    const room = rooms[roomId];
    if (!room) return;
    room.phase = 'lobby';
    room.phase_end_time = 0;
    room.votes = {};
    room.night_actions = {};
    room.last_event = "O'yin qayta boshlandi!";
    room.players.forEach((p) => {
      p.isDead = false;
    });
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: 'Tizim',
      text: "🔄 O'yin qayta boshlandi (Restart qilindi). Yangi raundni boshlashingiz mumkin!",
      type: 'system',
      timestamp: Date.now() / 1000,
    });
    saveLocalRooms(rooms);
  },

  async addBots(roomId: string, count = 5): Promise<void> {
    const data = await tryApi('/api/rooms/add-bots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, count }),
    });
    if (data) return;

    const rooms = loadLocalRooms();
    const room = rooms[roomId];
    if (!room) return;
    const existingNames = new Set(room.players.map((p) => p.name));
    const availableNames = BOT_NAMES.filter((n) => !existingNames.has(n));
    const allRoleKeys = Object.keys(ROLES_DATA);
    const toAdd = Math.min(count, Math.max(0, room.max_players - room.players.length), availableNames.length);

    for (let i = 0; i < toAdd; i++) {
      room.players.push({
        id: `bot_${Math.random().toString(36).substring(2, 8)}`,
        name: availableNames[i],
        numId: `#${Math.floor(1000 + Math.random() * 9000)}`,
        roleKey: allRoleKeys[Math.floor(Math.random() * allRoleKeys.length)],
        isDead: false,
        isUser: false,
      });
    }
    if (toAdd > 0) {
      room.chat.push({
        id: Math.random().toString(36).substring(2),
        sender: 'Tizim',
        text: `🤖 Xonaga ${toAdd} ta bot qo'shildi.`,
        type: 'system',
        timestamp: Date.now() / 1000,
      });
      saveLocalRooms(rooms);
    }
  },

  async sendAction(roomId: string, userId: string, targetId: string, actionType: string): Promise<string | undefined> {
    const data = await tryApi<{ message?: string }>('/api/game/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, userId, targetId, actionType }),
    });
    if (data) return data.message;

    const rooms = loadLocalRooms();
    const room = rooms[roomId];
    if (!room) return undefined;
    const user = room.players.find((p) => p.id === userId);
    const target = room.players.find((p) => p.id === targetId);
    if (!user || user.isDead) return "O'lgan o'yinchi harakat bajara olmaydi";

    let resMsg = 'Harakat qabul qilindi.';
    if (room.phase === 'day' && actionType === 'vote' && target) {
      room.votes[userId] = targetId;
      resMsg = `Siz ${target.name} (${target.numId}) ga ovoz berdingiz.`;
    } else if (room.phase === 'night' && target) {
      if (actionType === 'komissar_check') {
        const isMafia = ROLES_DATA[target.roleKey]?.team === 'mafia';
        const resText = isMafia ? '🔴 MAFIYA!' : '🟢 Tinch aholi';
        resMsg = `Tekshiruv natijasi: ${target.name} — ${resText}`;
        room.chat.push({
          id: Math.random().toString(36).substring(2),
          sender: 'Komissar',
          text: `🔍 Tekshiruv natijasi (${target.name}): ${resText}`,
          type: 'night-action',
          timestamp: Date.now() / 1000,
        });
      } else if (actionType === 'komissar_shoot') {
        room.night_actions['KOMISSAR_SHOOT'] = targetId;
        resMsg = `Siz ${target.name} ga qarata o't ochdingiz.`;
      } else if (actionType === 'doctor_heal') {
        room.night_actions['DOCTOR_HEAL'] = targetId;
        room.night_actions['DOCTOR_USER_ID'] = userId;
        resMsg = `Siz ${target.name} ni davolashingizni belgiladingiz.`;
      } else if (actionType === 'mafia_kill' || actionType === 'don_kill') {
        room.night_actions['MAFIA_KILL'] = targetId;
        resMsg = `Mafiya qurboni: ${target.name}`;
      } else if (actionType === 'manyak_kill') {
        room.night_actions['MANYK_KILL'] = targetId;
        resMsg = `Manyak qurboni: ${target.name}`;
      } else if (actionType === 'madam_block') {
        room.night_actions['MADAM_BLOCK'] = targetId;
        resMsg = `Siz ${target.name} ning tungi harakatini blokladingiz.`;
      }
    }
    saveLocalRooms(rooms);
    return resMsg;
  },

  async sendMessage(roomId: string, userId: string, text: string): Promise<void> {
    const data = await tryApi('/api/game/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, userId, text }),
    });
    if (data) return;

    const rooms = loadLocalRooms();
    const room = rooms[roomId];
    if (!room || !text.trim()) return;
    const user = room.players.find((p) => p.id === userId);
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: user ? user.name : 'Foydalanuvchi',
      text: text.trim(),
      type: 'user',
      timestamp: Date.now() / 1000,
    });
    saveLocalRooms(rooms);
  },

  async leaveRoom(roomId: string, userId: string): Promise<void> {
    const data = await tryApi('/api/game/leave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, userId }),
    });
    if (data) return;

    const rooms = loadLocalRooms();
    const room = rooms[roomId];
    if (!room) return;
    room.players = room.players.filter((p) => p.id !== userId);
    if (!room.players.some((p) => p.isUser)) {
      room.phase = 'lobby';
      room.players = [];
      room.chat = [];
    }
    saveLocalRooms(rooms);
  },

  async deleteRoom(roomId: string): Promise<boolean> {
    const data = await tryApi<{ success?: boolean }>('/api/rooms/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId }),
    });
    if (data) return Boolean(data.success);

    const rooms = loadLocalRooms();
    if (!rooms[roomId]) return false;
    delete rooms[roomId];
    saveLocalRooms(rooms);
    return true;
  },
};
