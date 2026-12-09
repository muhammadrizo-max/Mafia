import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json());

// ROLES DEFINITIONS (14 Roles)
export interface Role {
  id: string;
  name: string;
  team: 'mafia' | 'citizens' | 'neutral';
  teamText: string;
  icon: string;
  desc: string;
}

const ROLES: Record<string, Role> = {
  DON: {
    id: "DON",
    name: "Don (Mafiya Boshlig'i)",
    team: "mafia",
    teamText: "Mafiya Guruhi",
    icon: "👑",
    desc: "Mafiya guruhining rahbari. Tunda otiladigan qurbon bo'yicha so'nggi va hal qiluvchi qarorni beradi."
  },
  MAFIA: {
    id: "MAFIA",
    name: "Oddiy Mafiya",
    team: "mafia",
    teamText: "Mafiya Guruhi",
    icon: "🥷",
    desc: "Don buyrug'i bilan tunda tinch aholini yo'q qilishda va shahar ustidan hukmronlik o'rnatishda qatnashadi."
  },
  ADVOKAT: {
    id: "ADVOKAT",
    name: "Advokat",
    team: "mafia",
    teamText: "Mafiya Guruhi",
    icon: "💼",
    desc: "Mafiya a'zolarini himoya qiladi va ularni komissar tekshiruvidan yashirishga yordam beradi."
  },
  TERORIST: {
    id: "TERORIST",
    name: "Terrorist (Kamikadze)",
    team: "mafia",
    teamText: "Mafiya Guruhi",
    icon: "💣",
    desc: "Agressiv mafia a'zosi. O'zi o'ldirilganda yoki qatl etilganda, o'zining qotilini ham o'zi bilan birga portlatadi."
  },
  CITIZEN: {
    id: "CITIZEN",
    name: "Oddiy Tinch Aholi",
    team: "citizens",
    teamText: "Tinch Aholi",
    icon: "👤",
    desc: "Maxsus qobiliyati yo'q. Asosiy quroli — mantiqiy fikrlash, munozara va kunlik ovoz berish."
  },
  KOMISSAR: {
    id: "KOMISSAR",
    name: "Komissar (Sherif)",
    team: "citizens",
    teamText: "Tinch Aholi",
    icon: "🕵️‍♂️",
    desc: "Tunda o'yinchini tekshirishi (mafiya ekanini bilish) yoki gumondorni o'tdan o'tkazib otib tashlashi mumkin."
  },
  SERJANT: {
    id: "SERJANT",
    name: "Serjant",
    team: "citizens",
    teamText: "Tinch Aholi",
    icon: "👮‍♂️",
    desc: "Komissar yordamchisi. Komissar halok bo'lsa, avtomatsiz uning o'rnini va vakolatini egallaydi."
  },
  DOKTOR: {
    id: "DOKTOR",
    name: "Doktor",
    team: "citizens",
    teamText: "Tinch Aholi",
    icon: "🩺",
    desc: "Har tunda bir o'yinchini mafiya otishidan va tungi hujumlardan davolab qutqaradi."
  },
  MADAM: {
    id: "MADAM",
    name: "Madam",
    team: "citizens",
    teamText: "Tinch Aholi",
    icon: "💃",
    desc: "Har tunda bitta o'yinchining tungi qobiliyati va harakatini bloklaydi."
  },
  SHTIRLITZ: {
    id: "SHTIRLITZ",
    name: "Shtirlitz (Josus)",
    team: "citizens",
    teamText: "Tinch Aholi",
    icon: "🕵️",
    desc: "Mahfiy ayg'oqchi. Tunda mafiya kimga hujum qilayotganini sirli tarzda seza oladi."
  },
  SHAMAN: {
    id: "SHAMAN",
    name: "Shaman (Ruhshunos)",
    team: "citizens",
    teamText: "Tinch Aholi",
    icon: "🧙‍♂️",
    desc: "Tunda o'lgan ruhlar bilan bog'lanib, shubhalarni va maxsus ma'lumotlarni o'rganadi."
  },
  MANYK: {
    id: "MANYK",
    name: "Manyak",
    team: "neutral",
    teamText: "Uchinchi Tomon",
    icon: "🔪",
    desc: "Yolg'iz qotil. Barcha guruhlarga qarshi mustaqil o'ynaydi va har tunda o'z qurbonini o'ldiradi."
  },
  JOKER: {
    id: "JOKER",
    name: "Joker (Masxaraboz)",
    team: "neutral",
    teamText: "Uchinchi Tomon",
    icon: "🃏",
    desc: "Qiziqarli antagonist. Agar kunduzgi ovoz berishda ko'pchilik uni qatl qilsa, Joker bir o'zi yutadi!"
  },
  KATALANIYA: {
    id: "KATALANIYA",
    name: "Xaker (Raqamli Hacker)",
    team: "citizens",
    teamText: "Tinch Aholi",
    icon: "💻",
    desc: "Kompyuter ustasi. Halok bo'lganda mafiyaning ma'lumotlar bazasini buzib, haqiqatni e'lon qiladi."
  }
};

const BOT_NAMES = [
  'Anvar', 'Malika', 'Sardor', 'Jasur', 'Diyora', 'Bobur', 
  'Nodira', 'Bekzod', 'Shahzoda', 'Otabek', 'Kamola', 'Rustam', 'Dilnoza', 'Farrukh'
];

const BOT_PHRASES_DAY = [
  "Meningcha {name} o'zini juda shubhali tutyapti!",
  "Men tinch aholiman, menga ovoz bermanglar!",
  "Komissar tunda kimni tekshirdi?",
  "Mening fikrimcha {name} mafiya bo'lishi mumkin.",
  "Ovoz berishda shoshilmaylik, dalillarni ko'raylik.",
  "Barcha mantiqan o'ylasin, xato qilmaylik!",
  "{name} nega jim o'tiribsiz? Sizdan shubhalanayapman."
];

interface Player {
  id: string;
  name: string;
  numId: string;
  roleKey: string;
  isDead: boolean;
  isUser: boolean;
}

interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  type: 'system' | 'user' | 'night-action';
  timestamp: number;
}

interface Room {
  id: string;
  name: string;
  type: string;
  badge: string;
  max_players: number;
  current_players_count: number;
  is_fast: boolean;
  phase: 'lobby' | 'night' | 'day';
  phase_end_time: number;
  duration_sec: number;
  players: Player[];
  chat: ChatMessage[];
  night_actions: Record<string, string>;
  votes: Record<string, string>;
  last_event: string;
}

const rooms_db: Record<string, Room> = {
  room_fast_1: {
    id: "room_fast_1",
    name: "Tezkor Xona #1",
    type: "fast",
    badge: "⚡ TEZKOR",
    max_players: 10,
    current_players_count: 0,
    is_fast: true,
    phase: "lobby",
    phase_end_time: 0,
    duration_sec: 20,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: ""
  },
  room_fast_2: {
    id: "room_fast_2",
    name: "Tezkor Xona #2",
    type: "fast",
    badge: "⚡ TEZKOR",
    max_players: 15,
    current_players_count: 0,
    is_fast: true,
    phase: "lobby",
    phase_end_time: 0,
    duration_sec: 20,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: ""
  },
  room_fast_3: {
    id: "room_fast_3",
    name: "Tezkor Xona #3",
    type: "fast",
    badge: "⚡ TEZKOR",
    max_players: 20,
    current_players_count: 0,
    is_fast: true,
    phase: "lobby",
    phase_end_time: 0,
    duration_sec: 20,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: ""
  },
  room_std_1: {
    id: "room_std_1",
    name: "Standart Xona #1",
    type: "standard",
    badge: "STANDART",
    max_players: 15,
    current_players_count: 0,
    is_fast: false,
    phase: "lobby",
    phase_end_time: 0,
    duration_sec: 30,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: ""
  },
  room_std_2: {
    id: "room_std_2",
    name: "Standart Xona #2",
    type: "standard",
    badge: "STANDART",
    max_players: 25,
    current_players_count: 0,
    is_fast: false,
    phase: "lobby",
    phase_end_time: 0,
    duration_sec: 30,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: ""
  },
  room_std_3: {
    id: "room_std_3",
    name: "Standart Xona #3",
    type: "standard",
    badge: "STANDART",
    max_players: 50,
    current_players_count: 0,
    is_fast: false,
    phase: "lobby",
    phase_end_time: 0,
    duration_sec: 30,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: ""
  }
};

function checkVictoryConditions(room: Room): boolean {
  if (room.phase === "lobby") return false;

  const alivePlayers = room.players.filter(p => !p.isDead);

  // Victory Condition 0: All dead -> Draw
  if (alivePlayers.length === 0) {
    const msg = "🏆 BARCHA O'YINCHILAR HALOK BO'LDI! O'yin durrang bilan yakunlandi!";
    room.last_event = "Barcha halok bo'ldi! Durrang!";
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: msg,
      type: "system",
      timestamp: Date.now() / 1000
    });
    room.phase = "lobby";
    room.phase_end_time = 0;
    return true;
  }

  const aliveMafia = alivePlayers.filter(p => ROLES[p.roleKey]?.team === "mafia");
  const aliveCitizens = alivePlayers.filter(p => ROLES[p.roleKey]?.team === "citizens");
  const aliveNeutrals = alivePlayers.filter(p => ROLES[p.roleKey]?.team === "neutral");

  // Victory Condition 1: All Mafia Dead -> Citizens Win!
  if (aliveMafia.length === 0 && aliveCitizens.length > 0) {
    const msg = "🏆 TINCH AHOLI G'OLIB BO'LDI! Shahardagi barcha mafiyalar batamom yo'q qilindi!";
    room.last_event = "Tinch Aholi g'olib bo'ldi!";
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: msg,
      type: "system",
      timestamp: Date.now() / 1000
    });
    room.phase = "lobby";
    room.phase_end_time = 0;
    return true;
  }

  // Victory Condition 2: Mafia >= Citizens + Neutrals -> Mafia Wins!
  if (aliveMafia.length >= (aliveCitizens.length + aliveNeutrals.length) && aliveMafia.length > 0) {
    const msg = "🏆 MAFIYA GURUHI G'OLIB BO'LDI! Shahar ustidan to'liq nazorat o'rnatildi!";
    room.last_event = "Mafiya guruh g'olib bo'ldi!";
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: msg,
      type: "system",
      timestamp: Date.now() / 1000
    });
    room.phase = "lobby";
    room.phase_end_time = 0;
    return true;
  }

  // Victory Condition 3: Only 1 Neutral player left alive (e.g. Manyak) -> Neutral Wins!
  if (alivePlayers.length === 1 && aliveNeutrals.length === 1) {
    const winner = alivePlayers[0];
    const msg = `🏆 ${winner.name} (${winner.numId}) G'OLIB BO'LDI! Shaharda faqat yolg'iz qotil omon qoldi!`;
    room.last_event = `${winner.name} g'olib bo'ldi!`;
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: msg,
      type: "system",
      timestamp: Date.now() / 1000
    });
    room.phase = "lobby";
    room.phase_end_time = 0;
    return true;
  }

  return false;
}

function processNightOutcomes(room: Room) {
  const actions = room.night_actions;
  const mafia_target = actions["MAFIA_KILL"] || actions["DON_KILL"];
  let doctor_heal = actions["DOCTOR_HEAL"];
  const manyak_target = actions["MANYK_KILL"];
  const komissar_shoot = actions["KOMISSAR_SHOOT"];
  const madam_block = actions["MADAM_BLOCK"];

  if (madam_block && doctor_heal && madam_block === actions["DOCTOR_USER_ID"]) {
    doctor_heal = undefined;
  }

  const killed_ids = new Set<string>();

  if (mafia_target && mafia_target !== doctor_heal) {
    killed_ids.add(mafia_target);
  }

  if (manyak_target && manyak_target !== doctor_heal) {
    killed_ids.add(manyak_target);
  }

  if (komissar_shoot && komissar_shoot !== doctor_heal) {
    killed_ids.add(komissar_shoot);
  }

  const killed_names: string[] = [];
  for (const p of room.players) {
    if (killed_ids.has(p.id) && !p.isDead) {
      p.isDead = true;
      killed_names.push(`${p.name} (${p.numId})`);
    }
  }

  room.phase = "day";
  // Day duration: 25s fast, 45s standard
  const duration = room.is_fast ? 25 : 45;
  room.phase_end_time = Math.floor(Date.now() / 1000) + duration;
  room.night_actions = {};
  room.votes = {};

  if (killed_names.length > 0) {
    const msg = `☀️ Quyosh chiqdi. Tunda halok bo'ldi: ${killed_names.join(', ')}`;
    room.last_event = `${killed_names.join(', ')} o'ldirildi!`;
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: msg,
      type: "system",
      timestamp: Date.now() / 1000
    });
  } else {
    const msg = "☀️ Quyosh chiqdi. Tunda hech kim zarar ko'rmadi!";
    room.last_event = "Tunda tinchlik saqlandi!";
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: msg,
      type: "system",
      timestamp: Date.now() / 1000
    });
  }

  checkVictoryConditions(room);
}

function processDayOutcomes(room: Room) {
  const votes = room.votes;
  const vote_counts: Record<string, number> = {};
  for (const [, target_id] of Object.entries(votes)) {
    vote_counts[target_id] = (vote_counts[target_id] || 0) + 1;
  }

  let executed_p: Player | null = null;
  let max_v = 0;
  for (const [pid, count] of Object.entries(vote_counts)) {
    if (count > max_v) {
      max_v = count;
      executed_p = room.players.find(p => p.id === pid) || null;
    }
  }

  if (executed_p && max_v >= 1) {
    executed_p.isDead = true;
    const roleObj = ROLES[executed_p.roleKey];

    // Special case for Joker: Joker wins if executed on daytime vote!
    if (executed_p.roleKey === "JOKER") {
      const msg = `🃏 ${executed_p.name} (${executed_p.numId}) JOKER edi! U kunlik ovoz berishda o'zini qatl ettirdi va G'OLIB BO'LDI!`;
      room.last_event = `${executed_p.name} (Joker) g'olib!`;
      room.chat.push({
        id: Math.random().toString(36).substring(2),
        sender: "Tizim",
        text: msg,
        type: "system",
        timestamp: Date.now() / 1000
      });
      room.phase = "lobby";
      room.phase_end_time = 0;
      return;
    }

    const msg = `🏛️ Ko'pchilik ovozi bilan ${executed_p.name} (${executed_p.numId}) qatl qilindi! Roli: ${roleObj ? roleObj.name : 'Noma\'lum'}`;
    room.last_event = `${executed_p.name} qatl qilindi!`;
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: msg,
      type: "system",
      timestamp: Date.now() / 1000
    });
  } else {
    const msg = "🏛️ Ovoz berilmagani yoki teng kelgani sababli hech kim qatl qilinmadi.";
    room.last_event = "Hech kim qatl qilinmadi";
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: msg,
      type: "system",
      timestamp: Date.now() / 1000
    });
  }

  if (!checkVictoryConditions(room)) {
    room.phase = "night";
    // Night duration: 20s fast, 30s standard
    const duration = room.is_fast ? 20 : 30;
    room.phase_end_time = Math.floor(Date.now() / 1000) + duration;
    room.votes = {};
    room.night_actions = {};

    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: "🌙 Shaharga qayta tun tushdi. Maxsus rollar tungi tanlovni amalga oshirsin.",
      type: "night-action",
      timestamp: Date.now() / 1000
    });
  }
}

function runBotActions(room: Room) {
  const aliveBots = room.players.filter(p => !p.isUser && !p.isDead);
  const aliveAll = room.players.filter(p => !p.isDead);
  if (aliveBots.length === 0 || aliveAll.length < 2) return;

  if (room.phase === "night") {
    for (const bot of aliveBots) {
      if ((bot.roleKey === "DON" || bot.roleKey === "MAFIA") && !room.night_actions["MAFIA_KILL"]) {
        const targets = aliveAll.filter(p => ROLES[p.roleKey]?.team !== "mafia");
        if (targets.length > 0) {
          room.night_actions["MAFIA_KILL"] = targets[Math.floor(Math.random() * targets.length)].id;
        }
      } else if (bot.roleKey === "DOKTOR" && !room.night_actions["DOCTOR_HEAL"]) {
        const target = aliveAll[Math.floor(Math.random() * aliveAll.length)];
        room.night_actions["DOCTOR_HEAL"] = target.id;
        room.night_actions["DOCTOR_USER_ID"] = bot.id;
      } else if (bot.roleKey === "MANYK" && !room.night_actions["MANYK_KILL"]) {
        const targets = aliveAll.filter(p => p.id !== bot.id);
        if (targets.length > 0) {
          room.night_actions["MANYK_KILL"] = targets[Math.floor(Math.random() * targets.length)].id;
        }
      }
    }
  } else if (room.phase === "day") {
    for (const bot of aliveBots) {
      if (!room.votes[bot.id] && Math.random() < 0.35) {
        const targets = aliveAll.filter(p => p.id !== bot.id);
        if (targets.length > 0) {
          const target = targets[Math.floor(Math.random() * targets.length)];
          room.votes[bot.id] = target.id;
          if (Math.random() < 0.4) {
            const phrase = BOT_PHRASES_DAY[Math.floor(Math.random() * BOT_PHRASES_DAY.length)].replace("{name}", target.name);
            room.chat.push({
              id: Math.random().toString(36).substring(2),
              sender: bot.name,
              text: phrase,
              type: "user",
              timestamp: Date.now() / 1000
            });
          }
        }
      }
    }
  }
}

// Timer loop for rooms
setInterval(() => {
  const now = Math.floor(Date.now() / 1000);
  for (const room of Object.values(rooms_db)) {
    if ((room.phase === "night" || room.phase === "day") && room.phase_end_time > 0) {
      if (now >= room.phase_end_time - 3 && now < room.phase_end_time) {
        runBotActions(room);
      }
      if (now >= room.phase_end_time) {
        runBotActions(room);
        if (room.phase === "night") {
          processNightOutcomes(room);
        } else if (room.phase === "day") {
          processDayOutcomes(room);
        }
      }
    }
  }
}, 1000);

// API Routes
app.get("/api/status", (req, res) => {
  res.json({
    status: "online",
    engine: "Node.js Express Mafia Backend",
    active_rooms: Object.keys(rooms_db).length
  });
});

app.get("/api/roles", (req, res) => {
  res.json({ roles: ROLES });
});

app.get("/api/rooms", (req, res) => {
  const room_list = Object.values(rooms_db).map(r => ({
    id: r.id,
    name: r.name,
    type: r.type,
    badge: r.badge,
    max_players: r.max_players,
    current_players_count: r.players.length > 0 ? r.players.length : r.current_players_count,
    is_fast: r.is_fast,
    phase: r.phase
  }));
  res.json({ rooms: room_list });
});

app.get("/api/game/state", (req, res) => {
  const roomId = req.query.roomId as string;
  const userId = req.query.userId as string;

  if (!roomId || !rooms_db[roomId]) {
    return res.status(404).json({ error: "Xona topilmadi" });
  }

  const room = rooms_db[roomId];
  const now = Math.floor(Date.now() / 1000);
  const time_remaining = room.phase_end_time > 0 ? Math.max(0, room.phase_end_time - now) : 0;

  const user_player = room.players.find(p => p.id === userId);
  const user_role_key = user_player ? user_player.roleKey : null;
  const user_team = user_role_key && ROLES[user_role_key] ? ROLES[user_role_key].team : null;

  const masked_players = room.players.map(p => {
    const p_role_info = ROLES[p.roleKey];
    const show_role = p.isDead || p.id === userId || (user_team === "mafia" && p_role_info && p_role_info.team === "mafia");

    const vote_count = Object.values(room.votes).filter(v => v === p.id).length;

    return {
      id: p.id,
      name: p.name,
      numId: p.numId,
      isDead: p.isDead,
      isUser: p.isUser,
      role: show_role && p_role_info ? p_role_info : { name: "???", icon: "👤", team: "unknown" },
      votes: vote_count
    };
  });

  res.json({
    roomId: room.id,
    roomName: room.name,
    isFast: room.is_fast,
    phase: room.phase,
    timeRemaining: time_remaining,
    lastEvent: room.last_event,
    players: masked_players,
    chat: room.chat.slice(-50),
    userRole: user_role_key ? ROLES[user_role_key] : null
  });
});

app.post("/api/rooms/create", (req, res) => {
  const { name = "Maxsus Xona", type = "public", max_players = 10 } = req.body || {};
  const clamped_max = Math.max(5, Math.min(50, Number(max_players) || 10));
  const isFast = type === "fast";

  const new_id = `custom_${Math.random().toString(36).substring(2, 8)}`;
  const new_room: Room = {
    id: new_id,
    name: name,
    type: type,
    badge: isFast ? "⚡ TEZKOR" : "MAXSUS",
    max_players: clamped_max,
    current_players_count: 0,
    is_fast: isFast,
    phase: "lobby",
    phase_end_time: 0,
    duration_sec: isFast ? 20 : 30,
    players: [],
    chat: [],
    night_actions: {},
    votes: {},
    last_event: ""
  };

  rooms_db[new_id] = new_room;
  res.json({ success: true, room: new_room });
});

app.post("/api/rooms/add-bots", (req, res) => {
  const { roomId, count = 5 } = req.body || {};
  if (!roomId || !rooms_db[roomId]) {
    return res.status(404).json({ error: "Xona topilmadi" });
  }
  const room = rooms_db[roomId];
  const existingNames = new Set(room.players.map(p => p.name));
  const availableNames = BOT_NAMES.filter(n => !existingNames.has(n));
  const allRoleKeys = Object.keys(ROLES);
  const toAdd = Math.min(count, Math.max(0, room.max_players - room.players.length), availableNames.length);

  for (let i = 0; i < toAdd; i++) {
    const botName = availableNames[i];
    const numId = `#${Math.floor(1000 + Math.random() * 9000)}`;
    room.players.push({
      id: `bot_${Math.random().toString(36).substring(2, 8)}`,
      name: botName,
      numId,
      roleKey: allRoleKeys[Math.floor(Math.random() * allRoleKeys.length)],
      isDead: false,
      isUser: false
    });
  }
  room.current_players_count = room.players.length;
  if (toAdd > 0) {
    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: `🤖 Xonaga ${toAdd} ta bot qo'shildi.`,
      type: "system",
      timestamp: Date.now() / 1000
    });
  }
  res.json({ success: true, added: toAdd });
});

app.post("/api/rooms/delete", (req, res) => {
  const { roomId } = req.body || {};
  if (!roomId || !rooms_db[roomId]) {
    return res.status(404).json({ error: "Xona topilmadi" });
  }
  if (roomId.startsWith("room_fast_") || roomId.startsWith("room_std_")) {
    return res.status(403).json({ error: "Default xonalarni o'chirib bo'lmaydi" });
  }
  delete rooms_db[roomId];
  res.json({ success: true, message: "Xona muvaffaqiyatli o'chirildi" });
});

app.post("/api/rooms/join", (req, res) => {
  const { roomId, userId, userName = "Foydalanuvchi" } = req.body || {};

  if (!roomId || !rooms_db[roomId]) {
    return res.status(404).json({ error: "Xona topilmadi" });
  }

  const room = rooms_db[roomId];

  // Check if player is already in room
  let existing_player = room.players.find(p => p.id === userId);

  if (!existing_player) {
    if (room.players.length >= room.max_players) {
      return res.status(400).json({ error: "Xonada bo'sh joy qolmagan" });
    }

    const numId = `#${Math.floor(1000 + Math.random() * 9000)}`;
    const all_role_keys = Object.keys(ROLES);
    const assigned_role = all_role_keys[Math.floor(Math.random() * all_role_keys.length)];

    existing_player = {
      id: userId,
      name: userName,
      numId,
      roleKey: assigned_role,
      isDead: false,
      isUser: true
    };
    room.players.push(existing_player);
    room.current_players_count = room.players.length;

    room.chat.push({
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: `👋 ${userName} (${numId}) xonaga qo'shildi.`,
      type: "system",
      timestamp: Date.now() / 1000
    });
  }

  const assignedRoleObj = ROLES[existing_player.roleKey] || ROLES["CITIZEN"];

  res.json({
    success: true,
    roomId,
    assignedRole: assignedRoleObj
  });
});

app.post("/api/game/restart", (req, res) => {
  const { roomId } = req.body || {};
  if (!roomId || !rooms_db[roomId]) {
    return res.status(404).json({ error: "Xona topilmadi" });
  }

  const room = rooms_db[roomId];
  room.phase = "lobby";
  room.phase_end_time = 0;
  room.votes = {};
  room.night_actions = {};
  room.last_event = "O'yin qayta boshlandi!";
  room.players.forEach(p => { p.isDead = false; });

  room.chat.push({
    id: Math.random().toString(36).substring(2),
    sender: "Tizim",
    text: "🔄 O'yin qayta boshlandi (Restart qilindi). Yangi raundni boshlashingiz mumkin!",
    type: "system",
    timestamp: Date.now() / 1000
  });

  res.json({ success: true, message: "O'yin qayta boshlandi" });
});

app.post("/api/game/start", (req, res) => {
  const { roomId } = req.body || {};
  if (!roomId || !rooms_db[roomId]) {
    return res.status(404).json({ error: "Xona topilmadi" });
  }

  const room = rooms_db[roomId];
  if (room.players.length < 1) {
    return res.status(400).json({ error: "O'yinni boshlash uchun kamida 1 ta o'yinchi kerak" });
  }

  const N = room.players.length;
  let rolesToAssign: string[] = [];

  if (N <= 5) {
    rolesToAssign = ["MAFIA", "KOMISSAR", "DOKTOR", "CITIZEN", "CITIZEN"];
  } else if (N === 6) {
    rolesToAssign = ["DON", "MAFIA", "KOMISSAR", "DOKTOR", "SERJANT", "CITIZEN"];
  } else if (N === 7) {
    rolesToAssign = ["DON", "MAFIA", "KOMISSAR", "DOKTOR", "SERJANT", "MADAM", "CITIZEN"];
  } else if (N === 8) {
    rolesToAssign = ["DON", "MAFIA", "ADVOKAT", "KOMISSAR", "DOKTOR", "SERJANT", "MADAM", "CITIZEN"];
  } else if (N === 9) {
    rolesToAssign = ["DON", "MAFIA", "ADVOKAT", "KOMISSAR", "DOKTOR", "SERJANT", "MADAM", "SHTIRLITZ", "CITIZEN"];
  } else {
    rolesToAssign = ["DON", "MAFIA", "ADVOKAT", "TERORIST", "KOMISSAR", "DOKTOR", "SERJANT", "MADAM", "SHTIRLITZ", "SHAMAN", "MANYK", "JOKER", "KATALANIYA"];
    while (rolesToAssign.length < N) {
      rolesToAssign.push("CITIZEN");
    }
  }

  // Shuffle roles
  for (let i = rolesToAssign.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rolesToAssign[i], rolesToAssign[j]] = [rolesToAssign[j], rolesToAssign[i]];
  }

  room.players.forEach((player, idx) => {
    player.roleKey = rolesToAssign[idx % rolesToAssign.length];
    player.isDead = false;
  });

  room.phase = "night";
  const duration = room.is_fast ? 20 : 30;
  room.phase_end_time = Math.floor(Date.now() / 1000) + duration;
  room.last_event = "O'yin boshlandi! Tun tushdi.";

  room.chat.push(
    {
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: `🎮 O'yin boshlandi! Xonadagi o'yinchilar: ${room.players.length} kishi.`,
      type: "system",
      timestamp: Date.now() / 1000
    },
    {
      id: Math.random().toString(36).substring(2),
      sender: "Tizim",
      text: "🌙 Shaharga tun tushdi. Maxsus rollar tungi harakatini bajarsin.",
      type: "night-action",
      timestamp: Date.now() / 1000
    }
  );

  res.json({ success: true, message: "O'yin boshlandi" });
});

app.post("/api/game/action", (req, res) => {
  const { roomId, userId, targetId, actionType } = req.body || {};

  if (!roomId || !rooms_db[roomId]) {
    return res.status(404).json({ error: "Xona topilmadi" });
  }

  const room = rooms_db[roomId];
  const user = room.players.find(p => p.id === userId);
  const target = room.players.find(p => p.id === targetId);

  if (!user || user.isDead) {
    return res.status(400).json({ error: "O'lgan o'yinchi harakat bajara olmaydi" });
  }

  let res_msg = "Harakat qabul qilindi.";

  if (room.phase === "day" && actionType === "vote") {
    room.votes[userId] = targetId;
    if (target) {
      res_msg = `Siz ${target.name} (${target.numId}) ga ovoz berdingiz.`;
    }
  } else if (room.phase === "night") {
    if (actionType === "komissar_check" && target) {
      const is_mafia = ROLES[target.roleKey]?.team === "mafia";
      const res_text = is_mafia ? "🔴 MAFIYA!" : "🟢 Tinch aholi";
      res_msg = `Tekshiruv natijasi: ${target.name} — ${res_text}`;
      room.chat.push({
        id: Math.random().toString(36).substring(2),
        sender: "Komissar",
        text: `🔍 Tekshiruv natijasi (${target.name}): ${res_text}`,
        type: "night-action",
        timestamp: Date.now() / 1000
      });
    } else if (actionType === "komissar_shoot" && target) {
      if (target.roleKey === "SERJANT") {
        return res.status(400).json({ error: "Komissar tunda Serjantni ota olmaydi!" });
      }
      room.night_actions["KOMISSAR_SHOOT"] = targetId;
      res_msg = `Siz ${target.name} ga qarata o't ochdingiz.`;
    } else if (actionType === "doctor_heal" && target) {
      room.night_actions["DOCTOR_HEAL"] = targetId;
      room.night_actions["DOCTOR_USER_ID"] = userId;
      res_msg = `Siz ${target.name} ni davolashingizni belgiladingiz.`;
    } else if ((actionType === "mafia_kill" || actionType === "don_kill") && target) {
      if (ROLES[target.roleKey]?.team === "mafia") {
        return res.status(400).json({ error: "Mafiya tunda o'z sheriklarini o'ldira olmaydi!" });
      }
      room.night_actions["MAFIA_KILL"] = targetId;
      res_msg = `Mafiya qurboni: ${target.name}`;
    } else if (actionType === "manyak_kill" && target) {
      room.night_actions["MANYK_KILL"] = targetId;
      res_msg = `Manyak qurboni: ${target.name}`;
    } else if (actionType === "madam_block" && target) {
      room.night_actions["MADAM_BLOCK"] = targetId;
      res_msg = `Siz ${target.name} ning tungi harakatini bloklandidgiz.`;
    }
  }

  res.json({ success: true, message: res_msg });
});

app.post("/api/game/chat", (req, res) => {
  const { roomId, userId, text } = req.body || {};

  if (!roomId || !rooms_db[roomId] || !text || !text.trim()) {
    return res.status(400).json({ error: "Noto'g'ri so'rov" });
  }

  const room = rooms_db[roomId];
  const user = room.players.find(p => p.id === userId);
  const sender_name = user ? user.name : "Foydalanuvchi";

  room.chat.push({
    id: Math.random().toString(36).substring(2),
    sender: sender_name,
    text: text.trim(),
    type: "user",
    timestamp: Date.now() / 1000
  });

  res.json({ success: true });
});

app.post("/api/game/leave", (req, res) => {
  const { roomId, userId } = req.body || {};
  if (roomId && rooms_db[roomId]) {
    const room = rooms_db[roomId];
    room.players = room.players.filter(p => p.id !== userId);
    if (!room.players.some(p => p.isUser)) {
      room.phase = "lobby";
      room.players = [];
      room.chat = [];
    }
  }
  res.json({ success: true });
});

// Vite middleware or static serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Mafiya Server running on http://localhost:${PORT}`);
  });
}

startServer();
