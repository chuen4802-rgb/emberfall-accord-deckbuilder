// run.js — run state and screen flow: title -> map -> rooms -> reward -> boss.
// Owns the global game object G, room entry (battle/elite/rest/shop/event/
// treasure), rewards, and the timed enemy-turn sequence. Rendering reads G;
// input calls the action functions exported here.

import { RUN, SHOP_PRICES, REWARD_GOLD } from './config.js';
import { makeRng } from './random.js';
import { makeCardInstance, startingDeck, REWARD_POOL, cardDef } from './cards.js';
import { pickEncounter } from './enemies.js';
import { RELIC_LIBRARY, RELICS_BY_ID, POTION_LIBRARY, POTIONS_BY_ID, relicHooks } from './relics.js';
import { generateMap, reachableNodes } from './map-gen.js';
import { createCombat, endPlayerTurn, enemyAct, finishEnemyTurn, healPlayer } from './combat.js';

export const G = {
  screen: 'title', run: null, combat: null, overlay: null, targeting: null,
  mouse: { x: -99, y: -99 }, buttons: [], timers: [], time: 0, frozen: false,
  muted: false, message: '', messageT: 0, reward: null, shop: null, eventState: null,
  treasure: null, mapCursor: 0, seed: 0, stats: null, helpFrom: 'title',
  fx: { particles: [], floaters: [], flyers: [], banner: null, bannerT: 0, shake: 0 },
};

export function schedule(delaySeconds, fn) {
  G.timers.push({ at: G.time + delaySeconds, fn });
}

export function say(text) { G.message = text; G.messageT = 3.2; }

export function newRun(seed) {
  const rng = makeRng(seed);
  G.seed = seed;
  G.run = {
    seed, rng, hp: RUN.maxHp, maxHp: RUN.maxHp, gold: RUN.startGold,
    deck: startingDeck(), relics: [], potions: ['swift-tonic'],
    potionSlots: RUN.potionSlots, map: generateMap(rng), currentId: null,
    floor: 0, flags: {}, startedAt: G.time, kills: 0, roomsCleared: 0,
  };
  G.combat = null; G.reward = null; G.shop = null; G.overlay = null; G.targeting = null;
  G.screen = 'map';
  G.mapCursor = 0;
  say('Choose a road up the burning tower.');
}

export function reachable() {
  return G.run ? reachableNodes(G.run.map, G.run.currentId) : [];
}

export function addRelic(id) {
  const run = G.run;
  if (!id || run.relics.includes(id)) return false;
  run.relics.push(id);
  const hooks = RELICS_BY_ID[id].hooks;
  if (hooks.maxHp) { run.maxHp += hooks.maxHp; run.hp += hooks.maxHp; }
  if (hooks.potionSlot) run.potionSlots += hooks.potionSlot;
  say(`Relic gained: ${RELICS_BY_ID[id].name}`);
  return true;
}

export function randomRelic() {
  const owned = new Set(G.run.relics);
  const pool = RELIC_LIBRARY.filter((r) => !owned.has(r.id));
  return pool.length ? G.run.rng.pick(pool).id : null;
}

export function addPotion(id) {
  if (G.run.potions.length >= G.run.potionSlots) return false;
  G.run.potions.push(id);
  return true;
}

export function enterNode(node) {
  const run = G.run;
  run.currentId = node.id;
  run.floor = node.floor;
  node.visited = true;
  G.mapCursor = 0;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startFight(node.type);
  } else if (node.type === 'rest') {
    G.screen = 'rest';
  } else if (node.type === 'shop') {
    G.shop = makeShop();
    G.screen = 'shop';
  } else if (node.type === 'event') {
    G.eventState = makeEvent();
    G.screen = 'event';
  } else if (node.type === 'treasure') {
    G.treasure = { relic: randomRelic(), gold: run.rng.int(25, 45), claimed: false };
    G.screen = 'treasure';
  }
}

export function startFight(kind) {
  const run = G.run;
  const enemyIds = pickEncounter(run.rng, run.floor, kind);
  G.combat = createCombat(run, enemyIds, kind);
  G.targeting = null;
  G.screen = 'combat';
}

export function endTurnAction() {
  const combat = G.combat;
  if (!combat || combat.busy || combat.over) return;
  G.targeting = null;
  const queue = endPlayerTurn(G.run, combat);
  queue.forEach((enemy, i) => {
    schedule(0.55 + i * 0.68, () => {
      enemyAct(G.run, combat, enemy);
      checkCombatEnd();
    });
  });
  schedule(0.55 + queue.length * 0.68 + 0.25, () => {
    if (!combat.over) finishEnemyTurn(G.run, combat);
    checkCombatEnd();
  });
}

export function checkCombatEnd() {
  const combat = G.combat;
  if (!combat || !combat.over || combat.endHandled) return;
  combat.endHandled = true;
  schedule(1.05, () => {
    if (combat.over === 'lost') {
      G.stats = runSummary(false);
      G.screen = 'defeat';
      return;
    }
    const run = G.run;
    run.kills += combat.enemies.length;
    run.roomsCleared++;
    const hooks = relicHooks(run.relics);
    if (hooks.healAfter) healPlayer(run, combat, hooks.healAfter);
    if (combat.kind === 'boss') {
      G.stats = runSummary(true);
      G.screen = 'victory';
      return;
    }
    const [lo, hi] = REWARD_GOLD[combat.kind] || REWARD_GOLD.battle;
    let gold = run.rng.int(lo, hi);
    if (hooks.goldBonus) gold = Math.round(gold * (1 + hooks.goldBonus));
    run.gold += gold;
    G.reward = {
      kind: combat.kind, gold,
      cards: rollCardChoices(combat.kind === 'elite' ? 0.16 : 0.07),
      relic: combat.kind === 'elite' ? randomRelic() : null,
      potion: run.rng.chance(0.35) && run.potions.length < run.potionSlots
        ? run.rng.pick(POTION_LIBRARY).id : null,
    };
    if (G.reward.relic) addRelic(G.reward.relic);
    if (G.reward.potion) addPotion(G.reward.potion);
    G.screen = 'reward';
  });
}

export function rollCardChoices(rareChance = 0.07) {
  const rng = G.run.rng;
  const chosen = [];
  const used = new Set();
  while (chosen.length < 3) {
    const roll = rng.next();
    const rarity = roll < rareChance ? 'rare' : roll < rareChance + 0.34 ? 'uncommon' : 'common';
    const pool = REWARD_POOL.filter((c) => c.rarity === rarity && !used.has(c.id));
    if (!pool.length) continue;
    const def = rng.pick(pool);
    used.add(def.id);
    chosen.push(makeCardInstance(def.id, rng.chance(0.12)));
  }
  return chosen;
}

export function takeRewardCard(index) {
  const inst = G.reward.cards[index];
  if (inst) {
    G.run.deck.push(inst);
    say(`${cardDef(inst).displayName} added to your deck.`);
  }
  G.reward = null;
  G.screen = 'map';
}

export function skipReward() {
  G.reward = null;
  G.screen = 'map';
  say('You leave the spoils and climb on.');
}

function makeShop() {
  const rng = G.run.rng;
  const cards = rollCardChoices(0.14).concat(rollCardChoices(0.14).slice(0, 1))
    .map((inst) => ({ inst, price: SHOP_PRICES[cardDef(inst).rarity] + rng.int(-6, 8), sold: false }));
  const relics = [randomRelic(), randomRelic()]
    .filter((id, i, arr) => id && arr.indexOf(id) === i)
    .map((id) => ({ id, price: SHOP_PRICES.relic + rng.int(-15, 20), sold: false }));
  return {
    cards, relics,
    potion: { id: rng.pick(POTION_LIBRARY).id, price: SHOP_PRICES.potion, sold: false },
    removed: false,
  };
}

export function buyShopCard(i) {
  const item = G.shop.cards[i];
  if (!item || item.sold || G.run.gold < item.price) return say('Not enough gold.');
  G.run.gold -= item.price; item.sold = true;
  G.run.deck.push(item.inst);
  say(`Bought ${cardDef(item.inst).displayName}.`);
}

export function buyShopRelic(i) {
  const item = G.shop.relics[i];
  if (!item || item.sold || G.run.gold < item.price) return say('Not enough gold.');
  G.run.gold -= item.price; item.sold = true;
  addRelic(item.id);
}

export function buyShopPotion() {
  const item = G.shop.potion;
  if (!item || item.sold || G.run.gold < item.price) return say('Not enough gold.');
  if (!addPotion(item.id)) return say('Potion slots are full.');
  G.run.gold -= item.price; item.sold = true;
  say(`Bought ${POTIONS_BY_ID[item.id].name}.`);
}

export function restHeal() {
  const run = G.run;
  const healed = Math.min(Math.round(run.maxHp * 0.3), run.maxHp - run.hp);
  run.hp += healed;
  say(`You rest by a cold hearth. +${healed} HP.`);
  G.screen = 'map';
}

export function restUpgrade(inst) {
  inst.upgraded = true;
  G.overlay = null;
  say(`${cardDef(inst).displayName} — reforged stronger.`);
  G.screen = 'map';
}

export function removeCardFromDeck(inst, cost) {
  const run = G.run;
  if (cost && run.gold < cost) return say('Not enough gold.');
  if (cost) run.gold -= cost;
  run.deck = run.deck.filter((c) => c.uid !== inst.uid);
  G.overlay = null;
  if (G.shop) G.shop.removed = true;
  say(`${cardDef(inst).displayName} burned away.`);
}

const EVENTS = [
  {
    title: 'The Tolling Shrine', art: 'bell',
    body: 'A shrine of melted bells hums with old pacts. An offering bowl waits, warm to the touch.',
    choices: [
      { label: 'Offer 10 HP — gain a relic', apply(run) { run.hp = Math.max(1, run.hp - 10); addRelic(randomRelic()); return 'The bells approve. A relic is yours.'; } },
      { label: 'Offer 40 gold — upgrade a card', apply(run) {
        if (run.gold < 40) return 'You cannot afford the toll.';
        run.gold -= 40;
        const upgradable = run.deck.filter((c) => !c.upgraded);
        if (upgradable.length) { const c = run.rng.pick(upgradable); c.upgraded = true; return `${cardDef(c).displayName} rings true.`; }
        return 'Every card already rings true.';
      } },
      { label: 'Walk away', apply() { return 'The humming fades behind you.'; } },
    ],
  },
  {
    title: 'The Ash Gambler', art: 'gem',
    body: 'A grinning figure shuffles cards made of cinder. "Double or debt, pact-keeper?"',
    choices: [
      { label: 'Gamble 50 gold', apply(run) {
        if (run.gold < 50) return 'You cannot cover the bet.';
        run.gold -= 50;
        if (run.rng.chance(0.55)) { run.gold += 120; return 'The cinder cards favour you. +120 gold.'; }
        run.deck.push(makeCardInstance('cinder-debt'));
        return 'You lose — and owe a Cinder Debt.';
      } },
      { label: 'Buy a potion (30 gold)', apply(run) {
        if (run.gold < 30) return 'Not enough gold.';
        if (!addPotion(run.rng.pick(POTION_LIBRARY).id)) return 'Your potion slots are full.';
        run.gold -= 30; return 'A warm vial changes hands.';
      } },
      { label: 'Decline politely', apply() { return '"Suit yourself," the gambler shrugs.'; } },
    ],
  },
  {
    title: 'The Forge Spirit', art: 'flame',
    body: 'A spirit of banked coals offers to reforge one of your cards — or unmake one entirely.',
    choices: [
      { label: 'Reforge: upgrade a random card', apply(run) {
        const upgradable = run.deck.filter((c) => !c.upgraded);
        if (!upgradable.length) return 'Nothing left to reforge.';
        const c = run.rng.pick(upgradable); c.upgraded = true;
        return `${cardDef(c).displayName} glows with new strength.`;
      } },
      { label: 'Unmake: remove a random card', apply(run) {
        const removable = run.deck.filter((c) => cardDef(c).rarity !== 'curse');
        const c = run.rng.pick(removable.length ? removable : run.deck);
        run.deck = run.deck.filter((x) => x.uid !== c.uid);
        return `${cardDef(c).displayName} is unmade.`;
      } },
      { label: 'Heal at the coals (+18 HP)', apply(run) {
        run.hp = Math.min(run.maxHp, run.hp + 18);
        return 'Warmth seeps into your bones. +18 HP.';
      } },
    ],
  },
  {
    title: 'The Drowned Library', art: 'eye',
    body: 'Shelves of soaked ledgers. One page still smoulders with a usable technique.',
    choices: [
      { label: 'Study it — gain a rare card', apply(run) {
        const rare = REWARD_POOL.filter((c) => c.rarity === 'rare');
        const def = run.rng.pick(rare);
        run.deck.push(makeCardInstance(def.id));
        return `You learn ${def.name}.`;
      } },
      { label: 'Loot the strongbox (+85 gold)', apply(run) { run.gold += 85; return 'Coins, still warm. +85 gold.'; } },
      { label: 'Leave the damp behind', apply() { return 'Some pages are better unread.'; } },
    ],
  },
];

function makeEvent() {
  const def = G.run.rng.pick(EVENTS);
  return { def, result: null };
}

export function chooseEvent(i) {
  const state = G.eventState;
  if (!state || state.result) return;
  state.result = state.def.choices[i].apply(G.run);
  if (G.run.hp <= 0) { G.run.hp = 1; }
}

export function claimTreasure() {
  const t = G.treasure;
  if (!t || t.claimed) return;
  t.claimed = true;
  G.run.gold += t.gold;
  if (t.relic) addRelic(t.relic);
  say(`Treasure claimed: +${t.gold} gold.`);
  G.screen = 'map';
}

export function runSummary(won) {
  const run = G.run;
  const seconds = Math.max(1, Math.round(G.time - run.startedAt));
  const score = run.roomsCleared * 120 + run.kills * 35 + run.gold + run.hp * 4
    + run.deck.length * 12 + run.relics.length * 90 + (won ? 1500 : 0);
  return {
    won, score, seconds, floors: run.floor + 1, kills: run.kills,
    deckSize: run.deck.length, relics: run.relics.length, gold: run.gold, hp: run.hp,
  };
}

export function openPileOverlay(title, cards) {
  G.overlay = { kind: 'pile', title, cards: cards.slice() };
}
