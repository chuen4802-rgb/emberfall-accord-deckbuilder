// render-cards.js — card faces, card backs and the motif icon set.
// Cards are drawn to be read at a glance: cost orb, name banner, illustrated
// art window, type ribbon, and short rules text on parchment. Rarity is the
// frame colour (grey / teal / gold), so hand quality reads instantly.

import { PALETTE, RARITY, TYPE_STYLE } from './config.js';
import { cardDef, cardText } from './cards.js';

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color, align = 'center', weight = 700, font = 'Georgia, "Times New Roman", serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function fitText(ctx, str, x, y, maxWidth, size, color, weight = 700) {
  let s = size;
  ctx.font = `${weight} ${s}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(str).width > maxWidth && s > 9) {
    s -= 1;
    ctx.font = `${weight} ${s}px Georgia, "Times New Roman", serif`;
  }
  text(ctx, str, x, y, s, color, 'center', weight);
  return s;
}

export function pill(ctx, x, y, w, h, fill, edge) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1.6; ctx.stroke(); }
}

/** Draw one of the original motif icons centred at (x, y). */
export function drawMotif(ctx, icon, x, y, size, color) {
  const s = size / 40;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const poly = (pts) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath(); ctx.fill();
  };
  switch (icon) {
    case 'sword':
      poly([[0, -20], [4, -12], [3, 8], [-3, 8], [-4, -12]]);
      ctx.fillRect(-10, 8, 20, 4);
      ctx.fillRect(-2, 12, 4, 7);
      ctx.beginPath(); ctx.arc(0, 21, 3.4, 0, 7); ctx.fill();
      break;
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(0, -19); ctx.lineTo(14, -13); ctx.lineTo(14, 2);
      ctx.quadraticCurveTo(14, 14, 0, 20);
      ctx.quadraticCurveTo(-14, 14, -14, 2); ctx.lineTo(-14, -13);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(23,17,38,0.35)';
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, -9); ctx.lineTo(8, 1);
      ctx.quadraticCurveTo(8, 9, 0, 14); ctx.quadraticCurveTo(-8, 9, -8, 1);
      ctx.lineTo(-8, -9); ctx.closePath(); ctx.fill();
      break;
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.quadraticCurveTo(13, -6, 11, 5);
      ctx.quadraticCurveTo(9, 17, 0, 19);
      ctx.quadraticCurveTo(-11, 17, -11, 4);
      ctx.quadraticCurveTo(-11, -5, -4, -11);
      ctx.quadraticCurveTo(-3, -4, 1, -2);
      ctx.quadraticCurveTo(0, -12, 0, -21);
      ctx.fill();
      break;
    case 'drop':
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.quadraticCurveTo(13, -2, 11, 7);
      ctx.quadraticCurveTo(9, 18, 0, 18);
      ctx.quadraticCurveTo(-9, 18, -11, 7);
      ctx.quadraticCurveTo(-13, -2, 0, -20);
      ctx.fill();
      break;
    case 'eye':
      ctx.beginPath();
      ctx.moveTo(-19, 0); ctx.quadraticCurveTo(0, -16, 19, 0);
      ctx.quadraticCurveTo(0, 16, -19, 0); ctx.fill();
      ctx.fillStyle = 'rgba(23,17,38,0.85)';
      ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 7); ctx.fill();
      break;
    case 'bolt':
      poly([[4, -21], [-9, 3], [-1, 3], [-5, 21], [11, -4], [2, -4]]);
      break;
    case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 8 : 19;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'crown':
      poly([[-16, 13], [-18, -8], [-7, 2], [0, -15], [7, 2], [18, -8], [16, 13]]);
      ctx.fillRect(-16, 15, 32, 4);
      break;
    case 'bell':
      ctx.beginPath();
      ctx.moveTo(-13, 12); ctx.quadraticCurveTo(-12, -12, 0, -15);
      ctx.quadraticCurveTo(12, -12, 13, 12); ctx.closePath(); ctx.fill();
      ctx.fillRect(-16, 12, 32, 4);
      ctx.beginPath(); ctx.arc(0, 20, 4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -17, 3.4, 0, 7); ctx.fill();
      break;
    case 'chain':
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.ellipse(-8, -8, 9, 6, -0.7, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(8, 8, 9, 6, -0.7, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(4, 4); ctx.stroke();
      break;
    case 'feather':
      ctx.beginPath();
      ctx.moveTo(12, -19);
      ctx.quadraticCurveTo(-14, -12, -12, 12);
      ctx.quadraticCurveTo(-4, 2, 6, -2);
      ctx.quadraticCurveTo(-4, 4, -12, 16);
      ctx.lineTo(-16, 20); ctx.lineTo(-10, 10);
      ctx.quadraticCurveTo(10, 8, 13, -6);
      ctx.quadraticCurveTo(14, -14, 12, -19);
      ctx.fill();
      break;
    case 'gem':
      poly([[0, -19], [13, -6], [0, 20], [-13, -6]]);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      poly([[0, -19], [13, -6], [0, -2], [-13, -6]]);
      break;
    case 'fang':
      ctx.beginPath();
      ctx.moveTo(-16, -18); ctx.lineTo(-4, -18);
      ctx.quadraticCurveTo(-5, 4, -13, 20);
      ctx.quadraticCurveTo(-16, 2, -16, -18);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(16, -18); ctx.lineTo(4, -18);
      ctx.quadraticCurveTo(5, 4, 13, 20);
      ctx.quadraticCurveTo(16, 2, 16, -18);
      ctx.fill();
      ctx.fillRect(-18, -22, 36, 6);
      break;
    case 'thorn':
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 20); ctx.quadraticCurveTo(-3, 0, 2, -20); ctx.stroke();
      poly([[0, -4], [-14, -12], [-2, 4]]);
      poly([[1, 6], [15, -2], [2, 14]]);
      break;
    case 'moon':
      ctx.beginPath(); ctx.arc(2, 0, 17, 0.6, 5.7); ctx.quadraticCurveTo(-8, 0, 2, -17); ctx.fill();
      break;
    case 'sun':
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
      ctx.lineWidth = 4;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
        ctx.stroke();
      }
      break;
    case 'key':
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(-8, -8, 8, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(15, 15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(9, 9); ctx.lineTo(15, 5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, 14); ctx.lineTo(19, 9); ctx.stroke();
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill();
  }
  ctx.restore();
}

export function drawCard(ctx, inst, x, y, w, h, opts = {}) {
  const def = cardDef(inst);
  const s = w / 152;
  const rarity = RARITY[def.rarity];
  ctx.save();
  if (opts.angle) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(opts.angle);
    ctx.translate(-w / 2, -h / 2);
    x = 0; y = 0;
  }
  // shadow + frame
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.hover ? 26 : 14;
  ctx.shadowOffsetY = opts.hover ? 12 : 6;
  const frameGrad = ctx.createLinearGradient(x, y, x, y + h);
  frameGrad.addColorStop(0, rarity.glow);
  frameGrad.addColorStop(0.5, rarity.frame);
  frameGrad.addColorStop(1, '#2a1e4a');
  rr(ctx, x, y, w, h, 14 * s);
  ctx.fillStyle = frameGrad;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  if (opts.selected || def.upgraded) {
    ctx.strokeStyle = opts.selected ? PALETTE.emberBright : 'rgba(255,200,87,0.75)';
    ctx.lineWidth = opts.selected ? 3.4 : 2;
    rr(ctx, x + 1.5, y + 1.5, w - 3, h - 3, 13 * s);
    ctx.stroke();
  }
  // inner panel
  rr(ctx, x + 6 * s, y + 6 * s, w - 12 * s, h - 12 * s, 10 * s);
  ctx.fillStyle = '#241a42';
  ctx.fill();
  // name banner
  fitText(ctx, def.displayName, x + w / 2 + 8 * s, y + 19 * s, w - 44 * s, 16.5 * s, PALETTE.parchment);
  // art window
  const ax = x + 11 * s, ay = y + 32 * s, aw = w - 22 * s, ah = 74 * s;
  const artGrad = ctx.createRadialGradient(x + w / 2, ay + ah * 0.42, 6, x + w / 2, ay + ah / 2, aw * 0.75);
  artGrad.addColorStop(0, def.hue);
  artGrad.addColorStop(0.55, '#3a2560');
  artGrad.addColorStop(1, '#191030');
  rr(ctx, ax, ay, aw, ah, 8 * s);
  ctx.fillStyle = artGrad;
  ctx.fill();
  ctx.save();
  rr(ctx, ax, ay, aw, ah, 8 * s);
  ctx.clip();
  // arch + rays behind the motif
  ctx.strokeStyle = 'rgba(246,231,200,0.28)';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.arc(x + w / 2, ay + ah + 8 * s, aw * 0.42, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, ay + ah + 8 * s, aw * 0.3, Math.PI, 0);
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x + w / 2 + Math.cos(a) * aw * 0.2, ay + ah * 0.55 + Math.sin(a) * aw * 0.2);
    ctx.lineTo(x + w / 2 + Math.cos(a) * aw * 0.52, ay + ah * 0.55 + Math.sin(a) * aw * 0.52);
    ctx.strokeStyle = 'rgba(255,200,87,0.16)';
    ctx.stroke();
  }
  drawMotif(ctx, def.icon, x + w / 2, ay + ah / 2, 58 * s, '#fff3d6');
  ctx.restore();
  rr(ctx, ax, ay, aw, ah, 8 * s);
  ctx.strokeStyle = 'rgba(246,231,200,0.45)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // type ribbon
  const typeStyle = TYPE_STYLE[def.type];
  const ribbonY = ay + ah + 4 * s;
  pill(ctx, x + w / 2 - 42 * s, ribbonY, 84 * s, 17 * s, typeStyle.color, 'rgba(0,0,0,0.35)');
  text(ctx, typeStyle.label, x + w / 2, ribbonY + 9 * s, 10.5 * s, '#171126', 'center', 800, 'Verdana, Geneva, sans-serif');
  // rules text on parchment
  const tx = x + 11 * s, ty = ribbonY + 23 * s, tw = w - 22 * s, th = y + h - ty - 10 * s;
  rr(ctx, tx, ty, tw, th, 7 * s);
  ctx.fillStyle = PALETTE.parchment;
  ctx.fill();
  const lines = cardText(def);
  const lineH = Math.min(17.5 * s, (th - 8 * s) / Math.max(1, lines.length));
  const fontSize = Math.min(14.5 * s, lineH * 0.92);
  const startY = ty + th / 2 - ((lines.length - 1) * lineH) / 2;
  lines.forEach((line, i) => {
    fitText(ctx, line, x + w / 2, startY + i * lineH, tw - 10 * s, fontSize, '#2c1e3e', 700);
  });
  // cost orb
  const cx = x + 17 * s, cy = y + 17 * s, cr = 16 * s;
  const orbGrad = ctx.createRadialGradient(cx - 5 * s, cy - 6 * s, 2, cx, cy, cr);
  const affordable = opts.affordable !== false;
  orbGrad.addColorStop(0, affordable ? '#ffe9a8' : '#8d7fb8');
  orbGrad.addColorStop(0.6, affordable ? '#ff9a3d' : '#5a4a86');
  orbGrad.addColorStop(1, affordable ? '#c2511b' : '#372a5c');
  ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 7);
  ctx.fillStyle = orbGrad; ctx.fill();
  ctx.strokeStyle = '#171126'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(def.cost), cx, cy + 1 * s, 19 * s, '#fff8e6', 'center', 800, 'Verdana, Geneva, sans-serif');
  if (opts.dim) {
    rr(ctx, x, y, w, h, 14 * s);
    ctx.fillStyle = 'rgba(18,12,34,0.52)';
    ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, count, label) {
  const s = w / 84;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 10 * s);
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#4a3577');
  grad.addColorStop(1, '#1d1533');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  rr(ctx, x + 5 * s, y + 5 * s, w - 10 * s, h - 10 * s, 8 * s);
  ctx.stroke();
  drawMotif(ctx, 'flame', x + w / 2, y + h / 2 - 8 * s, 40 * s, PALETTE.emberBright);
  text(ctx, label, x + w / 2, y + h - 22 * s, 11 * s, PALETTE.parchmentDim, 'center', 700, 'Verdana, Geneva, sans-serif');
  // count badge
  ctx.beginPath(); ctx.arc(x + w - 4, y + 4, 15, 0, 7);
  ctx.fillStyle = PALETTE.ember; ctx.fill();
  ctx.strokeStyle = '#171126'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(count), x + w - 4, y + 5, 15, '#fff8e6', 'center', 800, 'Verdana, Geneva, sans-serif');
  ctx.restore();
}
