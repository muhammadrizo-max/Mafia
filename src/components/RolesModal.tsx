import React from 'react';
import { X, ShieldAlert, Users, Skull, UserCheck } from 'lucide-react';
import { Role } from '../types';

interface RolesModalProps {
  isOpen: boolean;
  onClose: () => void;
  roles: Record<string, Role>;
}

export const RolesModal: React.FC<RolesModalProps> = ({ isOpen, onClose, roles }) => {
  if (!isOpen) return null;

  const roleList = Object.values(roles) as Role[];

  const getTeamColor = (team: string) => {
    switch (team) {
      case 'mafia':
        return 'bg-red-950/60 border-red-800/60 text-red-300';
      case 'citizens':
        return 'bg-blue-950/60 border-blue-800/60 text-blue-300';
      case 'neutral':
        return 'bg-amber-950/60 border-amber-800/60 text-amber-300';
      default:
        return 'bg-zinc-900 border-zinc-700 text-zinc-300';
    }
  };

  const getTeamBadge = (team: string) => {
    switch (team) {
      case 'mafia':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-900/80 text-red-200 border border-red-700"><Skull className="w-3 h-3" /> Mafiya Guruhi</span>;
      case 'citizens':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-900/80 text-blue-200 border border-blue-700"><UserCheck className="w-3 h-3" /> Tinch Aholi</span>;
      case 'neutral':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-900/80 text-amber-200 border border-amber-700"><ShieldAlert className="w-3 h-3" /> Uchinchi Tomon</span>;
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-4xl max-h-[85vh] bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-wide">Mafiya Rollari Ensiklopediyasi</h2>
              <p className="text-xs text-zinc-400">O'yindagi barcha rollar va ularning maxsus qobiliyatlari</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Roles List */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
          {roleList.map((role) => (
            <div
              key={role.id}
              className={`p-4 rounded-xl border transition-all duration-200 hover:scale-[1.01] ${getTeamColor(
                role.team
              )}`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-3xl">{role.icon}</span>
                  <div>
                    <h3 className="font-bold text-white text-base">{role.name}</h3>
                    <div className="mt-0.5">{getTeamBadge(role.team)}</div>
                  </div>
                </div>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed mt-3 pt-2 border-t border-white/10">
                {role.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-950/80 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-semibold text-zinc-200 bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-all"
          >
            Yopish
          </button>
        </div>
      </div>
    </div>
  );
};
