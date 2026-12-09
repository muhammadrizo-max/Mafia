import React from 'react';
import { BookOpen, User, Sun, Moon } from 'lucide-react';

interface NavbarProps {
  userName: string;
  setUserName: (name: string) => void;
  onOpenRoles: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  inGameRoom: boolean;
  gamePhase?: 'lobby' | 'night' | 'day';
}

export const Navbar: React.FC<NavbarProps> = ({
  userName,
  setUserName,
  onOpenRoles,
  theme,
  onToggleTheme,
  inGameRoom,
  gamePhase,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#f6f1e7]/88 dark:bg-zinc-950/85 backdrop-blur-md border-b border-[#d6c9b4] dark:border-amber-500/20 px-4 py-3 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand Logo with Crowned Mafia Noir Icon */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-11 h-11 rounded-xl overflow-hidden border border-amber-600/60 dark:border-amber-500/50 shadow-md shadow-red-950/30 bg-black shrink-0">
            <img
              src="/assets/aistudio/Crowned_Mafia_Noir_Icon_c7030e33.png"
              alt="Mafiya UZ Ikonkasi"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl font-black tracking-wider text-[#1f1916] dark:text-white whitespace-nowrap">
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
        <div className="flex items-center gap-2.5 shrink-0">
          {/* User Nickname Input */}
          <div className="hidden md:flex items-center gap-2 bg-[#ebe2d3] dark:bg-zinc-900/90 border border-[#cfc0a8] dark:border-zinc-800 focus-within:border-red-600 dark:focus-within:border-amber-500/60 rounded-xl px-3 py-1.5 transition-colors">
            <User className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Taxallus..."
              maxLength={24}
              aria-label="O'yinchi taxallusi"
              className="w-28 bg-transparent text-xs font-medium text-[#1f1916] dark:text-white placeholder-[#7c6d61] dark:placeholder-zinc-500 focus:outline-none"
            />
          </div>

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
    </header>
  );
};
