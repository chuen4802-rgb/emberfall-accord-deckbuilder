// combat.js — turn-based combat rules: energy, hand, block, statuses, intents.
// DOM-free: it mutates run/combat state and appends presentation events to
// combat.events; main.js turns those into floating numbers, shakes and sound.

import { RUN } from './config.js';
import { cardDef } from './cards.js';
import { ENEMIES_BY_ID } from './enemies.js';
import { relicHooks } from './relics.js';

export function createCombat(run, enemyIds, kind) {
  const hooks = relicHooks(run.relics);
  const enemies = enemyIds.map((id, i) => {
    const def = ENEMIES_BY_ID[id];
    const hp = run.rng.int(def.hp[0], def.hp[1]) + Math.floor(run.floor * (kind === 'boss' ? 0 : 1.2));
    return {
      defId: id, name: def.name, art: def.art, scale: def.scale, tier: def.tier,
      hp, maxHp: hp, block: 0, strength: 0, vuln: 0, weak: 0, poison: 0, burn: 0,
      moveIdx: run.rng.int(0, def.moves.length - 1), intent: null, slot: i,
      flash: 0, shake: 0, dead: false, deathT: 0, phase2: false,
    };
  });
  const combat = {
    kind, enemies, turn: 0, over: null, busy: false,
    drawPile: run.rng.shuffle(run.deck.slice()),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 0, maxEnergy: RUN.baseEnergy,
    powers: { energy: 0, draw: 0, thorns: hooks.thorns || 0, burnAll: 0 },
    player: { block: hooks.startBlock || 0, strength: hooks.startStrength || 0, weak: 0, vuln: 0, poison: 0 },
    events: [], firstPoisonUsed: false, cardsPlayed: 0,
  };
  for (const enemy of enemies) chooseIntent(run, enemy);
  if (hooks.eliteStrike && (kind === 'elite' || kind === 'boss')) {
    for (const enemy of enemies) if (enemy.tier !== 'normal') hurtEnemy(run, combat, enemy, hooks.eliteStrike, { ignoreBlock: true, label: 'War Drum' });
  }
  startPlayerTurn(run, combat, true);
  return combat;
}

export function chooseIntent(run, enemy) {
  const def = ENEMIES_BY_ID[enemy.defId];
  enemy.intent = def.moves[enemy.moveIdx % def.moves.length];
  enemy.moveIdx++;
}

function emit(combat, event) { combat.events.push(event); }

export function drawCards(run, combat, count) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      emit(combat, { type: 'shuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
    emit(combat, { type: 'draw' });
  }
}

export function startPlayerTurn(run, combat, first = false) {
  combat.turn++;
  const hooks = relicHooks(run.relics);
  if (!first) {
    combat.player.block = hooks.keepBlock ? Math.floor(combat.player.block / 2) : 0;
    if (combat.player.poison > 0) {
      hurtPlayer(run, combat, combat.player.poison, { ignoreBlock: true, label: 'Poison' });
      combat.player.poison = Math.max(0, combat.player.poison - 1);
      if (combat.over) return;
    }
    if (combat.powers.burnAll > 0) {
      for (const enemy of aliveEnemies(combat)) applyStatus(combat, enemy, 'burn', combat.powers.burnAll);
    }
  }
  combat.maxEnergy = RUN.baseEnergy + combat.powers.energy;
  combat.energy = combat.maxEnergy + (first && hooks.firstEnergy ? hooks.firstEnergy : 0);
  const draw = RUN.handSize + combat.powers.draw + (first && hooks.firstDraw ? hooks.firstDraw : 0)
    - combat.hand.filter((inst) => cardDef(inst).fx.retain).length;
  drawCards(run, combat, Math.max(0, draw));
  emit(combat, { type: 'banner', text: first ? 'YOUR TURN' : `TURN ${combat.turn}` });
}

export function aliveEnemies(combat) { return combat.enemies.filter((e) => !e.dead); }

export function hurtEnemy(run, combat, enemy, raw, opts = {}) {
  if (enemy.dead || raw <= 0) return 0;
  let dmg = raw;
  if (opts.fromAttack) {
    dmg += combat.player.strength;
    if (combat.player.weak > 0) dmg = Math.floor(dmg * 0.75);
  }
  if (enemy.vuln > 0 && !opts.ignoreVuln) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (!opts.ignoreBlock && enemy.block > 0) {
    blocked = Math.min(enemy.block, dmg);
    enemy.block -= blocked;
    dmg -= blocked;
  }
  enemy.hp -= dmg;
  enemy.flash = 1; enemy.shake = 1;
  emit(combat, { type: 'damage', who: 'enemy', index: enemy.slot, amount: dmg, blocked, label: opts.label });
  if (enemy.defId === 'pyre-sovereign' && !enemy.phase2 && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.phase2 = true;
    enemy.strength += 3;
    emit(combat, { type: 'banner', text: 'THE SOVEREIGN BURNS BRIGHTER  +3 STR' });
  }
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.deathT = 0.0001;
    emit(combat, { type: 'death', index: enemy.slot, name: enemy.name });
    if (aliveEnemies(combat).length === 0) combat.over = 'won';
  }
  return dmg;
}

export function hurtPlayer(run, combat, raw, opts = {}) {
  if (raw <= 0 || combat.over) return 0;
  let dmg = raw;
  if (combat.player.vuln > 0 && opts.fromAttack) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (!opts.ignoreBlock && combat.player.block > 0) {
    blocked = Math.min(combat.player.block, dmg);
    combat.player.block -= blocked;
    dmg -= blocked;
  }
  run.hp -= dmg;
  emit(combat, { type: 'damage', who: 'player', amount: dmg, blocked, label: opts.label });
  if (run.hp <= 0) {
    const hooks = relicHooks(run.relics);
    if (hooks.revive && !run.flags.reviveUsed) {
      run.flags.reviveUsed = true;
      run.hp = hooks.revive;
      emit(combat, { type: 'banner', text: 'PHOENIX DOWN — YOU RISE AGAIN' });
      emit(combat, { type: 'heal', amount: hooks.revive });
    } else {
      run.hp = 0;
      combat.over = 'lost';
    }
  }
  return dmg;
}

export function applyStatus(combat, enemy, status, amount) {
  enemy[status] += amount;
  const label = { burn: `🔥 Burn ${enemy.burn}`, poison: `☠ Poison ${enemy.poison}`, vuln: `Vulnerable ${enemy.vuln}`, weak: `Weak ${enemy.weak}` }[status];
  emit(combat, { type: 'status', who: 'enemy', index: enemy.slot, label });
}

export function gainBlock(combat, amount) {
  combat.player.block += amount;
  emit(combat, { type: 'block', who: 'player', amount });
}

export function healPlayer(run, combat, amount) {
  const healed = Math.min(amount, run.maxHp - run.hp);
  run.hp += healed;
  if (healed > 0) emit(combat, { type: 'heal', amount: healed });
  return healed;
}

/** Can this hand card be played right now (ignoring target choice)? */
export function playable(combat, inst) {
  const def = cardDef(inst);
  return !combat.over && !combat.busy && !def.fx.unplayable && def.cost <= combat.energy;
}

export function playCard(run, combat, handIndex, targetSlot = null) {
  const inst = combat.hand[handIndex];
  if (!inst || !playable(combat, inst)) return false;
  const def = cardDef(inst);
  const f = def.fx;
  let target = null;
  if (def.target === 'enemy') {
    target = combat.enemies.find((e) => e.slot === targetSlot && !e.dead) || aliveEnemies(combat)[0];
    if (!target) return false;
  }
  combat.hand.splice(handIndex, 1);
  combat.energy -= def.cost;
  combat.cardsPlayed++;
  emit(combat, { type: 'playCard', inst, targetSlot: target ? target.slot : null });

  if (f.power) {
    for (const [k, v] of Object.entries(f.power)) combat.powers[k] += v;
    emit(combat, { type: 'status', who: 'player', label: def.displayName });
  }
  if (f.block) gainBlock(combat, f.block);
  if (f.strength) {
    combat.player.strength += f.strength;
    emit(combat, { type: 'status', who: 'player', label: `+${f.strength} Strength` });
  }
  if (f.energy) { combat.energy += f.energy; emit(combat, { type: 'energy', amount: f.energy }); }
  if (f.heal && def.type !== 'attack') healPlayer(run, combat, f.heal);

  const targets = def.target === 'all' ? aliveEnemies(combat) : target ? [target] : [];
  if (f.dmg) {
    for (const enemy of targets) {
      const hits = f.hits || 1;
      for (let h = 0; h < hits; h++) hurtEnemy(run, combat, enemy, f.dmg, { fromAttack: true });
    }
    if (f.heal && def.type === 'attack') healPlayer(run, combat, f.heal);
  }
  if (f.blockDmg && target) hurtEnemy(run, combat, target, combat.player.block, { fromAttack: false, label: 'Block Slam' });
  if (f.detonate && target) {
    const stacks = target.burn;
    if (stacks > 0) {
      target.burn = 0;
      hurtEnemy(run, combat, target, stacks * f.detonate, { ignoreBlock: true, label: 'Detonate!' });
    } else {
      emit(combat, { type: 'status', who: 'enemy', index: target.slot, label: 'No Burn to detonate' });
    }
  }
  if (f.doublePoison && target) {
    if (target.poison > 0) applyStatus(combat, target, 'poison', target.poison);
    else emit(combat, { type: 'status', who: 'enemy', index: target.slot, label: 'No Poison yet' });
  }
  const hooks = relicHooks(run.relics);
  for (const enemy of targets) {
    if (enemy.dead) continue;
    if (f.burn) applyStatus(combat, enemy, 'burn', f.burn);
    if (f.poison) {
      let amount = f.poison;
      if (hooks.poisonDouble && !combat.firstPoisonUsed) { amount *= 2; combat.firstPoisonUsed = true; }
      applyStatus(combat, enemy, 'poison', amount);
    }
    if (f.vuln) applyStatus(combat, enemy, 'vuln', f.vuln);
    if (f.weak) applyStatus(combat, enemy, 'weak', f.weak);
  }
  if (f.burnAll) for (const enemy of aliveEnemies(combat)) applyStatus(combat, enemy, 'burn', f.burnAll);
  if (f.weakAll) for (const enemy of aliveEnemies(combat)) applyStatus(combat, enemy, 'weak', f.weakAll);
  if (f.draw) drawCards(run, combat, f.draw);

  if (def.type === 'power' || f.exhaust) combat.exhaustPile.push(inst);
  else combat.discardPile.push(inst);
  return true;
}

export function usePotion(run, combat, potion) {
  const f = potion.fx;
  emit(combat, { type: 'potion', name: potion.name });
  if (f.dmgAll) for (const enemy of aliveEnemies(combat)) hurtEnemy(run, combat, enemy, f.dmgAll, { label: potion.name });
  if (f.poisonAll) for (const enemy of aliveEnemies(combat)) applyStatus(combat, enemy, 'poison', f.poisonAll);
  if (f.block) gainBlock(combat, f.block);
  if (f.strength) combat.player.strength += f.strength;
  if (f.energy) combat.energy += f.energy;
  if (f.draw) drawCards(run, combat, f.draw);
  if (f.heal) healPlayer(run, combat, f.heal);
}

/** End the player's turn: discard (Retain stays), then enemies act one by one. */
export function endPlayerTurn(run, combat) {
  if (combat.over || combat.busy) return [];
  const kept = [];
  for (const inst of combat.hand) {
    if (cardDef(inst).fx.retain) kept.push(inst);
    else combat.discardPile.push(inst);
  }
  combat.hand = kept;
  combat.busy = true;
  emit(combat, { type: 'banner', text: 'ENEMY TURN' });
  return aliveEnemies(combat).slice();
}

/** One enemy takes its telegraphed move. Returns after statuses tick. */
export function enemyAct(run, combat, enemy) {
  if (enemy.dead || combat.over) return;
  // Burn and Poison bite at the start of the enemy's own turn.
  if (enemy.burn > 0) {
    hurtEnemy(run, combat, enemy, enemy.burn, { ignoreBlock: true, ignoreVuln: true, label: '🔥 Burn' });
    enemy.burn = Math.max(0, enemy.burn - 1);
    if (enemy.dead || combat.over) return;
  }
  if (enemy.poison > 0) {
    hurtEnemy(run, combat, enemy, enemy.poison, { ignoreBlock: true, ignoreVuln: true, label: '☠ Poison' });
    enemy.poison = Math.max(0, enemy.poison - 1);
    if (enemy.dead || combat.over) return;
  }
  enemy.block = 0;
  const move = enemy.intent;
  emit(combat, { type: 'enemyMove', index: enemy.slot, kind: move.kind });
  if (move.kind === 'attack') {
    for (let h = 0; h < (move.hits || 1); h++) {
      let dmg = move.dmg + enemy.strength;
      if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
      const before = run.hp;
      hurtPlayer(run, combat, dmg, { fromAttack: true });
      if (run.hp < before && combat.powers.thorns > 0) {
        hurtEnemy(run, combat, enemy, combat.powers.thorns, { ignoreBlock: true, label: 'Thorns' });
      }
      if (combat.over) return;
    }
  } else if (move.kind === 'defend') {
    enemy.block += move.block;
    emit(combat, { type: 'block', who: 'enemy', index: enemy.slot, amount: move.block });
  } else if (move.kind === 'buff') {
    enemy.strength += move.strength;
    emit(combat, { type: 'status', who: 'enemy', index: enemy.slot, label: `+${move.strength} Strength` });
  } else if (move.kind === 'rally') {
    enemy.strength += move.strength;
    enemy.block += move.block;
    emit(combat, { type: 'status', who: 'enemy', index: enemy.slot, label: `Rally +${move.strength} Str` });
  } else if (move.kind === 'poison') {
    combat.player.poison += move.poison;
    emit(combat, { type: 'status', who: 'player', label: `☠ Poison ${combat.player.poison}` });
  } else if (move.kind === 'hex') {
    combat.player.weak += move.weak;
    combat.player.vuln += move.vuln || 0;
    emit(combat, { type: 'status', who: 'player', label: move.vuln ? 'Weak + Vulnerable' : `Weak ${combat.player.weak}` });
  }
  chooseIntent(run, enemy);
}

/** After every enemy has acted: statuses decay, a fresh player turn begins. */
export function finishEnemyTurn(run, combat) {
  for (const enemy of combat.enemies) {
    enemy.vuln = Math.max(0, enemy.vuln - 1);
    enemy.weak = Math.max(0, enemy.weak - 1);
  }
  combat.player.weak = Math.max(0, combat.player.weak - 1);
  combat.player.vuln = Math.max(0, combat.player.vuln - 1);
  combat.busy = false;
  if (!combat.over) startPlayerTurn(run, combat);
}
