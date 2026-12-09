import React, { useState, useEffect } from 'react';
import { BookOpen, User, Sun, Moon, Copy, Check, Save } from 'lucide-react';

interface NavbarProps {
  userName: string;
  onClaimNickname: (newName: string) => Promise<{ success: boolean; error?: string }>;
  onOpenRoles: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  inGameRoom: boolean;
  gamePhase?: 'lobby' | 'night' | 'day';
}

export const Navbar: React.FC<NavbarProps> = ({
  userName,
  onClaimNickname,
  onOpenRoles,
  theme,
  onToggleTheme,
  inGameRoom,
  gamePhase,
}) => {
  const [draftName, setDraftName] = useState(userName);
  const [copied, setCopied] = useState(false);
  const [nickError, setNickError] = useState<string | null>(null);
  const [nickSaved, setNickSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setDraftName(userName);
  }, [userName]);

  const handleSaveNick = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed || trimmed === userName) return;
    setIsSaving(true);
    setNickError(null);
    setNickSaved(false);
    try {
      const res = await onClaimNickname(trimmed);
      if (res.success) {
        setNickSaved(true);
        setTimeout(() => setNickSaved(false), 2500);
      } else {
        setNickError(res.error || 'Taxallus band');
        setDraftName(userName);
        setTimeout(() => setNickError(null), 4000);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyNick = () => {
    navigator.clipboard?.writeText(userName).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#f6f1e7]/88 dark:bg-zinc-950/85 backdrop-blur-md border-b border-[#d6c9b4] dark:border-amber-500/20 px-4 py-3 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          {/* Brand Logo with Crowned Mafia Noir Icon */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden border border-amber-600/60 dark:border-amber-500/50 shadow-md shadow-red-950/30 bg-black shrink-0">
              <img
                src="/assets/aistudio/Crowned_Mafia_Noir_Icon_c7030e33.png"
                alt="Mafiya UZ Ikonkasi"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg sm:text-xl font-black tracking-wider text-[#1f1916] dark:text-white whitespace-nowrap">
                  MAFIYA <span className="text-red-700 dark:text-red-500">UZ</span>
                </h1>
                <span className="text-[11px] font-bold tracking-widest uppercase text-amber-700 dark:text-amber-400">
                  · LIVE
                </span>
              </div>
              <p className="text-[11px] text-[#5c5047] dark:text-zinc-400 hidden sm:block">
                O'zbekcha Onlayn Mafiya Platformasi
              </p>
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Unique Nickname Editor + Copy (Desktop) */}
            <form
              onSubmit={handleSaveNick}
              className="hidden md:flex items-center gap-1.5 bg-[#ebe2d3] dark:bg-zinc-900/90 border border-[#cfc0a8] dark:border-zinc-800 focus-within:border-red-600 dark:focus-within:border-amber-500/60 rounded-xl px-2.5 py-1.5 transition-colors"
              title="Sizning unikal taxallusingiz (maxfiy xonaga taklif uchun)"
            >
              <User className="w-3.5 h-3.5 text-red-700 dark:text-red-400 shrink-0" />
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={() => handleSaveNick()}
                placeholder="Unikal taxallus..."
                maxLength={24}
                aria-label="Unikal o'yinchi taxallusi"
                className="w-28 bg-transparent text-xs font-semibold text-[#1f1916] dark:text-white placeholder-[#7c6d61] dark:placeholder-zinc-500 focus:outline-none"
              />
              {draftName.trim() !== userName && draftName.trim().length >= 3 && (
                <button
                  type="submit"
                  disabled={isSaving}
                  className="p-1 rounded-md bg-red-700 text-white hover:bg-red-600 cursor-pointer"
                  title="Saqlash"
                >
                  <Save className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyNick}
                className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 text-[#5c5047] dark:text-amber-400 cursor-pointer"
                title="Unikal taxallusni nusxalash"
              >
                {copied || nickSaved ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </form>

            {/* Theme Switcher in Lobby; Automatic Phase Indicator inside Game Room */}
            {inGameRoom ? (
              <div
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#ebe2d3]/85 dark:bg-zinc-900/90 border border-[#cfc0a8] dark:border-amber-500/25 text-xs font-semibold text-[#3d342d] dark:text-amber-300 whitespace-nowrap shrink-0"
                title="O'yin xonasida osmon avtomatik Tun/Kun bo'yicha almashadi"
              >
                {gamePhase === 'day' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="hidden sm:inline">Avto: Kun</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="hidden sm:inline">Avto: Tun</span>
                  </>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#ebe2d3] hover:bg-[#e2d6c2] dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-[#cfc0a8] dark:border-amber-500/25 text-xs font-semibold text-[#1f1916] dark:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title={theme === 'dark' ? "Kunduzgi rejimga o'tish" : "Tungi rejimga o'tish"}
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="hidden sm:inline">Kunduzgi</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-red-700 shrink-0" />
                    <span className="hidden sm:inline">Tungi</span>
                  </>
                )}
              </button>
            )}

            {/* Roles Encyclopedia Button */}
            <button
              type="button"
              onClick={onOpenRoles}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-red-700 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500 border border-amber-500/40 text-xs font-bold text-white shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="hidden sm:inline">Rollar Ensiklopediyasi</span>
              <span className="sm:hidden">Rollar</span>
            </button>
          </div>
        </div>

        {/* Mobile Unique Nickname Bar */}
        <form
          onSubmit={handleSaveNick}
          className="flex md:hidden items-center justify-between gap-2 bg-[#ebe2d3]/90 dark:bg-zinc-900/90 border border-[#cfc0a8] dark:border-zinc-800 rounded-xl px-3 py-1.5"
        >
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <User className="w-3.5 h-3.5 text-red-700 dark:text-red-400 shrink-0" />
            <span className="text-[10px] text-[#6f6054] dark:text-zinc-400 shrink-0">ID:</span>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={() => handleSaveNick()}
              placeholder="Unikal taxallus..."
              maxLength={24}
              className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-[#1f1916] dark:text-white focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {draftName.trim() !== userName && draftName.trim().length >= 3 && (
              <button
                type="submit"
                disabled={isSaving}
                className="px-2 py-1 rounded-md bg-red-700 text-white text-[10px] font-bold cursor-pointer"
              >
                Saqlash
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyNick}
              className="p-1 rounded-md text-[#5c5047] dark:text-amber-400 cursor-pointer"
              title="Nusxalash"
            >
              {copied || nickSaved ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </form>

        {nickError && (
          <div className="text-[11px] font-semibold text-red-700 dark:text-red-400 text-right">
            {nickError}
          </div>
        )}
      </div>
    </header>
  );
};
