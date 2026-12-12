// relics.js — twelve relics with real, hook-driven effects, plus the potion rack.
// Relics are shown in the top bar; hovering one shows its text. Hooks are read
// by combat.js (fight start / turn start / kill) and run.js (rewards, shop).

const R = (id, name, glyph, color, text, hooks) => ({ id, name, glyph, color, text, hooks });

export const RELIC_LIBRARY = [
  R('ember-compass', 'Ember Compass', '✦', '#ffb347', 'Start each fight with 8 Block.', { startBlock: 8 }),
  R('oath-ring', 'Oath Ring', '◎', '#57b8ff', 'Start each fight with +1 Strength.', { startStrength: 1 }),
  R('candle-of-hours', 'Candle of Hours', '☀', '#ffc857', 'Draw 2 extra cards on turn 1.', { firstDraw: 2 }),
  R('bellows-heart', 'Bellows Heart', '♥', '#e8455a', '+1 Energy on turn 1 of each fight.', { firstEnergy: 1 }),
  R('pilgrim-flask', 'Pilgrim Flask', '✚', '#7ee081', 'Heal 6 HP after every fight.', { healAfter: 6 }),
  R('gilded-ledger', 'Gilded Ledger', '▤', '#ffc857', 'Gain 30% more gold from fights.', { goldBonus: 0.3 }),
  R('serpent-tooth', 'Serpent Tooth', '☠', '#2ee6c8', 'Your first Poison each fight is doubled.', { poisonDouble: true }),
  R('thorn-brooch', 'Thorn Brooch', '✿', '#7ee081', 'Attackers take 3 damage.', { thorns: 3 }),
  R('tower-key', 'Tower Key', '♜', '#9b6bff', '+12 Max HP. Gain a potion slot.', { maxHp: 12, potionSlot: 1 }),
  R('ashen-mirror', 'Ashen Mirror', '◐', '#a9f5e6', 'Block is kept between turns (half).', { keepBlock: true }),
  R('war-drum', 'War Drum', '◉', '#ff7a2f', 'Elites and the boss take 12 damage at fight start.', { eliteStrike: 12 }),
  R('phoenix-down', 'Phoenix Down', '♡', '#ffb347', 'Once per run, survive death at 20 HP.', { revive: 20 }),
];

export const RELICS_BY_ID = Object.fromEntries(RELIC_LIBRARY.map((r) => [r.id, r]));

export function relicHooks(relicIds) {
  const hooks = {};
  for (const id of relicIds) {
    const relic = RELICS_BY_ID[id];
    if (!relic) continue;
    for (const [k, v] of Object.entries(relic.hooks)) {
      hooks[k] = typeof v === 'number' ? (hooks[k] || 0) + v : v;
    }
  }
  return hooks;
}

const P = (id, name, glyph, color, text, fx) => ({ id, name, glyph, color, text, fx });

export const POTION_LIBRARY = [
  P('ember-draught', 'Ember Draught', '🔥', '#ff7a2f', 'Deal 16 damage to ALL enemies.', { dmgAll: 16 }),
  P('swift-tonic', 'Swift Tonic', '⚡', '#ffc857', 'Gain 2 Energy. Draw 2 cards.', { energy: 2, draw: 2 }),
  P('stone-skin', 'Stone Skin', '🛡', '#57b8ff', 'Gain 16 Block and 2 Strength.', { block: 16, strength: 2 }),
  P('mending-balm', 'Mending Balm', '✚', '#7ee081', 'Heal 22 HP.', { heal: 22 }),
  P('venom-vial', 'Venom Vial', '☠', '#2ee6c8', 'Apply 8 Poison to ALL enemies.', { poisonAll: 8 }),
];

export const POTIONS_BY_ID = Object.fromEntries(POTION_LIBRARY.map((p) => [p.id, p]));
