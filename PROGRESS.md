# RoR development handoff

Last updated December 14, 2026

Start with [AGENTS.md](AGENTS.md), then read [GAME_DESIGN.md](GAME_DESIGN.md) for confirmed rules and [game-design/BALATRO.md](game-design/BALATRO.md) for the implemented Balatro catalog.

## Where to resume

Custom game settings are the next planned feature. The setup screen currently selects the game pool, run length, and ascension. Confirm which settings players can change, where the controls belong, and how custom runs should appear in records. Objective counts, score comparability, and leaderboard grouping remain open. If settings affect generation or scoring, store the chosen rules with the run and include enough context in completed records to explain the score.

Balatro objective definitions still reference /favicon.svg as placeholder artwork, but that file is absent in the current working tree. The objective cards use the separately resolved game artwork, so review the placeholder reference if a future view uses it.

## Playable today

| Area | Current behavior |
| --- | --- |
| Setup | Runs last 3, 4, or 5 stages. Select at least one game. A short pool repeats only after all selected games have appeared or been rerolled out of, and every stage rolls its objectives separately. Standard runs offer Ascensions 0–5 and begin with a choice of three relics. Stripped mode locks Ascension to 0 and skips relics, items, gold, chests, and shops while keeping objectives and retry tokens. |
| Content | Balatro and Slay the Spire 2 have custom objective and modifier catalogs. Tiny Rogues, Guildrun, Risk of Rain 2, 9Kings, and the reserve arena use sample content. |
| Generation | Each stage starts with one primary and two secondary objectives. Easy/Normal/Hard weights are 30/50/20 at A0–1, 15/65/20 at A2–3, and 15/45/40 at A4–5. Objective draws prioritize eligible objectives unseen that stage before allowing repeats. |
| Reporting | Reveal each stage, then report objective results. Stretch objectives use the highest milestone selected. Timed objectives are self-reported and use standard difficulty scoring. Primary success unlocks secondary points and adds curse points to the primary objective. The Stage Overview shows curse bonuses by amount and Stretch buttons show milestones only. |
| Retries and economy | Retries clear attempt marks while preserving the assigned stage, modifiers, and spent items. Every non-final stage has a chest that grants 75–100 gold and a relic. Shop rerolls cost 10 gold plus 10 per previous reroll in that shop, with Loyalty Card applying its discount. The shop heading shows modifiers queued for the next stage. |
| Items and relics | Hover or focus a slot to discard an item or relic. Utility Belt adds two item slots and can be removed once the remaining items fit. The [relic table](GAME_DESIGN.md#8-relics) lists the current values. Wildcard saves its shortlist across reloads. Transmutation Stone preserves existing boosts, and the Stage Overview shows its preserved points separately once the replacement is marked and eligible to score. Rerolls warn about temporary bonuses they remove. Broken Compass prioritizes unseen selected games and clears the old marks. |
| Stage UI | The HUD shows ascension, score, retry tokens, gold, and stage progress. Hover over a completed stage circle for its game name. Remote Control becomes a status row after use. The title, cards, and background fade in, and images have native dragging disabled. |
| Scoring | Dice and Golden Dice stack with each other and Bounty Contract. Apply flat bonuses before combined percentages, and group repeated boosts in the Stage Overview as `Dice (x2) +100%`. |
| Results and records | The finish screen highlights the final score, shows a personal record for a new high at that game count, and links back to the main menu. Its collapsed Run overview uses the same recap as Run History, with unused retry tokens, item and relic tooltips, colored outcome marks, and collapsible chest and shop details. Older runs lack chest and shop history. Best scores has Run length, Run type, and Ascension filters. Run History shares Run type. All filters start at All when Records opens. |

## Balatro implementation

- Normal secondary rolls use the [shared objective odds and relic rules](GAME_DESIGN.md#10-ascensions). Stretch milestones pay 20, 40, 60, or 80 base points for the highest milestone reached.
- The assigned deck rolls from all 15 decks. The deck blessing opens a picker, and the chosen deck stays fixed for that stage. The primary card and item previews reflect it. The optional Ante 1 restart is used in Balatro itself.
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

All 86 tests, the Svelte and TypeScript checks, and the production build passed on December 14, 2026. The latest desktop and mobile layouts still need a browser smoke test.
