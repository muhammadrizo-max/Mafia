import React from 'react';
import { BookOpen, User, Flame } from 'lucide-react';

interface NavbarProps {
  userName: string;
  setUserName: (name: string) => void;
  onOpenRoles: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  userName,
  setUserName,
  onOpenRoles,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/80 px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-red-900 border border-red-500/40 flex items-center justify-center text-white shadow-lg shadow-red-950/50">
            <Flame className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white tracking-wider uppercase font-mono">
                MAFIYA <span className="text-red-500">UZ</span>
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest bg-red-950 text-red-400 border border-red-800/60 rounded-md">
                LIVE
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 hidden sm:block">
              O'zbekcha Onlayn Mafiya Platformasi
            </p>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {/* User Nickname Input */}
          <div className="hidden md:flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-1.5">
            <User className="w-4 h-4 text-red-400" />
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Taxallus..."
              className="w-28 bg-transparent text-xs text-white placeholder-zinc-500 focus:outline-none"
            />
          </div>

          {/* Roles Encyclopedia Button */}
          <button
            onClick={onOpenRoles}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 transition-all hover:border-zinc-700"
          >
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Rollar Ensiklopediyasi</span>
          </button>
        </div>
      </div>
    </header>
  );
};
