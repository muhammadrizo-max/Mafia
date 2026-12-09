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
} from 'lucide-react';

interface LobbyViewProps {
  rooms: RoomSummary[];
  onJoinRoom: (roomId: string) => void;
  onOpenCreateModal: () => void;
  onDeleteRoom: (roomId: string) => void;
  onRefresh: () => void;
  isLoading: boolean;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  rooms,
  onJoinRoom,
  onOpenCreateModal,
  onDeleteRoom,
  onRefresh,
  isLoading,
}) => {
  const [filter, setFilter] = useState<'all' | 'fast' | 'standard'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredRooms = rooms.filter((r) => {
    if (filter === 'fast') return r.is_fast;
    if (filter === 'standard') return !r.is_fast;
    return true;
  });

  const quickJoinTarget =
    rooms.find((r) => r.is_fast && r.phase === 'lobby')?.id ||
    rooms[0]?.id ||
    'room_fast_1';

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      {/* Hero Section — Black-Red-Gold Dark / Warm Vintage Parchment-Red-Gold Light */}
      <section className="relative overflow-hidden rounded-3xl bg-[#faf6ee]/90 dark:bg-gradient-to-br dark:from-red-950/75 dark:via-zinc-950/90 dark:to-zinc-950/95 border border-[#d4c6ae] dark:border-amber-500/25 p-6 md:p-10 shadow-2xl backdrop-blur-md">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400">
            Shahar sizniki · Lekin kimga ishonasiz?
          </div>
          <h2 className="font-display text-3xl md:text-5xl font-black text-[#1f1916] dark:text-white tracking-tight leading-tight text-balance">
            Kim Mafiya? Kim Tinch Aholi?{' '}
            <span className="text-red-700 dark:text-red-500">O'zingizni Sinang!</span>
          </h2>
          <p className="text-[#4b4037] dark:text-zinc-300 text-sm md:text-base leading-relaxed max-w-xl">
            Jonli xonalarga qo'shiling yoki do'stlaringiz bilan maxsus xona oching.
            Tungi operatsiyalar, ovoz berishlar va haqiqiy detektiv kurash sizni kutmoqda!
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="px-6 py-3 bg-red-700 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500 text-white font-bold text-sm rounded-xl border border-amber-400/40 shadow-lg shadow-red-950/40 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 text-amber-300" />
              <span>Yangi Xona Yaratish</span>
            </button>
            <button
              type="button"
              onClick={() => onJoinRoom(quickJoinTarget)}
              className="px-6 py-3 bg-[#ebe2d3] hover:bg-[#e1d5c1] dark:bg-zinc-900 dark:hover:bg-zinc-800 text-[#1f1916] dark:text-amber-100 font-bold text-sm rounded-xl border border-[#cfc0a8] dark:border-amber-500/30 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Tezkor O'yinga Kirish</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Strip */}
        <div className="mt-8 pt-6 border-t border-[#ddd1bd] dark:border-amber-500/15 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#efe7d8] dark:bg-zinc-900 border border-[#d6c8b2] dark:border-amber-500/20 text-red-700 dark:text-red-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-[#1f1916] dark:text-white font-mono">
                {rooms.length} ta
              </div>
              <div className="text-[11px] text-[#5c5047] dark:text-zinc-400">
                Faol O'yin Xonasi
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#efe7d8] dark:bg-zinc-900 border border-[#d6c8b2] dark:border-amber-500/20 text-amber-700 dark:text-amber-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-[#1f1916] dark:text-white">
                Jonli & Botlar
              </div>
              <div className="text-[11px] text-[#5c5047] dark:text-zinc-400">
                Istalgan vaqtda o'ynang
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#efe7d8] dark:bg-zinc-900 border border-[#d6c8b2] dark:border-amber-500/20 text-amber-700 dark:text-amber-400">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-[#1f1916] dark:text-white font-mono">
                14 ta Rol
              </div>
              <div className="text-[11px] text-[#5c5047] dark:text-zinc-400">
                Don, Komissar, Joker...
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#efe7d8] dark:bg-zinc-900 border border-[#d6c8b2] dark:border-amber-500/20 text-red-700 dark:text-red-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-[#1f1916] dark:text-white">
                100% O'zbekcha
              </div>
              <div className="text-[11px] text-[#5c5047] dark:text-zinc-400">
                Interfeys va Chat
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rooms Header & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#d4c6ae] dark:border-amber-500/20">
        <div>
          <h3 className="font-display text-xl font-bold text-[#1f1916] dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-red-700 dark:text-red-500" />
            Mavjud O'yin Xonalari
          </h3>
          <p className="text-xs text-[#5c5047] dark:text-zinc-400">
            Xonani tanlang va "Xonaga Kirish" tugmasini bosing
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
                  : 'text-[#5c5047] dark:text-zinc-400 hover:text-[#1f1916] dark:hover:text-white'
              }`}
            >
              Barchasi ({rooms.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('fast')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                filter === 'fast'
                  ? 'bg-red-700 dark:bg-red-600 text-white shadow'
                  : 'text-[#5c5047] dark:text-zinc-400 hover:text-[#1f1916] dark:hover:text-white'
              }`}
            >
              Tezkor ({rooms.filter((r) => r.is_fast).length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('standard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                filter === 'standard'
                  ? 'bg-red-700 dark:bg-red-600 text-white shadow'
                  : 'text-[#5c5047] dark:text-zinc-400 hover:text-[#1f1916] dark:hover:text-white'
              }`}
            >
              Standart ({rooms.filter((r) => !r.is_fast).length})
            </button>
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-[#ebe2d3]/95 hover:bg-[#e1d5c1] dark:bg-zinc-900/90 dark:hover:bg-zinc-800 border border-[#cfc0a8] dark:border-zinc-800 text-[#5c5047] dark:text-zinc-400 hover:text-[#1f1916] dark:hover:text-white transition-all disabled:opacity-50 cursor-pointer"
            title="Xonalarni yangilash"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-red-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Rooms Grid */}
      {filteredRooms.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#faf6ee]/90 dark:bg-zinc-900/85 border border-[#d4c6ae] dark:border-zinc-800 text-center space-y-3">
          <p className="text-sm font-semibold text-[#1f1916] dark:text-zinc-200">
            Hozircha bu turdagi xona topilmadi.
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
          {filteredRooms.map((room) => (
            <div
              key={room.id}
              className="group relative bg-[#faf6ee]/92 dark:bg-zinc-900/88 backdrop-blur-md border border-[#d4c6ae] dark:border-zinc-800/90 hover:border-red-700/70 dark:hover:border-amber-500/45 rounded-2xl p-6 transition-all duration-200 hover:shadow-xl hover:shadow-red-950/15 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-1">
                      {room.badge}
                    </div>
                    <h4 className="text-lg font-bold text-[#1f1916] dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors truncate">
                      {room.name}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#efe7d8] dark:bg-zinc-950 border border-[#d6c8b2] dark:border-zinc-800 text-xs text-[#1f1916] dark:text-zinc-200 font-mono">
                      <Users className="w-3.5 h-3.5 text-red-700 dark:text-red-500" />
                      <span>
                        {room.current_players_count}/{room.max_players}
                      </span>
                    </div>

                    {confirmDeleteId === room.id ? (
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
                        className="p-1.5 rounded-lg bg-[#efe7d8] dark:bg-zinc-950 border border-[#d6c8b2] dark:border-zinc-800 hover:border-red-600/50 text-[#7c6d61] dark:text-zinc-500 hover:text-red-700 dark:hover:text-red-400 transition-colors cursor-pointer"
                        title="Xonani o'chirish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#5c5047] dark:text-zinc-400">
                  <span className={room.phase === 'lobby' ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-700 dark:text-amber-400 font-semibold'}>
                    {room.phase === 'lobby' ? 'Kutish zali' : "O'yin ketmoqda"}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{room.is_fast ? '45s raund' : '60s raund'}</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#e0d4c0] dark:border-zinc-800/80 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#6f6054] dark:text-zinc-500">
                  Kirish: Bepul
                </span>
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
          ))}
        </div>
      )}
    </div>
  );
};
