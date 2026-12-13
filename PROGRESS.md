# RoR development handoff

Last updated December 13, 2026

Start with [AGENTS.md](AGENTS.md), then read [GAME_DESIGN.md](GAME_DESIGN.md) for confirmed rules and [game-design/BALATRO.md](game-design/BALATRO.md) for the implemented Balatro catalog.

## Where to resume

Custom game settings are the next planned feature. The setup screen currently selects the game pool, run length, and ascension. Confirm which settings players can change, where the controls belong, and how custom runs should appear in records. Objective counts, score comparability, and leaderboard grouping remain open. If settings affect generation or scoring, store the chosen rules with the run and include enough context in completed records to explain the score.

Balatro objective definitions still reference /favicon.svg as placeholder artwork, but that file is absent in the current working tree. The objective cards use the separately resolved game artwork, so review the placeholder reference if a future view uses it.

## Playable today

| Area | Current behavior |
| --- | --- |
| Setup | Runs last 3, 4, or 5 stages at Ascensions 0–5. Selecting one game fills every stage with that game and rolls its objectives separately. With multiple games selected, the pool must cover the run length and games do not repeat. Choose one of three starting relics before the first stage. |
| Content | Balatro and Slay the Spire 2 have custom objective and modifier catalogs. Tiny Rogues, Guildrun, Risk of Rain 2, 9Kings, and the reserve arena use sample content. |
| Generation | Each stage starts with one primary and two secondary objectives. Easy/Normal/Hard weights are 25/50/25 at A0, 20/60/20 at A1–3, and 10/50/40 at A4–5. Compatibility is checked during generation and replacements. |
| Reporting | Reveal each stage, then report objective results. Stretch objectives use the highest milestone selected. Timed objectives are self-reported and use standard difficulty scoring. Primary success unlocks secondary and curse points. |
| Retries and economy | Retries clear attempt marks while preserving the assigned stage, modifiers, and spent items. Every non-final stage has a chest. Shops follow the run-length schedule in the design document. Inventory supports swaps and discards. |
| Items | Wildcard costs 100 gold and rolls up to three compatible choices in the same category and tier. Its shortlist survives reload and the item is spent on selection. Transmutation Stone costs 125 gold. Broken Compass generates a new stage from the reserve and clears the old marks. |
| Stage UI | The HUD shows ascension, score, retry tokens, gold, and stage progress. The Stage Overview below the item controls shows the current points and bonuses. |

## Balatro implementation

- Normal secondary rolls branch into 5% Timed, 10% Stretch, and 85% standard when eligible choices are available. Stretch milestones pay 20, 40, 60, or 80 base points for the highest milestone reached.
- The assigned deck rolls from all 15 decks. The deck blessing opens a picker, and the chosen deck stays fixed for that stage. The primary card and item previews reflect it. The first-Blind restart is applied in Balatro itself.
- The Ante blessing and curse apply relative adjustments of −1 and +2. Stake modifiers move one level in opposite directions. Both kinds of change appear on the primary card. Blessing b5 has been retired and is removed from unfinished stages on save reload.
- Game branding is discovered under public/assets/games/<game-id>/. Secondary objective, blessing, and curse artwork is looked up by icon ID in the game’s objectives folder. Primary Stake and deck icons follow the displayed requirement. Deck and secondary artwork trim transparent padding during rendering. Modifier cards keep their default icon on the left and show available game artwork on the right.

## Saves and code map

- src/stores/saves.ts handles the browser’s ror.save.v1 snapshot, active-run migrations, completed records, and ranking filters. Active objective text refreshes from the catalog on reload where applicable. History preserves finalized results.
- src/data/balatro.ts and src/data/slayTheSpire2.ts hold the custom catalogs. src/data/games.ts holds the game list and sample content. src/data/gameAssets.ts discovers game artwork.
- src/engine/generation.ts and src/engine/compatibility.ts handle objective draws and eligibility. src/engine/blessings.ts handles displayed primary requirements and deck changes. src/engine/modifierDraw.ts and src/engine/modifiers.ts handle modifier draws and item interactions.
- src/engine/run.ts owns scoring, retries, stage finalization, and totals. src/engine/objectives.ts handles objective consumables and Wildcard offers. src/engine/rewards.ts and src/engine/shop.ts handle the between-stage economy.
- src/App.svelte owns the screen and run state. ObjectiveCard.svelte, PrimaryVariantPicker.svelte, NormalizedIcon.svelte, GameCard.svelte, and Landscape.svelte render the game-specific UI.

## Verification

Run these commands from the project root in PowerShell. Verification used Node.js 22.19.0.

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run check
node --test tests/*.test.mjs
npm.cmd run build
```

All 64 tests, the Svelte and TypeScript checks, and the production build passed on December 13, 2026. The latest desktop and mobile layouts still need a browser smoke test. For a focused manual pass, start a one-game Balatro run, reveal the stage, check the artwork and the deck picker, use a Wildcard, and reload through Continue.
