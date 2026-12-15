# RoR development handoff

Last updated December 15, 2026

Start with [AGENTS.md](AGENTS.md), then read [GAME_DESIGN.md](GAME_DESIGN.md) for confirmed rules and [game-design/BALATRO.md](game-design/BALATRO.md) for the implemented Balatro catalog.

## Where to resume

Game Settings now persists enabled starting choices per game. Configurable objective counts, score comparability, and leaderboard grouping for future custom rules remain open.

Balatro objective definitions still reference /favicon.svg as placeholder artwork, but that file is absent in the current working tree. The objective cards use the separately resolved game artwork, so review the placeholder reference if a future view uses it.

## Playable today

| Area | Current behavior |
| --- | --- |
| Setup | Runs last 3, 4, or 5 stages. Select at least one game. A short pool repeats only after all selected games have appeared or been rerolled out of, and every stage rolls its objectives separately. Standard runs offer Ascensions 0–5 and begin with a choice of three relics. Stripped mode locks Ascension to 0 and skips relics, items, gold, chests, and shops while keeping objectives and retry tokens. |
| Content | Balatro, Slay the Spire 2, Slay the Spire, Tiny Rogues, Guildrun, and Risk of Rain 2 have custom objective and modifier catalogs. 9Kings and the reserve arena use sample content. |
| Generation | Each stage starts with one primary and two secondary objectives. Easy/Normal/Hard weights are 30/50/20 at A0–1, 15/65/20 at A2–3, and 15/45/40 at A4–5. Objective draws prioritize eligible objectives unseen that stage before allowing repeats. |
| Reporting | Reveal each stage, then report objective results. Stretch objectives use the highest milestone selected. Timed objectives are self-reported and use standard difficulty scoring. Primary success unlocks secondary points and adds curse points to the primary objective. The Stage Overview shows curse bonuses by amount and Stretch buttons show milestones only. |
| Retries and economy | Retries clear attempt marks while preserving the assigned stage, modifiers, and spent items. Every non-final stage has a chest that grants 75–100 gold and a relic. Shop rerolls cost 10 gold plus 10 per previous reroll in that shop, with Loyalty Card applying its discount. The shop heading shows modifiers queued for the next stage. |
| Items and relics | Hover or focus a slot to discard an item or relic. Utility Belt adds two item slots and can be removed once the remaining items fit. The [relic table](GAME_DESIGN.md#8-relics) lists the current values. Wildcard saves its shortlist across reloads. Transmutation Stone preserves existing boosts, and the Stage Overview shows its preserved points separately once the replacement is marked and eligible to score. Rerolls warn about temporary bonuses they remove. Broken Compass prioritizes unseen selected games and clears the old marks. |
| Stage UI | The centered overview shows Ascension, score, retry tokens, and gold. Ascension has a tooltip for its modifiers. Stage progress sits next to the game title and moves below the inventory divider on starting relic and between-stage screens. Reveal covers fade away in place. The inventory test buttons are temporary. |
| Scoring | Dice and Golden Dice stack with each other and Bounty Contract. Objective cards name applied consumables. Objective scores and stage bonuses round up to two decimals. After the Ascension multiplier, the final score rounds to the nearest point. Ending a stage counts unmarked objectives as failed. |
| Results and records | The finish screen highlights the final score, shows a personal record for a new high at that game count, and links back to the main menu. Its collapsed Run overview uses the same recap as Run History, with unused retry tokens, item and relic tooltips, colored outcome marks, and collapsible chest and shop details. Older runs lack chest and shop history. Best scores has Run length, Run type, and Ascension filters. Run History shares Run type. All filters start at All when Records opens. |

## Balatro implementation

- Normal secondary rolls use the [shared objective odds and relic rules](GAME_DESIGN.md#10-ascensions). Stretch milestones pay 20, 40, 60, or 80 base points for the highest milestone reached.
- The assigned deck rolls from all 15 decks. The deck blessing opens a picker, and the chosen deck stays fixed for that stage. The primary card and item previews reflect it. The optional Ante 1 restart is used in Balatro itself.
- The Ante blessing and curse apply relative adjustments of −1 and +2. Stake modifiers move one level in opposite directions. Both kinds of change appear on the primary card. Blessing b5 has been retired and is removed from unfinished stages on save reload.
- Game branding is discovered under public/assets/games/<game-id>/. Secondary objective, blessing, and curse artwork is looked up by icon ID in the game’s objectives folder. Primary Stake and deck icons follow the displayed requirement. Deck and secondary artwork trim transparent padding during rendering. Modifier cards keep their default icon on the left and show available game artwork on the right.

## Slay the Spire implementation

- The original Slay the Spire follows Slay the Spire 2 in game selection and uses the accent color `#C75B68`. Its four characters roll at Ascension 1, 6, or 14 by objective difficulty, and Ascension modifiers respect the 0–20 bounds. [Slay the Spire catalog](game-design/SLAYTHESPIRE.md)
- Slay the Spire artwork lives under `public/assets/games/slaythespire/`. The app cycles through the three numbered backgrounds and trims transparent padding around objective, modifier, and character sprites. Ironclad and Watcher are scaled to match the average visible pixel area of Silent and Defect on objective cards and in character pickers.
- Slay the Spire 2 includes the Flight blessing as `b4`. The card pool challenge uses `h5`. The Elite path curse uses `c4` and excludes `s1` and `e3`. [Slay the Spire 2 catalog](game-design/SLAYTHESPIRE2.md)

## Saves and code map

- src/stores/saves.ts handles the browser’s ror.save.v1 snapshot, active-run migrations, completed records, and ranking filters. Active objective text refreshes from the catalog on reload where applicable. History preserves finalized results.
- src/data/games.ts registers the custom catalogs and sample content. src/data/gameAssets.ts discovers game artwork. src/stores/gameSettings.ts handles saved starting choices.
- src/engine/generation.ts and src/engine/compatibility.ts handle objective draws and eligibility. src/engine/blessings.ts handles displayed primary requirements and deck changes. src/engine/modifierDraw.ts and src/engine/modifiers.ts handle modifier draws and item interactions.
- src/engine/run.ts owns scoring, retries, stage finalization, and totals. src/engine/objectives.ts handles objective consumables and Wildcard offers. src/engine/rewards.ts and src/engine/shop.ts handle the between-stage economy.
- src/App.svelte owns the screen and run state. ObjectiveCard.svelte, PrimaryVariantButtons.svelte, NormalizedIcon.svelte, GameCard.svelte, and Landscape.svelte render the game-specific UI.

## Verification

Run these commands from the project root in PowerShell. Verification used Node.js 22.19.0.

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run check
node --test tests/*.test.mjs
npm.cmd run build
```

The latest desktop and mobile layouts still need a browser smoke test.
