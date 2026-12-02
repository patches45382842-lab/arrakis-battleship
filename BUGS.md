# Bugs found and fixed

I found these by playing the game in Chrome (desktop and a 375 px mobile viewport), with Playwright scripts, and with the 500-game AI-vs-AI simulation. For each bug, I wrote a failing test before the fix.

## 1. Half of each ship rendered as plain sand

- **Symptom:** On the placement and battle grids, ships looked broken into pieces. Every other cell of a ship looked like sand, so a Sandcrawler appeared as 2–3 separate squares. Hit and preview colours went missing on the same cells.
- **Root cause:** The checkerboard "dune" shading used `.grid-row:nth-child(odd) .cell:nth-of-type(even)`. That selector has higher CSS specificity than `.cell.ship`, `.cell.hit`, and `.cell.preview-ok`, so its background won on alternating cells.
- **Fix:** `Grid` now adds an `alt` class to alternating cells, and the shading rule is `.cell.alt`. That rule has the same specificity as the state classes and comes before them, so state colours always win.
- **Test:** `e2e/placement.spec.ts` › "every ship cell is drawn as a ship" checks that all 17 ship cells have the same computed background.
- **Commit:** [`1cbb697`](https://github.com/patches45382842-lab/arrakis-battleship/commit/1cbb697)

## 2. Wormsign log entry labelled with the wrong turn

- **Symptom:** The worm warning that appears at the end of turn 4 was shown as **T5** in the desert log, under the turn-4 shots. That made it look like the worm warned and struck in the same turn.
- **Root cause:** `appendLog` labelled entries with `state.round + 1`, meaning "the round in progress". `endRound` called it with a state whose `round` had already been incremented, so the label was one turn too high.
- **Fix:** `appendLog(log, round, entries)` now takes the turn number explicitly, and each call site passes the turn the event belongs to.
- **Test:** `src/game/worm.test.ts` › "labels the wormsign with the turn it appeared in".
- **Commit:** [`bbebe0e`](https://github.com/patches45382842-lab/arrakis-battleship/commit/bbebe0e)

## 3. Clicking a ship moved it instead of rotating it

- **Symptom:** Clicking a placed ship to rotate it sometimes moved it, so the ship jumped to start at the clicked cell. It always happened after **Play again**: the screen came back with the Sandcrawler selected even though it was already placed.
- **Root cause:** The placement screen only rotated a clicked ship if it was _not_ the selected ship. Otherwise it treated the click as "place the selected ship here". On top of that, the selection was always reset to the first ship (`FLEET[0]`) on mount instead of the first _unplaced_ ship.
- **Fix:** A click on any placed ship now rotates it. To move a ship, select it in the list and click open sand. The initial selection is the first unplaced ship, or none when the fleet is complete.
- **Test:** `e2e/placement.spec.ts` › "clicking a placed ship rotates it, even when that ship is selected".
- **Commit:** [`12db050`](https://github.com/patches45382842-lab/arrakis-battleship/commit/12db050)

## 4. Wormsign warning lingered after the game ended

- **Symptom:** If the last ship sank during a turn with a pending worm, the win/lose screen opened over boards that still had trembling worm cells. The banner also still said the worm would strike "at the end of this turn".
- **Root cause:** `playerFire` and `aiFire` set `phase: 'over'` but left `pendingWorm` set, and the UI shows the warning whenever `pendingWorm` is not null.
- **Fix:** A single `finish(state, winner)` helper now ends the game. It also clears `pendingWorm`, and every game-ending path uses it.
- **Tests:** `src/game/game.test.ts` › "cancels a pending worm when a shot ends the game" and "…when the AI ends the game".
- **Commit:** [`73605a2`](https://github.com/patches45382842-lab/arrakis-battleship/commit/73605a2)

## Checked and working

These scenarios were tried and are covered by tests that stay in CI:

| Scenario                                                             | Result                     | Test                                               |
| -------------------------------------------------------------------- | -------------------------- | -------------------------------------------------- |
| Placement flush against each edge, off each edge, overlaps           | OK                         | `board.test.ts`, `e2e/placement.spec.ts`           |
| Duplicate shots (player and AI)                                      | Ignored                    | `game.test.ts`, `ai.test.ts`, `e2e/battle.spec.ts` |
| Clicking during the AI's turn                                        | Ignored                    | `game.test.ts`, `e2e/battle.spec.ts`               |
| Restarting mid-game while the AI is "thinking"                       | Pending AI move cancelled  | `e2e/battle.spec.ts`                               |
| Worm on already-hit or sunk cells                                    | No double damage           | `worm.test.ts`, `e2e/worm.spec.ts`                 |
| Worm sinking the last ship (each side, and both sides at once: draw) | Game ends correctly        | `worm.test.ts`, `e2e/worm.spec.ts`                 |
| Mobile layout (Pixel 7, 375 px)                                      | No horizontal scroll       | `e2e/battle.spec.ts` (mobile project)              |
| 500 AI-vs-AI games (Easy and Hard on both sides)                     | No illegal moves, no hangs | `npm run simulate` in CI                           |

A test-harness issue, not a game bug: the first version of the "click during the AI turn" e2e test passed for the wrong reason. Playwright waits for `aria-disabled` cells to become enabled before clicking, so the extra clicks landed on the player's _next_ turn. The test now uses `force: true` and a longer AI delay, so the clicks really happen during the AI's turn.
