
export enum GameStatus {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
}

export interface Position {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  x: number; // Screen X (0 to Width)
  y: number; // Screen Y (Horizon to Bottom)
  z: number; // Depth (0 = close, 1 = far)
  scale: number;
  width: number;
  height: number;
  color: string;
  emoji: string;
  markedForDeletion?: boolean;
}

export interface Aunty {
  x: number;
  y: number; // Fixed at bottom
  targetX: number; // For smooth movement
}

export interface Chappal extends Entity {
  vz: number; // Velocity into depth
  vx: number;
  rotation: number;
  rotationalSpeed: number;
  arcHeight: number; // Simulated height from ground
  vArc: number; // Velocity of arc
  isGhost?: boolean; // Is this thrown by a helper player?
  trail: Position[]; // For visual trails
}

export interface Dude extends Entity {
  speed: number;
  hp: number;
  maxHp: number;
  wiggleOffset: number;
  wiggleSpeed: number;
  isBoss?: boolean;
}

export interface Particle extends Entity {
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export interface Dust {
  id: string;
  x: number;
  y: number;
  size: number;
  speed: number;
  opacity: number;
  markedForDeletion?: boolean;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  vy: number;
  scale: number;
  markedForDeletion?: boolean;
}

export interface KillFeedItem {
  id: string;
  text: string;
  color: string;
  life: number;
}

export interface Skin {
  id: string;
  name: string;
  emoji: string;
  type: 'aunty' | 'chappal';
  rarity: 'common' | 'rare' | 'legendary';
  description: string;
}

export type PowerupType = 'BOMB' | 'RAPID_FIRE' | 'APPA_STUN';

export interface PowerupDef {
  id: PowerupType;
  name: string;
  cost: number;
  icon: string;
  description: string;
}

export interface GameState {
  score: number;
  highScore: number;
  coins: number; // Currency
  status: GameStatus;
  commentary: string;
  combo: number;
  wave: number;
  hp: number;
  maxHp: number;
  onlineCount: number;
  inventory: string[]; // List of unlocked skin IDs
  selectedAunty: string; // ID
  selectedChappal: string; // ID
  activePowerup: PowerupType | null;
  powerupEndTime: number;
}
