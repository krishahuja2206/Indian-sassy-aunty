
import { Skin, PowerupDef } from './types';

export const GAME_WIDTH = 1200;
export const GAME_HEIGHT = 800;

export const PERSPECTIVE_ORIGIN_Y = 250; // The horizon line
export const FLOOR_HEIGHT = GAME_HEIGHT - PERSPECTIVE_ORIGIN_Y;

export const AUNTY_SIZE = 120;
export const CHAPPAL_SIZE = 40;
export const DUDE_SIZE = 110; 
export const PARTICLE_SIZE = 10;
export const AUNTY_MAX_HP = 500; // Increased from 100 to 500 for maximum Aunty power

export const GRAVITY = 0.55; 
export const THROW_SPEED_Z = 0.028; 
export const SPAWN_RATE_INITIAL = 120; 
export const MIN_SPAWN_RATE = 5; // Reduced to 5 for insane density

export const SKINS: Skin[] = [
  // Aunties
  { id: 'aunty_default', name: 'Classic Dadi', emoji: '👵🏽', type: 'aunty', rarity: 'common', description: 'The OG.' },
  { id: 'aunty_cool', name: 'Drip Dadi', emoji: '😎', type: 'aunty', rarity: 'rare', description: 'She got that swag.' },
  { id: 'aunty_cyborg', name: 'Cyber-Masi', emoji: '🤖', type: 'aunty', rarity: 'legendary', description: 'Aim-assist enabled.' },
  { id: 'aunty_ninja', name: 'Shinobi Mom', emoji: '🥷', type: 'aunty', rarity: 'legendary', description: 'Silent but deadly.' },
  { id: 'aunty_clown', name: 'Joker Aunty', emoji: '🤡', type: 'aunty', rarity: 'rare', description: 'We live in a society.' },
  { id: 'aunty_queen', name: 'Rani Sa', emoji: '👸', type: 'aunty', rarity: 'legendary', description: 'Yass Queen.' },
  
  // Chappals
  { id: 'chappal_default', name: 'Bata Slipper', emoji: '🩴', type: 'chappal', rarity: 'common', description: 'Reliable.' },
  { id: 'chappal_shoe', name: 'Air Jordan', emoji: '👟', type: 'chappal', rarity: 'rare', description: '+10 Speed.' },
  { id: 'chappal_heel', name: 'Gucci Heel', emoji: '👠', type: 'chappal', rarity: 'legendary', description: 'Critical Damage.' },
  { id: 'chappal_brick', name: 'The Brick', emoji: '🧱', type: 'chappal', rarity: 'rare', description: 'Heavy hitter.' },
  { id: 'chappal_rocket', name: 'Rocket', emoji: '🚀', type: 'chappal', rarity: 'legendary', description: 'To the moon!' },
  { id: 'chappal_fish', name: 'The Fish', emoji: '🐟', type: 'chappal', rarity: 'rare', description: 'Slap happy.' },
];

export const POWERUPS: PowerupDef[] = [
  { id: 'BOMB', name: 'Chappal Nuke', cost: 10, icon: '💣', description: 'Sab Saaf' },
  { id: 'RAPID_FIRE', name: 'Machine Gun', cost: 50, icon: '🔫', description: 'Dhaai Dhaai' },
  { id: 'APPA_STUN', name: 'Summon Appa', cost: 100, icon: '👨🏻', description: 'Baap ko bulao' },
];

export const REVIVE_COST_BASE = 20;

export const LOOTBOX_PRICE = 50;

export const DUDE_EMOJIS = ["🥶", "🤠", "👺", "👽", "👿", "🧟", "🧛", "👮‍♂️", "🦹‍♂️", "🦍", "🕴️"]; 
export const BOSS_EMOJIS = ["👹", "🦾", "🦖", "🧟‍♂️"];
export const HIT_EMOJIS = ["💥", "💀", "👋", "🤕", "😵", "💫"];

export const COLORS = {
  primary: '#f97316', 
  secondary: '#8b5cf6', 
  background: '#1e293b',
  text: '#f8fafc',
  neonPink: '#ff00ff',
  neonBlue: '#00ffff',
  grid: '#94a3b8',
  ghostChappal: '#4ade80'
};

export const FAKE_USERNAMES = [
  "Pappu_Shooter", "Badmash_007", "Rocky_Bhai", "Munna_Bhaiya", 
  "System_Hang", "Desi_Kalakaar", "Chai_Lover", "VadaPav_King",
  "Papa_Ki_Pari", "Gunda_No1", "Bhai_Ka_Fan", "Chapri_Gang"
];
