# emberfall-accord-deckbuilder
[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/chuen4802-rgb/emberfall-accord-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/chuen4802-rgb/emberfall-accord-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Emberfall Accord

A complete roguelike deckbuilder in the browser. You are the Pact-Keeper, climbing a burning tower-city floor by floor to unseat the Pyre Sovereign. Every run is a fresh branching map, a deck you draft card by card, and a hand you must spend wisely against enemies whose next move is written above their heads.

## The climb

- **Branching map, 15 floors + boss.** Battles, elites (relic rewards), rests (heal or upgrade a card), shops (buy cards and relics, burn a card out of your deck), unknown events with real choices, and treasure vaults. Every road ends at the Sovereign; the map shows your glowing trail and the rooms ahead.
- **Readable combat.** Draw 5 cards, spend 3 Energy, keep your Block up. Enemy intent pills — `⚔ Attack 11`, `🛡 Defend +9`, `☠ Poison 4`, `✦ Buff +2 Str` — tell you exactly what is coming, so every turn is a plan, not a guess.
- **32 original cards, four synergy threads.** Stack **Burn** and cash it in with *Detonate*; build **Block** and swing it with *Bulwark Slam*; layer **Poison** and double it with *Serpent Pact*; raise **Strength** and multiply it with multi-hit attacks. Plus Vulnerable windows, Weak, card draw, energy engines, Retain, Exhaust, lifesteal and run-defining rare Powers (*Accord Heart*, *Storm Ledger*, *Thorn Covenant*, *Wildfire Rite*).
- **Draft and build.** After every fight, choose 1 of 3 cards (or skip). Elites and treasure grant one of **12 relics** with real effects; potions ride in your top bar for the turn everything goes wrong.
- **A boss with a second phase.** The Pyre Sovereign rallies, poisons, hexes and hits for 24 — and below half health, burns brighter.
- **Seeded runs.** `?seed=N` reproduces a whole tower: map, intents, rewards and shuffles. Victory and defeat screens score the run.

## How to play

- **Mouse:** click a glowing room to climb; click a card to play it (targeted attacks then ask you to click an enemy, Esc cancels); click piles, the Deck button, relics and potions for details; click a potion mid-fight to drink it.
- **Keyboard:** `1`–`9` play cards or pick rewards, `Space`/`Enter` ends the turn, arrow keys + `Enter` choose a road on the map, `Esc` cancels/closes, `M` mutes the synthesized sound.
- Hovering a card enlarges it and explains its keywords. Damage numbers, card flyers, hit shake, ember particles and WebAudio sound effects are all generated in code — no assets, no network.

## Run it

```sh
node serve.ts            # serves game/ — open the printed address
node serve.ts --port N   # pick a port
```

The game is static files under `game/` with no build step; any static HTTP server works, and it plays fully offline in desktop Chrome. Screenshots are staged from real mid-run states via `?shot=cover|map|reward|boss&seed=7` (see `shots.json`).

Handing in (the make.fun entry program):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library, printing every refusal if the entry would be rejected.

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell: canvas + module entry |
| `game/src/config.js` | Tuning numbers, palette, stage geometry |
| `game/src/random.js` | Seeded PRNG — one stream per run |
| `game/src/cards.js` | The 32-card library; rules text generated from effect data |
| `game/src/enemies.js` | Original bestiary + readable intent patterns |
| `game/src/relics.js` | 12 relics and the potion rack |
| `game/src/map-gen.js` | Branching tower map, boss always reachable |
| `game/src/combat.js` | Turn rules: energy, block, statuses, intents (DOM-free) |
| `game/src/run.js` | Run state, rooms, rewards, shop/rest/event flow |
| `game/src/render.js` | Tower scene, character art, combat and menu screens |
| `game/src/render-map.js` | The branching map screen |
| `game/src/render-cards.js` | Card faces, backs and motif icons |
| `game/src/input.js` | Mouse + keyboard dispatch |
| `game/src/audio.js` | Synthesized WebAudio sound, no files |
| `game/src/shots.js` | Deterministic screenshot staging from real game state |
| `game/src/main.js` | Boot, canvas scaling, frame loop, event presentation |
| `main.ts` | Entry program: copies game + screenshots, writes the dossier |
| `serve.ts` | Local static server for `game/` |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |

Everything is original: names, creatures, card art (canvas-drawn motifs), sounds (synthesized) and the tower itself. MIT licensed — see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=chuen4802-rgb&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
