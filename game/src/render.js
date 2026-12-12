// render.js — scene painting: tower backdrop, combat stage, character art,
// top bar, and every non-map screen (title, reward, shop, rest, event,
// treasure, victory, defeat, help, pile overlays). Registers clickable
// regions into G.buttons each frame for input.js to dispatch.

import { VIEW, PALETTE, STAGE, NODE_STYLE } from './config.js';
import { G, reachable } from './run.js';
import { cardDef, keywordNotes } from './cards.js';
import { intentLabel } from './enemies.js';
import { RELICS_BY_ID, POTIONS_BY_ID } from './relics.js';
import { playable, aliveEnemies } from './combat.js';
import { rr, text, fitText, pill, drawMotif, drawCard, drawCardBack } from './render-cards.js';
import { drawMap } from './render-map.js';

export function addButton(x, y, w, h, action, data = null, disabled = false) {
  G.buttons.push({ x, y, w, h, action, data, disabled });
}

export function hovered(x, y, w, h) {
  return G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
}

// ---------------------------------------------------------------- backdrop
const EMBERS = Array.from({ length: 90 }, (_, i) => ({
  x: ((i * 137.5) % 1280), y: ((i * 89.3) % 720),
  r: 1 + (i % 4) * 0.7, speed: 9 + (i % 7) * 4, sway: (i % 11) * 0.6,
}));

export function drawBackdrop(ctx, mood = 'combat') {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  if (mood === 'title') { grad.addColorStop(0, '#120c2a'); grad.addColorStop(0.55, '#2c1440'); grad.addColorStop(1, '#4a1e2e'); }
  else if (mood === 'boss') { grad.addColorStop(0, '#1a0b26'); grad.addColorStop(0.6, '#38122e'); grad.addColorStop(1, '#571f1e'); }
  else { grad.addColorStop(0, '#181233'); grad.addColorStop(0.6, '#2a1a47'); grad.addColorStop(1, '#3d1e33'); }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // arched windows with ember sky
  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 265, y = 78, w = 150, h = 356;
    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, mood === 'boss' ? '#7a2436' : '#4a2a63');
    sky.addColorStop(0.7, '#b34a2e');
    sky.addColorStop(1, '#ff8a3d');
    ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + 70);
    ctx.quadraticCurveTo(x + w / 2, y - 46, x + w, y + 70);
    ctx.lineTo(x + w, y + h); ctx.closePath();
    ctx.fillStyle = sky; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(246,231,200,0.22)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 6); ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x + 8, y + h * 0.45); ctx.lineTo(x + w - 8, y + h * 0.45);
    ctx.strokeStyle = 'rgba(23,17,38,0.5)'; ctx.lineWidth = 5; ctx.stroke();
    // distant rooftops silhouette
    ctx.fillStyle = 'rgba(23,17,38,0.55)';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h - 52); ctx.lineTo(x + 34, y + h - 86); ctx.lineTo(x + 66, y + h - 52);
    ctx.lineTo(x + 96, y + h - 96); ctx.lineTo(x + 122, y + h - 58); ctx.lineTo(x + w, y + h - 74);
    ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  }
  // floor
  const floor = ctx.createLinearGradient(0, STAGE.groundY, 0, VIEW.height);
  floor.addColorStop(0, '#2c1c40'); floor.addColorStop(1, '#150e28');
  ctx.fillStyle = floor;
  ctx.fillRect(0, STAGE.groundY, VIEW.width, VIEW.height - STAGE.groundY);
  ctx.strokeStyle = 'rgba(255,160,80,0.28)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, STAGE.groundY); ctx.lineTo(VIEW.width, STAGE.groundY); ctx.stroke();
  ctx.strokeStyle = 'rgba(184,168,217,0.12)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 170 - 60, VIEW.height);
    ctx.lineTo(i * 150 + 60, STAGE.groundY);
    ctx.stroke();
  }
  // drifting embers
  for (const e of EMBERS) {
    const y = ((e.y - G.time * e.speed) % 720 + 720) % 720;
    const x = e.x + Math.sin(G.time * 0.9 + e.sway) * 12;
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(G.time * 1.7 + e.sway));
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(x, y, e.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // vignette
  const vig = ctx.createRadialGradient(640, 350, 380, 640, 360, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(8,5,20,0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

// ---------------------------------------------------------------- top bar
export function drawTopBar(ctx) {
  const run = G.run;
  if (!run) return;
  ctx.fillStyle = 'rgba(18,12,36,0.88)';
  ctx.fillRect(0, 0, VIEW.width, 48);
  ctx.strokeStyle = 'rgba(255,200,87,0.35)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, 48); ctx.lineTo(VIEW.width, 48); ctx.stroke();
  text(ctx, 'EMBERFALL ACCORD', 18, 25, 17, PALETTE.emberBright, 'left', 800);
  // HP
  drawMotif(ctx, 'flame', 268, 24, 26, PALETTE.crimson);
  text(ctx, `${run.hp} / ${run.maxHp}`, 288, 25, 18, run.hp <= run.maxHp * 0.3 ? '#ff8a96' : PALETTE.bone, 'left', 800, 'Verdana, Geneva, sans-serif');
  // gold
  ctx.beginPath(); ctx.arc(392, 24, 11, 0, 7);
  ctx.fillStyle = PALETTE.gold; ctx.fill();
  ctx.strokeStyle = '#8a5c14'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '◉', 392, 25, 13, '#8a5c14');
  text(ctx, String(run.gold), 410, 25, 18, PALETTE.gold, 'left', 800, 'Verdana, Geneva, sans-serif');
  // floor
  text(ctx, run.floor >= 15 ? '♛ BOSS' : `Floor ${run.floor + 1} / 16`, 472, 25, 16, PALETTE.muted, 'left', 700, 'Verdana, Geneva, sans-serif');
  // relics
  let rx = 606;
  for (const id of run.relics.slice(0, 8)) {
    const relic = RELICS_BY_ID[id];
    ctx.beginPath(); ctx.arc(rx + 16, 24, 16, 0, 7);
    ctx.fillStyle = '#2c1e52'; ctx.fill();
    ctx.strokeStyle = relic.color; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, relic.glyph, rx + 16, 25, 17, relic.color);
    if (hovered(rx, 6, 32, 36)) tooltip(ctx, rx + 16, 54, relic.name, relic.text);
    rx += 38;
  }
  if (run.relics.length === 0) text(ctx, 'no relics yet', rx + 4, 25, 13, 'rgba(184,168,217,0.6)', 'left', 400, 'Verdana, Geneva, sans-serif');
  // potions (clickable in combat), right-aligned before the deck button
  let px = 1056 - run.potionSlots * 40;
  for (let i = 0; i < run.potionSlots; i++) {
    const id = run.potions[i];
    rr(ctx, px, 7, 34, 34, 9);
    ctx.fillStyle = id ? '#33215e' : 'rgba(44,30,82,0.4)';
    ctx.fill();
    ctx.strokeStyle = id ? POTIONS_BY_ID[id].color : 'rgba(184,168,217,0.3)';
    ctx.lineWidth = 2; ctx.stroke();
    if (id) {
      text(ctx, POTIONS_BY_ID[id].glyph, px + 17, 25, 18, '#fff');
      addButton(px, 7, 34, 34, 'potion', i);
      if (hovered(px, 7, 34, 34)) tooltip(ctx, px + 17, 54, POTIONS_BY_ID[id].name, POTIONS_BY_ID[id].text + (G.screen === 'combat' ? '  (click to use)' : ''));
    }
    px += 40;
  }
  // deck button + seed + mute
  const deckBtn = { x: 1066, y: 7, w: 96, h: 34 };
  rr(ctx, deckBtn.x, deckBtn.y, deckBtn.w, deckBtn.h, 9);
  ctx.fillStyle = hovered(deckBtn.x, deckBtn.y, deckBtn.w, deckBtn.h) ? '#453073' : '#2c1e52';
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, `▤ Deck ${run.deck.length}`, deckBtn.x + deckBtn.w / 2, 25, 15, PALETTE.parchment, 'center', 700, 'Verdana, Geneva, sans-serif');
  addButton(deckBtn.x, deckBtn.y, deckBtn.w, deckBtn.h, 'viewDeck');
  text(ctx, G.muted ? '🔇 M' : '🔊 M', 1196, 25, 14, PALETTE.muted, 'left', 700, 'Verdana, Geneva, sans-serif');
  addButton(1188, 7, 62, 34, 'mute');
}

export function tooltip(ctx, cx, topY, title, body) {
  const w = 264;
  const x = Math.max(8, Math.min(VIEW.width - w - 8, cx - w / 2));
  const words = body.split(' ');
  const lines = [];
  let line = '';
  ctx.font = '400 13.5px Verdana, Geneva, sans-serif';
  for (const word of words) {
    if (ctx.measureText(line + word).width > w - 24) { lines.push(line); line = ''; }
    line += word + ' ';
  }
  if (line) lines.push(line);
  const h = 34 + lines.length * 18;
  rr(ctx, x, topY, w, h, 10);
  ctx.fillStyle = 'rgba(16,10,34,0.96)'; ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, title, x + 12, topY + 17, 15, PALETTE.emberBright, 'left', 800);
  lines.forEach((l, i) => text(ctx, l.trim(), x + 12, topY + 38 + i * 18, 13.5, PALETTE.bone, 'left', 400, 'Verdana, Geneva, sans-serif'));
}

export function drawButton(ctx, x, y, w, h, label, action, data = null, opts = {}) {
  const isHover = hovered(x, y, w, h) && !opts.disabled;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = isHover ? 16 : 8; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 13);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (opts.primary) { grad.addColorStop(0, isHover ? '#ffa04d' : '#ff7a2f'); grad.addColorStop(1, isHover ? '#e85a1e' : '#c2511b'); }
  else if (opts.disabled) { grad.addColorStop(0, '#3a2d5e'); grad.addColorStop(1, '#2a1e4a'); }
  else { grad.addColorStop(0, isHover ? '#55408c' : '#453073'); grad.addColorStop(1, isHover ? '#3a2a6b' : '#2c1e52'); }
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.primary ? '#ffd9a8' : PALETTE.panelEdge;
  ctx.lineWidth = 2; ctx.stroke();
  fitText(ctx, label, x + w / 2, y + h / 2 + 1, w - 18, opts.fontSize || 19, opts.disabled ? 'rgba(217,196,154,0.5)' : '#fff6e0', 800);
  ctx.restore();
  addButton(x, y, w, h, action, data, !!opts.disabled);
  return isHover;
}

export function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(29,21,51,0.94)'; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  rr(ctx, x + 7, y + 7, w - 14, h - 14, 13);
  ctx.strokeStyle = 'rgba(255,200,87,0.22)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- characters
function shadowEllipse(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(x, y, w / 2, 13, 0, 0, 7); ctx.fill();
}

export function drawPlayer(ctx, x, groundY, scale = 1, opts = {}) {
  const s = scale;
  const bob = Math.sin(G.time * 2.1) * 3 * s;
  shadowEllipse(ctx, x, groundY + 6, 130 * s);
  ctx.save();
  ctx.translate(x, groundY + bob);
  ctx.scale(s, s);
  if (opts.flash) { ctx.globalAlpha = 0.85; }
  // cloak
  const cloak = ctx.createLinearGradient(0, -190, 0, 0);
  cloak.addColorStop(0, '#1f7a6e'); cloak.addColorStop(0.6, '#175e63'); cloak.addColorStop(1, '#0f3d4a');
  ctx.beginPath();
  ctx.moveTo(-16, -168);
  ctx.quadraticCurveTo(-58, -120, -52, -6);
  ctx.quadraticCurveTo(-26, 4, 0, -2);
  ctx.quadraticCurveTo(30, 4, 54, -8);
  ctx.quadraticCurveTo(56, -118, 18, -168);
  ctx.closePath();
  ctx.fillStyle = cloak; ctx.fill();
  ctx.strokeStyle = 'rgba(46,230,200,0.5)'; ctx.lineWidth = 2.4; ctx.stroke();
  // inner robe
  ctx.beginPath();
  ctx.moveTo(-14, -150); ctx.lineTo(14, -150); ctx.lineTo(24, -6); ctx.lineTo(-24, -6); ctx.closePath();
  ctx.fillStyle = '#241a42'; ctx.fill();
  // sash + belt gem
  ctx.fillStyle = PALETTE.ember;
  ctx.fillRect(-24, -84, 48, 10);
  drawMotif(ctx, 'gem', 0, -79, 20, PALETTE.gold);
  // hood + face
  ctx.beginPath(); ctx.arc(0, -168, 30, 0, 7);
  ctx.fillStyle = '#175e63'; ctx.fill();
  ctx.strokeStyle = 'rgba(46,230,200,0.6)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -164, 21, 0, 7);
  ctx.fillStyle = '#f2c9a0'; ctx.fill();
  ctx.fillStyle = '#3a2560';
  ctx.beginPath(); ctx.arc(0, -176, 21, Math.PI, 0); ctx.fill(); // hair cap
  ctx.fillStyle = '#241a42';
  ctx.beginPath(); ctx.arc(-7, -162, 2.6, 0, 7); ctx.arc(8, -162, 2.6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#a85d4a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -152, 6, 0.25, Math.PI - 0.25); ctx.stroke();
  // ember scarf
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath();
  ctx.moveTo(-20, -140); ctx.quadraticCurveTo(0, -128, 20, -140);
  ctx.lineTo(16, -126); ctx.quadraticCurveTo(0, -118, -16, -126); ctx.closePath(); ctx.fill();
  const wave = Math.sin(G.time * 3.2) * 6;
  ctx.beginPath();
  ctx.moveTo(-18, -132); ctx.quadraticCurveTo(-44, -108 + wave, -38, -72 + wave);
  ctx.lineTo(-22, -78); ctx.quadraticCurveTo(-26, -106, -10, -124); ctx.closePath();
  ctx.fillStyle = '#e85a1e'; ctx.fill();
  // staff with ember lantern
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(46, -196); ctx.lineTo(56, -4); ctx.stroke();
  const glow = ctx.createRadialGradient(46, -204, 2, 46, -204, 44);
  glow.addColorStop(0, 'rgba(255,220,150,0.95)');
  glow.addColorStop(0.4, 'rgba(255,150,60,0.55)');
  glow.addColorStop(1, 'rgba(255,122,47,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(46, -204, 44, 0, 7); ctx.fill();
  drawMotif(ctx, 'flame', 46, -204, 34, '#fff3d6');
  // arm to staff
  ctx.strokeStyle = '#175e63'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(20, -128); ctx.quadraticCurveTo(42, -118, 50, -100); ctx.stroke();
  ctx.restore();
}

const ENEMY_ART = {
  imp: ['#7a3a5e', '#e8455a'], wraith: ['#d9c49a', '#ffb347'], beetle: ['#8a5c14', '#ffc857'],
  ghoul: ['#4a6b4f', '#7ee081'], hound: ['#5e3426', '#ff7a2f'], moth: ['#6b4a8a', '#d9b8ff'],
  golem: ['#4a4a63', '#57b8ff'], jester: ['#8a2d4a', '#ffc857'], knight: ['#3d3d5c', '#ff7a2f'],
  serpent: ['#1f6b4a', '#2ee6c8'], choir: ['#5c4a7a', '#efe6d5'], sovereign: ['#571f1e', '#ffb347'],
};

export function drawEnemy(ctx, enemy, x, groundY) {
  const s = enemy.scale;
  const bob = Math.sin(G.time * 1.8 + enemy.slot * 1.7) * 4;
  const shakeX = enemy.shake > 0 ? Math.sin(G.time * 70) * 7 * enemy.shake : 0;
  shadowEllipse(ctx, x + shakeX, groundY + 6, 150 * s);
  ctx.save();
  ctx.translate(x + shakeX, groundY + bob);
  ctx.scale(s, s);
  if (enemy.dead) ctx.globalAlpha = Math.max(0, 1 - enemy.deathT * 1.6);
  const [body, accent] = ENEMY_ART[enemy.art] || ENEMY_ART.imp;
  const grad = ctx.createLinearGradient(0, -210, 0, 0);
  grad.addColorStop(0, body); grad.addColorStop(1, '#1d1533');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  const eyes = (ex, ey, gap, r = 4.5, color = accent) => {
    ctx.fillStyle = color;
    ctx.shadowColor = color; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(ex - gap, ey, r, 0, 7); ctx.arc(ex + gap, ey, r, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  };
  switch (enemy.art) {
    case 'imp': {
      ctx.beginPath(); ctx.ellipse(0, -78, 46, 62, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -150, 34, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(-30, -172); ctx.lineTo(-58, -206); ctx.lineTo(-12, -184); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(30, -172); ctx.lineTo(58, -206); ctx.lineTo(12, -184); ctx.closePath(); ctx.fill();
      // bat wings
      ctx.fillStyle = 'rgba(90,45,67,0.9)';
      ctx.beginPath(); ctx.moveTo(-40, -118); ctx.quadraticCurveTo(-96, -140, -88, -84); ctx.quadraticCurveTo(-66, -96, -58, -70); ctx.quadraticCurveTo(-46, -88, -40, -84); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(40, -118); ctx.quadraticCurveTo(96, -140, 88, -84); ctx.quadraticCurveTo(66, -96, 58, -70); ctx.quadraticCurveTo(46, -88, 40, -84); ctx.closePath(); ctx.fill();
      eyes(0, -152, 13, 5);
      ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-14, -132); ctx.quadraticCurveTo(0, -122, 14, -132); ctx.stroke();
      drawMotif(ctx, 'flame', 0, -84, 40, accent);
      break;
    }
    case 'wraith': {
      ctx.beginPath();
      ctx.moveTo(-42, -10);
      ctx.quadraticCurveTo(-52, -120, -24, -168);
      ctx.quadraticCurveTo(0, -196, 24, -168);
      ctx.quadraticCurveTo(52, -120, 42, -10);
      ctx.lineTo(26, -26); ctx.lineTo(10, -8); ctx.lineTo(-6, -26); ctx.lineTo(-22, -8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2c1e3e';
      ctx.beginPath(); ctx.ellipse(0, -150, 22, 28, 0, 0, 7); ctx.fill();
      eyes(0, -156, 9, 4, '#ffd97a');
      drawMotif(ctx, 'flame', 0, -96, 46, accent);
      ctx.strokeStyle = 'rgba(217,196,154,0.7)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-40, -104); ctx.quadraticCurveTo(-70, -84, -62, -52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(40, -104); ctx.quadraticCurveTo(70, -84, 62, -52); ctx.stroke();
      break;
    }
    case 'beetle': {
      ctx.beginPath(); ctx.ellipse(0, -84, 66, 72, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -152); ctx.lineTo(0, -18); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -84, 48, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      ctx.fillStyle = accent;
      for (const [dx, dy] of [[-34, -116], [34, -116], [-42, -66], [42, -66]]) {
        ctx.beginPath(); ctx.arc(dx, dy, 9, 0, 7); ctx.fill();
      }
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, -162, 28, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-16, -182); ctx.quadraticCurveTo(-40, -210, -54, -196); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16, -182); ctx.quadraticCurveTo(40, -210, 54, -196); ctx.stroke();
      eyes(0, -164, 11, 4.5, '#fff3d6');
      ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 6;
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(side * 58, -60 + i * 26); ctx.lineTo(side * 88, -34 + i * 26); ctx.stroke();
      }
      break;
    }
    case 'ghoul': {
      ctx.beginPath();
      ctx.moveTo(-38, -6); ctx.quadraticCurveTo(-48, -110, -20, -150);
      ctx.lineTo(24, -158); ctx.quadraticCurveTo(52, -104, 40, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(2, -172, 30, 0, 7); ctx.fill(); ctx.stroke();
      eyes(2, -176, 11, 4.5);
      ctx.fillStyle = '#e8f5d8';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-12 + i * 7, -156); ctx.lineTo(-9 + i * 7, -144); ctx.lineTo(-6 + i * 7, -156); ctx.fill(); }
      drawMotif(ctx, 'key', 0, -92, 44, accent);
      ctx.strokeStyle = body; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-38, -122); ctx.quadraticCurveTo(-68, -84, -56, -40); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(42, -122); ctx.quadraticCurveTo(70, -88, 60, -44); ctx.stroke();
      break;
    }
    case 'hound': {
      ctx.beginPath(); ctx.ellipse(0, -74, 72, 48, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-62, -118, 32, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-84, -108); ctx.lineTo(-110, -90); ctx.lineTo(-80, -78); ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(-78, -142); ctx.lineTo(-92, -182); ctx.lineTo(-56, -150); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-48, -146); ctx.lineTo(-48, -186); ctx.lineTo(-28, -150); ctx.closePath(); ctx.fill();
      eyes(-66, -122, 11, 4.5);
      ctx.fillStyle = '#fff3d6';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-100 + i * 7, -93); ctx.lineTo(-96.5 + i * 7, -83); ctx.lineTo(-93 + i * 7, -93); ctx.fill(); }
      // furnace ribs
      ctx.strokeStyle = accent; ctx.lineWidth = 5;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-24 + i * 26, -74, 30, -1.1, 1.1); ctx.stroke(); }
      ctx.fillStyle = body;
      for (const lx of [-52, -26, 34, 58]) ctx.fillRect(lx - 8, -44, 16, 44);
      ctx.strokeStyle = body; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(70, -96); ctx.quadraticCurveTo(104, -130, 92, -166); ctx.stroke();
      drawMotif(ctx, 'flame', 92, -176, 30, accent);
      break;
    }
    case 'moth': {
      ctx.fillStyle = 'rgba(155,107,255,0.55)';
      ctx.beginPath(); ctx.ellipse(-62, -128, 58, 34, -0.65, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(62, -128, 58, 34, 0.65, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(217,184,255,0.4)';
      ctx.beginPath(); ctx.ellipse(-52, -66, 42, 26, 0.6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(52, -66, 42, 26, -0.6, 0, 7); ctx.fill();
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(0, -96, 30, 76, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -182, 24, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-10, -200); ctx.quadraticCurveTo(-34, -232, -50, -224); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -200); ctx.quadraticCurveTo(34, -232, 50, -224); ctx.stroke();
      eyes(0, -184, 10, 5, '#ffe9a8');
      drawMotif(ctx, 'moon', 0, -104, 42, accent);
      break;
    }
    case 'golem': {
      rr(ctx, -58, -168, 116, 118, 20); ctx.fill(); ctx.stroke();
      rr(ctx, -34, -216, 68, 56, 14); ctx.fill(); ctx.stroke();
      eyes(0, -190, 15, 5.5);
      ctx.fillStyle = accent;
      ctx.fillRect(-20, -168, 40, 7);
      drawMotif(ctx, 'gem', 0, -116, 54, accent);
      ctx.fillStyle = grad;
      rr(ctx, -96, -160, 40, 108, 16); ctx.fill(); ctx.stroke();
      rr(ctx, 56, -160, 40, 108, 16); ctx.fill(); ctx.stroke();
      rr(ctx, -48, -56, 38, 56, 10); ctx.fill(); ctx.stroke();
      rr(ctx, 10, -56, 38, 56, 10); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(87,184,255,0.6)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-58, -140); ctx.lineTo(-30, -104); ctx.lineTo(-44, -70); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(58, -146); ctx.lineTo(36, -108); ctx.lineTo(50, -76); ctx.stroke();
      break;
    }
    case 'jester': {
      ctx.beginPath();
      ctx.moveTo(-34, -6); ctx.quadraticCurveTo(-44, -104, -16, -146);
      ctx.lineTo(18, -146); ctx.quadraticCurveTo(46, -100, 36, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2e3c8';
      ctx.beginPath(); ctx.arc(0, -172, 27, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(-24, -188); ctx.quadraticCurveTo(-58, -214, -52, -182); ctx.quadraticCurveTo(-38, -176, -24, -176); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(24, -188); ctx.quadraticCurveTo(58, -214, 52, -182); ctx.quadraticCurveTo(38, -176, 24, -176); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(-52, -180, 7, 0, 7); ctx.arc(52, -180, 7, 0, 7); ctx.fill();
      eyes(0, -176, 10, 4, '#e8455a');
      ctx.strokeStyle = '#8a2d4a'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, -160, 13, 0.15, Math.PI - 0.15); ctx.stroke();
      drawMotif(ctx, 'star', 0, -92, 44, accent);
      ctx.strokeStyle = body; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-32, -124); ctx.quadraticCurveTo(-70, -150, -64, -188); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(34, -124); ctx.quadraticCurveTo(72, -104, 78, -66); ctx.stroke();
      break;
    }
    case 'knight': {
      ctx.beginPath();
      ctx.moveTo(-42, -4); ctx.lineTo(-36, -132); ctx.lineTo(36, -132); ctx.lineTo(44, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#565678';
      rr(ctx, -28, -196, 56, 68, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#171126';
      ctx.fillRect(-22, -172, 44, 9);
      eyes(0, -167, 12, 4);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, -196); ctx.quadraticCurveTo(34, -228, 52, -204);
      ctx.quadraticCurveTo(28, -200, 8, -186); ctx.closePath(); ctx.fill();
      drawMotif(ctx, 'flame', 0, -88, 52, accent);
      // sword + shield
      ctx.strokeStyle = '#d7e6f2'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-52, -96); ctx.lineTo(-92, -168); ctx.stroke();
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-66, -104); ctx.lineTo(-44, -118); ctx.stroke();
      ctx.fillStyle = '#3d3d5c';
      ctx.beginPath();
      ctx.moveTo(48, -140); ctx.lineTo(88, -128); ctx.lineTo(88, -70);
      ctx.quadraticCurveTo(88, -34, 68, -18);
      ctx.quadraticCurveTo(48, -34, 48, -70); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
      drawMotif(ctx, 'shield', 68, -84, 40, accent);
      break;
    }
    case 'serpent': {
      ctx.strokeStyle = body; ctx.lineWidth = 40; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-64, -14);
      ctx.quadraticCurveTo(56, -20, 40, -72);
      ctx.quadraticCurveTo(24, -122, -30, -128);
      ctx.quadraticCurveTo(-66, -132, -52, -176);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(46,230,200,0.55)'; ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-64, -26);
      ctx.quadraticCurveTo(48, -32, 32, -76);
      ctx.quadraticCurveTo(18, -118, -30, -124);
      ctx.stroke();
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(-48, -186, 34, 26, -0.3, 0, 7); ctx.fill(); ctx.stroke();
      eyes(-56, -192, 12, 4.5, '#ffe9a8');
      ctx.strokeStyle = '#e8455a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-80, -178); ctx.lineTo(-104, -170); ctx.moveTo(-104, -170); ctx.lineTo(-114, -178); ctx.moveTo(-104, -170); ctx.lineTo(-112, -160); ctx.stroke();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.moveTo(-76, -170); ctx.lineTo(-70, -154); ctx.lineTo(-64, -170); ctx.fill();
      drawMotif(ctx, 'drop', 6, -64, 36, accent);
      break;
    }
    case 'choir': {
      for (const [dx, dy, sc] of [[-46, 0, 0.82], [46, -6, 0.88], [0, -34, 1]]) {
        ctx.save(); ctx.translate(dx, dy); ctx.scale(sc, sc);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-30, -4); ctx.quadraticCurveTo(-38, -104, -14, -142);
        ctx.quadraticCurveTo(0, -160, 16, -142);
        ctx.quadraticCurveTo(38, -100, 30, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#efe6d5';
        ctx.beginPath(); ctx.ellipse(0, -138, 17, 21, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#241a42';
        ctx.beginPath(); ctx.ellipse(0, -128, 6, 9, 0, 0, 7); ctx.fill();
        eyes(0, -144, 7, 3, '#9b6bff');
        ctx.restore();
      }
      drawMotif(ctx, 'bell', 0, -52, 40, accent);
      break;
    }
    case 'sovereign': {
      // vast cloak of fire
      const fire = ctx.createLinearGradient(0, -230, 0, 0);
      fire.addColorStop(0, '#8a2d1e'); fire.addColorStop(0.6, '#571f1e'); fire.addColorStop(1, '#2c0f1e');
      ctx.fillStyle = fire;
      ctx.beginPath();
      ctx.moveTo(-30, -196);
      ctx.quadraticCurveTo(-104, -130, -88, -4);
      ctx.quadraticCurveTo(-40, 8, 0, -2);
      ctx.quadraticCurveTo(44, 8, 90, -6);
      ctx.quadraticCurveTo(102, -132, 32, -196);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,179,71,0.65)'; ctx.lineWidth = 3; ctx.stroke();
      // inner robe + chest core
      ctx.fillStyle = '#241026';
      ctx.beginPath(); ctx.moveTo(-26, -178); ctx.lineTo(26, -178); ctx.lineTo(38, -6); ctx.lineTo(-38, -6); ctx.closePath(); ctx.fill();
      const core = ctx.createRadialGradient(0, -118, 2, 0, -118, 40);
      core.addColorStop(0, 'rgba(255,240,200,1)'); core.addColorStop(0.5, 'rgba(255,150,60,0.8)'); core.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.arc(0, -118, 40, 0, 7); ctx.fill();
      drawMotif(ctx, 'flame', 0, -118, 52, '#fff3d6');
      // head + crown
      ctx.fillStyle = '#3a1626';
      ctx.beginPath(); ctx.arc(0, -208, 32, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,179,71,0.5)'; ctx.lineWidth = 2.4; ctx.stroke();
      eyes(0, -212, 13, 5.5, '#ffd97a');
      ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-14, -188); ctx.lineTo(14, -188); ctx.stroke();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.moveTo(-10, -188); ctx.lineTo(-6, -178); ctx.lineTo(-2, -188); ctx.fill();
      ctx.beginPath(); ctx.moveTo(2, -188); ctx.lineTo(6, -178); ctx.lineTo(10, -188); ctx.fill();
      drawMotif(ctx, 'crown', 0, -252, 76, PALETTE.gold);
      // arms + sceptre
      ctx.strokeStyle = '#571f1e'; ctx.lineWidth = 20; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-38, -164); ctx.quadraticCurveTo(-88, -128, -92, -76); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(38, -164); ctx.quadraticCurveTo(84, -140, 88, -96); ctx.stroke();
      ctx.strokeStyle = '#8a5c14'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(88, -96); ctx.lineTo(102, -216); ctx.stroke();
      drawMotif(ctx, 'star', 104, -230, 44, PALETTE.gold);
      drawMotif(ctx, 'flame', -92, -64, 40, accent);
      break;
    }
    default: {
      ctx.beginPath(); ctx.ellipse(0, -90, 52, 84, 0, 0, 7); ctx.fill(); ctx.stroke();
      eyes(0, -140, 14, 5);
    }
  }
  if (enemy.flash > 0 && !enemy.dead) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(255,240,220,${0.45 * enemy.flash})`;
    ctx.fillRect(-130, -300, 260, 310);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

// ---------------------------------------------------------------- combat
export function enemyX(combat, enemy) {
  if (combat.kind === 'boss') return STAGE.bossX;
  const slots = STAGE.enemySlotsByCount[combat.enemies.length] || STAGE.enemySlots;
  return slots[enemy.slot] ?? 920;
}

export function handLayout(combat) {
  const n = combat.hand.length;
  const w = STAGE.cardW, h = STAGE.cardH;
  const spacing = n <= 5 ? 140 : Math.min(140, 700 / Math.max(1, n - 1));
  const totalW = spacing * (n - 1) + w;
  const startX = VIEW.width / 2 - totalW / 2;
  return combat.hand.map((inst, i) => {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5;
    return {
      inst, index: i,
      x: startX + i * spacing,
      y: STAGE.handY - h + Math.abs(t) * 26,
      w, h, angle: t * 0.13,
    };
  });
}

function statusChips(ctx, cx, y, chips) {
  const widths = chips.map((c) => {
    ctx.font = '700 13px Verdana, Geneva, sans-serif';
    return ctx.measureText(c.label).width + 20;
  });
  const total = widths.reduce((a, b) => a + b + 6, -6);
  let x = cx - total / 2;
  chips.forEach((chip, i) => {
    pill(ctx, x, y, widths[i], 24, chip.bg, chip.edge);
    text(ctx, chip.label, x + widths[i] / 2, y + 13, 13, chip.fg, 'center', 700, 'Verdana, Geneva, sans-serif');
    x += widths[i] + 6;
  });
}

function hpBar(ctx, cx, y, w, hp, maxHp, block) {
  const x = cx - w / 2;
  rr(ctx, x - 2, y - 2, w + 4, 22, 8);
  ctx.fillStyle = 'rgba(10,6,24,0.85)'; ctx.fill();
  ctx.strokeStyle = 'rgba(246,231,200,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  const frac = Math.max(0, Math.min(1, hp / maxHp));
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, frac > 0.35 ? '#c22e44' : '#e8455a');
  grad.addColorStop(1, frac > 0.35 ? '#e8455a' : '#ff7a5c');
  if (frac > 0) {
    rr(ctx, x, y, Math.max(14, w * frac), 18, 6);
    ctx.fillStyle = grad; ctx.fill();
  }
  text(ctx, `${Math.max(0, hp)} / ${maxHp}`, cx, y + 10, 14.5, '#fff6e0', 'center', 800, 'Verdana, Geneva, sans-serif');
  if (block > 0) {
    const bx = x - 26, by = y + 9;
    drawMotif(ctx, 'shield', bx, by, 36, PALETTE.sky);
    text(ctx, String(block), bx, by + 1, 15, '#10233e', 'center', 800, 'Verdana, Geneva, sans-serif');
  }
}

const INTENT_TONES = {
  danger: ['#5c1626', '#e8455a', '#ffd9de'],
  guard: ['#16324f', '#57b8ff', '#d7ecff'],
  buff: ['#3d2a10', '#ffc857', '#ffe9a8'],
  venom: ['#0f3d33', '#2ee6c8', '#c8fff2'],
  hex: ['#2c1a52', '#9b6bff', '#e2d4ff'],
};

function drawIntent(ctx, enemy, cx, topY) {
  const intent = intentLabel(enemy.intent, enemy);
  const label = `${intent.icon} ${intent.text}`;
  ctx.font = '800 19px Verdana, Geneva, sans-serif';
  const w = ctx.measureText(label).width + 34;
  const h = 38;
  const x = cx - w / 2, y = topY - h;
  const [bg, edge, fg] = INTENT_TONES[intent.tone];
  const pulse = 0.75 + 0.25 * Math.sin(G.time * 3.4 + enemy.slot);
  ctx.save();
  ctx.shadowColor = edge; ctx.shadowBlur = intent.tone === 'danger' ? 14 * pulse : 7;
  pill(ctx, x, y, w, h, bg, edge);
  ctx.shadowBlur = 0;
  text(ctx, label, cx, y + h / 2 + 1, 19, fg, 'center', 800, 'Verdana, Geneva, sans-serif');
  // little pointer down to the enemy
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(cx - 8, y + h - 1); ctx.lineTo(cx + 8, y + h - 1); ctx.lineTo(cx, y + h + 9);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawCombat(ctx) {
  const combat = G.combat;
  const run = G.run;
  drawBackdrop(ctx, combat.kind === 'boss' ? 'boss' : 'combat');
  const shake = G.fx.shake > 0 ? Math.sin(G.time * 80) * 5 * G.fx.shake : 0;
  ctx.save();
  ctx.translate(shake, 0);
  // room title
  const title = combat.kind === 'boss' ? '♛ THE PYRE SOVEREIGN'
    : combat.kind === 'elite' ? '☠ ELITE ENCOUNTER' : `⚔ FLOOR ${run.floor + 1} — ${combat.enemies.map((e) => e.name).join(' · ')}`;
  fitText(ctx, title, VIEW.width / 2, 70, 760, 21, 'rgba(246,231,200,0.92)', 800);
  // player
  drawPlayer(ctx, STAGE.playerX, STAGE.groundY, 1.02);
  pill(ctx, STAGE.playerX - 92, STAGE.groundY - 252, 184, 32, 'rgba(18,12,36,0.85)', 'rgba(46,230,200,0.55)');
  text(ctx, 'You — the Pact-Keeper', STAGE.playerX, STAGE.groundY - 235, 14.5, PALETTE.bone, 'center', 700, 'Verdana, Geneva, sans-serif');
  hpBar(ctx, STAGE.playerX, STAGE.groundY + 16, 176, run.hp, run.maxHp, combat.player.block);
  const pChips = [];
  if (combat.player.strength) pChips.push({ label: `✦ Str ${combat.player.strength}`, bg: '#3d2a10', edge: PALETTE.gold, fg: '#ffe9a8' });
  if (combat.player.weak) pChips.push({ label: `Weak ${combat.player.weak}`, bg: '#2c1a52', edge: PALETTE.violet, fg: '#e2d4ff' });
  if (combat.player.vuln) pChips.push({ label: `Vuln ${combat.player.vuln}`, bg: '#5c1626', edge: PALETTE.crimson, fg: '#ffd9de' });
  if (combat.player.poison) pChips.push({ label: `☠ Poison ${combat.player.poison}`, bg: '#0f3d33', edge: PALETTE.teal, fg: '#c8fff2' });
  if (combat.powers.thorns) pChips.push({ label: `✿ Thorns ${combat.powers.thorns}`, bg: '#1e3d1e', edge: PALETTE.leaf, fg: '#dcffd9' });
  if (pChips.length) statusChips(ctx, STAGE.playerX, STAGE.groundY + 44, pChips);
  // enemies
  for (const enemy of combat.enemies) {
    const x = enemyX(combat, enemy);
    const topY = STAGE.groundY - 252 * enemy.scale;
    if (!enemy.dead && enemy.tier === 'boss') {
      // The Sovereign's crown fills the space above its head; its intent
      // pill stands beside the crown instead, pointing at the boss.
      drawIntent(ctx, enemy, x - 252, 202);
    } else if (!enemy.dead) {
      drawIntent(ctx, enemy, x, topY - 12);
      fitText(ctx, enemy.name, x, topY + 17, 230, 18, PALETTE.parchment, 800);
    }
    drawEnemy(ctx, enemy, x, STAGE.groundY);
    if (!enemy.dead || enemy.deathT < 0.4) {
      hpBar(ctx, x, STAGE.groundY + 16, enemy.tier === 'boss' ? 250 : 176, enemy.hp, enemy.maxHp, enemy.block);
      const chips = [];
      if (enemy.burn) chips.push({ label: `🔥 Burn ${enemy.burn}`, bg: '#4a1e10', edge: PALETTE.ember, fg: '#ffd9b8' });
      if (enemy.poison) chips.push({ label: `☠ Poison ${enemy.poison}`, bg: '#0f3d33', edge: PALETTE.teal, fg: '#c8fff2' });
      if (enemy.vuln) chips.push({ label: `Vuln ${enemy.vuln}`, bg: '#5c1626', edge: PALETTE.crimson, fg: '#ffd9de' });
      if (enemy.weak) chips.push({ label: `Weak ${enemy.weak}`, bg: '#2c1a52', edge: PALETTE.violet, fg: '#e2d4ff' });
      if (enemy.strength) chips.push({ label: `✦ Str ${enemy.strength}`, bg: '#3d2a10', edge: PALETTE.gold, fg: '#ffe9a8' });
      if (chips.length) statusChips(ctx, x, STAGE.groundY + 44, chips);
    }
    if (!enemy.dead) {
      const bw = 190 * enemy.scale, bh = 250 * enemy.scale;
      addButton(x - bw / 2, STAGE.groundY - bh, bw, bh + 30, 'enemy', enemy.slot);
      if (G.targeting !== null) {
        const pulse = 0.6 + 0.4 * Math.sin(G.time * 6);
        ctx.strokeStyle = `rgba(255,122,47,${pulse})`;
        ctx.lineWidth = 3.4;
        rr(ctx, x - bw / 2, STAGE.groundY - bh, bw, bh + 26, 18);
        ctx.stroke();
        text(ctx, '▼ TARGET', x, STAGE.groundY - bh - 52, 15, PALETTE.emberBright, 'center', 800, 'Verdana, Geneva, sans-serif');
      }
    }
  }
  ctx.restore();
  // energy orb
  const orb = STAGE.energyOrb;
  const orbGrad = ctx.createRadialGradient(orb.x - 14, orb.y - 16, 6, orb.x, orb.y, orb.r + 8);
  orbGrad.addColorStop(0, '#fff0c0'); orbGrad.addColorStop(0.45, '#ffb347'); orbGrad.addColorStop(1, '#c2511b');
  ctx.save();
  ctx.shadowColor = 'rgba(255,150,60,0.8)'; ctx.shadowBlur = 22;
  ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r, 0, 7);
  ctx.fillStyle = orbGrad; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#5c2a10'; ctx.lineWidth = 3; ctx.stroke();
  drawMotif(ctx, 'flame', orb.x, orb.y - 14, 30, 'rgba(255,248,230,0.9)');
  text(ctx, `${combat.energy} / ${combat.maxEnergy}`, orb.x, orb.y + 16, 24, '#fff8e6', 'center', 800, 'Verdana, Geneva, sans-serif');
  text(ctx, 'ENERGY', orb.x, orb.y + orb.r + 15, 12.5, PALETTE.emberBright, 'center', 800, 'Verdana, Geneva, sans-serif');
  ctx.restore();
  // piles
  drawCardBack(ctx, STAGE.drawPile.x, STAGE.drawPile.y, STAGE.drawPile.w, STAGE.drawPile.h, combat.drawPile.length, 'DRAW');
  addButton(STAGE.drawPile.x, STAGE.drawPile.y, STAGE.drawPile.w, STAGE.drawPile.h, 'viewDraw');
  drawCardBack(ctx, STAGE.discardPile.x, STAGE.discardPile.y, STAGE.discardPile.w, STAGE.discardPile.h, combat.discardPile.length, 'DISCARD');
  addButton(STAGE.discardPile.x, STAGE.discardPile.y, STAGE.discardPile.w, STAGE.discardPile.h, 'viewDiscard');
  if (combat.exhaustPile.length) {
    text(ctx, `Exhausted: ${combat.exhaustPile.length}`, STAGE.discardPile.x + 42, STAGE.discardPile.y - 14, 13, PALETTE.muted, 'center', 700, 'Verdana, Geneva, sans-serif');
  }
  // hand
  const layout = handLayout(combat);
  let hoverIndex = -1;
  layout.forEach((slot, i) => {
    if (hovered(slot.x, slot.y, slot.w, slot.h)) hoverIndex = i;
  });
  layout.forEach((slot, i) => {
    if (i === hoverIndex) return;
    const canPlay = playable(combat, slot.inst);
    drawCard(ctx, slot.inst, slot.x, slot.y, slot.w, slot.h, {
      angle: slot.angle, dim: !canPlay, affordable: cardDef(slot.inst).cost <= combat.energy,
      selected: G.targeting === i,
    });
    addButton(slot.x, slot.y, slot.w, slot.h, 'card', i);
    ctx.beginPath(); ctx.arc(slot.x + slot.w - 16, slot.y + slot.h - 17, 10, 0, 7);
    ctx.fillStyle = 'rgba(18,12,36,0.78)'; ctx.fill();
    text(ctx, String(i + 1), slot.x + slot.w - 16, slot.y + slot.h - 16, 12, 'rgba(246,231,200,0.92)', 'center', 700, 'Verdana, Geneva, sans-serif');
  });
  if (hoverIndex >= 0) {
    const slot = layout[hoverIndex];
    const canPlay = playable(combat, slot.inst);
    const bigW = 184, bigH = 257;
    const bx = Math.max(8, Math.min(VIEW.width - bigW - 8, slot.x + slot.w / 2 - bigW / 2));
    drawCard(ctx, slot.inst, bx, VIEW.height - bigH - 6, bigW, bigH, {
      hover: true, affordable: cardDef(slot.inst).cost <= combat.energy,
      selected: G.targeting === hoverIndex, dim: !canPlay,
    });
    addButton(slot.x, slot.y, slot.w, slot.h, 'card', hoverIndex);
    const notes = keywordNotes(cardDef(slot.inst));
    if (notes.length) {
      const nx = bx > VIEW.width / 2 ? bx - 252 : bx + bigW + 14;
      panel(ctx, nx, VIEW.height - 150, 238, 30 + notes.length * 21);
      notes.forEach((note, i) => text(ctx, note, nx + 14, VIEW.height - 150 + 26 + i * 21, 13, PALETTE.bone, 'left', 400, 'Verdana, Geneva, sans-serif'));
    }
  }
  // targeting arrow
  if (G.targeting !== null && layout[G.targeting]) {
    const slot = layout[G.targeting];
    const sx = slot.x + slot.w / 2, sy = slot.y + 10;
    ctx.strokeStyle = PALETTE.emberBright; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + G.mouse.x) / 2, Math.min(sy, G.mouse.y) - 90, G.mouse.x, G.mouse.y);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, 'Click an enemy to strike — Esc to cancel', VIEW.width / 2, 104, 17, PALETTE.emberBright, 'center', 800, 'Verdana, Geneva, sans-serif');
  }
  // end turn
  const et = STAGE.endTurn;
  const label = combat.busy ? 'ENEMY TURN…' : combat.over ? '—' : 'END TURN ⏎';
  drawButton(ctx, et.x, et.y, et.w, et.h, label, 'endTurn', null, {
    primary: !combat.busy && !combat.over, disabled: combat.busy || !!combat.over, fontSize: 19,
  });
  text(ctx, `Turn ${combat.turn}`, et.x - 14, et.y + et.h / 2, 15, PALETTE.muted, 'right', 700, 'Verdana, Geneva, sans-serif');
}

// ---------------------------------------------------------------- screens
function drawTitle(ctx) {
  drawBackdrop(ctx, 'title');
  drawPlayer(ctx, 300, 560, 1.5);
  // decorative fanned cards
  const deco = ['cataclysm', 'accord-heart', 'twin-fangs', 'mirror-aegis', 'detonate'];
  deco.forEach((id, i) => {
    drawCard(ctx, { uid: -i, id, upgraded: i === 1 }, 788 + i * 68, 330 + Math.abs(i - 2) * 22, 150, 210, { angle: (i - 2) * 0.14 });
  });
  text(ctx, 'EMBERFALL', 690, 128, 84, PALETTE.parchment, 'center', 800);
  text(ctx, 'A C C O R D', 690, 196, 44, PALETTE.emberBright, 'center', 800);
  text(ctx, 'A roguelike deckbuilder — climb the burning tower-city,', 690, 248, 20, PALETTE.bone, 'center', 400, 'Verdana, Geneva, sans-serif');
  text(ctx, 'forge a deck from ember and oath, and unseat the Pyre Sovereign.', 690, 276, 20, PALETTE.bone, 'center', 400, 'Verdana, Geneva, sans-serif');
  drawButton(ctx, 490, 470, 300, 64, '▶  NEW RUN', 'newRun', null, { primary: true, fontSize: 24 });
  drawButton(ctx, 490, 550, 300, 52, 'How to play', 'help', null, { fontSize: 19 });
  text(ctx, `Seed ${G.seed} · same seed, same tower · add ?seed=N to the address to replay a run`, 640, 648, 14.5, PALETTE.muted, 'center', 400, 'Verdana, Geneva, sans-serif');
  text(ctx, 'Mouse + keyboard · 1–9 play cards · Space ends turn · M mutes', 640, 676, 14.5, PALETTE.muted, 'center', 400, 'Verdana, Geneva, sans-serif');
}

function drawReward(ctx) {
  drawBackdrop(ctx, 'combat');
  const reward = G.reward;
  text(ctx, reward.kind === 'elite' ? '☠ ELITE SLAIN — CLAIM YOUR SPOILS' : '⚔ VICTORY — CLAIM YOUR SPOILS', 640, 96, 34, PALETTE.parchment, 'center', 800);
  const parts = [`+${reward.gold} gold`];
  if (reward.relic) parts.push(`Relic: ${RELICS_BY_ID[reward.relic].name}`);
  if (reward.potion) parts.push(`Potion: ${POTIONS_BY_ID[reward.potion].name}`);
  pill(ctx, 640 - 300, 122, 600, 40, 'rgba(61,42,16,0.92)', PALETTE.gold);
  fitText(ctx, parts.join('    ·    '), 640, 143, 580, 19, '#ffe9a8', 800);
  text(ctx, 'Choose 1 card to add to your deck', 640, 196, 20, PALETTE.bone, 'center', 700, 'Verdana, Geneva, sans-serif');
  reward.cards.forEach((inst, i) => {
    const w = 196, h = 274;
    const x = 640 - (w * 3 + 56) / 2 + i * (w + 28);
    const y = 222 + (hovered(x, 222, w, h) ? -12 : 0);
    drawCard(ctx, inst, x, y, w, h, { hover: hovered(x, 222, w, h) });
    addButton(x, 222, w, h, 'rewardCard', i);
    text(ctx, `Press ${i + 1}`, x + w / 2, 222 + h + 22, 14, PALETTE.muted, 'center', 700, 'Verdana, Geneva, sans-serif');
  });
  drawButton(ctx, 540, 560, 200, 50, 'Skip card', 'skipReward', null, { fontSize: 18 });
}

function drawShop(ctx) {
  drawBackdrop(ctx, 'combat');
  const shop = G.shop;
  text(ctx, '◉ THE EMBER MARKET', 640, 88, 36, PALETTE.parchment, 'center', 800);
  text(ctx, `"Warm goods, pact-keeper."   You carry ${G.run.gold} gold.`, 640, 124, 18, PALETTE.bone, 'center', 400, 'Verdana, Geneva, sans-serif');
  shop.cards.forEach((item, i) => {
    const w = 158, h = 221;
    const x = 120 + i * 182, y = 152;
    drawCard(ctx, item.inst, x, y, w, h, { dim: item.sold || G.run.gold < item.price, hover: hovered(x, y, w, h) && !item.sold });
    if (item.sold) text(ctx, 'SOLD', x + w / 2, y + h / 2, 30, PALETTE.emberBright, 'center', 800);
    drawButton(ctx, x + 14, y + h + 10, w - 28, 40, item.sold ? 'Sold' : `Buy · ${item.price}◉`, 'buyCard', i, { disabled: item.sold || G.run.gold < item.price, fontSize: 17 });
  });
  // relics + potion + removal column
  panel(ctx, 880, 152, 320, 330);
  text(ctx, 'Relics & services', 1040, 182, 20, PALETTE.emberBright, 'center', 800);
  shop.relics.forEach((item, i) => {
    const y = 206 + i * 76;
    const relic = RELICS_BY_ID[item.id];
    ctx.beginPath(); ctx.arc(922, y + 24, 22, 0, 7);
    ctx.fillStyle = '#2c1e52'; ctx.fill();
    ctx.strokeStyle = relic.color; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, relic.glyph, 922, y + 25, 22, relic.color);
    text(ctx, relic.name, 954, y + 12, 16.5, PALETTE.parchment, 'left', 800);
    fitText(ctx, relic.text, 954 + 108, y + 36, 216, 12.5, PALETTE.muted, 400);
    drawButton(ctx, 954, y + 46, 120, 32, item.sold ? 'Sold' : `${item.price}◉`, 'buyRelic', i, { disabled: item.sold || G.run.gold < item.price, fontSize: 15 });
  });
  const py = 206 + shop.relics.length * 76 + 6;
  const potion = POTIONS_BY_ID[shop.potion.id];
  text(ctx, `${potion.glyph} ${potion.name}`, 904, py + 10, 16.5, PALETTE.parchment, 'left', 800);
  fitText(ctx, potion.text, 904 + 130, py + 34, 260, 12.5, PALETTE.muted, 400);
  drawButton(ctx, 904, py + 46, 120, 32, shop.potion.sold ? 'Sold' : `${shop.potion.price}◉`, 'buyPotion', null, { disabled: shop.potion.sold || G.run.gold < shop.potion.price, fontSize: 15 });
  drawButton(ctx, 1044, py + 46, 132, 32, shop.removed ? 'Removed ✓' : 'Remove card 75◉', 'shopRemove', null, { disabled: shop.removed || G.run.gold < 75, fontSize: 14 });
  drawButton(ctx, 540, 600, 200, 54, 'Leave shop →', 'leaveRoom', null, { primary: true, fontSize: 19 });
}

function drawRest(ctx) {
  drawBackdrop(ctx, 'combat');
  drawPlayer(ctx, 300, 540, 1.35);
  text(ctx, '✚ A COLD HEARTH', 760, 130, 38, PALETTE.parchment, 'center', 800);
  text(ctx, 'The stairwell is quiet here. Choose one:', 760, 176, 19, PALETTE.bone, 'center', 400, 'Verdana, Geneva, sans-serif');
  const healAmt = Math.min(Math.round(G.run.maxHp * 0.3), G.run.maxHp - G.run.hp);
  panel(ctx, 520, 220, 480, 120);
  text(ctx, `Rest — heal ${healAmt} HP`, 760, 262, 24, PALETTE.leaf, 'center', 800);
  text(ctx, `(${G.run.hp} → ${G.run.hp + healAmt} of ${G.run.maxHp})`, 760, 294, 16, PALETTE.muted, 'center', 400, 'Verdana, Geneva, sans-serif');
  addButton(520, 220, 480, 120, 'restHeal');
  panel(ctx, 520, 372, 480, 120);
  text(ctx, 'Smith — upgrade a card', 760, 414, 24, PALETTE.emberBright, 'center', 800);
  text(ctx, 'Reforge one card into its stronger + form', 760, 446, 16, PALETTE.muted, 'center', 400, 'Verdana, Geneva, sans-serif');
  addButton(520, 372, 480, 120, 'restUpgrade');
  if (hovered(520, 220, 480, 120)) { rr(ctx, 520, 220, 480, 120, 18); ctx.strokeStyle = PALETTE.leaf; ctx.lineWidth = 3; ctx.stroke(); }
  if (hovered(520, 372, 480, 120)) { rr(ctx, 520, 372, 480, 120, 18); ctx.strokeStyle = PALETTE.emberBright; ctx.lineWidth = 3; ctx.stroke(); }
}

function drawEvent(ctx) {
  drawBackdrop(ctx, 'combat');
  const state = G.eventState;
  panel(ctx, 330, 120, 620, 470);
  drawMotif(ctx, state.def.art, 640, 196, 76, PALETTE.violet);
  text(ctx, `? ${state.def.title}`, 640, 262, 34, PALETTE.parchment, 'center', 800);
  const words = state.def.body.split(' ');
  const lines = [];
  let line = '';
  ctx.font = '400 18px Verdana, Geneva, sans-serif';
  for (const word of words) {
    if (ctx.measureText(line + word).width > 520) { lines.push(line); line = ''; }
    line += word + ' ';
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l.trim(), 640, 302 + i * 26, 18, PALETTE.bone, 'center', 400, 'Verdana, Geneva, sans-serif'));
  if (!state.result) {
    state.def.choices.forEach((choice, i) => {
      drawButton(ctx, 430, 392 + i * 62, 420, 50, choice.label, 'eventChoice', i, { fontSize: 17 });
    });
  } else {
    fitText(ctx, state.result, 640, 430, 540, 20, PALETTE.emberBright, 700);
    drawButton(ctx, 540, 486, 200, 52, 'Climb on →', 'leaveRoom', null, { primary: true, fontSize: 19 });
  }
}

function drawTreasure(ctx) {
  drawBackdrop(ctx, 'combat');
  const t = G.treasure;
  text(ctx, '◆ TREASURE VAULT', 640, 130, 38, PALETTE.parchment, 'center', 800);
  // chest
  ctx.save();
  ctx.translate(640, 380);
  rr(ctx, -130, -40, 260, 130, 16);
  ctx.fillStyle = '#5e3426'; ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -40, 130, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = '#7a4630'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-16, -58, 32, 52);
  drawMotif(ctx, 'key', 0, -32, 36, '#5c2a10');
  ctx.restore();
  if (t.relic) {
    const relic = RELICS_BY_ID[t.relic];
    text(ctx, `${relic.glyph} ${relic.name}`, 640, 530, 26, relic.color, 'center', 800);
    text(ctx, relic.text, 640, 562, 18, PALETTE.bone, 'center', 400, 'Verdana, Geneva, sans-serif');
  }
  text(ctx, `+ ${t.gold} gold`, 640, 596, 20, PALETTE.gold, 'center', 800, 'Verdana, Geneva, sans-serif');
  drawButton(ctx, 520, 626, 240, 54, 'Claim & climb →', 'claimTreasure', null, { primary: true, fontSize: 19 });
}

function drawEndScreen(ctx, won) {
  drawBackdrop(ctx, won ? 'title' : 'boss');
  if (won) drawPlayer(ctx, 330, 560, 1.5);
  const s = G.stats;
  text(ctx, won ? '♛ THE ACCORD IS KEPT' : '☠ THE TOWER CLAIMS YOU', 640, 116, 46, won ? PALETTE.gold : PALETTE.crimson, 'center', 800);
  text(ctx, won ? 'The Pyre Sovereign is unseated. Dawn breaks over the tower-city.'
    : `Your pact ends on floor ${s.floors}. The embers remember your name.`,
    640, 162, 19, PALETTE.bone, 'center', 400, 'Verdana, Geneva, sans-serif');
  panel(ctx, 440, 204, 400, 300);
  const rows = [
    ['Score', s.score], ['Floors climbed', s.floors], ['Enemies felled', s.kills],
    ['Deck size', s.deckSize], ['Relics held', s.relics], ['Gold carried', s.gold],
    ['Time', `${Math.floor(s.seconds / 60)}m ${s.seconds % 60}s`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 480, 246 + i * 38, 18, PALETTE.muted, 'left', 400, 'Verdana, Geneva, sans-serif');
    text(ctx, String(value), 800, 246 + i * 38, 20, PALETTE.parchment, 'right', 800, 'Verdana, Geneva, sans-serif');
  });
  drawButton(ctx, 470, 540, 340, 60, '▶  NEW RUN (new seed)', 'newRunRandom', null, { primary: true, fontSize: 21 });
  drawButton(ctx, 470, 616, 340, 48, `Retry seed ${G.seed}`, 'newRun', null, { fontSize: 17 });
}

function drawHelp(ctx) {
  drawBackdrop(ctx, 'title');
  panel(ctx, 240, 70, 800, 580);
  text(ctx, 'How to play', 640, 118, 36, PALETTE.parchment, 'center', 800);
  const lines = [
    'Climb 15 floors of branching rooms and defeat the Pyre Sovereign on top.',
    'Each turn you draw 5 cards and gain 3 Energy. Cards cost the number in the orb.',
    'Click a card to play it. Attacks ask you to click a target enemy (Esc cancels).',
    'Enemy intent pills show exactly what they will do next — plan your Block.',
    'Block absorbs damage for one turn. Vulnerable = +50% damage taken.',
    'Weak = −25% damage dealt. Burn and Poison tick each turn, then fade by 1.',
    'After fights, draft 1 of 3 cards. Elites and treasure grant relics.',
    'Rest to heal or upgrade a card. Shops sell cards, relics and card removal.',
    'Keys: 1–9 play cards · Space/Enter end turn · arrows+Enter choose a road · M mute.',
    'Potions sit in the top bar — click one during a fight to drink it.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 176 + i * 36, 17.5, PALETTE.bone, 'center', 400, 'Verdana, Geneva, sans-serif'));
  drawButton(ctx, 540, 566, 200, 52, '← Back', 'backFromHelp', null, { primary: true, fontSize: 19 });
}

function drawOverlay(ctx) {
  const overlay = G.overlay;
  ctx.fillStyle = 'rgba(10,6,24,0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 90, 56, 1100, 608);
  text(ctx, overlay.title, 640, 96, 30, PALETTE.parchment, 'center', 800);
  const cards = overlay.cards;
  const perPage = 12;
  const page = Math.min(overlay.page || 0, Math.max(0, Math.ceil(cards.length / perPage) - 1));
  const shown = cards.slice(page * perPage, page * perPage + perPage);
  const w = 152, h = 212;
  shown.forEach((inst, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 150 + col * 172, y = 128 + row * 236;
    const selectable = overlay.kind === 'upgrade' || overlay.kind === 'remove';
    drawCard(ctx, inst, x, y, w, h, { hover: selectable && hovered(x, y, w, h) });
    if (selectable) addButton(x, y, w, h, 'overlayCard', inst.uid);
  });
  if (cards.length > perPage) {
    text(ctx, `Page ${page + 1} / ${Math.ceil(cards.length / perPage)}`, 640, 618, 15, PALETTE.muted, 'center', 700, 'Verdana, Geneva, sans-serif');
    drawButton(ctx, 420, 600, 110, 40, '← Prev', 'overlayPage', -1, { disabled: page === 0, fontSize: 15 });
    drawButton(ctx, 750, 600, 110, 40, 'Next →', 'overlayPage', 1, { disabled: page >= Math.ceil(cards.length / perPage) - 1, fontSize: 15 });
  }
  drawButton(ctx, 1050, 72, 110, 42, '✕ Close', 'closeOverlay', null, { fontSize: 16 });
}

// ---------------------------------------------------------------- fx + dispatch
function drawFx(ctx) {
  for (const p of G.fx.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const flyer of G.fx.flyers) {
    const t = Math.min(1, flyer.t / flyer.dur);
    const ease = 1 - (1 - t) * (1 - t);
    const x = flyer.x0 + (flyer.x1 - flyer.x0) * ease;
    const y = flyer.y0 + (flyer.y1 - flyer.y0) * ease - Math.sin(t * Math.PI) * 70;
    const scale = 1 - t * 0.45;
    ctx.globalAlpha = 1 - t * 0.25;
    drawCard(ctx, flyer.inst, x - 72 * scale, y - 100 * scale, 144 * scale, 200 * scale, { angle: (t - 0.5) * 0.5 });
    ctx.globalAlpha = 1;
  }
  for (const f of G.fx.floaters) {
    const alpha = Math.max(0, Math.min(1, f.life / 0.45));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 6;
    text(ctx, f.text, f.x, f.y, f.size, f.color, 'center', 800, 'Verdana, Geneva, sans-serif');
    ctx.restore();
  }
  if (G.fx.banner && G.fx.bannerT > 0) {
    const alpha = Math.min(1, G.fx.bannerT / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    pill(ctx, 640 - 210, 86, 420, 40, 'rgba(18,12,36,0.9)', PALETTE.gold);
    fitText(ctx, G.fx.banner, 640, 107, 400, 23, PALETTE.emberBright, 800);
    ctx.restore();
  }
  if (G.message && G.messageT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, G.messageT / 0.5);
    ctx.font = '700 16px Verdana, Geneva, sans-serif';
    const w = ctx.measureText(G.message).width + 44;
    pill(ctx, 640 - w / 2, 656, w, 40, 'rgba(18,12,36,0.92)', PALETTE.panelEdge);
    text(ctx, G.message, 640, 677, 16, PALETTE.bone, 'center', 700, 'Verdana, Geneva, sans-serif');
    ctx.restore();
  }
}

export function drawScene(ctx) {
  G.buttons = [];
  switch (G.screen) {
    case 'title': drawTitle(ctx); break;
    case 'help': drawHelp(ctx); break;
    case 'map': drawBackdrop(ctx, 'combat'); drawMap(ctx); drawTopBar(ctx); break;
    case 'combat': drawCombat(ctx); drawTopBar(ctx); break;
    case 'reward': drawReward(ctx); drawTopBar(ctx); break;
    case 'shop': drawShop(ctx); drawTopBar(ctx); break;
    case 'rest': drawRest(ctx); drawTopBar(ctx); break;
    case 'event': drawEvent(ctx); drawTopBar(ctx); break;
    case 'treasure': drawTreasure(ctx); drawTopBar(ctx); break;
    case 'victory': drawEndScreen(ctx, true); break;
    case 'defeat': drawEndScreen(ctx, false); break;
    default: drawBackdrop(ctx, 'combat');
  }
  drawFx(ctx);
  if (G.overlay) drawOverlay(ctx);
}

export { reachable, NODE_STYLE, aliveEnemies };
