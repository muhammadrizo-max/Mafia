export interface Role {
  id: string;
  name: string;
  team: 'mafia' | 'citizens' | 'neutral';
  teamText: string;
  icon: string;
  desc: string;
}

export interface Player {
  id: string;
  name: string;
  numId: string;
  isDead: boolean;
  isUser: boolean;
  role: {
    id?: string;
    name: string;
    icon: string;
    team: string;
  };
  votes: number;
}

export interface ChatMessage {
  id: string;
  sender: string;
  senderId?: string;
  text: string;
  type: 'system' | 'user' | 'night-action' | 'mafia-chat';
  timestamp: number;
}

export interface RoomSummary {
  id: string;
  name: string;
  type: string;
  badge: string;
  max_players: number;
  current_players_count: number;
  is_fast: boolean;
  isDefault: boolean;
  isPrivate: boolean;
  roomCode: string;
  invitedUsers: string[];
  creatorId: string;
  phase: 'lobby' | 'night' | 'day';
}

export interface GameState {
  roomId: string;
  roomName: string;
  roomCode: string;
  isFast: boolean;
  isDefault: boolean;
  isPrivate: boolean;
  invitedUsers: string[];
  creatorId: string;
  phase: 'lobby' | 'night' | 'day';
  timeRemaining: number;
  lastEvent: string;
  players: Player[];
  chat: ChatMessage[];
  userRole: Role | null;
  selectedTargetId: string | null;
  mafiaAdvantage: number; // -1 (Citizens dominating) to +1 (Mafia dominating)
}
