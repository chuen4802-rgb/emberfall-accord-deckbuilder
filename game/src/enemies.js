// enemies.js — original bestiary of the burning tower-city, with intent patterns.
// Each enemy cycles a readable move pattern; the intent shown above its head is
// exactly the move it will make, so the player plans around real information.

const E = (id, name, hp, art, scale, moves, tier) => ({ id, name, hp, art, scale, moves, tier });
const atk = (dmg, hits = 1) => ({ kind: 'attack', dmg, hits });
const def = (block) => ({ kind: 'defend', block });
const buff = (strength) => ({ kind: 'buff', strength });
const venom = (poison) => ({ kind: 'poison', poison });
const hex = (weak, vuln = 0) => ({ kind: 'hex', weak, vuln });
const rally = (strength, block) => ({ kind: 'rally', strength, block });

export const ENEMY_LIBRARY = [
  // ---- act one: the ashmarket stairs ----
  E('soot-imp', 'Soot Imp', [26, 32], 'imp', 0.92, [atk(6), atk(8), def(6)], 'normal'),
  E('candle-wraith', 'Candle Wraith', [30, 38], 'wraith', 1.0, [atk(7), venom(3), atk(9)], 'normal'),
  E('brass-beetle', 'Brass Beetle', [38, 46], 'beetle', 1.05, [def(9), atk(8), atk(11)], 'normal'),
  E('ledger-ghoul', 'Ledger Ghoul', [34, 42], 'ghoul', 1.0, [atk(5, 2), hex(1), atk(10)], 'normal'),
  // ---- act two: the bellfoundry ----
  E('foundry-hound', 'Foundry Hound', [44, 54], 'hound', 1.05, [atk(10), atk(6, 2), buff(2)], 'normal'),
  E('moth-priest', 'Moth Priest', [40, 48], 'moth', 1.02, [venom(4), atk(11), rally(2, 8)], 'normal'),
  E('anvil-golem', 'Anvil Golem', [58, 70], 'golem', 1.18, [def(14), atk(14), atk(9, 2)], 'normal'),
  E('glass-jester', 'Glass Jester', [42, 50], 'jester', 1.0, [atk(6, 3), hex(1, 1), atk(13)], 'normal'),
  // ---- act three: the sovereign's court ----
  E('pyre-knight', 'Pyre Knight', [62, 74], 'knight', 1.12, [atk(13), def(12), atk(8, 2), buff(3)], 'normal'),
  E('cinder-serpent', 'Cinder Serpent', [56, 68], 'serpent', 1.1, [venom(5), atk(12), atk(15)], 'normal'),
  E('choir-of-ash', 'Choir of Ash', [52, 62], 'choir', 1.08, [hex(2), atk(7, 2), rally(3, 10)], 'normal'),
  // ---- elites ----
  E('vault-warden', 'Vault Warden', [96, 110], 'golem', 1.32, [def(16), atk(15), atk(10, 2), buff(2)], 'elite'),
  E('widow-of-bells', 'Widow of Bells', [88, 102], 'moth', 1.28, [venom(6), atk(9, 2), hex(2, 1), atk(18)], 'elite'),
  E('duelist-ember', 'The Ember Duelist', [92, 106], 'knight', 1.3, [atk(8, 3), buff(2), atk(20), def(14)], 'elite'),
  // ---- the boss who ends the run ----
  E('pyre-sovereign', 'The Pyre Sovereign', [212, 212], 'sovereign', 1.38,
    [atk(15), rally(2, 16), atk(8, 3), venom(6), atk(21), hex(2, 2)], 'boss'),
];

export const ENEMIES_BY_ID = Object.fromEntries(ENEMY_LIBRARY.map((e) => [e.id, e]));

export function actOfFloor(floor) {
  if (floor <= 4) return 0;
  if (floor <= 9) return 1;
  return 2;
}

const ACT_POOLS = [
  ['soot-imp', 'candle-wraith', 'brass-beetle', 'ledger-ghoul'],
  ['foundry-hound', 'moth-priest', 'anvil-golem', 'glass-jester'],
  ['pyre-knight', 'cinder-serpent', 'choir-of-ash', 'foundry-hound'],
];
const ELITE_POOLS = [['vault-warden'], ['widow-of-bells'], ['duelist-ember', 'vault-warden']];

/** Pick an encounter for a room: 1-3 enemies scaled by floor and room kind. */
export function pickEncounter(rng, floor, kind) {
  if (kind === 'boss') return ['pyre-sovereign'];
  const act = actOfFloor(floor);
  if (kind === 'elite') {
    const elite = rng.pick(ELITE_POOLS[act]);
    return act >= 1 && rng.chance(0.6) ? [elite, rng.pick(ACT_POOLS[act])] : [elite];
  }
  const pool = ACT_POOLS[act];
  const count = floor === 0 ? 1 : rng.weighted([1, 2, 2, 3], (n) => (n === 3 && floor < 3 ? 0.2 : 1));
  return Array.from({ length: count }, () => rng.pick(pool));
}

/** Human-readable intent, shown in a pill above the enemy's head. */
export function intentLabel(move, enemy) {
  const str = enemy.strength || 0;
  switch (move.kind) {
    case 'attack': {
      let dmg = move.dmg + str;
      if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
      return { icon: '⚔', text: move.hits > 1 ? `Attack ${dmg}×${move.hits}` : `Attack ${dmg}`, tone: 'danger' };
    }
    case 'defend': return { icon: '🛡', text: `Defend +${move.block}`, tone: 'guard' };
    case 'buff': return { icon: '✦', text: `Buff +${move.strength} Str`, tone: 'buff' };
    case 'rally': return { icon: '✦', text: `Rally +${move.strength} Str`, tone: 'buff' };
    case 'poison': return { icon: '☠', text: `Poison ${move.poison}`, tone: 'venom' };
    case 'hex': return { icon: '◐', text: move.vuln ? 'Hex: Weak+Vuln' : `Hex: Weak ${move.weak}`, tone: 'hex' };
    default: return { icon: '?', text: 'Unknown', tone: 'buff' };
  }
}
