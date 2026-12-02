# Arrakis Battleship

Battleship on the dunes of Arrakis. Play against an AI in your browser.

**Play it live:** https://patches45382842-lab.github.io/arrakis-battleship/

![CI](https://github.com/patches45382842-lab/arrakis-battleship/actions/workflows/ci.yml/badge.svg)

## How to play

1. Deploy your fleet: pick a vessel, then click the grid to place it. Click a placed vessel to rotate it. Press **R** to switch the orientation for new placements, or use **Randomize**.
2. Choose an opponent: **Easy** fires at random cells. **Hard** hunts on a checkerboard, then probes cells next to each hit and follows a line of hits.
3. Fire on the enemy dunes. "Spice spilled" is a hit (✕), "Shifting sands" is a miss (○), and a ship that is "Lost to the desert" is sunk.
4. **Sandworm:** every 5 turns, a worm swallows a line of 3 cells on **both** boards and damages any ship there. The cells tremble with an amber outline one turn before it strikes.

Keyboard: arrow keys, Home and End move around a grid. Enter or Space places or fires. R rotates.

| Vessel          | Size |
| --------------- | ---- |
| Sandcrawler     | 5    |
| Carryall        | 4    |
| Spice Harvester | 3    |
| Spice Harvester | 3    |
| Ornithopter     | 2    |

Add `?seed=123` to the URL to replay the same enemy fleet, AI shots, and worm lines.

## Setup

Requires Node 20 or newer.

```bash
npm ci
npm run dev          # http://localhost:5173
```

| Command             | What it does                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------ |
| `npm test`          | Vitest unit tests for the game logic                                                       |
| `npm run simulate`  | 500 AI-vs-AI games, failing on any illegal move or hang                                    |
| `npm run e2e`       | Playwright browser tests, desktop and mobile (first run `npx playwright install chromium`) |
| `npm run lint`      | ESLint                                                                                     |
| `npm run format`    | Prettier                                                                                   |
| `npm run typecheck` | `tsc -b` (strict)                                                                          |
| `npm run build`     | Production build in `dist/`                                                                |

## Project layout

- `src/game/`: pure TypeScript game engine with no React or DOM (ESLint enforces this). It covers the board, placement, shots, the AI, the worm, a seeded RNG, the turn reducer, and the simulator.
- `src/components/`: React UI.
- `scripts/simulate.ts`: CLI for the AI-vs-AI simulation.
- `e2e/`: Playwright tests.
- `BUGS.md`: bugs found while testing, and how they were fixed.

## CI and deploy

- `.github/workflows/ci.yml` runs on every push. It runs lint, the format check, the typecheck, unit tests, and the 500-game simulation, plus the e2e tests in a second job.
- `.github/workflows/deploy.yml` builds `main` and publishes it to GitHub Pages.
