import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { LobbyView } from './components/LobbyView';
import { GameRoomView } from './components/GameRoomView';
import { RolesModal } from './components/RolesModal';
import { CreateRoomModal } from './components/CreateRoomModal';
import { AtmosphericBackground } from './components/AtmosphericBackground';
import { GameSkyBackground } from './components/GameSkyBackground';
import { RoomSummary, GameState, Role } from './types';
import { ROLES_DATA } from './data/roles';
import { gameApi, ensureDefaultRooms, normalizeNicknameKey } from './services/gameApi';
import { soundEngine } from './utils/sound';
import { AlertCircle, X } from 'lucide-react';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('mafia_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [userId] = useState<string>(() => {
    let id = localStorage.getItem('mafia_user_id');
    if (!id) {
      id = `user_${Math.random().toString(36).substring(2, 9)}`;
      localStorage.setItem('mafia_user_id', id);
    }
    return id;
  });

  const [userName, setUserName] = useState<string>(() => {
    return (
      localStorage.getItem('mafia_user_name') ||
      `Oyinchi_${Math.floor(1000 + Math.random() * 9000)}`
    );
  });

  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [roles] = useState<Record<string, Role>>(ROLES_DATA);

  const [isRolesOpen, setIsRolesOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const userNickKey = normalizeNicknameKey(userName);

  // Inside a game room, Day/Night phase drives the visual theme; in Lobby, user's Dark/Light choice drives it
  const inGameRoom = Boolean(activeRoomId && gameState);
  const effectiveDark = inGameRoom
    ? gameState?.phase !== 'day'
    : theme === 'dark';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', effectiveDark);
  }, [effectiveDark]);

  useEffect(() => {
    localStorage.setItem('mafia_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('mafia_user_name', userName);
  }, [userName]);

  useEffect(() => {
    soundEngine.enabled = soundEnabled;
  }, [soundEnabled]);

  // Ensure every visitor receives a globally unique nickname in Firestore
  useEffect(() => {
    const saved = localStorage.getItem('mafia_user_name') || undefined;
    gameApi
      .ensureUniqueNickname(userId, saved)
      .then((claimed) => {
        if (claimed.nick) {
          setUserName(claimed.nick);
          localStorage.setItem('mafia_user_name', claimed.nick);
        }
      })
      .catch(console.error);
  }, [userId]);

  // Seed default 6 rooms & subscribe to real-time shared rooms in Firestore
  useEffect(() => {
    ensureDefaultRooms().catch(console.error);
    const unsub = gameApi.subscribeRooms(
      (list) => {
        setRooms(list);
        setIsLoadingRooms(false);
        setErrorBanner(null);
      },
      () => {
        setIsLoadingRooms(false);
        setErrorBanner("Xonalar ro'yxatini yuklashda xatolik yuz berdi.");
      }
    );
    return () => unsub();
  }, []);

  // Real-time subscription to the active Game Room
  useEffect(() => {
    if (!activeRoomId) {
      setGameState(null);
      return;
    }

    const unsub = gameApi.subscribeGameRoom(
      activeRoomId,
      userId,
      (state) => {
        setGameState(state);
      },
      () => {
        setActiveRoomId(null);
        setGameState(null);
      }
    );

    return () => unsub();
  }, [activeRoomId, userId]);

  // Local 1s countdown smooth ticker + room clock / smart bot tick
  useEffect(() => {
    if (!activeRoomId) return;

    const timer = setInterval(() => {
      setGameState((prev) => {
        if (!prev || prev.phase === 'lobby' || prev.timeRemaining <= 0) return prev;
        return { ...prev, timeRemaining: Math.max(0, prev.timeRemaining - 1) };
      });
      gameApi.tickRoom(activeRoomId, false).catch(console.error);
    }, 1000);

    return () => clearInterval(timer);
  }, [activeRoomId]);

  const handleClaimNickname = async (desiredName: string) => {
    const res = await gameApi.claimNickname(userId, desiredName, userName);
    if (res.success && res.nick) {
      setUserName(res.nick);
      localStorage.setItem('mafia_user_name', res.nick);
    }
    return { success: res.success, error: res.error };
  };

  const handleRefreshRooms = useCallback(() => {
    setIsLoadingRooms(true);
    ensureDefaultRooms().finally(() => {
      setTimeout(() => setIsLoadingRooms(false), 350);
    });
  }, []);

  const handleJoinRoom = async (roomId: string) => {
    setErrorBanner(null);
    try {
      const data = await gameApi.joinRoom(roomId, userId, userName);
      if (data.success) {
        setActiveRoomId(roomId);
      } else {
        setErrorBanner(data.error || "Xonaga kirib bo'lmadi");
      }
    } catch (err) {
      console.error('Join room error:', err);
      setErrorBanner("Xonaga ulanishda xatolik yuz berdi");
    }
  };

  const handleCreateRoom = async (
    name: string,
    maxPlayers: number,
    type: string,
    isPrivate: boolean,
    invitedNicks: string[]
  ) => {
    setErrorBanner(null);
    try {
      const data = await gameApi.createRoom(name, maxPlayers, type, userId, isPrivate, invitedNicks);
      if (data.success && data.room) {
        await handleJoinRoom(data.room.id);
      } else {
        setErrorBanner("Yangi xona yaratib bo'lmadi");
      }
    } catch (err) {
      console.error('Create room error:', err);
      setErrorBanner('Xona yaratishda xatolik yuz berdi');
    }
  };

  const handleFindRoomByCode = async (code: string) => {
    return await gameApi.findRoomByCode(code);
  };

  const handleInviteUser = async (nickname: string) => {
    if (!activeRoomId) return { success: false, error: 'Xona faol emas' };
    return await gameApi.inviteUserToRoom(activeRoomId, nickname);
  };

  const handleSendAction = async (targetId: string, actionType: string) => {
    if (!activeRoomId) return;
    return await gameApi.sendAction(activeRoomId, userId, targetId, actionType);
  };

  const handleSendMessage = async (text: string, channel: 'public' | 'mafia' = 'public') => {
    if (!activeRoomId) return;
    await gameApi.sendMessage(activeRoomId, userId, text, channel);
  };

  const handleLeaveRoom = async () => {
    const leavingId = activeRoomId;
    setActiveRoomId(null);
    setGameState(null);
    if (leavingId) {
      await gameApi.leaveRoom(leavingId, userId);
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    setErrorBanner(null);
    const res = await gameApi.deleteRoom(roomId, userId);
    if (!res.success && res.error) {
      setErrorBanner(res.error);
    }
  };

  const handleStartGame = async () => {
    if (!activeRoomId) return;
    await gameApi.startGame(activeRoomId);
  };

  const handleRestartGame = async () => {
    if (!activeRoomId) return;
    await gameApi.restartGame(activeRoomId);
  };

  const handleAddBots = async () => {
    if (!activeRoomId) return;
    await gameApi.addBots(activeRoomId, 5);
  };

  const handleAdvancePhase = async () => {
    if (!activeRoomId) return;
    await gameApi.tickRoom(activeRoomId, true);
  };

  return (
    <div className="relative min-h-screen text-[#1f1916] dark:text-zinc-100 selection:bg-red-700 selection:text-white">
      {inGameRoom && gameState ? (
        <GameSkyBackground
          phase={gameState.phase}
          mafiaAdvantage={gameState.mafiaAdvantage}
        />
      ) : (
        <AtmosphericBackground theme={theme} />
      )}

      <div className="relative z-10 min-h-screen flex flex-col">
        <Navbar
          userName={userName}
          onClaimNickname={handleClaimNickname}
          onOpenRoles={() => setIsRolesOpen(true)}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          inGameRoom={inGameRoom}
          gamePhase={gameState?.phase}
        />

        {errorBanner && (
          <div className="max-w-7xl mx-auto w-full px-4 pt-4">
            <div className="p-3.5 rounded-xl bg-red-950/92 border border-red-600 text-red-100 text-xs font-semibold flex items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="p-1 rounded-lg hover:bg-black/30 cursor-pointer"
                aria-label="Yopish"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 pb-12">
          {inGameRoom && gameState ? (
            <GameRoomView
              gameState={gameState}
              userId={userId}
              onSendAction={handleSendAction}
              onSendMessage={handleSendMessage}
              onLeaveRoom={handleLeaveRoom}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled(!soundEnabled)}
              onStartGame={handleStartGame}
              onRestartGame={handleRestartGame}
              onAddBots={handleAddBots}
              onAdvancePhase={handleAdvancePhase}
              onInviteUser={handleInviteUser}
            />
          ) : (
            <LobbyView
              rooms={rooms}
              userId={userId}
              userNickKey={userNickKey}
              onJoinRoom={handleJoinRoom}
              onFindRoomByCode={handleFindRoomByCode}
              onOpenCreateModal={() => setIsCreateOpen(true)}
              onDeleteRoom={handleDeleteRoom}
              onRefresh={handleRefreshRooms}
              isLoading={isLoadingRooms}
            />
          )}
        </main>

        <RolesModal
          isOpen={isRolesOpen}
          onClose={() => setIsRolesOpen(false)}
          roles={roles}
        />

        <CreateRoomModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onCreate={handleCreateRoom}
        />
      </div>
    </div>
  );
}
