// main.js — boot, canvas scaling, the frame loop, and event presentation.
// Combat emits plain events; here they become floating damage numbers, card
// flyers, particle bursts, screen shake and synthesized sound.

import { VIEW, STAGE, PALETTE } from './config.js';
import { seedFromQuery } from './random.js';
import { G } from './run.js';
import { drawScene, enemyX } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.width = Math.floor(VIEW.width * scale * dpr);
  canvas.height = Math.floor(VIEW.height * scale * dpr);
  canvas.dataset.scale = String(scale * dpr);
}
window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(window.location.search);
G.seed = seedFromQuery(window.location.search);
const shot = params.get('shot');
if (shot) stageShot(shot, G.seed);

attachInput(canvas, { onGesture() {}, onAction() {} });

function burst(x, y, color, count = 18, speed = 130) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    G.fx.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 46,
      r: 1.6 + Math.random() * 2.8, color, life: 0.55 + Math.random() * 0.4, maxLife: 0.95,
    });
  }
}

function floater(text, x, y, color, size = 27) {
  G.fx.floaters.push({ text, x: x + (Math.random() * 26 - 13), y, color, size, life: 1.05, vy: -52 });
}

function eventPos(event) {
  if (event.who === 'player') return { x: STAGE.playerX, y: STAGE.groundY - 190 };
  const enemy = G.combat?.enemies.find((e) => e.slot === event.index);
  return { x: enemy ? enemyX(G.combat, enemy) : 920, y: STAGE.groundY - 190 };
}

let lastDrawSfx = 0;
function presentEvents() {
  const combat = G.combat;
  if (!combat || combat.events.length === 0) return;
  const events = combat.events.splice(0, combat.events.length);
  for (const event of events) {
    const pos = eventPos(event);
    switch (event.type) {
      case 'banner':
        G.fx.banner = event.text; G.fx.bannerT = 1.35;
        break;
      case 'playCard': {
        sfx.card();
        const target = event.targetSlot !== null && event.targetSlot !== undefined
          ? { x: enemyX(combat, combat.enemies.find((e) => e.slot === event.targetSlot) || combat.enemies[0]), y: 350 }
          : { x: 640, y: 330 };
        G.fx.flyers.push({ inst: event.inst, x0: 640, y0: 596, x1: target.x, y1: target.y, t: 0, dur: 0.42 });
        break;
      }
      case 'damage': {
        if (event.amount > 0) {
          floater(`-${event.amount}`, pos.x, pos.y, event.who === 'player' ? '#ff8a96' : '#ffd9de', event.amount >= 16 ? 38 : 29);
          burst(pos.x, pos.y + 60, event.who === 'player' ? PALETTE.crimson : PALETTE.ember, event.amount >= 16 ? 30 : 16);
          if (event.amount >= 16) { sfx.bigHit(); G.fx.shake = Math.max(G.fx.shake, 0.7); }
          else sfx.hit();
          if (event.who === 'player') G.fx.shake = Math.max(G.fx.shake, 0.45);
        } else if (event.blocked > 0) {
          floater('Blocked', pos.x, pos.y, PALETTE.sky, 21);
          sfx.block();
        }
        if (event.label && event.amount > 0) floater(event.label, pos.x, pos.y + 36, PALETTE.emberBright, 18);
        break;
      }
      case 'block':
        floater(`🛡 +${event.amount}`, pos.x, pos.y - 8, PALETTE.sky, 23);
        sfx.block();
        break;
      case 'heal':
        floater(`+${event.amount} HP`, STAGE.playerX, STAGE.groundY - 220, PALETTE.leaf, 26);
        burst(STAGE.playerX, STAGE.groundY - 120, PALETTE.leaf, 16, 80);
        sfx.heal();
        break;
      case 'status':
        floater(event.label, pos.x, pos.y - 34, PALETTE.emberBright, 19);
        break;
      case 'energy':
        floater(`+${event.amount} Energy`, STAGE.energyOrb.x, STAGE.energyOrb.y - 62, PALETTE.gold, 21);
        break;
      case 'death':
        burst(pos.x, STAGE.groundY - 110, PALETTE.emberBright, 42, 190);
        floater(`${event.name} felled!`, pos.x, STAGE.groundY - 262, PALETTE.gold, 22);
        sfx.death();
        break;
      case 'draw':
        if (G.time - lastDrawSfx > 0.09) { sfx.draw(); lastDrawSfx = G.time; }
        break;
      case 'shuffle':
        floater('Discard shuffled in', 120, 590, PALETTE.muted, 17);
        break;
      case 'potion':
        floater(event.name, 640, 300, PALETTE.teal, 24);
        sfx.potion();
        break;
      case 'enemyMove':
        break;
      default:
        break;
    }
  }
}

function update(dt) {
  if (G.frozen) return;
  G.time += dt;
  // scheduled steps (enemy turns, reward transitions)
  const due = G.timers.filter((t) => t.at <= G.time);
  G.timers = G.timers.filter((t) => t.at > G.time);
  for (const timer of due) timer.fn();
  // fx
  G.fx.shake = Math.max(0, G.fx.shake - dt * 2.6);
  if (G.fx.bannerT > 0) G.fx.bannerT -= dt;
  if (G.messageT > 0) G.messageT -= dt;
  for (const p of G.fx.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt;
  }
  G.fx.particles = G.fx.particles.filter((p) => p.life > 0);
  for (const f of G.fx.floaters) { f.life -= dt; f.y += f.vy * dt; f.vy *= 0.92; }
  G.fx.floaters = G.fx.floaters.filter((f) => f.life > 0);
  for (const flyer of G.fx.flyers) flyer.t += dt;
  G.fx.flyers = G.fx.flyers.filter((f) => f.t < f.dur);
  if (G.combat) {
    for (const enemy of G.combat.enemies) {
      enemy.flash = Math.max(0, enemy.flash - dt * 3.2);
      enemy.shake = Math.max(0, enemy.shake - dt * 2.8);
      if (enemy.dead && enemy.deathT > 0) enemy.deathT += dt;
    }
  }
  presentEvents();
}

let prevScreen = G.screen;
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  if (G.screen !== prevScreen) {
    if (G.screen === 'victory') sfx.victory();
    if (G.screen === 'defeat') sfx.defeat();
    if (G.screen === 'reward') sfx.coin();
    prevScreen = G.screen;
    if (statusEl) statusEl.textContent = `Emberfall Accord — ${G.screen} screen`;
  }
  const scale = Number(canvas.dataset.scale || 1);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawScene(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
