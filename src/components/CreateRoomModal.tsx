import React, { useState } from 'react';
import { X, PlusCircle, Zap, Shield, Lock, Globe, UserPlus } from 'lucide-react';

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (
    name: string,
    maxPlayers: number,
    type: string,
    isPrivate: boolean,
    invitedNicks: string[]
  ) => Promise<void> | void;
}

export const CreateRoomModal: React.FC<CreateRoomModalProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const [roomName, setRoomName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(15);
  const [roomType, setRoomType] = useState('public');
  const [isPrivate, setIsPrivate] = useState(false);
  const [invitedInput, setInvitedInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const invitedNicks = isPrivate
        ? invitedInput
            .split(/[\s,]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      await onCreate(
        roomName.trim() || 'Maxsus Mafiya Xonasi',
        maxPlayers,
        roomType,
        isPrivate,
        invitedNicks
      );
      setRoomName('');
      setInvitedInput('');
      setIsPrivate(false);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg bg-[#faf6ee] dark:bg-zinc-950 border border-[#d4c6ae] dark:border-amber-500/30 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="p-5 border-b border-[#e0d4c0] dark:border-zinc-800 flex items-center justify-between bg-[#f4ede0] dark:bg-zinc-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-700/15 dark:bg-red-600/20 border border-red-700/30 dark:border-amber-500/30 flex items-center justify-center text-red-700 dark:text-amber-400">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#1f1916] dark:text-white">
                Yangi Xona Yaratish
              </h2>
              <p className="text-xs text-[#5c5047] dark:text-zinc-400">
                Unikal Xona ID bilan do'stlaringizni taklif qiling
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#5c5047] dark:text-zinc-400 hover:text-[#1f1916] dark:hover:text-white rounded-lg hover:bg-[#e7dcc9] dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#3d342d] dark:text-zinc-300 uppercase tracking-wider mb-2">
              Xona Nomi
            </label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Masalan: Chempionlar Turniri #1"
              maxLength={40}
              className="w-full px-4 py-3 bg-[#efe7d8] dark:bg-zinc-900 border border-[#cfc0a8] dark:border-zinc-800 rounded-xl text-[#1f1916] dark:text-white placeholder-[#7c6d61] dark:placeholder-zinc-600 focus:outline-none focus:border-red-600 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3d342d] dark:text-zinc-300 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Maksimal O'yinchilar Soni</span>
              <span className="text-red-700 dark:text-amber-400 font-bold text-sm font-mono">
                {maxPlayers} kishi
              </span>
            </label>
            <input
              type="range"
              min={5}
              max={30}
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(Number(e.target.value))}
              className="w-full accent-red-700 dark:accent-red-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#6f6054] dark:text-zinc-500 mt-1 font-mono">
              <span>5 kishi</span>
              <span>15 kishi</span>
              <span>30 kishi</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3d342d] dark:text-zinc-300 uppercase tracking-wider mb-2">
              O'yin Tezligi
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRoomType('public')}
                className={`p-3 rounded-xl border flex items-center gap-3 text-left transition-all cursor-pointer ${
                  roomType === 'public'
                    ? 'bg-red-700/10 dark:bg-red-950/50 border-red-700 dark:border-red-600 text-[#1f1916] dark:text-white'
                    : 'bg-[#efe7d8] dark:bg-zinc-900 border-[#cfc0a8] dark:border-zinc-800 text-[#5c5047] dark:text-zinc-400 hover:border-amber-600/40'
                }`}
              >
                <Shield
                  className={`w-5 h-5 shrink-0 ${
                    roomType === 'public'
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-[#7c6d61] dark:text-zinc-500'
                  }`}
                />
                <div>
                  <div className="text-sm font-semibold">Standart Xona</div>
                  <div className="text-[11px] opacity-75 font-mono">30s Tun · 45s Kun</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRoomType('fast')}
                className={`p-3 rounded-xl border flex items-center gap-3 text-left transition-all cursor-pointer ${
                  roomType === 'fast'
                    ? 'bg-red-700/10 dark:bg-red-950/50 border-red-700 dark:border-red-600 text-[#1f1916] dark:text-white'
                    : 'bg-[#efe7d8] dark:bg-zinc-900 border-[#cfc0a8] dark:border-zinc-800 text-[#5c5047] dark:text-zinc-400 hover:border-amber-600/40'
                }`}
              >
                <Zap
                  className={`w-5 h-5 shrink-0 ${
                    roomType === 'fast'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-[#7c6d61] dark:text-zinc-500'
                  }`}
                />
                <div>
                  <div className="text-sm font-semibold">Tezkor Turnir</div>
                  <div className="text-[11px] opacity-75 font-mono">20s Tun · 25s Kun</div>
                </div>
              </button>
            </div>
          </div>

          {/* Privacy Checkbox: Maxfiy vs Ommaviy */}
          <div>
            <label className="block text-xs font-semibold text-[#3d342d] dark:text-zinc-300 uppercase tracking-wider mb-2">
              Xona Toifasi
            </label>
            <label
              className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                isPrivate
                  ? 'bg-amber-500/10 dark:bg-amber-500/10 border-amber-600 dark:border-amber-500/60'
                  : 'bg-[#efe7d8] dark:bg-zinc-900 border-[#cfc0a8] dark:border-zinc-800 hover:border-amber-600/40'
              }`}
            >
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="mt-1 w-4 h-4 accent-red-700 dark:accent-amber-500 rounded cursor-pointer shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1f1916] dark:text-white">
                  {isPrivate ? (
                    <>
                      <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>Maxfiy Xona (Yopiq)</span>
                    </>
                  ) : (
                    <>
                      <Globe className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      <span>Ommaviy Xona (Ochiq — Maxfiy qilish uchun belgilang)</span>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-[#5c5047] dark:text-zinc-400 mt-1 leading-relaxed">
                  {isPrivate
                    ? "Bosh sahifada hammaga ko'rinmaydi. Faqat unikal Xona ID orqali qidirgan yoki unikal nickname bilan taklif qilingan o'yinchilar kira oladi."
                    : "Bosh sahifadagi umumiy ro'yxatda ko'rinadi va istalgan o'yinchi qo'shila oladi."}
                </p>
              </div>
            </label>
          </div>

          {isPrivate && (
            <div className="animate-fade-in">
              <label className="block text-xs font-semibold text-[#3d342d] dark:text-zinc-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Taklif qilinadigan unikal nickname'lar (ixtiyoriy)</span>
              </label>
              <input
                type="text"
                value={invitedInput}
                onChange={(e) => setInvitedInput(e.target.value)}
                placeholder="Masalan: Oyinchi_4821, Sardor_77"
                className="w-full px-4 py-2.5 bg-[#efe7d8] dark:bg-zinc-900 border border-[#cfc0a8] dark:border-zinc-800 rounded-xl text-[#1f1916] dark:text-white placeholder-[#7c6d61] dark:placeholder-zinc-600 focus:outline-none focus:border-amber-500 text-xs"
              />
              <p className="text-[10px] text-[#6f6054] dark:text-zinc-500 mt-1">
                Xona yaratilgandan keyin ham ichkaridan unikal nickname yoki Xona ID orqali taklif qilishingiz mumkin.
              </p>
            </div>
          )}

          <div className="pt-2 flex justify-end gap-3 border-t border-[#e0d4c0] dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium text-[#5c5047] dark:text-zinc-400 hover:text-[#1f1916] dark:hover:text-white bg-[#ebe2d3] hover:bg-[#e1d5c1] dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-xl transition-all cursor-pointer"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-red-700 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500 rounded-xl border border-amber-400/30 shadow-lg shadow-red-950/30 transition-all flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-amber-300" />
              <span>{isSubmitting ? 'Yaratilmoqda...' : 'Yaratish va Kirish'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
