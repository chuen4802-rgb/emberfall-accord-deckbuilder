// map-gen.js — branching tower map: 15 floors of rooms under one boss.
// Every node is guaranteed a path upward and the boss is reachable from every
// last-floor room, so the map always "ends a run" no matter which road you take.

import { RUN } from './config.js';

let nodeSeq = 0;

function roomType(rng, floor) {
  if (floor === 0) return 'battle';
  if (floor === RUN.floors - 1) return 'rest'; // a breath before the Sovereign
  if (floor === 7) return rng.chance(0.55) ? 'treasure' : 'battle';
  const roll = rng.next();
  if (floor >= 3 && roll < 0.16) return 'elite';
  if (roll < 0.26) return 'event';
  if (roll < 0.36) return 'rest';
  if (roll < 0.46) return 'shop';
  if (roll < 0.52) return 'treasure';
  return 'battle';
}

export function generateMap(rng) {
  const floors = [];
  const nodes = [];
  const edges = [];
  for (let floor = 0; floor < RUN.floors; floor++) {
    const count = floor === 0 ? 3 : rng.int(3, 4);
    const row = [];
    const cols = rng.shuffle([0, 1, 2, 3]).slice(0, count).sort((a, b) => a - b);
    for (const col of cols) {
      const node = {
        id: nodeSeq++, floor, col,
        x: col / 3 + rng.range(-0.045, 0.045), // 0..1 across the tower
        type: roomType(rng, floor),
        next: [], prev: [], visited: false,
      };
      row.push(node); nodes.push(node);
    }
    floors.push(row);
  }
  // Link each floor to the next: every node reaches 1-2 rooms above it, and
  // every room above has at least one road in.
  for (let floor = 0; floor < RUN.floors - 1; floor++) {
    const below = floors[floor];
    const above = floors[floor + 1];
    for (const node of below) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      const links = [sorted[0]];
      if (sorted[1] && rng.chance(0.55) && Math.abs(sorted[1].col - node.col) <= 1) links.push(sorted[1]);
      for (const target of links) {
        if (!node.next.includes(target.id)) {
          node.next.push(target.id); target.prev.push(node.id);
          edges.push([node.id, target.id]);
        }
      }
    }
    for (const target of above) {
      if (target.prev.length === 0) {
        const nearest = below.slice().sort((a, b) => Math.abs(a.col - target.col) - Math.abs(b.col - target.col))[0];
        nearest.next.push(target.id); target.prev.push(nearest.id);
        edges.push([nearest.id, target.id]);
      }
    }
  }
  const boss = {
    id: nodeSeq++, floor: RUN.floors, col: 1.5, x: 0.5, type: 'boss',
    next: [], prev: [], visited: false,
  };
  nodes.push(boss);
  for (const node of floors[RUN.floors - 1]) {
    node.next.push(boss.id); boss.prev.push(node.id);
    edges.push([node.id, boss.id]);
  }
  return { floors, nodes, edges, bossId: boss.id, byId: Object.fromEntries(nodes.map((n) => [n.id, n])) };
}

/** Nodes the player may travel to right now. */
export function reachableNodes(map, currentId) {
  if (currentId === null || currentId === undefined) return map.floors[0].slice();
  return map.byId[currentId].next.map((id) => map.byId[id]);
}

/** True when a road exists from any floor-0 room to the boss (test invariant). */
export function mapReachesBoss(map) {
  const seen = new Set();
  const stack = map.floors[0].map((n) => n.id);
  while (stack.length) {
    const id = stack.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    if (id === map.bossId) return true;
    for (const next of map.byId[id].next) stack.push(next);
  }
  return false;
}
