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
    name: string;
    icon: string;
    team: string;
  };
  votes: number;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  type: 'system' | 'user' | 'night-action';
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
  phase: 'lobby' | 'night' | 'day';
}

export interface GameState {
  roomId: string;
  roomName: string;
  isFast: boolean;
  phase: 'lobby' | 'night' | 'day';
  timeRemaining: number;
  lastEvent: string;
  players: Player[];
  chat: ChatMessage[];
  userRole: Role | null;
}
