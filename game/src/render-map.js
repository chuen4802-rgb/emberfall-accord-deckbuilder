// render-map.js — the branching tower map: roads, rooms, legend, route ahead.
// Visited rooms leave a glowing trail; reachable rooms pulse and are clickable;
// the Pyre Sovereign waits at the summit so the run's end is always in sight.

import { VIEW, PALETTE, MAP_VIEW, NODE_STYLE } from './config.js';
import { G, reachable } from './run.js';
import { rr, text, fitText, pill } from './render-cards.js';

export function nodePos(node) {
  const x = MAP_VIEW.left + node.x * (MAP_VIEW.right - MAP_VIEW.left);
  const span = MAP_VIEW.bottom - MAP_VIEW.top;
  const y = MAP_VIEW.bottom - (node.floor / 15) * span;
  return { x, y };
}

function hovered(x, y, w, h) {
  return G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
}

export function drawMap(ctx) {
  const run = G.run;
  const map = run.map;
  const reach = reachable();
  const reachIds = new Set(reach.map((n) => n.id));
  // side panels
  const panelBox = (x, y, w, h) => {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    rr(ctx, x, y, w, h, 16);
    ctx.fillStyle = 'rgba(29,21,51,0.92)'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  };
  panelBox(24, 72, 300, 600);
  panelBox(956, 72, 300, 600);
  text(ctx, 'THE BURNING TOWER', 174, 104, 21, PALETTE.emberBright, 'center', 800);
  text(ctx, 'Pick a glowing room to climb.', 174, 132, 14.5, PALETTE.bone, 'center', 400, 'Verdana, Geneva, sans-serif');
  text(ctx, 'Every road ends at the Sovereign.', 174, 154, 14.5, PALETTE.bone, 'center', 400, 'Verdana, Geneva, sans-serif');
  // legend
  text(ctx, 'ROOMS', 48, 196, 15, PALETTE.muted, 'left', 800, 'Verdana, Geneva, sans-serif');
  Object.entries(NODE_STYLE).forEach(([type, style], i) => {
    const y = 228 + i * 44;
    ctx.beginPath(); ctx.arc(70, y, 16, 0, 7);
    ctx.fillStyle = '#241a42'; ctx.fill();
    ctx.strokeStyle = style.color; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, style.glyph, 70, y + 1, 16, style.color);
    text(ctx, style.label, 98, y + 1, 14.5, PALETTE.bone, 'left', 400, 'Verdana, Geneva, sans-serif');
  });
  text(ctx, `Seed ${run.seed}`, 48, 560, 14, PALETTE.muted, 'left', 400, 'Verdana, Geneva, sans-serif');
  text(ctx, 'Arrows + Enter also climb.', 48, 586, 14, PALETTE.muted, 'left', 400, 'Verdana, Geneva, sans-serif');
  text(ctx, 'Deck button (top) views cards.', 48, 612, 14, PALETTE.muted, 'left', 400, 'Verdana, Geneva, sans-serif');
  // right panel: where you stand + roads ahead
  text(ctx, 'YOUR CLIMB', 1106, 104, 21, PALETTE.emberBright, 'center', 800);
  const current = run.currentId !== null ? map.byId[run.currentId] : null;
  const rows = [
    ['Floor', current ? `${current.floor + 1} of 16` : 'At the gates'],
    ['Health', `${run.hp} / ${run.maxHp}`],
    ['Gold', String(run.gold)],
    ['Deck', `${run.deck.length} cards`],
    ['Relics', String(run.relics.length)],
    ['Rooms cleared', String(run.roomsCleared)],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 984, 150 + i * 38, 15.5, PALETTE.muted, 'left', 400, 'Verdana, Geneva, sans-serif');
    text(ctx, value, 1228, 150 + i * 38, 17, PALETTE.parchment, 'right', 800, 'Verdana, Geneva, sans-serif');
  });
  text(ctx, 'ROADS AHEAD', 984, 398, 15, PALETTE.muted, 'left', 800, 'Verdana, Geneva, sans-serif');
  reach.forEach((node, i) => {
    const style = NODE_STYLE[node.type];
    const y = 434 + i * 52;
    const selected = i === G.mapCursor;
    rr(ctx, 980, y - 20, 252, 42, 11);
    ctx.fillStyle = selected ? 'rgba(255,122,47,0.24)' : 'rgba(44,30,82,0.65)';
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.emberBright : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2.6 : 1.4; ctx.stroke();
    text(ctx, style.glyph, 1006, y + 1, 19, style.color);
    text(ctx, `${style.label.split(' — ')[0]} · floor ${node.floor + 1}`, 1030, y + 1, 15.5, PALETTE.bone, 'left', 700, 'Verdana, Geneva, sans-serif');
    G.buttons.push({ x: 980, y: y - 20, w: 252, h: 42, action: 'mapNode', data: node.id, disabled: false });
  });
  if (reach.length && reach[0].type === 'boss') {
    text(ctx, 'The final door stands open.', 1106, 434 + reach.length * 52 + 8, 15, PALETTE.emberBright, 'center', 700, 'Verdana, Geneva, sans-serif');
  }
  // map frame
  rr(ctx, MAP_VIEW.left - 52, 62, MAP_VIEW.right - MAP_VIEW.left + 104, 630, 18);
  ctx.fillStyle = 'rgba(18,12,36,0.55)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.3)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, '♛ PYRE SOVEREIGN', 640, 84, 17, PALETTE.gold, 'center', 800);
  // edges
  for (const [aId, bId] of map.edges) {
    const a = map.byId[aId], b = map.byId[bId];
    const pa = nodePos(a), pb = nodePos(b);
    const travelled = a.visited && b.visited;
    const open = (run.currentId === aId && reachIds.has(bId)) || (run.currentId === null && a.floor === 0);
    ctx.strokeStyle = travelled ? 'rgba(255,179,71,0.95)' : open ? 'rgba(255,200,87,0.75)' : 'rgba(184,168,217,0.32)';
    ctx.lineWidth = travelled ? 4 : open ? 3 : 2;
    ctx.setLineDash(travelled || open ? [] : [5, 6]);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.quadraticCurveTo((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, pb.x, pb.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // floor labels, on dark pills so nodes never swallow them
  for (let floor = 0; floor <= 15; floor += 5) {
    const y = MAP_VIEW.bottom - (floor / 15) * (MAP_VIEW.bottom - MAP_VIEW.top);
    pill(ctx, MAP_VIEW.left - 54, y - 11, 40, 22, 'rgba(18,12,36,0.88)', 'rgba(184,168,217,0.35)');
    text(ctx, floor === 15 ? 'BOSS' : `F${floor + 1}`, MAP_VIEW.left - 34, y + 1, 11.5, PALETTE.muted, 'center', 700, 'Verdana, Geneva, sans-serif');
  }
  // nodes
  for (const node of map.nodes) {
    const { x, y } = nodePos(node);
    const style = NODE_STYLE[node.type];
    const isBoss = node.type === 'boss';
    const r = isBoss ? MAP_VIEW.bossR : MAP_VIEW.nodeR;
    const isReach = reachIds.has(node.id);
    const isCurrent = run.currentId === node.id;
    if (isReach) {
      const pulse = 1 + 0.16 * Math.sin(G.time * 4.2);
      ctx.beginPath(); ctx.arc(x, y, r * pulse + 7, 0, 7);
      ctx.fillStyle = 'rgba(255,179,71,0.22)'; ctx.fill();
    }
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = isReach ? 16 : 7; ctx.shadowOffsetY = 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
    const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 2, x, y, r + 4);
    grad.addColorStop(0, isBoss ? '#7a2d1e' : '#3a2560');
    grad.addColorStop(1, '#191030');
    ctx.fillStyle = grad; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = isCurrent ? '#ffffff' : style.color;
    ctx.lineWidth = isCurrent ? 3.6 : isReach ? 3.2 : 2.2;
    ctx.stroke();
    if (node.visited && !isCurrent) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
      ctx.fillStyle = 'rgba(255,179,71,0.3)'; ctx.fill();
    }
    text(ctx, style.glyph, x, y + 1, isBoss ? 30 : 17, node.visited && !isReach ? '#ffd9a8' : style.color);
    ctx.restore();
    if (isCurrent) {
      pill(ctx, x - r - 62, y - 13, 52, 26, 'rgba(18,12,36,0.92)', '#ffffff');
      text(ctx, 'YOU ▶', x - r - 36, y + 1, 13, '#ffffff', 'center', 800, 'Verdana, Geneva, sans-serif');
    }
    if (isReach) {
      const idx = reach.findIndex((n) => n.id === node.id);
      if (idx === G.mapCursor) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, r + 11, 0, 7); ctx.stroke();
      }
      G.buttons.push({ x: x - r - 6, y: y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: 'mapNode', data: node.id, disabled: false });
      if (hovered(x - r - 6, y - r - 6, (r + 6) * 2, (r + 6) * 2)) {
        pill(ctx, x - 110, y - r - 52, 220, 34, 'rgba(16,10,34,0.95)', style.color);
        fitText(ctx, `${style.label} · floor ${node.floor + 1}`, x, y - r - 34, 210, 14.5, PALETTE.bone, 700);
      }
    }
  }
  // gates marker at the bottom
  text(ctx, run.currentId === null ? '▲ Choose your first room' : '▲ The road only goes up', 640, 700, 15, PALETTE.muted, 'center', 700, 'Verdana, Geneva, sans-serif');
}
