import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { ROLES_DATA } from '../data/roles';
import { ChatMessage, GameState, Player, Role, RoomSummary } from '../types';

interface FirestoreRoomDoc {
  id: string;
  name: string;
  type: 'fast' | 'standard' | 'public';
  badge: string;
  max_players: number;
  players_count: number;
  is_fast: boolean;
  isDefault: boolean;
  isPrivate?: boolean;
  roomCode?: string;
  invitedUsers?: string[];
  creatorId: string;
  phase: 'lobby' | 'night' | 'day';
  phase_end_time: number;
  duration_sec: number;
  last_event: string;
  night_actions: Record<string, string>;
  votes: Record<string, string>;
  komissar_checked?: Record<string, string>;
  bot_last_tick?: number;
  createdAt?: number;
  updatedAt?: number;
}

interface FirestorePlayerDoc {
  id: string;
  name: string;
  numId: string;
  roleKey: string;
  isDead: boolean;
  isUser: boolean;
  joinedAt: number;
}

interface NicknameClaimDoc {
  id: string;
  nick: string;
  ownerId: string;
  updatedAt: number;
}

const BOT_NAMES = [
  'Anvar', 'Malika', 'Sardor', 'Jasur', 'Diyora', 'Bobur',
  'Nodira', 'Bekzod', 'Shahzoda', 'Otabek', 'Kamola', 'Rustam', 'Dilnoza', 'Farrukh',
];

const BOT_DAY_PHRASES_SUSPECT = [
  "Meningcha {name} o'zini juda shubhali tutyapti!",
  "{name} nega jim o'tiribsiz? Sizdan shubhalanayapman.",
  "Mening fikrimcha {name} mafiya bo'lishi mumkin, tekshirib ko'rish kerak.",
  "Ovoz berishda {name} ga e'tibor beringlar, harakatlari g'alati.",
];

const BOT_DAY_PHRASES_GENERAL = [
  "Men tinch aholiman, menga bekorga ovoz bermanglar!",
  "Komissar tunda kimni tekshirdi? Natijani ayting!",
  "Ovoz berishda shoshilmaylik, dalillarni ko'raylik.",
  "Barcha mantiqan o'ylasin, xato qilmaylik!",
  "Tunda nima bo'lganini tahlil qilaylik.",
];

// Restored timers: Fast = 20s night / 25s day, Standard = 30s night / 45s day
const DEFAULT_ROOM_SPECS: Array<{
  id: string;
  roomCode: string;
  name: string;
  type: 'fast' | 'standard';
  badge: string;
  max_players: number;
  is_fast: boolean;
  duration_sec: number;
}> = [
  { id: 'room_fast_1', roomCode: 'FAST-1', name: 'Tezkor Xona #1', type: 'fast', badge: '⚡ TEZKOR', max_players: 10, is_fast: true, duration_sec: 20 },
  { id: 'room_fast_2', roomCode: 'FAST-2', name: 'Tezkor Xona #2', type: 'fast', badge: '⚡ TEZKOR', max_players: 15, is_fast: true, duration_sec: 20 },
  { id: 'room_fast_3', roomCode: 'FAST-3', name: 'Tezkor Xona #3', type: 'fast', badge: '⚡ TEZKOR', max_players: 20, is_fast: true, duration_sec: 20 },
  { id: 'room_std_1', roomCode: 'STD-1', name: 'Standart Xona #1', type: 'standard', badge: 'STANDART', max_players: 15, is_fast: false, duration_sec: 30 },
  { id: 'room_std_2', roomCode: 'STD-2', name: 'Standart Xona #2', type: 'standard', badge: 'STANDART', max_players: 25, is_fast: false, duration_sec: 30 },
  { id: 'room_std_3', roomCode: 'STD-3', name: 'Standart Xona #3', type: 'standard', badge: 'STANDART', max_players: 50, is_fast: false, duration_sec: 30 },
];

export function normalizeNicknameKey(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/['’`ʻ]/g, '')
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  return cleaned.length >= 2 ? cleaned : '';
}

function generateUniqueCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MAF-${suffix}`;
}

function mapRoomDocToSummary(r: FirestoreRoomDoc, docId: string): RoomSummary {
  const id = r.id || docId;
  return {
    id,
    name: r.name,
    type: r.type,
    badge: r.badge,
    max_players: r.max_players,
    current_players_count: r.players_count ?? 0,
    is_fast: Boolean(r.is_fast),
    isDefault: Boolean(r.isDefault),
    isPrivate: Boolean(r.isPrivate),
    roomCode: r.roomCode || id,
    invitedUsers: Array.isArray(r.invitedUsers) ? r.invitedUsers : [],
    creatorId: r.creatorId || 'system',
    phase: r.phase || 'lobby',
  };
}

let defaultRoomsPromise: Promise<void> | null = null;

export async function ensureDefaultRooms(): Promise<void> {
  if (defaultRoomsPromise) return defaultRoomsPromise;

  defaultRoomsPromise = (async () => {
    for (const spec of DEFAULT_ROOM_SPECS) {
      const roomRef = doc(db, 'rooms', spec.id);
      try {
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(roomRef);
          const now = Math.floor(Date.now() / 1000);
          if (!snap.exists()) {
            const roomData: FirestoreRoomDoc = {
              id: spec.id,
              name: spec.name,
              type: spec.type,
              badge: spec.badge,
              max_players: spec.max_players,
              players_count: 0,
              is_fast: spec.is_fast,
              isDefault: true,
              isPrivate: false,
              roomCode: spec.roomCode,
              invitedUsers: [],
              creatorId: 'system',
              phase: 'lobby',
              phase_end_time: 0,
              duration_sec: spec.duration_sec,
              last_event: '',
              night_actions: {},
              votes: {},
              komissar_checked: {},
              bot_last_tick: 0,
              createdAt: now,
              updatedAt: now,
            };
            tx.set(roomRef, roomData);
          } else {
            const existing = snap.data() as FirestoreRoomDoc;
            const patch: Partial<FirestoreRoomDoc> = {};
            if (existing.duration_sec !== spec.duration_sec) {
              patch.duration_sec = spec.duration_sec;
            }
            if (!existing.roomCode) {
              patch.roomCode = spec.roomCode;
            }
            if (typeof existing.isPrivate !== 'boolean') {
              patch.isPrivate = false;
            }
            if (!Array.isArray(existing.invitedUsers)) {
              patch.invitedUsers = [];
            }
            if (Object.keys(patch).length > 0) {
              patch.updatedAt = now;
              tx.update(roomRef, patch);
            }
          }
        });
      } catch (error) {
        console.warn(`Default room check failed for ${spec.id}:`, error);
      }
    }
  })().finally(() => {
    defaultRoomsPromise = null;
  });

  return defaultRoomsPromise;
}

function makeMsgId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

function computeMafiaAdvantage(players: FirestorePlayerDoc[], phase: string): number {
  if (phase === 'lobby' || players.length === 0) return 0;
  const alive = players.filter((p) => !p.isDead);
  if (alive.length === 0) return 0;

  const mafiaCount = alive.filter((p) => ROLES_DATA[p.roleKey]?.team === 'mafia').length;
  const citizenCount = alive.filter((p) => ROLES_DATA[p.roleKey]?.team === 'citizens').length;

  if (mafiaCount === 0) return -1;
  if (citizenCount === 0) return 1;

  const ratio = mafiaCount / citizenCount;
  if (ratio >= 0.75) return Math.min(1, (ratio - 0.5) * 1.4);
  if (ratio <= 0.32) return Math.max(-1, (ratio - 0.42) * 2.2);
  return 0;
}

function evaluateVictory(
  players: FirestorePlayerDoc[],
  phase: 'lobby' | 'night' | 'day'
): { ended: boolean; lastEvent?: string; systemText?: string } {
  if (phase === 'lobby') return { ended: false };
  const alive = players.filter((p) => !p.isDead);

  if (alive.length === 0) {
    return {
      ended: true,
      lastEvent: "Barcha halok bo'ldi! Durrang!",
      systemText: "🏆 BARCHA O'YINCHILAR HALOK BO'LDI! O'yin durrang bilan yakunlandi!",
    };
  }

  const aliveMafia = alive.filter((p) => ROLES_DATA[p.roleKey]?.team === 'mafia');
  const aliveCitizens = alive.filter((p) => ROLES_DATA[p.roleKey]?.team === 'citizens');
  const aliveNeutrals = alive.filter((p) => ROLES_DATA[p.roleKey]?.team === 'neutral');

  if (aliveMafia.length === 0 && aliveCitizens.length > 0) {
    return {
      ended: true,
      lastEvent: "Tinch Aholi g'olib bo'ldi!",
      systemText: "🏆 TINCH AHOLI G'OLIB BO'LDI! Shahardagi barcha mafiyalar batamom yo'q qilindi!",
    };
  }

  if (aliveMafia.length >= aliveCitizens.length + aliveNeutrals.length && aliveMafia.length > 0) {
    return {
      ended: true,
      lastEvent: "Mafiya guruhi g'olib bo'ldi!",
      systemText: "🏆 MAFIYA GURUHI G'OLIB BO'LDI! Shahar ustidan to'liq nazorat o'rnatildi!",
    };
  }

  if (alive.length === 1 && aliveNeutrals.length === 1) {
    const winner = alive[0];
    return {
      ended: true,
      lastEvent: `${winner.name} g'olib bo'ldi!`,
      systemText: `🏆 ${winner.name} (${winner.numId}) G'OLIB BO'LDI! Shaharda faqat yolg'iz qotil omon qoldi!`,
    };
  }

  return { ended: false };
}

export const gameApi = {
  async getRoles(): Promise<Record<string, Role>> {
    return ROLES_DATA;
  },

  async ensureUniqueNickname(
    userId: string,
    preferredNick?: string
  ): Promise<{ nick: string; nickKey: string }> {
    const candidates: string[] = [];
    if (preferredNick && preferredNick.trim().length >= 2) {
      candidates.push(preferredNick.trim().slice(0, 24));
    }
    for (let i = 0; i < 8; i++) {
      const randNum = Math.floor(1000 + Math.random() * 9000);
      candidates.push(`Oyinchi_${randNum}`);
    }

    for (const candidate of candidates) {
      const key = normalizeNicknameKey(candidate);
      if (!key) continue;
      const nickRef = doc(db, 'nicknames', key);
      try {
        const claimed = await runTransaction(db, async (tx) => {
          const snap = await tx.get(nickRef);
          if (!snap.exists()) {
            const payload: NicknameClaimDoc = {
              id: key,
              nick: candidate,
              ownerId: userId,
              updatedAt: Date.now(),
            };
            tx.set(nickRef, payload);
            return { nick: candidate, nickKey: key };
          }
          const data = snap.data() as NicknameClaimDoc;
          if (data.ownerId === userId) {
            return { nick: data.nick, nickKey: key };
          }
          return null;
        });
        if (claimed) return claimed;
      } catch (err) {
        console.warn('Nickname claim attempt skipped:', err);
      }
    }

    const fallback = `Oyinchi_${userId.slice(-5)}`;
    return { nick: fallback, nickKey: normalizeNicknameKey(fallback) || userId };
  },

  async claimNickname(
    userId: string,
    desiredNick: string,
    previousNick?: string
  ): Promise<{ success: boolean; nick?: string; nickKey?: string; error?: string }> {
    const cleanNick = desiredNick.trim().slice(0, 24);
    const newKey = normalizeNicknameKey(cleanNick);
    if (!newKey || cleanNick.length < 3) {
      return {
        success: false,
        error: "Taxallus kamida 3 ta harf yoki raqamdan iborat bo'lishi kerak.",
      };
    }

    const newRef = doc(db, 'nicknames', newKey);
    try {
      const result = await runTransaction(db, async (tx) => {
        const snap = await tx.get(newRef);
        if (snap.exists()) {
          const data = snap.data() as NicknameClaimDoc;
          if (data.ownerId !== userId) {
            return {
              success: false,
              error: `"${cleanNick}" taxallusi allaqachon band! Boshqa unikal nom kiriting.`,
            };
          }
        }
        const payload: NicknameClaimDoc = {
          id: newKey,
          nick: cleanNick,
          ownerId: userId,
          updatedAt: Date.now(),
        };
        tx.set(newRef, payload);
        return { success: true, nick: cleanNick, nickKey: newKey };
      });

      if (result.success && previousNick) {
        const oldKey = normalizeNicknameKey(previousNick);
        if (oldKey && oldKey !== newKey) {
          try {
            const oldRef = doc(db, 'nicknames', oldKey);
            const oldSnap = await getDoc(oldRef);
            if (oldSnap.exists() && (oldSnap.data() as NicknameClaimDoc).ownerId === userId) {
              await deleteDoc(oldRef);
            }
          } catch {
            // Non-critical cleanup
          }
        }
      }

      return result;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `nicknames/${newKey}`);
    }
  },

  subscribeRooms(
    onRooms: (rooms: RoomSummary[]) => void,
    onError?: (err: unknown) => void
  ): () => void {
    // Must match firestore.rules `allow list: if resource.data.max_players >= 5;`
    const q = query(
      collection(db, 'rooms'),
      where('max_players', '>=', 5),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list: RoomSummary[] = snapshot.docs.map((d) =>
          mapRoomDocToSummary(d.data() as FirestoreRoomDoc, d.id)
        );

        list.sort((a, b) => {
          if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
          return a.id.localeCompare(b.id);
        });

        const existingIds = new Set(list.map((r) => r.id));
        if (DEFAULT_ROOM_SPECS.some((spec) => !existingIds.has(spec.id))) {
          ensureDefaultRooms().catch(console.error);
        }

        onRooms(list);
      },
      (error) => {
        if (onError) onError(error);
        handleFirestoreError(error, OperationType.LIST, 'rooms');
      }
    );
    return unsub;
  },

  async findRoomByCode(codeOrId: string): Promise<{ success: boolean; room?: RoomSummary; error?: string }> {
    const raw = codeOrId.trim();
    if (!raw) return { success: false, error: 'Xona ID yoki nomini kiriting' };

    const candidates = Array.from(new Set([raw, raw.toUpperCase()])).filter((c) =>
      /^[a-zA-Z0-9_-]{2,64}$/.test(c)
    );

    for (const candidate of candidates) {
      try {
        const snap = await getDoc(doc(db, 'rooms', candidate));
        if (snap.exists()) {
          return {
            success: true,
            room: mapRoomDocToSummary(snap.data() as FirestoreRoomDoc, snap.id),
          };
        }
      } catch (err) {
        console.warn('Room code lookup failed:', err);
      }
    }

    return { success: false, error: `"${raw}" unikal ID bo'yicha xona topilmadi` };
  },

  subscribeGameRoom(
    roomId: string,
    userId: string,
    onState: (state: GameState) => void,
    onMissing: () => void
  ): () => void {
    let latestRoom: FirestoreRoomDoc | null = null;
    let latestPlayers: FirestorePlayerDoc[] = [];
    let latestMessages: ChatMessage[] = [];

    const emit = () => {
      if (!latestRoom) return;
      const now = Math.floor(Date.now() / 1000);
      const timeRemaining =
        latestRoom.phase_end_time > 0 ? Math.max(0, latestRoom.phase_end_time - now) : 0;

      const userPlayer = latestPlayers.find((p) => p.id === userId);
      const userRoleKey = userPlayer ? userPlayer.roleKey : null;
      const userTeam = userRoleKey && ROLES_DATA[userRoleKey] ? ROLES_DATA[userRoleKey].team : null;

      const isPoliceTeam = userRoleKey === 'KOMISSAR' || userRoleKey === 'SERJANT';

      const maskedPlayers: Player[] = latestPlayers.map((p) => {
        const pRole = ROLES_DATA[p.roleKey];
        const pIsPolice = p.roleKey === 'KOMISSAR' || p.roleKey === 'SERJANT';
        const showRole =
          p.isDead ||
          p.id === userId ||
          (userTeam === 'mafia' && pRole?.team === 'mafia') ||
          (isPoliceTeam && pIsPolice);

        const voteCount = Object.values(latestRoom!.votes || {}).filter((v) => v === p.id).length;

        return {
          id: p.id,
          name: p.name,
          numId: p.numId,
          isDead: p.isDead,
          isUser: p.isUser,
          role: showRole && pRole ? pRole : { name: '???', icon: '👤', team: 'unknown' },
          votes: voteCount,
        };
      });

      const visibleChat = latestMessages.filter((m) => {
        if (m.type === 'mafia-chat') {
          return userTeam === 'mafia';
        }
        return true;
      });

      let selectedTargetId: string | null = null;
      if (latestRoom.phase === 'day') {
        selectedTargetId = latestRoom.votes?.[userId] || null;
      } else if (latestRoom.phase === 'night' && userRoleKey) {
        const na = latestRoom.night_actions || {};
        if (userRoleKey === 'DON') selectedTargetId = na['DON_KILL'] || na['MAFIA_KILL'] || null;
        else if (userRoleKey === 'MAFIA') selectedTargetId = na['MAFIA_KILL'] || na['DON_KILL'] || null;
        else if (userRoleKey === 'DOKTOR') selectedTargetId = na['DOCTOR_HEAL'] || null;
        else if (userRoleKey === 'KOMISSAR') selectedTargetId = na['KOMISSAR_SHOOT'] || null;
        else if (userRoleKey === 'MANYK') selectedTargetId = na['MANYK_KILL'] || null;
        else if (userRoleKey === 'MADAM') selectedTargetId = na['MADAM_BLOCK'] || null;
        else if (userRoleKey === 'ADVOKAT') selectedTargetId = na['ADVOKAT_DEFEND'] || null;
      }

      onState({
        roomId: latestRoom.id,
        roomName: latestRoom.name,
        roomCode: latestRoom.roomCode || latestRoom.id,
        isFast: Boolean(latestRoom.is_fast),
        isDefault: Boolean(latestRoom.isDefault),
        isPrivate: Boolean(latestRoom.isPrivate),
        invitedUsers: Array.isArray(latestRoom.invitedUsers) ? latestRoom.invitedUsers : [],
        creatorId: latestRoom.creatorId || 'system',
        phase: latestRoom.phase,
        timeRemaining,
        lastEvent: latestRoom.last_event || '',
        players: maskedPlayers,
        chat: visibleChat,
        userRole: userRoleKey ? ROLES_DATA[userRoleKey] : null,
        selectedTargetId,
        mafiaAdvantage: computeMafiaAdvantage(latestPlayers, latestRoom.phase),
      });
    };

    const roomPath = `rooms/${roomId}`;
    const unsubRoom = onSnapshot(
      doc(db, 'rooms', roomId),
      (snap) => {
        if (!snap.exists()) {
          onMissing();
          return;
        }
        latestRoom = snap.data() as FirestoreRoomDoc;
        emit();
      },
      (err) => handleFirestoreError(err, OperationType.GET, roomPath)
    );

    const playersPath = `rooms/${roomId}/players`;
    const unsubPlayers = onSnapshot(
      query(collection(db, 'rooms', roomId, 'players'), where('joinedAt', '>=', 0), limit(50)),
      (snap) => {
        latestPlayers = snap.docs.map((d) => d.data() as FirestorePlayerDoc);
        latestPlayers.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
        emit();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, playersPath)
    );

    const messagesPath = `rooms/${roomId}/messages`;
    const unsubMessages = onSnapshot(
      query(
        collection(db, 'rooms', roomId, 'messages'),
        where('timestamp', '>=', 0),
        orderBy('timestamp', 'asc'),
        limit(60)
      ),
      (snap) => {
        latestMessages = snap.docs.map((d) => d.data() as ChatMessage);
        emit();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, messagesPath)
    );

    return () => {
      unsubRoom();
      unsubPlayers();
      unsubMessages();
    };
  },

  async createRoom(
    name: string,
    maxPlayers: number,
    type: string,
    creatorId: string,
    isPrivate = false,
    invitedNicks: string[] = []
  ): Promise<{ success: boolean; room?: RoomSummary }> {
    const clampedMax = Math.max(5, Math.min(50, Number(maxPlayers) || 10));
    const isFast = type === 'fast';
    const now = Math.floor(Date.now() / 1000);

    const normalizedInvited = Array.from(
      new Set(invitedNicks.map((n) => normalizeNicknameKey(n)).filter(Boolean))
    ).slice(0, 30);

    let allocatedId = generateUniqueCode();
    for (let attempt = 0; attempt < 6; attempt++) {
      const candidateId = generateUniqueCode();
      const roomRef = doc(db, 'rooms', candidateId);

      const roomDoc: FirestoreRoomDoc = {
        id: candidateId,
        name: (name.trim() || 'Maxsus Mafiya Xonasi').slice(0, 50),
        type: isFast ? 'fast' : 'public',
        badge: isFast ? '⚡ TEZKOR' : isPrivate ? '🔒 MAXFIY' : 'OMMAVIY',
        max_players: clampedMax,
        players_count: 0,
        is_fast: isFast,
        isDefault: false,
        isPrivate: Boolean(isPrivate),
        roomCode: candidateId,
        invitedUsers: normalizedInvited,
        creatorId,
        phase: 'lobby',
        phase_end_time: 0,
        duration_sec: isFast ? 20 : 30,
        last_event: '',
        night_actions: {},
        votes: {},
        komissar_checked: {},
        bot_last_tick: 0,
        createdAt: now,
        updatedAt: now,
      };

      try {
        const created = await runTransaction(db, async (tx) => {
          const existing = await tx.get(roomRef);
          if (existing.exists()) return false;
          tx.set(roomRef, roomDoc);
          return true;
        });

        if (created) {
          allocatedId = candidateId;
          return {
            success: true,
            room: mapRoomDocToSummary(roomDoc, allocatedId),
          };
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `rooms/${candidateId}`);
      }
    }

    return { success: false };
  },

  async inviteUserToRoom(
    roomId: string,
    nicknameInput: string
  ): Promise<{ success: boolean; invitedNick?: string; error?: string }> {
    const cleanInput = nicknameInput.trim();
    const key = normalizeNicknameKey(cleanInput);
    if (!key) {
      return { success: false, error: "To'g'ri unikal nickname kiriting." };
    }

    try {
      const nickSnap = await getDoc(doc(db, 'nicknames', key));
      if (!nickSnap.exists()) {
        return {
          success: false,
          error: `"${cleanInput}" nomli foydalanuvchi topilmadi. Do'stingiz saytga kirib o'z taxallusini olgan bo'lishi kerak.`,
        };
      }

      const nickData = nickSnap.data() as NicknameClaimDoc;
      const roomRef = doc(db, 'rooms', roomId);
      const roomSnap = await getDoc(roomRef);
      if (!roomSnap.exists()) {
        return { success: false, error: 'Xona topilmadi.' };
      }

      const roomData = roomSnap.data() as FirestoreRoomDoc;
      const currentInvited = Array.isArray(roomData.invitedUsers) ? roomData.invitedUsers : [];
      if (currentInvited.includes(key)) {
        return { success: false, error: `${nickData.nick} allaqachon taklif qilingan.` };
      }
      if (currentInvited.length >= 30) {
        return { success: false, error: "Maksimal 30 ta o'yinchi taklif qilish mumkin." };
      }

      await updateDoc(roomRef, {
        invitedUsers: arrayUnion(key),
        updatedAt: Math.floor(Date.now() / 1000),
      });

      const msgId = makeMsgId();
      await setDoc(doc(db, 'rooms', roomId, 'messages', msgId), {
        id: msgId,
        sender: 'Tizim',
        text: `📩 ${nickData.nick} xonaga taklif qilindi!`,
        type: 'system',
        timestamp: Date.now() / 1000,
      });

      return { success: true, invitedNick: nickData.nick };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}`);
    }
  },

  async joinRoom(roomId: string, userId: string, userName: string): Promise<{ success: boolean; error?: string }> {
    const roomRef = doc(db, 'rooms', roomId);
    const playerRef = doc(db, 'rooms', roomId, 'players', userId);
    const cleanName = (userName.trim() || 'Foydalanuvchi').slice(0, 32);

    try {
      const result = await runTransaction(db, async (tx) => {
        const roomSnap = await tx.get(roomRef);
        if (!roomSnap.exists()) {
          return { success: false, error: 'Xona topilmadi' };
        }
        const room = roomSnap.data() as FirestoreRoomDoc;
        const playerSnap = await tx.get(playerRef);

        if (!playerSnap.exists()) {
          if (room.players_count >= room.max_players) {
            return { success: false, error: "Xonada bo'sh joy qolmagan" };
          }
          const numId = `#${Math.floor(1000 + Math.random() * 9000)}`;
          const allKeys = Object.keys(ROLES_DATA);
          const assignedRole = allKeys[Math.floor(Math.random() * allKeys.length)];

          const newPlayer: FirestorePlayerDoc = {
            id: userId,
            name: cleanName,
            numId,
            roleKey: assignedRole,
            isDead: false,
            isUser: true,
            joinedAt: Date.now(),
          };

          tx.set(playerRef, newPlayer);
          tx.update(roomRef, {
            players_count: (room.players_count || 0) + 1,
            updatedAt: Math.floor(Date.now() / 1000),
          });

          const msgId = makeMsgId();
          const msgRef = doc(db, 'rooms', roomId, 'messages', msgId);
          tx.set(msgRef, {
            id: msgId,
            sender: 'Tizim',
            text: `👋 ${cleanName} (${numId}) xonaga qo'shildi.`,
            type: 'system',
            timestamp: Date.now() / 1000,
          });
        } else {
          const existing = playerSnap.data() as FirestorePlayerDoc;
          if (existing.name !== cleanName) {
            tx.update(playerRef, { name: cleanName });
          }
        }
        return { success: true };
      });
      return result;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `rooms/${roomId}/players/${userId}`);
    }
  },

  async addBots(roomId: string, count = 5): Promise<void> {
    const roomRef = doc(db, 'rooms', roomId);
    try {
      const roomSnap = await getDoc(roomRef);
      if (!roomSnap.exists()) return;
      const room = roomSnap.data() as FirestoreRoomDoc;

      const playersSnap = await getDocs(
        query(collection(db, 'rooms', roomId, 'players'), where('joinedAt', '>=', 0), limit(50))
      );
      const existingPlayers = playersSnap.docs.map((d) => d.data() as FirestorePlayerDoc);
      const existingNames = new Set(existingPlayers.map((p) => p.name));

      const availableNames = BOT_NAMES.filter((n) => !existingNames.has(n));
      const toAdd = Math.min(count, Math.max(0, room.max_players - existingPlayers.length), availableNames.length);
      if (toAdd <= 0) return;

      const batch = writeBatch(db);
      const allKeys = Object.keys(ROLES_DATA);

      for (let i = 0; i < toAdd; i++) {
        const botId = `bot_${Date.now().toString(36)}_${i}_${Math.random().toString(36).substring(2, 5)}`;
        const botRef = doc(db, 'rooms', roomId, 'players', botId);
        batch.set(botRef, {
          id: botId,
          name: availableNames[i],
          numId: `#${Math.floor(1000 + Math.random() * 9000)}`,
          roleKey: allKeys[Math.floor(Math.random() * allKeys.length)],
          isDead: false,
          isUser: false,
          joinedAt: Date.now() + i,
        });
      }

      batch.update(roomRef, {
        players_count: existingPlayers.length + toAdd,
        updatedAt: Math.floor(Date.now() / 1000),
      });

      const msgId = makeMsgId();
      batch.set(doc(db, 'rooms', roomId, 'messages', msgId), {
        id: msgId,
        sender: 'Tizim',
        text: `🤖 Xonaga ${toAdd} ta aqlli bot qo'shildi.`,
        type: 'system',
        timestamp: Date.now() / 1000,
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `rooms/${roomId}/players`);
    }
  },

  async startGame(roomId: string): Promise<void> {
    const roomRef = doc(db, 'rooms', roomId);
    try {
      const roomSnap = await getDoc(roomRef);
      if (!roomSnap.exists()) return;
      const room = roomSnap.data() as FirestoreRoomDoc;

      const playersSnap = await getDocs(
        query(collection(db, 'rooms', roomId, 'players'), where('joinedAt', '>=', 0), limit(50))
      );
      const players = playersSnap.docs.map((d) => d.data() as FirestorePlayerDoc);
      if (players.length < 1) return;

      const N = players.length;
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
        while (rolesToAssign.length < N) rolesToAssign.push('CITIZEN');
      }

      for (let i = rolesToAssign.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rolesToAssign[i], rolesToAssign[j]] = [rolesToAssign[j], rolesToAssign[i]];
      }

      const batch = writeBatch(db);
      players.forEach((p, idx) => {
        batch.update(doc(db, 'rooms', roomId, 'players', p.id), {
          roleKey: rolesToAssign[idx % rolesToAssign.length],
          isDead: false,
        });
      });

      const now = Math.floor(Date.now() / 1000);
      // Fast Night: 20s, Standard Night: 30s
      const duration = room.is_fast ? 20 : 30;
      batch.update(roomRef, {
        phase: 'night',
        phase_end_time: now + duration,
        duration_sec: duration,
        last_event: "O'yin boshlandi! Tun tushdi.",
        night_actions: {},
        votes: {},
        komissar_checked: {},
        bot_last_tick: now,
        players_count: players.length,
        updatedAt: now,
      });

      const m1 = makeMsgId() + '_a';
      const m2 = makeMsgId() + '_b';
      batch.set(doc(db, 'rooms', roomId, 'messages', m1), {
        id: m1,
        sender: 'Tizim',
        text: `🎮 O'yin boshlandi! Xonadagi o'yinchilar: ${players.length} kishi.`,
        type: 'system',
        timestamp: Date.now() / 1000,
      });
      batch.set(doc(db, 'rooms', roomId, 'messages', m2), {
        id: m2,
        sender: 'Tizim',
        text: `🌙 Shaharga tun tushdi (${duration} soniya). Maxsus rollar tungi harakatini bajarsin.`,
        type: 'night-action',
        timestamp: Date.now() / 1000 + 0.01,
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `rooms/${roomId}`);
    }
  },

  async restartGame(roomId: string): Promise<void> {
    const roomRef = doc(db, 'rooms', roomId);
    try {
      const playersSnap = await getDocs(
        query(collection(db, 'rooms', roomId, 'players'), where('joinedAt', '>=', 0), limit(50))
      );
      const batch = writeBatch(db);

      playersSnap.docs.forEach((d) => {
        batch.update(d.ref, { isDead: false });
      });

      const now = Math.floor(Date.now() / 1000);
      batch.update(roomRef, {
        phase: 'lobby',
        phase_end_time: 0,
        votes: {},
        night_actions: {},
        komissar_checked: {},
        last_event: "O'yin qayta boshlandi!",
        players_count: playersSnap.size,
        updatedAt: now,
      });

      const msgId = makeMsgId();
      batch.set(doc(db, 'rooms', roomId, 'messages', msgId), {
        id: msgId,
        sender: 'Tizim',
        text: "🔄 O'yin qayta boshlandi. Yangi raundni boshlashingiz mumkin!",
        type: 'system',
        timestamp: Date.now() / 1000,
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `rooms/${roomId}`);
    }
  },

  async sendAction(
    roomId: string,
    userId: string,
    targetId: string,
    actionType: string
  ): Promise<string | undefined> {
    const roomRef = doc(db, 'rooms', roomId);
    const playersSnap = await getDocs(
      query(collection(db, 'rooms', roomId, 'players'), where('joinedAt', '>=', 0), limit(50))
    );
    const players = playersSnap.docs.map((d) => d.data() as FirestorePlayerDoc);

    const user = players.find((p) => p.id === userId);
    const target = players.find((p) => p.id === targetId);

    if (!user || user.isDead) {
      return "❌ O'lgan o'yinchi harakat bajara olmaydi.";
    }
    if (!target || target.isDead) {
      return "❌ Halok bo'lgan o'yinchiga harakat qilib bo'lmaydi.";
    }

    const userTeam = ROLES_DATA[user.roleKey]?.team;
    const targetTeam = ROLES_DATA[target.roleKey]?.team;

    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) return undefined;
    const room = roomSnap.data() as FirestoreRoomDoc;

    if (room.phase === 'day' && actionType === 'vote') {
      await updateDoc(roomRef, {
        [`votes.${userId}`]: targetId,
        updatedAt: Math.floor(Date.now() / 1000),
      });
      return `🗳️ Siz ${target.name} (${target.numId}) ga ovoz berdingiz.`;
    }

    if (room.phase === 'night') {
      if (actionType === 'mafia_kill' || actionType === 'don_kill') {
        if (userTeam !== 'mafia') {
          return "❌ Faqat Mafiya a'zolari tunda hujum qila oladi.";
        }
        if (targetTeam === 'mafia') {
          return "❌ Mafiya tunda o'z sheriklarini o'ldira olmaydi! (Faqat kunduzi ovoz berish mumkin)";
        }
        const actionKey = user.roleKey === 'DON' ? 'DON_KILL' : 'MAFIA_KILL';
        await updateDoc(roomRef, {
          [`night_actions.${actionKey}`]: targetId,
          [`night_actions.MAFIA_KILLER_ID`]: userId,
          updatedAt: Math.floor(Date.now() / 1000),
        });
        return `🎯 Mafiya tungi nishoni belgilandi: ${target.name}`;
      }

      if (actionType === 'komissar_shoot') {
        if (user.roleKey !== 'KOMISSAR') return '❌ Faqat Komissar ota oladi.';
        if (target.roleKey === 'SERJANT') {
          return '❌ Komissar tunda Serjantni ota olmaydi!';
        }
        await updateDoc(roomRef, {
          'night_actions.KOMISSAR_SHOOT': targetId,
          'night_actions.KOMISSAR_USER_ID': userId,
          updatedAt: Math.floor(Date.now() / 1000),
        });
        return `🔫 Siz ${target.name} ga qarata o't ochishni belgiladingiz.`;
      }

      if (actionType === 'komissar_check') {
        if (user.roleKey !== 'KOMISSAR') return '❌ Faqat Komissar tekshira oladi.';
        const defended = room.night_actions?.['ADVOKAT_DEFEND'] === targetId;
        const isMafia = targetTeam === 'mafia' && !defended;
        const resText = isMafia ? '🔴 MAFIYA!' : '🟢 Tinch aholi';

        await updateDoc(roomRef, {
          [`komissar_checked.${targetId}`]: isMafia ? 'mafia' : 'clean',
          updatedAt: Math.floor(Date.now() / 1000),
        });

        const msgId = makeMsgId();
        await setDoc(doc(db, 'rooms', roomId, 'messages', msgId), {
          id: msgId,
          sender: 'Komissar',
          text: `🔍 Tekshiruv natijasi (${target.name}): ${resText}`,
          type: 'night-action',
          timestamp: Date.now() / 1000,
        });
        return `🔍 Tekshiruv: ${target.name} — ${resText}`;
      }

      if (actionType === 'doctor_heal') {
        if (user.roleKey !== 'DOKTOR') return '❌ Faqat Doktor davolay oladi.';
        await updateDoc(roomRef, {
          'night_actions.DOCTOR_HEAL': targetId,
          'night_actions.DOCTOR_USER_ID': userId,
          updatedAt: Math.floor(Date.now() / 1000),
        });
        return `🩺 Siz ${target.name} ni davolashga belgiladingiz.`;
      }

      if (actionType === 'manyak_kill') {
        if (user.roleKey !== 'MANYK') return '❌ Faqat Manyak pichoqlay oladi.';
        await updateDoc(roomRef, {
          'night_actions.MANYK_KILL': targetId,
          'night_actions.MANYK_USER_ID': userId,
          updatedAt: Math.floor(Date.now() / 1000),
        });
        return `🔪 Manyak qurboni belgilandi: ${target.name}`;
      }

      if (actionType === 'madam_block') {
        if (user.roleKey !== 'MADAM') return '❌ Faqat Madam bloklay oladi.';
        await updateDoc(roomRef, {
          'night_actions.MADAM_BLOCK': targetId,
          updatedAt: Math.floor(Date.now() / 1000),
        });
        return `💃 Siz ${target.name} ning tungi harakatini blokladingiz.`;
      }

      if (actionType === 'advokat_defend') {
        if (user.roleKey !== 'ADVOKAT') return '❌ Faqat Advokat himoya qila oladi.';
        await updateDoc(roomRef, {
          'night_actions.ADVOKAT_DEFEND': targetId,
          updatedAt: Math.floor(Date.now() / 1000),
        });
        return `💼 Siz ${target.name} ga tungi alibi tayyorladingiz.`;
      }

      if (actionType === 'shtirlitz_spy') {
        const mafiaTargetId = room.night_actions?.['DON_KILL'] || room.night_actions?.['MAFIA_KILL'];
        const mafiaTarget = players.find((p) => p.id === mafiaTargetId);
        return mafiaTarget
          ? `🕵️ Razvedka: Mafiya bugun ${mafiaTarget.name} ni nishonga olgan!`
          : `🕵️ Razvedka: Mafiya hozircha nishon tanlamagan.`;
      }

      if (actionType === 'shaman_sense') {
        const dangerous = targetTeam === 'mafia' || targetTeam === 'neutral';
        return dangerous
          ? `🧙‍♂️ Ruhlar ogohlantirmoqda: ${target.name} shubhali aura tarqatmoqda!`
          : `🧙‍♂️ Ruhlar tinch: ${target.name} yovuz niyatda emasga o'xshaydi.`;
      }
    }

    return undefined;
  },

  async sendMessage(
    roomId: string,
    userId: string,
    text: string,
    channel: 'public' | 'mafia' = 'public'
  ): Promise<void> {
    const cleanText = text.trim().slice(0, 400);
    if (!cleanText) return;

    const playerSnap = await getDoc(doc(db, 'rooms', roomId, 'players', userId));
    const player = playerSnap.exists() ? (playerSnap.data() as FirestorePlayerDoc) : null;
    if (player?.isDead) return;

    const senderName = player ? player.name : 'Foydalanuvchi';
    const userTeam = player ? ROLES_DATA[player.roleKey]?.team : null;
    const msgType: ChatMessage['type'] =
      channel === 'mafia' && userTeam === 'mafia' ? 'mafia-chat' : 'user';

    const msgId = makeMsgId();
    try {
      await setDoc(doc(db, 'rooms', roomId, 'messages', msgId), {
        id: msgId,
        sender: senderName,
        senderId: userId,
        text: cleanText,
        type: msgType,
        timestamp: Date.now() / 1000,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `rooms/${roomId}/messages/${msgId}`);
    }
  },

  async leaveRoom(roomId: string, userId: string): Promise<void> {
    const roomRef = doc(db, 'rooms', roomId);
    const playerRef = doc(db, 'rooms', roomId, 'players', userId);
    try {
      const playersSnap = await getDocs(
        query(collection(db, 'rooms', roomId, 'players'), where('joinedAt', '>=', 0), limit(50))
      );
      const remainingHumans = playersSnap.docs
        .map((d) => d.data() as FirestorePlayerDoc)
        .filter((p) => p.id !== userId && p.isUser);

      const batch = writeBatch(db);
      batch.delete(playerRef);

      if (remainingHumans.length === 0) {
        playersSnap.docs.forEach((d) => {
          if (d.id !== userId) batch.delete(d.ref);
        });
        batch.update(roomRef, {
          phase: 'lobby',
          phase_end_time: 0,
          votes: {},
          night_actions: {},
          komissar_checked: {},
          last_event: '',
          players_count: 0,
          updatedAt: Math.floor(Date.now() / 1000),
        });
      } else {
        batch.update(roomRef, {
          players_count: Math.max(0, playersSnap.size - 1),
          updatedAt: Math.floor(Date.now() / 1000),
        });
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `rooms/${roomId}/players/${userId}`);
    }
  },

  async deleteRoom(roomId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    const roomRef = doc(db, 'rooms', roomId);
    try {
      const snap = await getDoc(roomRef);
      if (!snap.exists()) return { success: false, error: 'Xona topilmadi' };
      const room = snap.data() as FirestoreRoomDoc;

      if (room.isDefault) {
        return { success: false, error: "Default xonalarni o'chirib bo'lmaydi!" };
      }
      if (room.creatorId !== userId) {
        return { success: false, error: "Faqat o'zingiz yaratgan xonani o'chira olasiz!" };
      }

      const playersSnap = await getDocs(
        query(collection(db, 'rooms', roomId, 'players'), where('joinedAt', '>=', 0), limit(50))
      );
      const msgsSnap = await getDocs(
        query(collection(db, 'rooms', roomId, 'messages'), where('timestamp', '>=', 0), limit(100))
      );

      const batch = writeBatch(db);
      playersSnap.docs.forEach((d) => batch.delete(d.ref));
      msgsSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();

      await deleteDoc(roomRef);
      return { success: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `rooms/${roomId}`);
    }
  },

  async tickRoom(roomId: string, forceAdvance = false): Promise<void> {
    const roomRef = doc(db, 'rooms', roomId);
    const now = Math.floor(Date.now() / 1000);

    try {
      const playersSnap = await getDocs(
        query(collection(db, 'rooms', roomId, 'players'), where('joinedAt', '>=', 0), limit(50))
      );
      const players = playersSnap.docs.map((d) => d.data() as FirestorePlayerDoc);
      const alivePlayers = players.filter((p) => !p.isDead);
      const aliveBots = alivePlayers.filter((p) => !p.isUser);

      const pendingBotMessages: ChatMessage[] = [];

      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) return;
        const room = snap.data() as FirestoreRoomDoc;
        if (room.phase === 'lobby') return;

        const lastTick = room.bot_last_tick || 0;
        const shouldRunBots =
          aliveBots.length > 0 && (forceAdvance || now - lastTick >= 3 || now >= room.phase_end_time);

        if (!shouldRunBots) return;

        const nextActions = { ...(room.night_actions || {}) };
        const nextVotes = { ...(room.votes || {}) };
        const nextChecked = { ...(room.komissar_checked || {}) };

        if (room.phase === 'night') {
          const mafiaBots = aliveBots.filter((b) => ROLES_DATA[b.roleKey]?.team === 'mafia');
          if (mafiaBots.length > 0 && !nextActions['DON_KILL'] && !nextActions['MAFIA_KILL']) {
            const validTargets = alivePlayers.filter((p) => ROLES_DATA[p.roleKey]?.team !== 'mafia');
            if (validTargets.length > 0) {
              const chosen = validTargets[Math.floor(Math.random() * validTargets.length)];
              const hasDon = mafiaBots.some((b) => b.roleKey === 'DON');
              nextActions[hasDon ? 'DON_KILL' : 'MAFIA_KILL'] = chosen.id;
              nextActions['MAFIA_KILLER_ID'] = mafiaBots[0].id;
            }
          }

          const advokatBot = aliveBots.find((b) => b.roleKey === 'ADVOKAT');
          if (advokatBot && !nextActions['ADVOKAT_DEFEND']) {
            const mafiaAllies = alivePlayers.filter((p) => ROLES_DATA[p.roleKey]?.team === 'mafia');
            if (mafiaAllies.length > 0) {
              nextActions['ADVOKAT_DEFEND'] = mafiaAllies[Math.floor(Math.random() * mafiaAllies.length)].id;
            }
          }

          const komissarBot = aliveBots.find((b) => b.roleKey === 'KOMISSAR');
          if (komissarBot && !nextActions['KOMISSAR_SHOOT']) {
            const confirmedMafiaId = Object.entries(nextChecked).find(
              ([pid, status]) => status === 'mafia' && alivePlayers.some((ap) => ap.id === pid && ap.roleKey !== 'SERJANT')
            )?.[0];

            if (confirmedMafiaId) {
              nextActions['KOMISSAR_SHOOT'] = confirmedMafiaId;
              nextActions['KOMISSAR_USER_ID'] = komissarBot.id;
            } else {
              const unchecked = alivePlayers.filter(
                (p) => p.id !== komissarBot.id && p.roleKey !== 'SERJANT' && !nextChecked[p.id]
              );
              if (unchecked.length > 0) {
                const suspect = unchecked[Math.floor(Math.random() * unchecked.length)];
                const defended = nextActions['ADVOKAT_DEFEND'] === suspect.id;
                const isMafia = ROLES_DATA[suspect.roleKey]?.team === 'mafia' && !defended;
                nextChecked[suspect.id] = isMafia ? 'mafia' : 'clean';
              }
            }
          }

          const doctorBot = aliveBots.find((b) => b.roleKey === 'DOKTOR');
          if (doctorBot && !nextActions['DOCTOR_HEAL'] && Math.random() < 0.75) {
            const healTarget = alivePlayers[Math.floor(Math.random() * alivePlayers.length)];
            nextActions['DOCTOR_HEAL'] = healTarget.id;
            nextActions['DOCTOR_USER_ID'] = doctorBot.id;
          }

          const manyakBot = aliveBots.find((b) => b.roleKey === 'MANYK');
          if (manyakBot && !nextActions['MANYK_KILL']) {
            const targets = alivePlayers.filter((p) => p.id !== manyakBot.id);
            if (targets.length > 0) {
              nextActions['MANYK_KILL'] = targets[Math.floor(Math.random() * targets.length)].id;
              nextActions['MANYK_USER_ID'] = manyakBot.id;
            }
          }
        } else if (room.phase === 'day') {
          const unvotedBots = aliveBots.filter((b) => !nextVotes[b.id]);
          const botsToAct = forceAdvance ? unvotedBots : unvotedBots.slice(0, 1);

          for (const bot of botsToAct) {
            const knownMafia =
              bot.roleKey === 'KOMISSAR'
                ? alivePlayers.find((p) => nextChecked[p.id] === 'mafia')
                : undefined;

            let target: FirestorePlayerDoc | undefined = knownMafia;
            if (!target) {
              const botIsMafia = ROLES_DATA[bot.roleKey]?.team === 'mafia';
              const candidates = alivePlayers.filter((p) => {
                if (p.id === bot.id) return false;
                if (botIsMafia && ROLES_DATA[p.roleKey]?.team === 'mafia') return false;
                return true;
              });
              const alreadyVotedIds = Object.values(nextVotes).filter((vid) =>
                candidates.some((c) => c.id === vid)
              );
              if (alreadyVotedIds.length > 0 && Math.random() < 0.6) {
                const chosenId = alreadyVotedIds[Math.floor(Math.random() * alreadyVotedIds.length)];
                target = candidates.find((c) => c.id === chosenId);
              } else if (candidates.length > 0) {
                target = candidates[Math.floor(Math.random() * candidates.length)];
              }
            }

            if (target) {
              nextVotes[bot.id] = target.id;
              if (!forceAdvance && Math.random() < 0.65) {
                let text = '';
                if (knownMafia && target.id === knownMafia.id) {
                  text = `🔍 Diqqat! Men tekshirdim: ${target.name} MAFIYA ekan! Hammamiz unga ovoz beraylik!`;
                } else if (Math.random() < 0.6) {
                  text = BOT_DAY_PHRASES_SUSPECT[
                    Math.floor(Math.random() * BOT_DAY_PHRASES_SUSPECT.length)
                  ].replace('{name}', target.name);
                } else {
                  text = BOT_DAY_PHRASES_GENERAL[
                    Math.floor(Math.random() * BOT_DAY_PHRASES_GENERAL.length)
                  ];
                }
                pendingBotMessages.push({
                  id: makeMsgId() + '_' + bot.id.slice(-3),
                  sender: bot.name,
                  senderId: bot.id,
                  text,
                  type: 'user',
                  timestamp: Date.now() / 1000,
                });
              }
            }
          }
        }

        tx.update(roomRef, {
          night_actions: nextActions,
          votes: nextVotes,
          komissar_checked: nextChecked,
          bot_last_tick: now,
        });
      });

      for (const m of pendingBotMessages) {
        await setDoc(doc(db, 'rooms', roomId, 'messages', m.id), m);
      }

      const outcomePlayers = new Map<string, boolean>();
      const promotedPlayers = new Map<string, string>();
      const postMessages: ChatMessage[] = [];

      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) return;
        const room = snap.data() as FirestoreRoomDoc;
        if (room.phase === 'lobby') return;
        if (!forceAdvance && now < room.phase_end_time) return;

        if (room.phase === 'night') {
          const actions = room.night_actions || {};
          const mafiaTarget = actions['DON_KILL'] || actions['MAFIA_KILL'];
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
          if (komissarShoot && komissarShoot !== doctorHeal) {
            const kTarget = players.find((p) => p.id === komissarShoot);
            if (kTarget && kTarget.roleKey !== 'SERJANT') {
              killedIds.add(komissarShoot);
            }
          }

          for (const kid of Array.from(killedIds)) {
            const victim = players.find((p) => p.id === kid);
            if (victim?.roleKey === 'TERORIST') {
              if (komissarShoot === kid && actions['KOMISSAR_USER_ID']) {
                killedIds.add(actions['KOMISSAR_USER_ID']);
              } else if (manyakTarget === kid && actions['MANYK_USER_ID']) {
                killedIds.add(actions['MANYK_USER_ID']);
              }
            }
          }

          const killedNames: string[] = [];
          const updatedPlayers = players.map((p) => {
            if (killedIds.has(p.id) && !p.isDead) {
              outcomePlayers.set(p.id, true);
              killedNames.push(`${p.name} (${p.numId})`);
              return { ...p, isDead: true };
            }
            return p;
          });

          const komissarDied = updatedPlayers.some((p) => p.roleKey === 'KOMISSAR' && killedIds.has(p.id));
          if (komissarDied) {
            const aliveSerjant = updatedPlayers.find((p) => p.roleKey === 'SERJANT' && !p.isDead);
            if (aliveSerjant) {
              aliveSerjant.roleKey = 'KOMISSAR';
              promotedPlayers.set(aliveSerjant.id, 'KOMISSAR');
              postMessages.push({
                id: makeMsgId() + '_promo',
                sender: 'Tizim',
                text: `👮‍♂️ Komissar halok bo'lgani sababli Serjant (${aliveSerjant.name}) yangi Komissar etib tayinlandi!`,
                type: 'system',
                timestamp: Date.now() / 1000 + 0.02,
              });
            }
          }

          // Restored timers: Fast Day = 25s, Standard Day = 45s
          const dayDuration = room.is_fast ? 25 : 45;
          let nextPhase: 'lobby' | 'day' = 'day';
          let nextEnd = now + dayDuration;
          let lastEvent = '';

          if (killedNames.length > 0) {
            lastEvent = `${killedNames.join(', ')} o'ldirildi!`;
            postMessages.unshift({
              id: makeMsgId() + '_sun',
              sender: 'Tizim',
              text: `☀️ Quyosh chiqdi (${dayDuration} soniya). Tunda halok bo'ldi: ${killedNames.join(', ')}`,
              type: 'system',
              timestamp: Date.now() / 1000,
            });
          } else {
            lastEvent = 'Tunda tinchlik saqlandi!';
            postMessages.unshift({
              id: makeMsgId() + '_sun',
              sender: 'Tizim',
              text: `☀️ Quyosh chiqdi (${dayDuration} soniya). Tunda hech kim zarar ko'rmadi!`,
              type: 'system',
              timestamp: Date.now() / 1000,
            });
          }

          const victory = evaluateVictory(updatedPlayers, 'day');
          if (victory.ended) {
            nextPhase = 'lobby';
            nextEnd = 0;
            lastEvent = victory.lastEvent || lastEvent;
            postMessages.push({
              id: makeMsgId() + '_win',
              sender: 'Tizim',
              text: victory.systemText || '',
              type: 'system',
              timestamp: Date.now() / 1000 + 0.05,
            });
          }

          tx.update(roomRef, {
            phase: nextPhase,
            phase_end_time: nextEnd,
            last_event: lastEvent,
            night_actions: {},
            votes: {},
            updatedAt: now,
          });
        } else if (room.phase === 'day') {
          const voteCounts: Record<string, number> = {};
          for (const targetId of Object.values(room.votes || {})) {
            voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
          }

          let maxV = 0;
          let topIds: string[] = [];
          for (const [pid, count] of Object.entries(voteCounts)) {
            if (count > maxV) {
              maxV = count;
              topIds = [pid];
            } else if (count === maxV && count > 0) {
              topIds.push(pid);
            }
          }

          const executed =
            topIds.length === 1 && maxV >= 1
              ? players.find((p) => p.id === topIds[0] && !p.isDead) || null
              : null;

          // Restored timers: Fast Night = 20s, Standard Night = 30s
          const nightDuration = room.is_fast ? 20 : 30;
          let nextPhase: 'lobby' | 'night' = 'night';
          let nextEnd = now + nightDuration;
          let lastEvent = '';
          let updatedPlayers = players;

          if (executed) {
            outcomePlayers.set(executed.id, true);
            updatedPlayers = players.map((p) => (p.id === executed.id ? { ...p, isDead: true } : p));
            const roleObj = ROLES_DATA[executed.roleKey];

            if (executed.roleKey === 'JOKER') {
              nextPhase = 'lobby';
              nextEnd = 0;
              lastEvent = `${executed.name} (Joker) g'olib!`;
              postMessages.push({
                id: makeMsgId() + '_joker',
                sender: 'Tizim',
                text: `🃏 ${executed.name} (${executed.numId}) JOKER edi! U kunlik ovoz berishda o'zini qatl ettirdi va G'OLIB BO'LDI!`,
                type: 'system',
                timestamp: Date.now() / 1000,
              });
            } else {
              lastEvent = `${executed.name} qatl qilindi!`;
              postMessages.push({
                id: makeMsgId() + '_exec',
                sender: 'Tizim',
                text: `🏛️ Ko'pchilik ovozi bilan ${executed.name} (${executed.numId}) qatl qilindi! Roli: ${
                  roleObj ? roleObj.name : "Noma'lum"
                }`,
                type: 'system',
                timestamp: Date.now() / 1000,
              });

              if (executed.roleKey === 'KOMISSAR') {
                const aliveSerjant = updatedPlayers.find((p) => p.roleKey === 'SERJANT' && !p.isDead);
                if (aliveSerjant) {
                  aliveSerjant.roleKey = 'KOMISSAR';
                  promotedPlayers.set(aliveSerjant.id, 'KOMISSAR');
                  postMessages.push({
                    id: makeMsgId() + '_promo',
                    sender: 'Tizim',
                    text: `👮‍♂️ Komissar qatl qilingani sababli Serjant (${aliveSerjant.name}) yangi Komissar bo'ldi!`,
                    type: 'system',
                    timestamp: Date.now() / 1000 + 0.02,
                  });
                }
              }

              const victory = evaluateVictory(updatedPlayers, 'night');
              if (victory.ended) {
                nextPhase = 'lobby';
                nextEnd = 0;
                lastEvent = victory.lastEvent || lastEvent;
                postMessages.push({
                  id: makeMsgId() + '_win',
                  sender: 'Tizim',
                  text: victory.systemText || '',
                  type: 'system',
                  timestamp: Date.now() / 1000 + 0.05,
                });
              } else {
                postMessages.push({
                  id: makeMsgId() + '_night',
                  sender: 'Tizim',
                  text: `🌙 Shaharga qayta tun tushdi (${nightDuration} soniya). Maxsus rollar tungi tanlovni amalga oshirsin.`,
                  type: 'night-action',
                  timestamp: Date.now() / 1000 + 0.05,
                });
              }
            }
          } else {
            lastEvent = 'Hech kim qatl qilinmadi';
            postMessages.push({
              id: makeMsgId() + '_tie',
              sender: 'Tizim',
              text: '🏛️ Ovoz berilmagani yoki teng kelgani sababli hech kim qatl qilinmadi.',
              type: 'system',
              timestamp: Date.now() / 1000,
            });
            postMessages.push({
              id: makeMsgId() + '_night',
              sender: 'Tizim',
              text: `🌙 Shaharga qayta tun tushdi (${nightDuration} soniya). Maxsus rollar tungi tanlovni amalga oshirsin.`,
              type: 'night-action',
              timestamp: Date.now() / 1000 + 0.05,
            });
          }

          tx.update(roomRef, {
            phase: nextPhase,
            phase_end_time: nextEnd,
            last_event: lastEvent,
            votes: {},
            night_actions: {},
            updatedAt: now,
          });
        }
      });

      if (outcomePlayers.size > 0 || promotedPlayers.size > 0 || postMessages.length > 0) {
        const batch = writeBatch(db);
        outcomePlayers.forEach((dead, pid) => {
          batch.update(doc(db, 'rooms', roomId, 'players', pid), { isDead: dead });
        });
        promotedPlayers.forEach((newRole, pid) => {
          batch.update(doc(db, 'rooms', roomId, 'players', pid), { roleKey: newRole });
        });
        postMessages.forEach((m) => {
          batch.set(doc(db, 'rooms', roomId, 'messages', m.id), m);
        });
        await batch.commit();
      }
    } catch (error) {
      console.warn('Room tick skipped:', error);
    }
  },
};
