import React from 'react';
import { X, Users } from 'lucide-react';
import { Role } from '../types';

interface RolesModalProps {
  isOpen: boolean;
  onClose: () => void;
  roles: Record<string, Role>;
}

export const RolesModal: React.FC<RolesModalProps> = ({ isOpen, onClose, roles }) => {
  if (!isOpen) return null;

  const roleList = Object.values(roles) as Role[];

  const getTeamCardStyle = (team: string) => {
    switch (team) {
      case 'mafia':
        return 'bg-red-50/90 dark:bg-red-950/50 border-red-300 dark:border-red-800/60';
      case 'citizens':
        return 'bg-[#f3ede2] dark:bg-zinc-900/90 border-[#d6c8b2] dark:border-zinc-800';
      case 'neutral':
        return 'bg-amber-50/90 dark:bg-amber-950/45 border-amber-300 dark:border-amber-700/50';
      default:
        return 'bg-[#f3ede2] dark:bg-zinc-900 border-[#d6c8b2] dark:border-zinc-700';
    }
  };

  const getTeamLabel = (team: string) => {
    switch (team) {
      case 'mafia':
        return (
          <span className="text-[11px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
            Mafiya Guruhi
          </span>
        );
      case 'citizens':
        return (
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
            Tinch Aholi
          </span>
        );
      case 'neutral':
        return (
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            Uchinchi Tomon
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-4xl max-h-[85vh] bg-[#faf6ee] dark:bg-zinc-950 border border-[#d4c6ae] dark:border-amber-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-[#e0d4c0] dark:border-zinc-800 flex items-center justify-between bg-[#f4ede0] dark:bg-zinc-900/95">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-700/15 dark:bg-red-600/20 border border-red-700/30 dark:border-amber-500/30 flex items-center justify-center text-red-700 dark:text-amber-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#1f1916] dark:text-white tracking-wide">
                Mafiya Rollari Ensiklopediyasi ({roleList.length} ta rol)
              </h2>
              <p className="text-xs text-[#5c5047] dark:text-zinc-400">
                O'yindagi barcha rollar va ularning maxsus qobiliyatlari
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#5c5047] dark:text-zinc-400 hover:text-[#1f1916] dark:hover:text-white rounded-lg hover:bg-[#e7dcc9] dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Yopish"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Roles List */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
          {roleList.map((role) => (
            <div
              key={role.id}
              className={`p-4 rounded-xl border transition-all duration-200 ${getTeamCardStyle(
                role.team
              )}`}
            >
              <div className="flex items-start gap-3">
                <span className="text-3xl leading-none shrink-0">{role.icon}</span>
                <div className="min-w-0">
                  <div className="mb-0.5">{getTeamLabel(role.team)}</div>
                  <h3 className="font-bold text-[#1f1916] dark:text-white text-base">
                    {role.name}
                  </h3>
                </div>
              </div>
              <p className="text-xs text-[#3d342d] dark:text-zinc-300 leading-relaxed mt-3 pt-2.5 border-t border-black/10 dark:border-white/10">
                {role.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#e0d4c0] dark:border-zinc-800 bg-[#f4ede0] dark:bg-zinc-900/90 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-bold text-white bg-red-700 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500 rounded-xl transition-all cursor-pointer"
          >
            Yopish
          </button>
        </div>
      </div>
    </div>
  );
};
