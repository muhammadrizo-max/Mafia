import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { LobbyView } from './components/LobbyView';
import { GameRoomView } from './components/GameRoomView';
import { RolesModal } from './components/RolesModal';
import { CreateRoomModal } from './components/CreateRoomModal';
import { AtmosphericBackground } from './components/AtmosphericBackground';
import { RoomSummary, GameState, Role } from './types';
import { ROLES_DATA } from './data/roles';
import { gameApi } from './services/gameApi';
import { soundEngine } from './utils/sound';
import { AlertCircle, X } from 'lucide-react';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('mafia_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [userName, setUserName] = useState<string>(() => {
    return (
      localStorage.getItem('mafia_user_name') ||
      `O'yinchi_${Math.floor(100 + Math.random() * 900)}`
    );
  });

  const [userId] = useState<string>(() => {
    let id = localStorage.getItem('mafia_user_id');
    if (!id) {
      id = `user_${Math.random().toString(36).substring(2, 9)}`;
      localStorage.setItem('mafia_user_id', id);
    }
    return id;
  });

  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [roles, setRoles] = useState<Record<string, Role>>(ROLES_DATA);

  const [isRolesOpen, setIsRolesOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('mafia_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('mafia_user_name', userName);
  }, [userName]);

  useEffect(() => {
    soundEngine.enabled = soundEnabled;
  }, [soundEnabled]);

  // Load Roles (bundled immediately + sync with API if present)
  useEffect(() => {
    gameApi.getRoles().then((loadedRoles) => {
      if (loadedRoles && Object.keys(loadedRoles).length > 0) {
        setRoles(loadedRoles);
      }
    });
  }, []);

  // Fetch Rooms
  const fetchRooms = useCallback(async () => {
    setIsLoadingRooms(true);
    try {
      const list = await gameApi.getRooms();
      setRooms(list);
    } catch (err) {
      console.error('Fetch rooms error:', err);
    } finally {
      setIsLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    if (!activeRoomId) {
      fetchRooms();
      const timer = setInterval(fetchRooms, 4000);
      return () => clearInterval(timer);
    }
  }, [activeRoomId, fetchRooms]);

  // Poll Game State when in room
  const refreshActiveGameState = useCallback(
    async (roomId: string) => {
      const state = await gameApi.getGameState(roomId, userId);
      if (!state) {
        setActiveRoomId(null);
        setGameState(null);
        return;
      }
      setGameState(state);
    },
    [userId]
  );

  useEffect(() => {
    if (!activeRoomId) return;

    refreshActiveGameState(activeRoomId);
    const interval = setInterval(() => {
      refreshActiveGameState(activeRoomId);
    }, 1000);

    return () => clearInterval(interval);
  }, [activeRoomId, refreshActiveGameState]);

  // Join Room Handler
  const handleJoinRoom = async (roomId: string) => {
    setErrorBanner(null);
    try {
      const data = await gameApi.joinRoom(roomId, userId, userName);
      if (data.success) {
        setActiveRoomId(roomId);
        const state = await gameApi.getGameState(roomId, userId);
        if (state) {
          setGameState(state);
        }
      } else {
        setErrorBanner(data.error || "Xonaga kirib bo'lmadi");
      }
    } catch (err) {
      console.error('Join room error:', err);
      setErrorBanner("Xonaga ulanishda xatolik yuz berdi");
    }
  };

  // Create Room Handler -> creates room AND immediately enters it
  const handleCreateRoom = async (name: string, maxPlayers: number, type: string) => {
    setErrorBanner(null);
    try {
      const data = await gameApi.createRoom(name, maxPlayers, type);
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

  // Send Action Handler
  const handleSendAction = async (targetId: string, actionType: string) => {
    if (!activeRoomId) return;
    const msg = await gameApi.sendAction(activeRoomId, userId, targetId, actionType);
    await refreshActiveGameState(activeRoomId);
    return msg;
  };

  // Send Chat Message Handler
  const handleSendMessage = async (text: string) => {
    if (!activeRoomId) return;
    await gameApi.sendMessage(activeRoomId, userId, text);
    await refreshActiveGameState(activeRoomId);
  };

  // Leave Room Handler
  const handleLeaveRoom = async () => {
    if (activeRoomId) {
      await gameApi.leaveRoom(activeRoomId, userId);
    }
    setActiveRoomId(null);
    setGameState(null);
    fetchRooms();
  };

  // Delete Room Handler
  const handleDeleteRoom = async (roomId: string) => {
    const ok = await gameApi.deleteRoom(roomId);
    if (ok) {
      fetchRooms();
    }
  };

  // Start Game Handler
  const handleStartGame = async () => {
    if (!activeRoomId) return;
    await gameApi.startGame(activeRoomId);
    await refreshActiveGameState(activeRoomId);
  };

  // Restart Game Handler
  const handleRestartGame = async () => {
    if (!activeRoomId) return;
    await gameApi.restartGame(activeRoomId);
    await refreshActiveGameState(activeRoomId);
  };

  // Add Bots Handler
  const handleAddBots = async () => {
    if (!activeRoomId) return;
    await gameApi.addBots(activeRoomId, 5);
    await refreshActiveGameState(activeRoomId);
  };

  return (
    <div className="relative min-h-screen text-[#1f1916] dark:text-zinc-100 selection:bg-red-700 selection:text-white">
      {/* Animated Full-Screen Atmospheric Background */}
      <AtmosphericBackground theme={theme} />

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Top Navigation */}
        <Navbar
          userName={userName}
          setUserName={setUserName}
          onOpenRoles={() => setIsRolesOpen(true)}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        />

        {/* Inline Error Notification */}
        {errorBanner && (
          <div className="max-w-7xl mx-auto w-full px-4 pt-4">
            <div className="p-3.5 rounded-xl bg-red-950/90 border border-red-600 text-red-100 text-xs font-semibold flex items-center justify-between gap-3 shadow-lg">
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

        {/* Main View Area */}
        <main className="flex-1 pb-12">
          {activeRoomId && gameState ? (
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
            />
          ) : (
            <LobbyView
              rooms={rooms}
              onJoinRoom={handleJoinRoom}
              onOpenCreateModal={() => setIsCreateOpen(true)}
              onDeleteRoom={handleDeleteRoom}
              onRefresh={fetchRooms}
              isLoading={isLoadingRooms}
            />
          )}
        </main>

        {/* Modals */}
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
