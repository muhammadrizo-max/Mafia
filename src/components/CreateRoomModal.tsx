import React, { useState } from 'react';
import { X, PlusCircle, Users, Zap, Shield } from 'lucide-react';

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, maxPlayers: number, type: string) => void;
}

export const CreateRoomModal: React.FC<CreateRoomModalProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const [roomName, setRoomName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(15);
  const [roomType, setRoomType] = useState('public');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate(roomName.trim() || 'Maxsus Mafiya Xonasi', maxPlayers, roomType);
    setRoomName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-400">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Yangi Xona Yaratish</h2>
              <p className="text-xs text-zinc-400">O'z qoidalaringiz bilan o'yin tashkil qiling</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
              Xona Nomi
            </label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Masalan: Chempionlar Turniri #1"
              maxLength={40}
              className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 focus:outline-none focus:border-red-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Maksimal O'yinchilar Soni</span>
              <span className="text-red-400 font-bold text-sm">{maxPlayers} kishi</span>
            </label>
            <input
              type="range"
              min={5}
              max={30}
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(Number(e.target.value))}
              className="w-full accent-red-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-zinc-500 mt-1">
              <span>5 kishi (Minimal)</span>
              <span>15 kishi</span>
              <span>30 kishi (Maksimal)</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
              Xona Turi
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRoomType('public')}
                className={`p-3 rounded-xl border flex items-center gap-3 text-left transition-all ${
                  roomType === 'public'
                    ? 'bg-red-950/40 border-red-600 text-white'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <Zap className={`w-5 h-5 ${roomType === 'public' ? 'text-red-400' : 'text-zinc-500'}`} />
                <div>
                  <div className="text-sm font-semibold">Ochiq Xona</div>
                  <div className="text-[11px] opacity-70">Hamma kirishi mumkin</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRoomType('fast')}
                className={`p-3 rounded-xl border flex items-center gap-3 text-left transition-all ${
                  roomType === 'fast'
                    ? 'bg-red-950/40 border-red-600 text-white'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <Shield className={`w-5 h-5 ${roomType === 'fast' ? 'text-red-400' : 'text-zinc-500'}`} />
                <div>
                  <div className="text-sm font-semibold">Tezkor Turnir</div>
                  <div className="text-[11px] opacity-70">Qisqa vaqtli raundlar</div>
                </div>
              </button>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-all"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-500 rounded-xl shadow-lg shadow-red-950/50 transition-all flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" />
              Yaratish
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
