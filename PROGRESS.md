# RoR development handoff

Last updated December 12, 2026

Read `AGENTS.md` and `GAME_DESIGN.md` before implementing mechanics. The design document is the source of truth for confirmed rules. This file tracks what actually works and where the discussion stopped.

**Next task: add custom game settings.** The standard run flow and recent UI updates are implemented. Custom settings have yet to be defined or implemented.

## Handoff for custom game settings

- The setup screen in `src/App.svelte` currently selects the eligible game pool, run length, and ascension. It hands those choices to `createRun` in `src/engine/run.ts`. The standard rules in `GAME_DESIGN.md` are the baseline for the next discussion.
- Confirm which settings players can change, where those controls belong, and how custom runs should appear in records. Objective counts, score comparability, and leaderboard grouping remain open decisions.
- If settings affect generation or scoring, check that active saves resume with the same rules and completed records retain enough context to explain their scores. Existing runs and records live under `ror.save.v1`.

## Playable today

During a run, hover or focus an icon in the Relics or Items bar to read its effect. The Relics bar grows with ownership and reserves one empty slot at the start. The Items bar shows current capacity and lets players discard held items, including during chest rewards and pending gifts. Reveal the game to show all objectives, blessings, curses, and item-use controls together. Reveal progress survives Continue and retries. A Compass swap starts a new reveal. Bounty Contract objectives appear immediately.

The run HUD shows ascension, score, retry tokens, gold, and stage progress. The live stage breakdown shows objective and curse points and applied bonuses beside the End stage action. Final results show a separate breakdown for unused tokens, relic effects, and the ascension multiplier. Chest drops have separate reward rows. If inventory is full, the player can swap an item, discard a held item to make space, or continue without the drop.

The app opens on the main menu. Continue appears for a saved run. Starting over with an active run requires confirmation. Settings remembers reduced motion and dim scenery locally. Runs of 3, 4, or 5 games at Ascensions 0–5 are playable from setup through final results.

The shared header offers Records, Settings, and Menu throughout setup and play. From Records or Settings, Back returns to the run screen even after switching between those two pages. Abandon run shares the header button styling and requires confirmation.

| Area | Current behavior |
| --- | --- |
| Setup | Balatro, Slay the Spire 2, Tiny Rogues, Guildrun, Risk of Rain 2, and 9Kings. All six start selected. Choose 3 (default), 4, or 5 games per run. Select at least that many distinct games. Choose one of three distinct starting relics before stage one. Stages are generated up front in random order without repeats and revealed one at a time. |
| Objectives | Each game has two primary and four secondary goal families, each with Easy, Normal and Hard variants. Each stage draws one primary and two distinct secondaries. Easy/Normal/Hard weights are 20/60/20 at A0–3 and 10/50/40 at A4–5. |
| Reporting | Mark every objective completed or failed. Marks are editable until retry or finalization. There is no separate Start Attempt step yet. |
| Scoring | Primary success is required for all secondary and curse points. A failed primary yields zero stage points while preserving completion marks. Normal objectives pay 100 primary and 50 per secondary. |
| Retries | Start with 2, 2, or 3 tokens for 3, 4, or 5 games respectively, reduced by one at A1+. Ticket retries are spent first and never score. Only a fully reported attempt with at least one failure can be retried. Keep objectives, discard all previous marks and points, and count only the latest attempt. Finalized stages are locked. |
| Economy | Start with 50g. Every non-final stage, even a failure, requires opening one chest before moving on. It grants 50–100g, a relic, and a 30% chance of a consumable. |
| Modifiers | Blessing and curse roll independently at 20% before modifiers. A2+ lowers the base blessing chance to 10%. A5 adds one removable curse on stage entry. Both can occur. Each regular curse pays 50 points on primary success. Each contract curse pays 100. Blessings are display-only placeholders. |
| Shops | After stages 1 and 2 in three-game runs, 1 and 3 in four-game runs, and 1, 2, and 4 in five-game runs. Other non-final chests lead directly to the next stage. Three items and two relics per shop. Purchases enforce affordability, capacity, and sold slots. |
| Results | Expandable stage breakdowns and 10 points per unused eligible token before relic bonuses. New runs reset gold and inventory. |

## Local saves and records

One active run and completed records share the browser storage key `ror.save.v1`. After refreshing, Continue restores the active phase, choices, marks, inventory, shop stock and pending rewards. Finishing replaces the active slot with a history entry in one write. Abandoning a run requires confirmation and keeps completed records. The app warns when storage fails or a stale tab tries to overwrite a newer save.

Records shows recent runs and personal bests by length, with an optional ascension filter. Expand a result for stages, objectives, modifiers, relics, retries and item use. Settings can clear completed history after confirmation while keeping the active run. Saves are local to the current browser and origin.

## Prototype choices to revisit

- Chest modifiers currently affect the next stage and survive retries. The user confirmed independent rolls. Timing and retry persistence still need confirmation.
- Chests and shops currently exclude owned relics. A full inventory (three slots, two at A3+, plus one with Backpack) allows swapping or declining a chest item. Shop purchases are blocked when full.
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

Later milestones include artwork refinement, save export/import and real game content. See sections 15–16 of `GAME_DESIGN.md` for the roadmap and open questions.

## Code map

- `src/stores/saves.ts` handles snapshots, history and rankings. `Records.svelte` and `Breakdown.svelte` display saved runs and stage details.
- `src/App.svelte` owns reactive run state, setup, stage reporting, chest screens, and results. `src/app.css` holds shared styles.
- `src/components/` includes MainMenu, Landscape, ItemIcon, GameCard, ObjectiveCard, RelicCard, Consumables and Shop. Item, relic, currency, chest and modifier art uses PNGs in `public/assets/items`, `public/assets/relics`, and `public/assets/icons`. `PixelSprite.svelte` fits the new exports using the measured artwork bounds in `src/data/spriteBounds.ts`. The newer Snowball art is in `items` and is displayed for the Snowball relic.
- The Pristine Tiara grants the same 25% perfect clear bonus. `openSave` updates older Golden Crown names in active runs and history on load.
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

All 49 tests passed, including reload and ranking coverage in `tests/saves.test.mjs`, ascension and difficulty coverage in `tests/ascensions.test.mjs`, full runs, shop schedules and reserve selection in `tests/lengths.test.mjs` and relic tests in `tests/relics.test.mjs`, plus item interactions in `tests/items.test.mjs` and `tests/utility.test.mjs`. Svelte and TypeScript checks reported no warnings or errors, and the production build passed. Desktop Brave smoke testing covered menu navigation, setup, starting relic choice, a marked objective, refresh, cancellation of run replacement and Continue. Mobile layout and full browser runs remain unverified.
