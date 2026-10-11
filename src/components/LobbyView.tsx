import React, { useState } from 'react';
import { RoomSummary } from '../types';
import { Users, Zap, Shield, Plus, ArrowRight, RefreshCw, Sparkles, Trophy, Globe, Trash2 } from 'lucide-react';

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

  const filteredRooms = rooms.filter((r) => {
    if (filter === 'fast') return r.is_fast;
    if (filter === 'standard') return !r.is_fast;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      {/* Banner / Hero Section */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-red-950/80 via-zinc-900 to-zinc-950 border border-red-900/40 p-6 md:p-10 shadow-2xl">
        <div className="absolute -right-10 -bottom-10 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Tun Shaharga Tushdi
          </div>
          <h2 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-tight">
            Kim Mafiya? Kim Tinch Aholi? <span className="text-red-500">O'zingizni Sinang!</span>
          </h2>
          <p className="text-zinc-300 text-sm md:text-base leading-relaxed">
            Jonli xonalarga qo'shiling yoki do'stlaringiz bilan maxsus xona oching.
            Tungi operatsiyalar, ovoz berishlar va haqiqiy detektiv kurash sizni kutmoqda!
          </p>
          <div className="pt-2 flex flex-wrap gap-4">
            <button
              onClick={onOpenCreateModal}
              className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-red-950/80 transition-all flex items-center gap-2 hover:scale-[1.02]"
            >
              <Plus className="w-4 h-4" />
              Yangi Xona Yaratish
            </button>
            <button
              onClick={() => onJoinRoom(rooms[0]?.id || 'room_fast_1')}
              className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-sm rounded-xl border border-zinc-700 transition-all flex items-center gap-2"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              Tezkor O'yinga Kirish
            </button>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="mt-8 pt-6 border-t border-zinc-800/80 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-red-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-white">{rooms.length} ta</div>
              <div className="text-[11px] text-zinc-400">Faol O'yin Xonasi</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-amber-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-white">Real O'yinchilar</div>
              <div className="text-[11px] text-zinc-400">Jonli Online</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-white">9 ta Rol</div>
              <div className="text-[11px] text-zinc-400">Don, Komissar, Madam...</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-blue-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-white">100% O'zbekcha</div>
              <div className="text-[11px] text-zinc-400">Interfeys va Chat</div>
            </div>
          </div>
        </div>
      </div>

      {/* Rooms Header & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-800">
        <div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-red-500" />
            Mavjud O'yin Xonalari
          </h3>
          <p className="text-xs text-zinc-400">Xonani tanlang va "Qo'shilish" tugmasini bosing</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Filter Tabs */}
          <div className="p-1 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center gap-1">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filter === 'all'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Barchasi
            </button>
            <button
              onClick={() => setFilter('fast')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filter === 'fast'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Tezkor
            </button>
            <button
              onClick={() => setFilter('standard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filter === 'standard'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Standart
            </button>
          </div>

          {/* Refresh Button */}
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-all disabled:opacity-50"
            title="Xonalarni yangilash"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-red-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-5">
        {filteredRooms.map((room) => (
          <div
            key={room.id}
            className="group relative bg-zinc-900/90 border border-zinc-800/90 hover:border-red-900/80 rounded-2xl p-6 transition-all duration-200 hover:shadow-xl hover:shadow-red-950/20 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-md bg-zinc-800 text-zinc-300 border border-zinc-700/60 mb-2">
                    {room.badge}
                  </span>
                  <h4 className="text-lg font-bold text-white group-hover:text-red-400 transition-colors">
                    {room.name}
                  </h4>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 font-mono">
                    <Users className="w-3.5 h-3.5 text-red-500" />
                    <span>
                      {room.current_players_count} / {room.max_players}
                    </span>
                  </div>

                  {/* Delete Room Button */}
                  <button
                    onClick={() => {
                      if (confirm(`"${room.name}" xonasini o'chirishni tasdiqlaysizmi?`)) {
                        onDeleteRoom(room.id);
                      }
                    }}
                    className="p-1.5 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-red-600/50 hover:bg-red-950/50 text-zinc-500 hover:text-red-400 transition-all"
                    title="Xonani o'chirish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs text-zinc-400">
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Holat: {room.phase === 'lobby' ? 'Kutish' : 'O\'yin Ketmoqda'}</span>
                </div>
                <div>Raund: {room.is_fast ? '45 soniya' : '60 soniya'}</div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-zinc-800/80 flex items-center justify-between">
              <span className="text-xs text-zinc-500">Kirish: Bepul</span>
              <button
                onClick={() => onJoinRoom(room.id)}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 group-hover:translate-x-1"
              >
                <span>Xonaga Kirish</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
