import React, { useState } from 'react';
import { RoomSummary } from '../types';
import {
  Users,
  Zap,
  Shield,
  Plus,
  ArrowRight,
  RefreshCw,
  Crown,
  Globe,
  Trash2,
  Check,
  X,
  Lock,
  Search,
  KeyRound,
  Copy,
} from 'lucide-react';

interface LobbyViewProps {
  rooms: RoomSummary[];
  userId: string;
  userNickKey: string;
  onJoinRoom: (roomId: string) => void;
  onFindRoomByCode: (code: string) => Promise<{ success: boolean; room?: RoomSummary; error?: string }>;
  onOpenCreateModal: () => void;
  onDeleteRoom: (roomId: string) => void;
  onRefresh: () => void;
  isLoading: boolean;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  rooms,
  userId,
  userNickKey,
  onJoinRoom,
  onFindRoomByCode,
  onOpenCreateModal,
  onDeleteRoom,
  onRefresh,
  isLoading,
}) => {
  const [filter, setFilter] = useState<'all' | 'fast' | 'standard'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [foundPrivateRoom, setFoundPrivateRoom] = useState<RoomSummary | null>(null);
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null);
  const [isSearchingCode, setIsSearchingCode] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedRoomId, setCopiedRoomId] = useState<string | null>(null);

  // Visible rooms: all public rooms + private rooms created by user or invited to + explicitly looked-up room
  const baseVisibleRooms = rooms.filter((r) => {
    if (!r.isPrivate) return true;
    if (r.creatorId === userId) return true;
    if (userNickKey && r.invitedUsers.includes(userNickKey)) return true;
    return false;
  });

  const combinedRooms =
    foundPrivateRoom && !baseVisibleRooms.some((r) => r.id === foundPrivateRoom.id)
      ? [foundPrivateRoom, ...baseVisibleRooms]
      : baseVisibleRooms;

  const qLower = searchQuery.trim().toLowerCase();
  const filteredRooms = combinedRooms.filter((r) => {
    if (filter === 'fast' && !r.is_fast) return false;
    if (filter === 'standard' && r.is_fast) return false;
    if (!qLower) return true;
    return (
      r.name.toLowerCase().includes(qLower) ||
      r.roomCode.toLowerCase().includes(qLower) ||
      r.id.toLowerCase().includes(qLower)
    );
  });

  const quickJoinTarget =
    baseVisibleRooms.find((r) => r.is_fast && r.phase === 'lobby')?.id ||
    baseVisibleRooms[0]?.id ||
    'room_fast_1';

  const handleCodeLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setIsSearchingCode(true);
    setSearchFeedback(null);
    try {
      const res = await onFindRoomByCode(trimmed);
      if (res.success && res.room) {
        setFoundPrivateRoom(res.room);
        setFilter('all');
        setSearchFeedback(`✅ "${res.room.name}" (${res.room.roomCode}) topildi!`);
      } else {
        setFoundPrivateRoom(null);
        // Only show code not found message if local filter also has 0 matches
        if (filteredRooms.length === 0) {
          setSearchFeedback(res.error || 'Xona topilmadi');
        }
      }
    } finally {
      setIsSearchingCode(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedRoomId(code);
    setTimeout(() => setCopiedRoomId(null), 1800);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 animate-fade-in">
      {/* Split Hero: Compact left glass panel leaving center-right artwork completely unobstructed */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center min-h-[340px]">
        <div className="lg:col-span-6 rounded-3xl bg-[#faf5ec]/78 dark:bg-zinc-950/68 backdrop-blur-md border border-[#d4c6ae]/80 dark:border-amber-500/25 p-6 md:p-8 shadow-2xl space-y-4">
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-400">
            Shahar sizniki · Lekin kimga ishonasiz?
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-black text-[#1c1612] dark:text-white tracking-tight leading-tight text-balance">
            Kim Mafiya? Kim Tinch Aholi?{' '}
            <span className="text-red-700 dark:text-red-500">O'zingizni Sinang!</span>
          </h2>
          <p className="text-[#3d332c] dark:text-zinc-200 text-sm leading-relaxed">
            Ommaviy xonalarga qo'shiling yoki do'stlaringiz uchun unikal ID li maxfiy xona oching.
            Barcha qurilmalardan bir xil umumiy xonada o'ynang!
          </p>
          <div className="pt-1 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="px-5 py-2.5 bg-red-700 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500 text-white font-bold text-sm rounded-xl border border-amber-400/40 shadow-lg shadow-red-950/40 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 text-amber-300" />
              <span>Yangi Xona Yaratish</span>
            </button>
            <button
              type="button"
              onClick={() => onJoinRoom(quickJoinTarget)}
              className="px-5 py-2.5 bg-[#efe7d8]/90 hover:bg-[#e5dac6] dark:bg-zinc-900/90 dark:hover:bg-zinc-800 text-[#1c1612] dark:text-amber-100 font-bold text-sm rounded-xl border border-[#cfc0a8] dark:border-amber-500/30 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Tezkor O'yinga Kirish</span>
            </button>
          </div>

          {/* Compact Inline Stats */}
          <div className="pt-4 border-t border-[#d8cbb5]/80 dark:border-amber-500/20 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
              <div>
                <div className="font-bold text-[#1c1612] dark:text-white font-mono">
                  {baseVisibleRooms.length} ta
                </div>
                <div className="text-[10px] text-[#5c5047] dark:text-zinc-400">Faol Xona</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <div>
                <div className="font-bold text-[#1c1612] dark:text-white">Umumiy</div>
                <div className="text-[10px] text-[#5c5047] dark:text-zinc-400">Barcha Qurilma</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <div>
                <div className="font-bold text-[#1c1612] dark:text-white font-mono">14 ta Rol</div>
                <div className="text-[10px] text-[#5c5047] dark:text-zinc-400">Maxsus Kuch</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
              <div>
                <div className="font-bold text-[#1c1612] dark:text-white">O'zbekcha</div>
                <div className="text-[10px] text-[#5c5047] dark:text-zinc-400">Jonli Chat</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 6 columns remain open so the animated rain / slow-motion duel background stays clearly visible */}
        <div className="hidden lg:block lg:col-span-6" aria-hidden="true" />
      </section>

      {/* Rooms Header, Search Bar & Filters */}
      <div className="rounded-2xl bg-[#faf5ec]/82 dark:bg-zinc-950/74 backdrop-blur-md border border-[#d4c6ae]/80 dark:border-amber-500/20 px-5 py-4 space-y-4 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold text-[#1c1612] dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-red-700 dark:text-red-500" />
              Mavjud O'yin Xonalari
            </h3>
            <p className="text-xs text-[#4b4037] dark:text-zinc-300">
              Xonani nomi yoki maxfiy ID (masalan MAF-4829) bo'yicha qidiring
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Segmented Filter Tabs */}
            <div className="p-1 bg-[#ebe2d3]/95 dark:bg-zinc-900/90 border border-[#cfc0a8] dark:border-zinc-800 rounded-xl flex items-center gap-1">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  filter === 'all'
                    ? 'bg-red-700 dark:bg-red-600 text-white shadow'
                    : 'text-[#4b4037] dark:text-zinc-300 hover:text-[#1c1612] dark:hover:text-white'
                }`}
              >
                Barchasi ({combinedRooms.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('fast')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  filter === 'fast'
                    ? 'bg-red-700 dark:bg-red-600 text-white shadow'
                    : 'text-[#4b4037] dark:text-zinc-300 hover:text-[#1c1612] dark:hover:text-white'
                }`}
              >
                Tezkor ({combinedRooms.filter((r) => r.is_fast).length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('standard')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  filter === 'standard'
                    ? 'bg-red-700 dark:bg-red-600 text-white shadow'
                    : 'text-[#4b4037] dark:text-zinc-300 hover:text-[#1c1612] dark:hover:text-white'
                }`}
              >
                Standart ({combinedRooms.filter((r) => !r.is_fast).length})
              </button>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="p-2.5 rounded-xl bg-[#ebe2d3]/95 hover:bg-[#e1d5c1] dark:bg-zinc-900/90 dark:hover:bg-zinc-800 border border-[#cfc0a8] dark:border-zinc-800 text-[#4b4037] dark:text-zinc-300 hover:text-[#1c1612] dark:hover:text-white transition-all disabled:opacity-50 cursor-pointer"
              title="Xonalarni yangilash"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-red-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search Input + Private Room ID Lookup */}
        <form onSubmit={handleCodeLookup} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7c6d61] dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFeedback(null);
              }}
              placeholder="Xona nomi yoki maxfiy xona ID (masalan: MAF-4829)..."
              className="w-full pl-10 pr-9 py-2.5 bg-[#efe7d8]/95 dark:bg-zinc-900/95 border border-[#cfc0a8] dark:border-zinc-800 rounded-xl text-xs sm:text-sm text-[#1c1612] dark:text-white placeholder-[#7c6d61] dark:placeholder-zinc-500 focus:outline-none focus:border-red-600 dark:focus:border-amber-500/60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchFeedback(null);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7c6d61] hover:text-[#1c1612] dark:text-zinc-400 dark:hover:text-white cursor-pointer"
                aria-label="Tozalash"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={!searchQuery.trim() || isSearchingCode}
            className="px-4 py-2.5 rounded-xl bg-[#ebe2d3] hover:bg-[#e1d5c1] dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-[#cfc0a8] dark:border-amber-500/35 text-xs font-bold text-[#1c1612] dark:text-amber-300 flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50 transition-all cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-red-700 dark:text-amber-400" />
            <span>{isSearchingCode ? 'Qidirilmoqda...' : "ID Bo'yicha Topish"}</span>
          </button>
        </form>

        {searchFeedback && (
          <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
            {searchFeedback}
          </div>
        )}
      </div>

      {/* Rooms Grid */}
      {filteredRooms.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#faf5ec]/80 dark:bg-zinc-950/70 backdrop-blur-md border border-[#d4c6ae] dark:border-zinc-800 text-center space-y-3">
          <p className="text-sm font-semibold text-[#1c1612] dark:text-zinc-200">
            {searchQuery.trim()
              ? `"${searchQuery.trim()}" bo'yicha xona topilmadi. Maxfiy xona uchun "ID Bo'yicha Topish" tugmasini bosing.`
              : 'Hozircha bu turdagi xona topilmadi.'}
          </p>
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="px-5 py-2.5 bg-red-700 hover:bg-red-600 text-white text-xs font-bold rounded-xl inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Yangi Xona Yaratish</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRooms.map((room) => {
            const canDelete = !room.isDefault && room.creatorId === userId;
            const isInvited =
              room.isPrivate &&
              room.creatorId !== userId &&
              userNickKey &&
              room.invitedUsers.includes(userNickKey);

            return (
              <div
                key={room.id}
                className="group relative bg-[#faf5ec]/82 dark:bg-zinc-950/74 backdrop-blur-md border border-[#d4c6ae]/85 dark:border-zinc-800/90 hover:border-red-700/75 dark:hover:border-amber-500/45 rounded-2xl p-5 transition-all duration-200 hover:shadow-xl flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 mb-1 flex flex-wrap items-center gap-1.5">
                        <span>{room.badge}</span>
                        {room.isDefault && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] opacity-75">
                            · <Lock className="w-2.5 h-2.5" /> Rasmiy
                          </span>
                        )}
                        {room.isPrivate && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-red-700 dark:text-amber-300">
                            · {isInvited ? 'Taklif etilgan' : 'Maxfiy'}
                          </span>
                        )}
                      </div>
                      <h4 className="text-lg font-bold text-[#1c1612] dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors truncate">
                        {room.name}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#efe7d8] dark:bg-zinc-900 border border-[#d6c8b2] dark:border-zinc-800 text-xs text-[#1c1612] dark:text-zinc-200 font-mono">
                        <Users className="w-3.5 h-3.5 text-red-700 dark:text-red-500" />
                        <span>
                          {room.current_players_count}/{room.max_players}
                        </span>
                      </div>

                      {canDelete && (
                        confirmDeleteId === room.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteRoom(room.id);
                                setConfirmDeleteId(null);
                              }}
                              className="p-1.5 rounded-lg bg-red-700 text-white hover:bg-red-600 transition-colors cursor-pointer"
                              title="Tasdiqlash"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="p-1.5 rounded-lg bg-[#ebe2d3] dark:bg-zinc-800 text-[#5c5047] dark:text-zinc-300 hover:text-black dark:hover:text-white transition-colors cursor-pointer"
                              title="Bekor qilish"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(room.id)}
                            className="p-1.5 rounded-lg bg-[#efe7d8] dark:bg-zinc-900 border border-[#d6c8b2] dark:border-zinc-800 hover:border-red-600/50 text-[#7c6d61] dark:text-zinc-500 hover:text-red-700 dark:hover:text-red-400 transition-colors cursor-pointer"
                            title="Xonani o'chirish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4b4037] dark:text-zinc-300">
                    <span
                      className={
                        room.phase === 'lobby'
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          : 'text-amber-700 dark:text-amber-400 font-semibold'
                      }
                    >
                      {room.phase === 'lobby' ? 'Kutish zali' : "O'yin ketmoqda"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">
                      {room.is_fast ? '20s Tun / 25s Kun' : '30s Tun / 45s Kun'}
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#ddd1bd] dark:border-zinc-800/80 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(room.roomCode)}
                    className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#5c5047] dark:text-amber-300/90 hover:text-red-700 dark:hover:text-amber-200 cursor-pointer"
                    title="Unikal Xona ID sini nusxalash"
                  >
                    <span>ID: {room.roomCode}</span>
                    {copiedRoomId === room.roomCode ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3 opacity-75" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onJoinRoom(room.id)}
                    className="px-4 py-2 bg-red-700 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500 text-white text-xs font-bold rounded-xl border border-amber-400/30 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <span>Xonaga Kirish</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
