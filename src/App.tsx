import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { LobbyView } from './components/LobbyView';
import { GameRoomView } from './components/GameRoomView';
import { RolesModal } from './components/RolesModal';
import { CreateRoomModal } from './components/CreateRoomModal';
import { RoomSummary, GameState, Role } from './types';
import { soundEngine } from './utils/sound';

export default function App() {
  const [userName, setUserName] = useState<string>(() => {
    return localStorage.getItem('mafia_user_name') || `O'yinchi_${Math.floor(100 + Math.random() * 900)}`;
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
  const [roles, setRoles] = useState<Record<string, Role>>({});

  const [isRolesOpen, setIsRolesOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);

  useEffect(() => {
    localStorage.setItem('mafia_user_name', userName);
  }, [userName]);

  useEffect(() => {
    soundEngine.enabled = soundEnabled;
  }, [soundEnabled]);

  // Fetch Roles
  useEffect(() => {
    fetch('/api/roles')
      .then((res) => res.json())
      .then((data) => {
        if (data.roles) {
          setRoles(data.roles);
        }
      })
      .catch((err) => console.error('Roles load error:', err));
  }, []);

  // Fetch Rooms
  const fetchRooms = useCallback(async () => {
    setIsLoadingRooms(true);
    try {
      const res = await fetch('/api/rooms');
      const data = await res.json();
      if (data.rooms) {
        setRooms(data.rooms);
      }
    } catch (err) {
      console.error('Fetch rooms error:', err);
    } finally {
      setIsLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    if (!activeRoomId) {
      fetchRooms();
      const timer = setInterval(fetchRooms, 5000);
      return () => clearInterval(timer);
    }
  }, [activeRoomId, fetchRooms]);

  // Poll Game State when in room
  useEffect(() => {
    if (!activeRoomId) return;

    const pollGameState = async () => {
      try {
        const res = await fetch(`/api/game/state?roomId=${activeRoomId}&userId=${userId}`);
        if (!res.ok) {
          setActiveRoomId(null);
          return;
        }
        const data = await res.json();
        setGameState(data);
      } catch (err) {
        console.error('Poll state error:', err);
      }
    };

    pollGameState();
    const interval = setInterval(pollGameState, 1000);
    return () => clearInterval(interval);
  }, [activeRoomId, userId]);

  // Join Room Handler
  const handleJoinRoom = async (roomId: string) => {
    try {
      const res = await fetch('/api/rooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId,
          userId,
          userName,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setActiveRoomId(roomId);
      } else {
        alert(data.error || 'Xonaga kirib bo\'lmadi');
      }
    } catch (err) {
      console.error('Join room error:', err);
    }
  };

  // Create Room Handler
  const handleCreateRoom = async (name: string, maxPlayers: number, type: string) => {
    try {
      const res = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          max_players: maxPlayers,
          type,
        }),
      });

      const data = await res.json();
      if (data.success && data.room) {
        await handleJoinRoom(data.room.id);
      }
    } catch (err) {
      console.error('Create room error:', err);
    }
  };

  // Send Action Handler
  const handleSendAction = async (targetId: string, actionType: string) => {
    if (!activeRoomId) return;
    try {
      const res = await fetch('/api/game/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: activeRoomId,
          userId,
          targetId,
          actionType,
        }),
      });
      const data = await res.json();
      return data.message;
    } catch (err) {
      console.error('Send action error:', err);
    }
  };

  // Send Chat Message Handler
  const handleSendMessage = async (text: string) => {
    if (!activeRoomId) return;
    try {
      await fetch('/api/game/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: activeRoomId,
          userId,
          text,
        }),
      });
    } catch (err) {
      console.error('Send message error:', err);
    }
  };

  // Leave Room Handler
  const handleLeaveRoom = async () => {
    if (activeRoomId) {
      try {
        await fetch('/api/game/leave', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId: activeRoomId,
            userId,
          }),
        });
      } catch (err) {
        console.error('Leave room error:', err);
      }
    }
    setActiveRoomId(null);
    setGameState(null);
  };

  // Delete Room Handler
  const handleDeleteRoom = async (roomId: string) => {
    try {
      const res = await fetch('/api/rooms/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId }),
      });
      const data = await res.json();
      if (data.success) {
        fetchRooms();
      }
    } catch (err) {
      console.error('Delete room error:', err);
    }
  };

  // Start Game Handler
  const handleStartGame = async () => {
    if (!activeRoomId) return;
    try {
      await fetch('/api/game/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: activeRoomId }),
      });
    } catch (err) {
      console.error('Start game error:', err);
    }
  };

  // Restart Game Handler
  const handleRestartGame = async () => {
    if (!activeRoomId) return;
    try {
      await fetch('/api/game/restart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: activeRoomId }),
      });
    } catch (err) {
      console.error('Restart game error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-red-600 selection:text-white">
      {/* Top Navigation */}
      <Navbar
        userName={userName}
        setUserName={setUserName}
        onOpenRoles={() => setIsRolesOpen(true)}
      />

      {/* Main View Area */}
      <main className="pb-12">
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
  );
}
