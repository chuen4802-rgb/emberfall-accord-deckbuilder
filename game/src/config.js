// config.js — every tuning number and shared layout constant for Emberfall Accord.
// Pure data: no DOM, no state. Combat, rendering and input all read from here so
// balance and geometry can be changed in exactly one place.

export const VIEW = { width: 1280, height: 720 };

export const RUN = {
  maxHp: 72,
  startGold: 99,
  baseEnergy: 3,
  handSize: 5,
  potionSlots: 2,
  floors: 15, // rows of rooms below the boss
};

export const PALETTE = {
  ink: '#171126',
  deep: '#1d1533',
  panel: '#241a42',
  panelEdge: '#4a3577',
  parchment: '#f6e7c8',
  parchmentDim: '#d9c49a',
  ember: '#ff7a2f',
  emberBright: '#ffb347',
  gold: '#ffc857',
  teal: '#2ee6c8',
  tealDeep: '#0f8f7a',
  crimson: '#e8455a',
  violet: '#9b6bff',
  sky: '#57b8ff',
  leaf: '#7ee081',
  bone: '#efe6d5',
  muted: '#b8a8d9',
};

export const RARITY = {
  starter: { label: 'Starter', frame: '#8d7fb8', glow: '#cbbcf5' },
  common: { label: 'Common', frame: '#9fb4c7', glow: '#d7e6f2' },
  uncommon: { label: 'Uncommon', frame: '#2ee6c8', glow: '#a9f5e6' },
  rare: { label: 'Rare', frame: '#ffc857', glow: '#ffe9a8' },
  curse: { label: 'Curse', frame: '#5a2d43', glow: '#a85d7f' },
};

export const TYPE_STYLE = {
  attack: { label: 'ATTACK', color: '#e8455a' },
  skill: { label: 'SKILL', color: '#57b8ff' },
  power: { label: 'POWER', color: '#9b6bff' },
  curse: { label: 'CURSE', color: '#a85d7f' },
};

// Combat stage geometry (logical 1280x720 coordinates).
export const STAGE = {
  groundY: 442,
  playerX: 196,
  enemySlots: [724, 934, 1140], // centre x for 1..3 enemies, picked by count
  enemySlotsByCount: {
    1: [920],
    2: [800, 1064],
    3: [700, 922, 1144],
  },
  bossX: 940,
  handY: 714, // bottom edge of resting hand cards
  cardW: 144,
  cardH: 200,
  energyOrb: { x: 86, y: 542, r: 42 },
  drawPile: { x: 34, y: 612, w: 84, h: 92 },
  discardPile: { x: 1162, y: 612, w: 84, h: 92 },
  endTurn: { x: 1086, y: 512, w: 160, h: 56 },
};

export const MAP_VIEW = {
  left: 384,
  right: 896,
  top: 128,
  bottom: 664,
  nodeR: 17,
  bossR: 30,
};

export const NODE_STYLE = {
  battle: { glyph: '⚔', label: 'Battle', color: '#e8455a' },
  elite: { glyph: '♠', label: 'Elite — relic reward', color: '#ff7a2f' },
  rest: { glyph: '✚', label: 'Rest — heal or upgrade', color: '#7ee081' },
  event: { glyph: '?', label: 'Unknown event', color: '#9b6bff' },
  shop: { glyph: '◉', label: 'Shop — cards & relics', color: '#ffc857' },
  treasure: { glyph: '◆', label: 'Treasure — free relic', color: '#2ee6c8' },
  boss: { glyph: '♛', label: 'The Pyre Sovereign', color: '#ffb347' },
};

export const SHOP_PRICES = { common: 48, uncommon: 72, rare: 118, relic: 150, potion: 52, remove: 75 };
export const REWARD_GOLD = { battle: [14, 26], elite: [34, 52], boss: [120, 120] };
