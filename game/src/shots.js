// shots.js — deterministic screenshot staging via ?shot=cover|map|reward|boss.
// Each shot builds a real mid-run state through the game's own systems (newRun,
// createCombat, real decks/relics/piles), then freezes time so the render is
// stable. Nothing here is a fake picture: every number on screen is live state.

import { G, newRun, addRelic } from './run.js';
import { makeCardInstance } from './cards.js';
import { createCombat } from './combat.js';

function giveDeck(ids) {
  for (const [id, upgraded] of ids) G.run.deck.push(makeCardInstance(id, !!upgraded));
}

function setHand(combat, ids) {
  combat.hand = ids.map(([id, upgraded]) => makeCardInstance(id, !!upgraded));
}

function setPiles(combat, drawCount, discardCount) {
  const pool = G.run.deck.slice();
  combat.drawPile = pool.slice(0, drawCount);
  combat.discardPile = pool.slice(drawCount, drawCount + discardCount);
  combat.exhaustPile = pool.slice(drawCount + discardCount, drawCount + discardCount + 2);
}

function freeze(time = 2.35) {
  G.frozen = true;
  G.time = time;
  G.message = '';
  G.messageT = 0;
}

function burst(x, y, color, count = 26) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    G.fx.particles.push({
      x, y, vx: Math.cos(a) * (40 + (i % 5) * 26), vy: Math.sin(a) * (40 + (i % 5) * 26) - 30,
      r: 2 + (i % 3), color, life: 0.8, maxLife: 0.8,
    });
  }
}

function floater(text, x, y, color, size = 30) {
  G.fx.floaters.push({ text, x, y, color, size, life: 1.1, vy: -46 });
}

function markTrail(upToFloor) {
  const map = G.run.map;
  let node = map.floors[0][1] || map.floors[0][0];
  node.visited = true;
  while (node.floor < upToFloor && node.next.length) {
    node = map.byId[node.next[Math.min(1, node.next.length - 1)]];
    node.visited = true;
  }
  G.run.currentId = node.id;
  G.run.floor = node.floor;
  G.run.roomsCleared = upToFloor;
  return node;
}

function stageCover(seed) {
  newRun(seed);
  giveDeck([['twin-fangs', 1], ['pyre-brand'], ['detonate'], ['mirror-aegis'], ['accord-heart'], ['venom-needle'], ['tripwire'], ['bell-toll']]);
  for (const id of ['ember-compass', 'oath-ring', 'thorn-brooch', 'pilgrim-flask']) addRelic(id);
  G.run.potions = ['swift-tonic', 'ember-draught'];
  G.run.hp = 54; G.run.gold = 187;
  markTrail(6);
  const combat = createCombat(G.run, ['foundry-hound', 'moth-priest', 'glass-jester'], 'battle');
  G.combat = combat;
  G.screen = 'combat';
  combat.turn = 3;
  combat.energy = 3; combat.maxEnergy = 3;
  combat.player.block = 12;
  combat.player.strength = 2;
  setHand(combat, [['twin-fangs', 1], ['pyre-brand'], ['detonate'], ['mirror-aegis'], ['accord-heart']]);
  setPiles(combat, 9, 4);
  const [hound, moth, jester] = combat.enemies;
  hound.hp = 31; hound.burn = 5; hound.intent = { kind: 'attack', dmg: 11, hits: 1 };
  moth.hp = 36; moth.poison = 6; moth.intent = { kind: 'poison', poison: 4 };
  jester.hp = 28; jester.vuln = 2; jester.intent = { kind: 'attack', dmg: 6, hits: 3 };
  combat.events = [];
  G.fx.banner = 'YOUR TURN'; G.fx.bannerT = 1.4;
  floater('-14', 700, 300, '#ffd9de', 36);
  floater('🔥 Burn 5', 700, 344, '#ffb347', 21);
  burst(700, 360, '#ff9a3d', 30);
  freeze();
}

function stageMap(seed) {
  newRun(seed);
  giveDeck([['twin-fangs', 1], ['pyre-brand'], ['ashen-ward'], ['venom-needle'], ['quick-study'], ['rally']]);
  for (const id of ['ember-compass', 'gilded-ledger', 'candle-of-hours']) addRelic(id);
  G.run.potions = ['swift-tonic', 'stone-skin'];
  G.run.hp = 58; G.run.gold = 143;
  markTrail(6);
  G.screen = 'map';
  G.mapCursor = 0;
  freeze();
}

function stageReward(seed) {
  newRun(seed);
  giveDeck([['twin-fangs', 1], ['pyre-brand'], ['detonate'], ['ashen-ward'], ['venom-needle'], ['tripwire']]);
  for (const id of ['ember-compass', 'oath-ring', 'ashen-mirror']) addRelic(id);
  G.run.potions = ['swift-tonic', 'ember-draught'];
  G.run.hp = 49; G.run.gold = 231;
  markTrail(8);
  G.reward = {
    kind: 'elite', gold: 47,
    cards: [makeCardInstance('cataclysm'), makeCardInstance('twin-fangs', true), makeCardInstance('storm-ledger')],
    relic: 'ashen-mirror', potion: 'ember-draught',
  };
  G.screen = 'reward';
  freeze();
}

function stageBoss(seed) {
  newRun(seed);
  giveDeck([['executioners-seal', 1], ['mirror-aegis', 1], ['twin-fangs', 1], ['pyre-brand', 1],
    ['accord-heart'], ['detonate'], ['venom-needle', 1], ['cataclysm'], ['phoenix-vow'], ['rally', 1], ['bell-toll', 1]]);
  for (const id of ['ember-compass', 'oath-ring', 'tower-key', 'thorn-brooch', 'bellows-heart']) addRelic(id);
  G.run.potions = ['ember-draught', 'mending-balm', 'swift-tonic'];
  G.run.hp = 61; G.run.gold = 96;
  markTrail(14);
  G.run.floor = 15;
  const combat = createCombat(G.run, ['pyre-sovereign'], 'boss');
  G.combat = combat;
  G.screen = 'combat';
  combat.turn = 4;
  combat.energy = 3; combat.maxEnergy = 3;
  combat.player.block = 16;
  combat.player.strength = 3;
  setHand(combat, [['executioners-seal', 1], ['mirror-aegis', 1], ['twin-fangs', 1], ['pyre-brand', 1], ['accord-heart']]);
  setPiles(combat, 11, 6);
  const boss = combat.enemies[0];
  boss.hp = 168; boss.burn = 7; boss.vuln = 2; boss.block = 16;
  boss.intent = { kind: 'attack', dmg: 21, hits: 1 };
  combat.events = [];
  G.fx.banner = 'TURN 4'; G.fx.bannerT = 1.4;
  floater('-22', 940, 270, '#ffd9de', 38);
  burst(940, 330, '#ffb347', 34);
  freeze();
}

export function stageShot(name, seed) {
  if (name === 'cover') stageCover(seed);
  else if (name === 'map') stageMap(seed);
  else if (name === 'reward') stageReward(seed);
  else if (name === 'boss') stageBoss(seed);
  else return false;
  return true;
}
