export type FactionId = 'player' | 'red' | 'green' | 'yellow' | 'neutral';

export type HexType = 'capital' | 'flag' | 'plains' | 'mountain' | 'forest';

export interface Faction {
  id: FactionId;
  name: string;
  color: string; // e.g., "#3b82f6" (Blue)
  accentColor: string; // e.g., "blue"
  textColor: string; // e.g., "text-blue-400"
  bgClass: string; // Tailwind class
  glowClass: string; // Tailwind class for glow shadow
  borderColor: string;
  gold: number;
  isEliminated: boolean;
  initialCapitalRow: number;
  initialCapitalCol: number;
}

export interface HexCell {
  id: string; // "r3-c4"
  row: number;
  col: number;
  ownerId: FactionId;
  type: HexType;
  units: number; // Unit count / strength (0 for neutral/empty)
  maxUnits: number; // Maximum limit for units on this cell (e.g., 20)
  name: string;
}

export interface SelectionState {
  selectedId: string | null;
  targetIds: string[]; // Valid neighbor targets for movement/attack
}

export interface GameLog {
  id: string;
  turn: number;
  factionId: FactionId;
  message: string;
  timestamp: string;
  type: 'conquest' | 'battle' | 'deploy' | 'elimination' | 'system';
}

export interface GameState {
  grid: HexCell[];
  factions: Record<FactionId, Faction>;
  currentTurn: number;
  maxTurns: number;
  logs: GameLog[];
  status: 'start' | 'playing' | 'ai-turn' | 'game-over';
  winnerId: FactionId | null;
  soundEnabled: boolean;
  selectedCellId: string | null;
  targetCells: string[];
}
