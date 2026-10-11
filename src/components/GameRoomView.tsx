import React, { useState, useEffect, useRef } from 'react';
import { GameState, Player, Role } from '../types';
import { soundEngine } from '../utils/sound';
import {
  Moon,
  Sun,
  Clock,
  Send,
  Skull,
  Shield,
  Crosshair,
  Heart,
  Eye,
  LogOut,
  AlertTriangle,
  User,
  CheckCircle2,
  Lock,
  MessageSquare,
  Sparkles,
  Volume2,
  VolumeX,
  Play,
  Bell,
  RotateCcw,
  X,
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

  // Sync sound engine enabled flag
  useEffect(() => {
    soundEngine.enabled = soundEnabled;
  }, [soundEnabled]);

  // Phase transition sounds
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

  // Track system & night-action messages to display as toasts and play event audio
  useEffect(() => {
    if (!gameState.chat || gameState.chat.length === 0) return;

    if (gameState.chat.length > lastSeenChatCountRef.current) {
      const newMessages = gameState.chat.slice(lastSeenChatCountRef.current);
      lastSeenChatCountRef.current = gameState.chat.length;

      // Audio triggers for chat events
      newMessages.forEach(msg => {
        if (msg.type === 'system' || msg.type === 'night-action') {
          const lower = msg.text.toLowerCase();
          if (
            lower.includes('ldirildi') ||
            lower.includes('qatl') ||
            lower.includes('halok') ||
            lower.includes('otildi') ||
            lower.includes('yo\'q qilindi')
          ) {
            soundEngine.playDeathSound();
          } else if (lower.includes('shildi') || lower.includes('kirdi')) {
            soundEngine.playJoinSound();
          } else if (lower.includes('lib') || lower.includes('durrang') || lower.includes('yutdi')) {
            soundEngine.playVictorySound();
          }
        }
      });

      const systemMsgs = newMessages.filter(m => m.type === 'system' || m.type === 'night-action');
      if (systemMsgs.length > 0) {
        systemMsgs.forEach(msg => {
          const toastId = Math.random().toString(36).substring(2);
          const newNotice: ToastNotice = {
            id: toastId,
            text: msg.text,
            type: msg.type as 'system' | 'night-action',
          };

          setToastNotices(prev => [...prev, newNotice]);

          // Auto remove after 5 seconds
          setTimeout(() => {
            setToastNotices(prev => prev.filter(t => t.id !== toastId));
          }, 5000);
        });
      }
    }

    // Scroll chat container without scrolling main window viewport!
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
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-bold">
          <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
          <span>KUTISH ZALI</span>
        </div>
      );
    }
    if (gameState.phase === 'night') {
      return (
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-950/80 border border-indigo-700/80 text-indigo-200 text-xs font-bold">
          <Moon className="w-4 h-4 text-indigo-400 animate-pulse" />
          <span>TUN - Tungi Harakatlar</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-950/80 border border-amber-700/80 text-amber-200 text-xs font-bold">
        <Sun className="w-4 h-4 text-amber-400 animate-spin-slow" />
        <span>KUN - Muhokama va Ovoz Berish</span>
      </div>
    );
  };

  // Filter chat messages to display ONLY user messages in the chat box
  const userChatMessages = gameState.chat.filter(m => !m.type || m.type === 'user');

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 animate-fade-in relative">
      {/* Night Visual Ambient Animation */}
      {gameState.phase === 'night' && (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/40 via-purple-950/20 to-black/70 animate-pulse" />
          <div className="absolute top-10 left-1/4 w-80 h-80 bg-indigo-500/15 rounded-full blur-3xl animate-ping" />
          <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl animate-pulse" />
        </div>
      )}

      {/* Day Visual Ambient Animation */}
      {gameState.phase === 'day' && (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-amber-950/30 via-amber-900/15 to-black/50 animate-pulse" />
          <div className="absolute top-0 right-1/3 w-96 h-96 bg-amber-400/15 rounded-full blur-3xl animate-pulse" />
        </div>
      )}

      {/* Floating System Toast Notifications with Close Button */}
      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4 space-y-2 pointer-events-none">
        {toastNotices.map((toast) => (
          <div
            key={toast.id}
            className={`p-4 rounded-2xl border shadow-2xl backdrop-blur-md flex items-center gap-3 animate-fade-in pointer-events-auto ${
              toast.type === 'system'
                ? 'bg-red-950/90 border-red-700 text-red-100'
                : 'bg-indigo-950/90 border-indigo-700 text-indigo-100'
            }`}
          >
            <Bell className="w-5 h-5 shrink-0 text-amber-400 animate-bounce" />
            <div className="flex-1 text-xs font-bold leading-relaxed">{toast.text}</div>
            <button
              onClick={() => setToastNotices(prev => prev.filter(t => t.id !== toast.id))}
              className="p-1.5 rounded-xl bg-black/40 hover:bg-black/70 text-zinc-300 hover:text-white transition-all pointer-events-auto shrink-0 border border-white/10"
              title="Yopish"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Top Header Controls */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-xl relative z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={onLeaveRoom}
            className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all border border-zinc-700 flex items-center gap-2 text-xs font-semibold"
          >
            <LogOut className="w-4 h-4 text-red-400" />
            <span>Chiqish</span>
          </button>

          {/* Sound Toggle Button in Room */}
          <button
            onClick={() => {
              onToggleSound();
              if (!soundEnabled) {
                setTimeout(() => soundEngine.playTestSound(), 50);
              }
            }}
            className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 hover:text-white transition-all flex items-center gap-2 text-xs font-semibold"
            title={soundEnabled ? "Ovozni o'chirish" : "Ovozni yoqish"}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-zinc-500" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? "Ovoz Yoqilgan" : "Ovoz O'chirilgan"}</span>
          </button>

          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              {gameState.roomName}
            </h2>
            <p className="text-xs text-zinc-400">
              O'yinchilar: {gameState.players.length} kishi
            </p>
          </div>
        </div>

        {/* Start Game, Restart & Timer Controls */}
        <div className="flex items-center gap-3">
          {gameState.phase === 'lobby' && (
            <button
              onClick={onStartGame}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-lg shadow-emerald-950/50 transition-all flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>O'yinni Boshlash</span>
            </button>
          )}

          {/* Restart Room Button */}
          <button
            onClick={onRestartGame}
            className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-amber-950/50 transition-all flex items-center gap-2"
            title="Xonadagi o'yinni qayta boshlash"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart</span>
          </button>

          {getPhaseHeader()}

          {gameState.phase !== 'lobby' && (
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-red-400 font-mono font-bold text-base shadow-inner">
              <Clock className="w-4 h-4 animate-pulse" />
              <span>{gameState.timeRemaining}s</span>
            </div>
          )}
        </div>
      </div>

      {/* Action Feedback Banner */}
      {actionFeedback && (
        <div className="p-4 rounded-xl bg-emerald-950/90 border border-emerald-700 text-emerald-200 text-xs font-bold flex items-center gap-3 shadow-lg animate-bounce-short">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Last Event Banner */}
      {gameState.lastEvent && (
        <div className="px-4 py-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-300 text-xs font-medium flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-zinc-400">Oxirgi voqea:</span>
          <span className="font-bold text-white">{gameState.lastEvent}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: User Role + Player Grid */}
        <div className="lg:col-span-2 space-y-6">
          {/* User Role Card */}
          {userRole && (
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-zinc-900 via-zinc-900 to-zinc-950 border border-zinc-800 p-5 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-4xl shadow-md">
                    {userRole.icon}
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                      Sizning Rolingiz
                    </div>
                    <h3 className="text-xl font-black text-white">{userRole.name}</h3>
                    <div className="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold mt-1 bg-red-950 text-red-300 border border-red-800">
                      {userRole.teamText}
                    </div>
                  </div>
                </div>

                {isDead && (
                  <div className="px-3 py-1.5 rounded-xl bg-red-950 border border-red-800 text-red-400 text-xs font-bold flex items-center gap-1.5">
                    <Skull className="w-4 h-4" /> Halok Bo'lgansiz
                  </div>
                )}
              </div>
              <p className="text-xs text-zinc-300 mt-3 pt-3 border-t border-zinc-800 leading-relaxed">
                {userRole.desc}
              </p>
            </div>
          )}

          {/* Players Grid Header */}
          <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wider">
              <User className="w-4 h-4 text-red-500" />
              O'yinchilar Ro'yxati
            </h3>
            <span className="text-xs text-zinc-400">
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
                      ? 'bg-zinc-950/60 border-zinc-900 opacity-60 grayscale'
                      : isSelected
                      ? 'bg-red-950/40 border-red-500 shadow-lg shadow-red-950/50 scale-[1.02]'
                      : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  {/* Vote Count Badge */}
                  {gameState.phase === 'day' && player.votes > 0 && (
                    <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black shadow">
                      {player.votes} ovoz
                    </div>
                  )}

                  {/* Avatar Icon */}
                  <div
                    className={`w-12 h-12 rounded-2xl mb-2 flex items-center justify-center text-2xl border ${
                      player.isDead
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-600'
                        : 'bg-zinc-800 border-zinc-700'
                    }`}
                  >
                    {player.isDead ? '💀' : player.role?.icon || '👤'}
                  </div>

                  <div className="w-full">
                    <div className="font-bold text-white text-xs truncate">
                      {player.name} {isSelf && '(Siz)'}
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono mt-0.5">
                      {player.numId}
                    </div>
                  </div>

                  {/* Role Name if revealed or dead */}
                  <div className="mt-2 text-[10px] font-semibold text-zinc-400">
                    {player.isDead ? (
                      <span className="text-red-400">Halok bo'ldi</span>
                    ) : (
                      player.role?.name || '???'
                    )}
                  </div>

                  {/* Context Action Buttons */}
                  {!isDead && !player.isDead && !isSelf && (
                    <div className="mt-3 w-full pt-2 border-t border-zinc-800/80 space-y-1">
                      {gameState.phase === 'day' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAction(player, 'vote');
                          }}
                          className="w-full py-1 px-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold transition-all shadow"
                        >
                          Ovoz berish
                        </button>
                      )}

                      {gameState.phase === 'night' && userRole && (
                        <>
                          {userRole.id === 'KOMISSAR' && (
                            <div className="grid grid-cols-2 gap-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAction(player, 'komissar_check');
                                }}
                                className="py-1 px-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold flex items-center justify-center gap-1"
                              >
                                <Eye className="w-3 h-3" /> Tekshir
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAction(player, 'komissar_shoot');
                                }}
                                className="py-1 px-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold flex items-center justify-center gap-1"
                              >
                                <Crosshair className="w-3 h-3" /> Ot
                              </button>
                            </div>
                          )}

                          {userRole.id === 'DOKTOR' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction(player, 'doctor_heal');
                              }}
                              className="w-full py-1 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1"
                            >
                              <Heart className="w-3 h-3" /> Davolash
                            </button>
                          )}

                          {(userRole.id === 'MAFIA' || userRole.id === 'DON') && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction(player, 'mafia_kill');
                              }}
                              className="w-full py-1 px-2 rounded-lg bg-red-700 hover:bg-red-600 text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1"
                            >
                              <Skull className="w-3 h-3" /> O'ldirish
                            </button>
                          )}

                          {userRole.id === 'MANYK' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction(player, 'manyak_kill');
                              }}
                              className="w-full py-1 px-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold transition-all"
                            >
                              Pichoqlash
                            </button>
                          )}

                          {userRole.id === 'MADAM' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAction(player, 'madam_block');
                              }}
                              className="w-full py-1 px-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold transition-all"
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
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col h-[520px] shadow-xl">
          <div className="pb-3 border-b border-zinc-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-red-500" />
              Jonli Chat (O'zbekcha)
            </h3>
            <span className="text-[10px] text-zinc-500 font-mono uppercase">LIVE</span>
          </div>

          {/* Chat Messages Scroll */}
          <div ref={chatScrollRef} className="flex-1 overflow-y-auto py-3 space-y-3 pr-1">
            {userChatMessages.length === 0 ? (
              <div className="text-center py-10 text-xs text-zinc-600">
                Hali xabarlar yo'q. Birinchi xabarni yozing!
              </div>
            ) : (
              userChatMessages.map((msg) => (
                <div key={msg.id} className="bg-zinc-950/80 border border-zinc-800/80 p-2.5 rounded-xl">
                  <div className="text-[11px] font-bold text-red-400 mb-0.5">
                    {msg.sender}
                  </div>
                  <p className="text-xs text-zinc-200 leading-relaxed">{msg.text}</p>
                </div>
              ))
            )}
          </div>

          {/* Chat Input */}
          <form onSubmit={handleChatSubmit} className="pt-3 border-t border-zinc-800 flex gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isDead}
              placeholder={isDead ? "O'lganlar gapira olmaydi..." : "Xabar yozing..."}
              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-red-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isDead || !inputText.trim()}
              className="p-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl transition-all disabled:opacity-50 shadow"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
