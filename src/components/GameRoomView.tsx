import React, { useState, useEffect, useRef } from 'react';
import { GameState, Player } from '../types';
import { soundEngine } from '../utils/sound';
import {
  Moon,
  Sun,
  Clock,
  Send,
  Skull,
  Crosshair,
  Heart,
  Eye,
  LogOut,
  User,
  CheckCircle2,
  MessageSquare,
  Sparkles,
  Volume2,
  VolumeX,
  Play,
  Bell,
  RotateCcw,
  X,
  Bot,
} from 'lucide-react';

interface GameRoomViewProps {
  gameState: GameState;
  userId: string;
  onSendAction: (targetId: string, actionType: string) => Promise<string | undefined>;
  onSendMessage: (text: string) => void;
  onLeaveRoom: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onStartGame: () => void;
  onRestartGame: () => void;
  onAddBots: () => void;
}

interface ToastNotice {
  id: string;
  text: string;
  type: 'system' | 'night-action';
}

export const GameRoomView: React.FC<GameRoomViewProps> = ({
  gameState,
  userId,
  onSendAction,
  onSendMessage,
  onLeaveRoom,
  soundEnabled,
  onToggleSound,
  onStartGame,
  onRestartGame,
  onAddBots,
}) => {
  const [inputText, setInputText] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [toastNotices, setToastNotices] = useState<ToastNotice[]>([]);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const lastSeenChatCountRef = useRef<number>(0);
  const prevPhaseRef = useRef<string>(gameState.phase);

  const currentUser = gameState.players.find((p) => p.id === userId);
  const isDead = currentUser?.isDead || false;
  const userRole = gameState.userRole;

  useEffect(() => {
    soundEngine.enabled = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (gameState.phase !== prevPhaseRef.current) {
      if (gameState.phase === 'night') {
        soundEngine.playNightSound();
      } else if (gameState.phase === 'day') {
        soundEngine.playDaySound();
      }
      prevPhaseRef.current = gameState.phase;
    }
  }, [gameState.phase]);

  useEffect(() => {
    if (!gameState.chat || gameState.chat.length === 0) return;

    if (gameState.chat.length > lastSeenChatCountRef.current) {
      const newMessages = gameState.chat.slice(lastSeenChatCountRef.current);
      lastSeenChatCountRef.current = gameState.chat.length;

      newMessages.forEach((msg) => {
        if (msg.type === 'system' || msg.type === 'night-action') {
          const lower = msg.text.toLowerCase();
          if (
            lower.includes('ldirildi') ||
            lower.includes('qatl') ||
            lower.includes('halok') ||
            lower.includes('otildi') ||
            lower.includes("yo'q qilindi")
          ) {
            soundEngine.playDeathSound();
          } else if (lower.includes('shildi') || lower.includes('kirdi')) {
            soundEngine.playJoinSound();
          } else if (lower.includes('lib') || lower.includes('durrang') || lower.includes('yutdi')) {
            soundEngine.playVictorySound();
          }
        }
      });

      const systemMsgs = newMessages.filter((m) => m.type === 'system' || m.type === 'night-action');
      if (systemMsgs.length > 0) {
        systemMsgs.forEach((msg) => {
          const toastId = Math.random().toString(36).substring(2);
          const newNotice: ToastNotice = {
            id: toastId,
            text: msg.text,
            type: msg.type as 'system' | 'night-action',
          };

          setToastNotices((prev) => [...prev, newNotice]);

          setTimeout(() => {
            setToastNotices((prev) => prev.filter((t) => t.id !== toastId));
          }, 5000);
        });
      }
    }

    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [gameState.chat]);

  const handleAction = async (targetPlayer: Player, actionType: string) => {
    const feedback = await onSendAction(targetPlayer.id, actionType);
    if (feedback) {
      setActionFeedback(feedback);
      setTimeout(() => setActionFeedback(null), 4000);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const getPhaseHeader = () => {
    if (gameState.phase === 'lobby') {
      return (
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#efe7d8] dark:bg-zinc-800 border border-[#cfc0a8] dark:border-zinc-700 text-[#3d342d] dark:text-zinc-200 text-xs font-bold whitespace-nowrap">
          <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span>KUTISH ZALI</span>
        </div>
      );
    }
    if (gameState.phase === 'night') {
      return (
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-950 border border-amber-500/40 text-amber-200 text-xs font-bold whitespace-nowrap">
          <Moon className="w-4 h-4 text-amber-400" />
          <span>TUN · Harakatlar</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/80 border border-amber-600/40 dark:border-amber-600/60 text-amber-900 dark:text-amber-200 text-xs font-bold whitespace-nowrap">
        <Sun className="w-4 h-4 text-amber-600 dark:text-amber-400" />
        <span>KUN · Muhokama</span>
      </div>
    );
  };

  const userChatMessages = gameState.chat.filter((m) => !m.type || m.type === 'user');

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 animate-fade-in relative">
      {/* Floating System Toast Notifications with Close Button */}
      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4 space-y-2 pointer-events-none">
        {toastNotices.map((toast) => (
          <div
            key={toast.id}
            className={`p-4 rounded-2xl border shadow-2xl backdrop-blur-md flex items-center gap-3 animate-fade-in pointer-events-auto ${
              toast.type === 'system'
                ? 'bg-red-950/95 border-red-600 text-red-100'
                : 'bg-zinc-900/95 border-amber-500/50 text-amber-100'
            }`}
          >
            <Bell className="w-5 h-5 shrink-0 text-amber-400" />
            <div className="flex-1 text-xs font-bold leading-relaxed">{toast.text}</div>
            <button
              type="button"
              onClick={() => setToastNotices((prev) => prev.filter((t) => t.id !== toast.id))}
              className="p-1.5 rounded-xl bg-black/40 hover:bg-black/70 text-zinc-300 hover:text-white transition-all pointer-events-auto shrink-0 border border-white/10 cursor-pointer"
              title="Yopish"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Top Header Controls */}
      <div className="bg-[#faf6ee]/92 dark:bg-zinc-900/90 backdrop-blur-md border border-[#d4c6ae] dark:border-amber-500/20 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onLeaveRoom}
            className="p-2.5 rounded-xl bg-[#ebe2d3] hover:bg-[#e1d5c1] dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[#1f1916] dark:text-zinc-200 transition-all border border-[#cfc0a8] dark:border-zinc-700 flex items-center gap-2 text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-red-700 dark:text-red-400" />
            <span>Chiqish</span>
          </button>

          {/* Sound Toggle Button */}
          <button
            type="button"
            onClick={() => {
              onToggleSound();
              if (!soundEnabled) {
                setTimeout(() => soundEngine.playTestSound(), 50);
              }
            }}
            className="p-2.5 rounded-xl bg-[#ebe2d3] hover:bg-[#e1d5c1] dark:bg-zinc-800 dark:hover:bg-zinc-700 border border-[#cfc0a8] dark:border-zinc-700 text-[#1f1916] dark:text-zinc-200 transition-all flex items-center gap-2 text-xs font-semibold cursor-pointer"
            title={soundEnabled ? "Ovozni o'chirish" : 'Ovozni yoqish'}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#7c6d61] dark:text-zinc-500" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? 'Ovoz Yoqilgan' : "Ovoz O'chirilgan"}</span>
          </button>

          <div>
            <h2 className="font-display text-lg font-bold text-[#1f1916] dark:text-white">
              {gameState.roomName}
            </h2>
            <p className="text-xs text-[#5c5047] dark:text-zinc-400 font-mono">
              O'yinchilar: {gameState.players.length} kishi
            </p>
          </div>
        </div>

        {/* Start Game, Add Bots, Restart & Timer Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {gameState.phase === 'lobby' && (
            <>
              <button
                type="button"
                onClick={onAddBots}
                className="px-4 py-2.5 bg-[#ebe2d3] hover:bg-[#e1d5c1] dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[#1f1916] dark:text-amber-200 font-bold text-xs rounded-xl border border-[#cfc0a8] dark:border-amber-500/30 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                title="Yakka o'ynash uchun botlar qo'shish"
              >
                <Bot className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>+5 Bot</span>
              </button>

              <button
                type="button"
                onClick={onStartGame}
                className="px-5 py-2.5 bg-red-700 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500 text-white font-bold text-xs rounded-xl border border-amber-400/40 shadow-lg shadow-red-950/40 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current text-amber-300" />
                <span>O'yinni Boshlash</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onRestartGame}
            className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
            title="Xonadagi o'yinni qayta boshlash"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart</span>
          </button>

          {getPhaseHeader()}

          {gameState.phase !== 'lobby' && (
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#efe7d8] dark:bg-zinc-950 border border-[#cfc0a8] dark:border-red-500/40 text-red-700 dark:text-red-400 font-mono font-bold text-base shadow-inner">
              <Clock className="w-4 h-4" />
              <span>{gameState.timeRemaining}s</span>
            </div>
          )}
        </div>
      </div>

      {/* Action Feedback Banner */}
      {actionFeedback && (
        <div className="p-4 rounded-xl bg-emerald-950/95 border border-emerald-600 text-emerald-100 text-xs font-bold flex items-center gap-3 shadow-lg">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Last Event Banner */}
      {gameState.lastEvent && (
        <div className="px-4 py-2.5 rounded-xl bg-[#faf6ee]/90 dark:bg-zinc-900/90 border border-[#d4c6ae] dark:border-amber-500/20 text-[#3d342d] dark:text-zinc-300 text-xs font-medium flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="text-[#6f6054] dark:text-zinc-400">Oxirgi voqea:</span>
          <span className="font-bold text-[#1f1916] dark:text-white">{gameState.lastEvent}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: User Role + Player Grid */}
        <div className="lg:col-span-2 space-y-6">
          {/* User Role Card */}
          {userRole && (
            <div className="relative overflow-hidden rounded-2xl bg-[#faf6ee]/92 dark:bg-zinc-900/90 backdrop-blur-md border border-[#d4c6ae] dark:border-amber-500/25 p-5 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#efe7d8] dark:bg-zinc-800 border border-[#d6c8b2] dark:border-amber-500/30 flex items-center justify-center text-4xl shadow-md">
                    {userRole.icon}
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#6f6054] dark:text-amber-400 uppercase tracking-wider">
                      Sizning Rolingiz
                    </div>
                    <h3 className="font-display text-xl font-black text-[#1f1916] dark:text-white">
                      {userRole.name}
                    </h3>
                    <div className="text-xs font-bold mt-0.5 text-red-700 dark:text-red-400">
                      {userRole.teamText}
                    </div>
                  </div>
                </div>

                {isDead && (
                  <div className="px-3 py-1.5 rounded-xl bg-red-100 dark:bg-red-950 border border-red-400 dark:border-red-800 text-red-800 dark:text-red-300 text-xs font-bold flex items-center gap-1.5">
                    <Skull className="w-4 h-4" /> Halok Bo'lgansiz
                  </div>
                )}
              </div>
              <p className="text-xs text-[#3d342d] dark:text-zinc-300 mt-3 pt-3 border-t border-[#e0d4c0] dark:border-zinc-800 leading-relaxed">
                {userRole.desc}
              </p>
            </div>
          )}

          {/* Players Grid Header */}
          <div className="flex items-center justify-between pb-2 border-b border-[#d4c6ae] dark:border-amber-500/20">
            <h3 className="text-sm font-bold text-[#1f1916] dark:text-white flex items-center gap-2 uppercase tracking-wider">
              <User className="w-4 h-4 text-red-700 dark:text-red-500" />
              O'yinchilar Ro'yxati
            </h3>
            <span className="text-xs font-mono text-[#5c5047] dark:text-zinc-400">
              {gameState.players.filter((p) => !p.isDead).length} / {gameState.players.length} tirik
            </span>
          </div>

          {/* Players Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {gameState.players.map((player) => {
              const isSelf = player.id === userId;
              const isSelected = selectedPlayerId === player.id;

              return (
                <div
                  key={player.id}
                  onClick={() => !player.isDead && setSelectedPlayerId(player.id)}
                  className={`relative p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col items-center text-center ${
                    player.isDead
                      ? 'bg-[#e8dfd0]/60 dark:bg-zinc-950/60 border-[#cfc0a8] dark:border-zinc-900 opacity-60 grayscale'
                      : isSelected
                      ? 'bg-red-50/95 dark:bg-red-950/45 border-red-600 dark:border-red-500 shadow-lg'
                      : 'bg-[#faf6ee]/92 dark:bg-zinc-900/90 border-[#d4c6ae] dark:border-zinc-800 hover:border-amber-600/50'
                  }`}
                >
                  {gameState.phase === 'day' && player.votes > 0 && (
                    <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-red-700 text-white text-[10px] font-bold font-mono shadow">
                      {player.votes} ovoz
                    </div>
                  )}

                  <div
                    className={`w-12 h-12 rounded-2xl mb-2 flex items-center justify-center text-2xl border ${
                      player.isDead
                        ? 'bg-[#e4dac8] dark:bg-zinc-900 border-[#cfc0a8] dark:border-zinc-800'
                        : 'bg-[#efe7d8] dark:bg-zinc-800 border-[#d6c8b2] dark:border-zinc-700'
                    }`}
                  >
                    {player.isDead ? '💀' : player.role?.icon || '👤'}
                  </div>

                  <div className="w-full">
                    <div className="font-bold text-[#1f1916] dark:text-white text-xs truncate">
                      {player.name} {isSelf && '(Siz)'}
                    </div>
                    <div className="text-[10px] text-[#6f6054] dark:text-zinc-500 font-mono mt-0.5">
                      {player.numId}
                    </div>
                  </div>

                  <div className="mt-2 text-[10px] font-semibold text-[#5c5047] dark:text-zinc-400">
                    {player.isDead ? (
                      <span className="text-red-700 dark:text-red-400">Halok bo'ldi</span>
                    ) : (
                      player.role?.name || '???'
                    )}
                  </div>

                  {/* Context Action Buttons */}
                  {!isDead && !player.isDead && !isSelf && (
                    <div className="mt-3 w-full pt-2 border-t border-[#e0d4c0] dark:border-zinc-800/80 space-y-1">
                      {gameState.phase === 'day' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAction(player, 'vote');
                          }}
                          className="w-full py-1.5 px-2 rounded-lg bg-red-700 hover:bg-red-600 text-white text-[11px] font-bold transition-all shadow cursor-pointer"
                        >
                          Ovoz berish
                        </button>
                      )}

                      {gameState.phase === 'night' && userRole && (
                        <>
                          {userRole.id === 'KOMISSAR' && (
                            <div className="grid grid-cols-2 gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAction(player, 'komissar_check');
                                }}
                                className="py-1 px-1 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" /> Tekshir
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAction(player, 'komissar_shoot');
                                }}
                                className="py-1 px-1 rounded-lg bg-red-700 hover:bg-red-600 text-white text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Crosshair className="w-3 h-3" /> Ot
                              </button>
                            </div>
                          )}

                          {userRole.id === 'DOKTOR' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction(player, 'doctor_heal');
                              }}
                              className="w-full py-1 px-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Heart className="w-3 h-3" /> Davolash
                            </button>
                          )}

                          {(userRole.id === 'MAFIA' || userRole.id === 'DON') && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction(player, 'mafia_kill');
                              }}
                              className="w-full py-1 px-2 rounded-lg bg-red-700 hover:bg-red-600 text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Skull className="w-3 h-3" /> O'ldirish
                            </button>
                          )}

                          {userRole.id === 'MANYK' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction(player, 'manyak_kill');
                              }}
                              className="w-full py-1 px-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold transition-all cursor-pointer"
                            >
                              Pichoqlash
                            </button>
                          )}

                          {userRole.id === 'MADAM' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction(player, 'madam_block');
                              }}
                              className="w-full py-1 px-2 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-[11px] font-bold transition-all cursor-pointer"
                            >
                              Bloklash
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Live Uzbek Chat Box */}
        <div className="bg-[#faf6ee]/92 dark:bg-zinc-900/90 backdrop-blur-md border border-[#d4c6ae] dark:border-amber-500/20 rounded-2xl p-4 flex flex-col h-[520px] shadow-xl">
          <div className="pb-3 border-b border-[#e0d4c0] dark:border-zinc-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1f1916] dark:text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-red-700 dark:text-red-500" />
              Jonli Chat (O'zbekcha)
            </h3>
            <span className="text-[10px] text-amber-700 dark:text-amber-400 font-mono uppercase font-bold">
              LIVE
            </span>
          </div>

          <div ref={chatScrollRef} className="flex-1 overflow-y-auto py-3 space-y-3 pr-1">
            {userChatMessages.length === 0 ? (
              <div className="text-center py-10 text-xs text-[#6f6054] dark:text-zinc-500">
                Hali xabarlar yo'q. Birinchi xabarni yozing!
              </div>
            ) : (
              userChatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="bg-[#efe7d8] dark:bg-zinc-950/85 border border-[#d6c8b2] dark:border-zinc-800/80 p-2.5 rounded-xl"
                >
                  <div className="text-[11px] font-bold text-red-700 dark:text-red-400 mb-0.5">
                    {msg.sender}
                  </div>
                  <p className="text-xs text-[#1f1916] dark:text-zinc-200 leading-relaxed">
                    {msg.text}
                  </p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleChatSubmit}
            className="pt-3 border-t border-[#e0d4c0] dark:border-zinc-800 flex gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isDead}
              placeholder={isDead ? "O'lganlar gapira olmaydi..." : 'Xabar yozing...'}
              className="flex-1 bg-[#efe7d8] dark:bg-zinc-950 border border-[#cfc0a8] dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-[#1f1916] dark:text-white placeholder-[#7c6d61] dark:placeholder-zinc-600 focus:outline-none focus:border-red-600 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isDead || !inputText.trim()}
              className="p-2.5 bg-red-700 hover:bg-red-600 text-white rounded-xl transition-all disabled:opacity-50 shadow cursor-pointer"
              aria-label="Yuborish"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
