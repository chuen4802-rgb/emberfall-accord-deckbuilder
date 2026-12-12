// cards.js — the card library: 32 original cards across attack / skill / power.
// A card is pure data. combat.js interprets the effect fields; the printed text
// is generated from those same fields, so what a card says is what it does.
// Synergy threads: Burn stacking -> detonate, Block -> damage, Poison doubling,
// Vulnerable windows, Strength + multi-hit, draw/energy engines.

let nextUid = 1;
export function makeCardInstance(id, upgraded = false) {
  return { uid: nextUid++, id, upgraded };
}

const C = (id, name, cost, type, rarity, target, icon, hue, fx, up = {}, flavour = '') =>
  ({ id, name, cost, type, rarity, target, icon, hue, fx, up, flavour });

export const CARD_LIBRARY = [
  // ---- starters (the opening deck) ----
  C('ember-strike', 'Ember Strike', 1, 'attack', 'starter', 'enemy', 'sword', '#ff7a2f', { dmg: 6 }, { dmg: 9 }, 'The first clause of every pact.'),
  C('oath-guard', 'Oath Guard', 1, 'skill', 'starter', 'self', 'shield', '#57b8ff', { block: 5 }, { block: 8 }, 'A promise, kept in iron.'),
  C('kindle', 'Kindle', 1, 'attack', 'starter', 'enemy', 'flame', '#ffb347', { dmg: 4, burn: 2 }, { dmg: 6, burn: 3 }, 'Small fire, long memory.'),

  // ---- commons: the honest workhorses ----
  C('cinder-lash', 'Cinder Lash', 1, 'attack', 'common', 'enemy', 'chain', '#e8455a', { dmg: 7, weak: 1 }, { dmg: 10, weak: 2 }),
  C('ashen-ward', 'Ashen Ward', 1, 'skill', 'common', 'self', 'shield', '#9fb4c7', { block: 8 }, { block: 12 }),
  C('spark-dart', 'Spark Dart', 0, 'attack', 'common', 'enemy', 'bolt', '#ffc857', { dmg: 4 }, { dmg: 7 }),
  C('quick-study', 'Quick Study', 1, 'skill', 'common', 'self', 'eye', '#2ee6c8', { draw: 2 }, { draw: 3 }),
  C('iron-stance', 'Iron Stance', 1, 'skill', 'common', 'self', 'shield', '#57b8ff', { block: 6, draw: 1 }, { block: 9, draw: 1 }),
  C('venom-needle', 'Venom Needle', 1, 'attack', 'common', 'enemy', 'drop', '#7ee081', { dmg: 3, poison: 4 }, { dmg: 5, poison: 6 }),
  C('tripwire', 'Tripwire', 1, 'attack', 'common', 'enemy', 'chain', '#9b6bff', { dmg: 5, vuln: 2 }, { dmg: 8, vuln: 2 }),
  C('bell-toll', 'Bell Toll', 2, 'attack', 'common', 'all', 'bell', '#ffc857', { dmg: 7, aoe: true }, { dmg: 10, aoe: true }),
  C('second-wind', 'Second Wind', 1, 'skill', 'common', 'self', 'feather', '#7ee081', { energy: 1, draw: 1, exhaust: true }, { energy: 2, draw: 1, exhaust: true }),
  C('shoulder-check', 'Shoulder Check', 1, 'attack', 'common', 'enemy', 'shield', '#ff7a2f', { dmg: 5, block: 5 }, { dmg: 8, block: 8 }),

  // ---- uncommons: where plans start ----
  C('pyre-brand', 'Pyre Brand', 1, 'attack', 'uncommon', 'enemy', 'flame', '#ff5a2f', { dmg: 6, burn: 4 }, { dmg: 8, burn: 6 }),
  C('detonate', 'Detonate', 1, 'attack', 'uncommon', 'enemy', 'star', '#ffb347', { detonate: 3, exhaust: true }, { detonate: 4, exhaust: true }),
  C('bulwark-slam', 'Bulwark Slam', 2, 'attack', 'uncommon', 'enemy', 'shield', '#57b8ff', { blockDmg: true }, { blockDmg: true, cost: 1 }),
  C('serpent-pact', 'Serpent Pact', 1, 'skill', 'uncommon', 'enemy', 'drop', '#2ee6c8', { doublePoison: true }, { doublePoison: true, draw: 1 }),
  C('twin-fangs', 'Twin Fangs', 1, 'attack', 'uncommon', 'enemy', 'fang', '#e8455a', { dmg: 4, hits: 2 }, { dmg: 6, hits: 2 }),
  C('rally', 'Rally', 1, 'skill', 'uncommon', 'self', 'sun', '#ffc857', { strength: 2, exhaust: true }, { strength: 3, exhaust: true }),
  C('glass-dagger', 'Glass Dagger', 2, 'attack', 'uncommon', 'enemy', 'gem', '#a9f5e6', { dmg: 16, exhaust: true }, { dmg: 22, exhaust: true }),
  C('mist-veil', 'Mist Veil', 1, 'skill', 'uncommon', 'self', 'moon', '#9b6bff', { block: 7, weakAll: 1 }, { block: 10, weakAll: 2 }),
  C('blood-tithe', 'Blood Tithe', 1, 'attack', 'uncommon', 'enemy', 'drop', '#e8455a', { dmg: 9, heal: 4 }, { dmg: 13, heal: 6 }),
  C('ember-dance', 'Ember Dance', 1, 'skill', 'uncommon', 'self', 'flame', '#ff7a2f', { burnAll: 3, block: 4 }, { burnAll: 5, block: 6 }),
  C('patient-knife', 'Patient Knife', 1, 'attack', 'uncommon', 'enemy', 'sword', '#9fb4c7', { dmg: 11, retain: true }, { dmg: 16, retain: true }),

  // ---- rares: run-defining ----
  C('accord-heart', 'Accord Heart', 2, 'power', 'rare', 'self', 'crown', '#ffc857', { power: { energy: 1 } }, { cost: 1, power: { energy: 1 } }, 'The tower beats with you.'),
  C('thorn-covenant', 'Thorn Covenant', 1, 'power', 'rare', 'self', 'thorn', '#7ee081', { power: { thorns: 4 } }, { power: { thorns: 7 } }),
  C('storm-ledger', 'Storm Ledger', 2, 'power', 'rare', 'self', 'bolt', '#57b8ff', { power: { draw: 1 } }, { cost: 1, power: { draw: 1 } }),
  C('cataclysm', 'Cataclysm', 3, 'attack', 'rare', 'all', 'star', '#ff5a2f', { dmg: 18, aoe: true, burnAll: 4, exhaust: true }, { dmg: 26, aoe: true, burnAll: 6, exhaust: true }),
  C('executioners-seal', "Executioner's Seal", 2, 'attack', 'rare', 'enemy', 'key', '#e8455a', { dmg: 14, vuln: 3 }, { dmg: 20, vuln: 3 }),
  C('phoenix-vow', 'Phoenix Vow', 2, 'skill', 'rare', 'self', 'feather', '#ffb347', { heal: 14, block: 10, exhaust: true }, { heal: 20, block: 14, exhaust: true }),
  C('wildfire-rite', 'Wildfire Rite', 2, 'power', 'rare', 'self', 'flame', '#ff7a2f', { power: { burnAll: 2 } }, { cost: 1, power: { burnAll: 2 } }),
  C('mirror-aegis', 'Mirror Aegis', 2, 'skill', 'rare', 'self', 'gem', '#a9f5e6', { block: 16, draw: 2 }, { block: 22, draw: 2 }),

  // ---- curse (events can saddle you with it; shops can remove it) ----
  C('cinder-debt', 'Cinder Debt', 0, 'curse', 'curse', 'none', 'chain', '#a85d7f', { unplayable: true }, {}, 'It only grows heavier.'),
];

export const CARDS_BY_ID = Object.fromEntries(CARD_LIBRARY.map((c) => [c.id, c]));
export const REWARD_POOL = CARD_LIBRARY.filter((c) => ['common', 'uncommon', 'rare'].includes(c.rarity));

export function startingDeck() {
  return [
    ...Array.from({ length: 4 }, () => makeCardInstance('ember-strike')),
    ...Array.from({ length: 4 }, () => makeCardInstance('oath-guard')),
    ...Array.from({ length: 2 }, () => makeCardInstance('kindle')),
  ];
}

/** Resolve an instance to its effective definition (upgrade applied). */
export function cardDef(inst) {
  const base = CARDS_BY_ID[inst.id];
  if (!inst.upgraded) return { ...base, upgraded: false, displayName: base.name };
  const fx = { ...base.fx, ...(base.up.fx || {}) };
  for (const [k, v] of Object.entries(base.up)) if (k !== 'fx' && k !== 'cost') fx[k] = v;
  return {
    ...base, fx, upgraded: true,
    cost: base.up.cost !== undefined ? base.up.cost : base.cost,
    displayName: base.name + '+',
  };
}

/** Printed rules text, generated from the effect fields. Short lines, big type. */
export function cardText(def) {
  const f = def.fx;
  if (f.unplayable) return ['Unplayable.', 'A debt owed', 'to the fire.'];
  const lines = [];
  if (f.power) {
    if (f.power.energy) lines.push(`Gain +${f.power.energy} Energy`, 'every turn.');
    if (f.power.thorns) lines.push(`Attackers take`, `${f.power.thorns} damage.`);
    if (f.power.draw) lines.push(`Draw +${f.power.draw} card`, 'every turn.');
    if (f.power.burnAll) lines.push(`All enemies gain`, `${f.power.burnAll} Burn each turn.`);
  }
  if (f.blockDmg) lines.push('Deal damage equal', 'to your Block.');
  if (f.detonate) lines.push(`Detonate Burn:`, `deal ${f.detonate}× its stacks,`, 'then remove it.');
  if (f.doublePoison) lines.push("Double the target's", 'Poison.');
  if (f.dmg) {
    const hits = f.hits && f.hits > 1 ? ` × ${f.hits}` : '';
    lines.push(f.aoe ? `Deal ${f.dmg}${hits} damage` : `Deal ${f.dmg}${hits} damage.`);
    if (f.aoe) lines.push('to ALL enemies.');
  }
  if (f.block) lines.push(`Gain ${f.block} Block.`);
  if (f.burn) lines.push(`Apply ${f.burn} Burn.`);
  if (f.burnAll && !f.power) lines.push(`Apply ${f.burnAll} Burn`, 'to ALL enemies.');
  if (f.poison) lines.push(`Apply ${f.poison} Poison.`);
  if (f.vuln) lines.push(`Apply ${f.vuln} Vulnerable.`);
  if (f.weak) lines.push(`Apply ${f.weak} Weak.`);
  if (f.weakAll) lines.push(`Apply ${f.weakAll} Weak`, 'to ALL enemies.');
  if (f.strength) lines.push(`Gain ${f.strength} Strength.`);
  if (f.energy) lines.push(`Gain ${f.energy} Energy.`);
  if (f.draw) lines.push(`Draw ${f.draw} card${f.draw > 1 ? 's' : ''}.`);
  if (f.heal && def.type === 'attack') lines.push(`Heal ${f.heal} HP.`);
  if (f.heal && def.type !== 'attack') lines.push(`Heal ${f.heal} HP.`);
  if (f.retain) lines.push('Retain.');
  if (f.exhaust) lines.push('Exhaust.');
  return lines;
}

export function keywordNotes(def) {
  const f = def.fx;
  const notes = [];
  if (f.burn || f.burnAll || f.detonate) notes.push('Burn: damage each turn, then −1.');
  if (f.poison || f.doublePoison) notes.push('Poison: damage each turn, then −1.');
  if (f.vuln) notes.push('Vulnerable: takes +50% damage.');
  if (f.weak || f.weakAll) notes.push('Weak: deals −25% damage.');
  if (f.block || f.blockDmg) notes.push('Block: absorbs damage this turn.');
  if (f.exhaust) notes.push('Exhaust: gone for this fight.');
  if (f.retain) notes.push('Retain: stays in hand at end of turn.');
  return notes;
}
