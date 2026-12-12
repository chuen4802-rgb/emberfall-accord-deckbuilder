// input.js — mouse and keyboard: hit-tests the buttons render.js registered,
// plays cards (with target selection), climbs the map, drinks potions.
// Keys: 1-9 cards/choices, Space/Enter end turn, Esc cancel/close, M mute,
// arrows + Enter on the map.

import { VIEW } from './config.js';
import { G, newRun, enterNode, reachable, endTurnAction, checkCombatEnd, takeRewardCard,
  skipReward, buyShopCard, buyShopRelic, buyShopPotion, restHeal, chooseEvent,
  claimTreasure, openPileOverlay, removeCardFromDeck, restUpgrade, say } from './run.js';
import { cardDef } from './cards.js';
import { playCard, playable, aliveEnemies, usePotion } from './combat.js';
import { POTIONS_BY_ID } from './relics.js';
import { sfx, setMuted } from './audio.js';

let canvasRef = null;

export function attachInput(canvas, hooks) {
  canvasRef = canvas;
  const toLogical = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  };
  canvas.addEventListener('pointermove', (event) => { G.mouse = toLogical(event); });
  canvas.addEventListener('pointerdown', (event) => {
    G.mouse = toLogical(event);
    hooks.onGesture();
    handleClick(G.mouse.x, G.mouse.y, hooks);
  });
  window.addEventListener('keydown', (event) => {
    hooks.onGesture();
    handleKey(event, hooks);
  });
}

function tryPlayCard(handIndex, targetSlot = null) {
  const combat = G.combat;
  const inst = combat.hand[handIndex];
  if (!inst) return;
  if (!playable(combat, inst)) {
    sfx.error();
    say(cardDef(inst).fx.unplayable ? 'That card cannot be played.' : 'Not enough Energy.');
    return;
  }
  const def = cardDef(inst);
  if (def.target === 'enemy' && targetSlot === null && aliveEnemies(combat).length > 1) {
    G.targeting = handIndex;
    sfx.click();
    return;
  }
  G.targeting = null;
  if (playCard(G.run, combat, handIndex, targetSlot)) checkCombatEnd();
}

function handleClick(x, y, hooks) {
  // topmost button wins (later registrations draw on top)
  for (let i = G.buttons.length - 1; i >= 0; i--) {
    const b = G.buttons[i];
    if (x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) continue;
    if (b.disabled) { sfx.error(); return; }
    dispatch(b.action, b.data, hooks);
    return;
  }
  if (G.targeting !== null) G.targeting = null;
}

function dispatch(action, data, hooks) {
  const run = G.run;
  switch (action) {
    case 'newRun': sfx.click(); newRun(G.seed); break;
    case 'newRunRandom': sfx.click(); G.seed = Math.floor(Math.random() * 900000000) + 100000000; newRun(G.seed); break;
    case 'help': G.helpFrom = G.screen; G.screen = 'help'; sfx.click(); break;
    case 'backFromHelp': G.screen = G.helpFrom === 'help' ? 'title' : G.helpFrom; sfx.click(); break;
    case 'mute':
      G.muted = !G.muted; setMuted(G.muted);
      say(G.muted ? 'Sound muted (M).' : 'Sound on (M).');
      break;
    case 'mapNode': {
      const node = run.map.byId[data];
      if (node && reachable().some((n) => n.id === node.id)) { sfx.click(); enterNode(node); }
      break;
    }
    case 'card':
      if (G.targeting === data) G.targeting = null;
      else tryPlayCard(data);
      break;
    case 'enemy':
      if (G.targeting !== null) tryPlayCard(G.targeting, data);
      break;
    case 'endTurn': endTurnAction(); break;
    case 'potion': {
      if (G.screen !== 'combat' || !G.combat || G.combat.over || G.combat.busy) { say('Potions are for fights.'); break; }
      const id = run.potions[data];
      if (!id) break;
      run.potions.splice(data, 1);
      usePotion(run, G.combat, POTIONS_BY_ID[id]);
      checkCombatEnd();
      break;
    }
    case 'viewDeck': openPileOverlay(`Your deck — ${run.deck.length} cards`, run.deck); sfx.click(); break;
    case 'viewDraw': openPileOverlay(`Draw pile — ${G.combat.drawPile.length} cards`, G.combat.drawPile); break;
    case 'viewDiscard': openPileOverlay(`Discard pile — ${G.combat.discardPile.length} cards`, G.combat.discardPile); break;
    case 'closeOverlay': G.overlay = null; sfx.click(); break;
    case 'overlayPage': if (G.overlay) G.overlay.page = Math.max(0, (G.overlay.page || 0) + data); break;
    case 'overlayCard': {
      const inst = run.deck.find((c) => c.uid === data);
      if (!inst || !G.overlay) break;
      if (G.overlay.kind === 'upgrade') { restUpgrade(inst); sfx.heal(); }
      else if (G.overlay.kind === 'remove') { removeCardFromDeck(inst, 75); sfx.coin(); }
      break;
    }
    case 'rewardCard': sfx.coin(); takeRewardCard(data); break;
    case 'skipReward': skipReward(); break;
    case 'buyCard': buyShopCard(data); sfx.coin(); break;
    case 'buyRelic': buyShopRelic(data); sfx.coin(); break;
    case 'buyPotion': buyShopPotion(); sfx.coin(); break;
    case 'shopRemove':
      G.overlay = { kind: 'remove', title: 'Burn a card away — 75 gold', cards: run.deck.slice(), page: 0 };
      break;
    case 'leaveRoom': G.screen = 'map'; sfx.click(); break;
    case 'restHeal': restHeal(); sfx.heal(); break;
    case 'restUpgrade':
      G.overlay = {
        kind: 'upgrade', title: 'Smith — choose a card to upgrade',
        cards: run.deck.filter((c) => !c.upgraded), page: 0,
      };
      break;
    case 'eventChoice': chooseEvent(data); sfx.click(); break;
    case 'claimTreasure': claimTreasure(); sfx.coin(); break;
    default: break;
  }
  hooks.onAction?.(action);
}

function handleKey(event, hooks) {
  const key = event.key;
  if (key === 'm' || key === 'M') { dispatch('mute', null, hooks); return; }
  if (key === 'Escape') {
    if (G.overlay) G.overlay = null;
    else if (G.targeting !== null) G.targeting = null;
    else if (G.screen === 'help') dispatch('backFromHelp', null, hooks);
    return;
  }
  if (G.overlay) {
    if (key === 'ArrowRight') dispatch('overlayPage', 1, hooks);
    if (key === 'ArrowLeft') dispatch('overlayPage', -1, hooks);
    return;
  }
  if (G.screen === 'title' && (key === 'Enter' || key === ' ')) { event.preventDefault(); dispatch('newRun', null, hooks); return; }
  if (G.screen === 'map') {
    const reach = reachable();
    if (key === 'ArrowRight' || key === 'ArrowDown') G.mapCursor = Math.min(reach.length - 1, G.mapCursor + 1);
    else if (key === 'ArrowLeft' || key === 'ArrowUp') G.mapCursor = Math.max(0, G.mapCursor - 1);
    else if ((key === 'Enter' || key === ' ') && reach[G.mapCursor]) {
      event.preventDefault();
      dispatch('mapNode', reach[G.mapCursor].id, hooks);
    }
    return;
  }
  if (G.screen === 'combat' && G.combat) {
    if (key === ' ' || key === 'Enter') { event.preventDefault(); endTurnAction(); return; }
    const n = Number(key);
    if (n >= 1 && n <= 9) tryPlayCard(n - 1);
    return;
  }
  if (G.screen === 'reward') {
    const n = Number(key);
    if (n >= 1 && n <= 3) dispatch('rewardCard', n - 1, hooks);
    if (key === 'Escape') skipReward();
  }
}
