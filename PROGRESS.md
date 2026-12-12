# RoR development handoff

Last updated December 12, 2026

Read `AGENTS.md` and `GAME_DESIGN.md` before implementing mechanics. The design document is the source of truth for confirmed rules. This file tracks what actually works and where the discussion stopped.

**Ascensions and objective tiers implemented.** Next up are autosave, run history and personal leaderboards. Refreshing clears the run.

## Playable today

The app opens directly on game selection. Runs of 3, 4, or 5 games at Ascensions 0–5 are playable from setup through final results. Refreshing clears the run.

| Area | Current behavior |
| --- | --- |
| Setup | Balatro, Slay the Spire 2, Tiny Rogues, Guildrun, Risk of Rain 2, and 9Kings. All six start selected. Choose 3 (default), 4, or 5 games per run. Select at least that many distinct games. Choose one of three distinct starting relics before stage one. Stages are generated up front in random order without repeats and revealed one at a time. |
| Objectives | Each game has two primary and four secondary goal families, each with Easy, Normal and Hard variants. Each stage draws one primary and two distinct secondaries. Easy/Normal/Hard weights are 20/60/20 at A0–3 and 10/50/40 at A4–5. |
| Reporting | Mark every objective completed or failed. Marks are editable until retry or finalization. There is no separate Start Attempt step yet. |
| Scoring | Primary success is required for all secondary and curse points. A failed primary yields zero stage points while preserving completion marks. Normal objectives pay 100 primary and 50 per secondary. |
| Retries | Start with 2, 2, or 3 tokens for 3, 4, or 5 games respectively, reduced by one at A1+. Ticket retries are spent first and never score. Only a fully reported attempt with at least one failure can be retried. Keep objectives, discard all previous marks and points, and count only the latest attempt. Finalized stages are locked. |
| Economy | Start with 50g. Every non-final stage, even a failure, requires opening one chest before moving on. It grants 50–100g, a relic, and a 30% chance of a consumable. |
| Modifiers | Blessing and curse roll independently at 20% before modifiers. A2+ lowers the base blessing chance to 10%. A5 adds one removable curse on stage entry. Both can occur. Each regular curse pays 50 points on primary success. Each contract curse pays 100. Blessings are display-only placeholders. |
| Shops | After stage 1 and the penultimate stage (2, 3, or 4). Other non-final chests lead directly to the next stage. Three consumables and two relics per shop. Purchases enforce affordability, capacity, and sold slots. |
| Results | Expandable stage breakdowns and 10 points per unused eligible token before relic bonuses. New runs reset gold and inventory. |

## Prototype choices to revisit

- Chest modifiers currently affect the next stage and survive retries. The user confirmed independent rolls. Timing and retry persistence still need confirmation.
- Chests and shops currently exclude owned relics. A full inventory (three slots, one at A3+, plus one with Backpack) allows swapping or declining a chest consumable. Shop purchases are blocked when full.
- All sixteen relic effects are implemented. Excalibur now works on generated Hard objectives.
- New game objectives and modifiers are unverified placeholders. Replace them during the content pass.

## Relic prototype

Starting choices, chest rewards and purchases share acquisition logic in src/engine/relics.ts. The Tote gift is resolved before any separate chest consumable, with swap or decline if full. Hunting Bow updates all remaining stages, including Compass replacements. Results store earned points at finalization. See GAME_DESIGN.md section 8 for provisional scoring and timing.

## Implemented consumables

Changed objectives need fresh marks. Broken Compass swaps with a random unused selected game reserved at setup (Placeholder Arena if the pool exactly matches the length), regenerates objectives, maps existing modifier types to the new game, and clears all marks. The displaced game becomes the reserve. Retry keeps changes and never refunds items.

Phase 5B uses five placeholder blessings and five curses per game. Unstable Scroll keeps type and point value. Holy Water removes a curse and Holy Chalice replaces one with a blessing. Both forfeit its points. Lucky Clover guarantees only the next chest blessing and cannot stack. Devil’s Contract adds a separate 100-point curse. Active modifiers cannot repeat. Modifier items leave marks intact.

| Completed batch | Items |
| --- | --- |
| 5A — Objectives | Primary Scroll, Secondary Scroll, Wildcard, Transmutation Stone, Broken Compass |
| 5B — Modifiers | Unstable Scroll, Holy Water, Holy Chalice, Lucky Clover, Devil’s Contract |
| 5C — Scoring and utility | Bounty Contract, Dice, Golden Dice, Retry Ticket, Mystery Box |

Phase 5C adds distinct bounty objectives at double points until the pool runs out. Dice and Golden Dice preserve marks and cannot stack with each other or bounties. Transmutation preserves the boost. Replacing the objective loses it. Compass resets extra objectives and boosts. Mystery Box replaces itself in place with a different consumable. These are prototype interaction rules.

Later milestones include autosave and personal leaderboards, menu and visual polish, and real game content. See sections 15–16 of `GAME_DESIGN.md` for the roadmap and open questions.

## Code map

- `src/App.svelte` owns reactive run state, setup, stage reporting, chest screens, and results. `src/app.css` holds shared styles.
- `src/components/` contains GameCard, ObjectiveCard, Consumables, and Shop.
- `src/engine/objectives.ts` dispatches inventory use. `src/engine/modifiers.ts` handles modifier eligibility, draws and effects.
- `src/types/run.ts` defines games, objectives, and stages. `src/data/games.ts` and `src/data/items.ts` contain sample content and the item catalog.
- `src/data/ascensions.ts` defines cumulative ascension settings. `src/engine/generation.ts` draws games and weighted objectives. `src/engine/run.ts` provides createRun for pool selection and reserve assignment and owns run phases, scoring, retry, finalization, and totals.
- `src/engine/rewards.ts` handles chest opening, collection, and shop exit. `src/engine/shop.ts` handles schedules, stock, and purchases.
- `tests/run.test.mjs` and `tests/shop.test.mjs` exercise the engine with Node's built-in test runner.

## Verification

Run from the project root in PowerShell. The first command starts the local development server.

```powershell
npm.cmd run dev
npm.cmd run check
node --experimental-strip-types --test tests/*.test.mjs
npm.cmd run build
```

All 46 engine tests passed, including ascension and difficulty coverage in `tests/ascensions.test.mjs`, full runs, shop schedules and reserve selection in `tests/lengths.test.mjs` and relic tests in `tests/relics.test.mjs`, plus item interactions in `tests/items.test.mjs` and `tests/utility.test.mjs`. Svelte and TypeScript checks reported no warnings or errors, and the production build passed. Browser interactions and responsive layout have not been verified.
