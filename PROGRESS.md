# RoR development handoff

Last updated December 18, 2026

Start with [AGENTS.md](AGENTS.md), then read [GAME_DESIGN.md](GAME_DESIGN.md) for confirmed rules and [game-design/BALATRO.md](game-design/BALATRO.md) for the implemented Balatro catalog.

## Where to resume

Game Settings now persists enabled starting choices per game. Configurable objective counts, score comparability, and leaderboard grouping for future custom rules remain open.

The game selection sorts already use per-game stats from saved runs. A dedicated game stats page is planned.

Balatro objective definitions still reference /favicon.svg as placeholder artwork, but that file is absent in the current working tree. The objective cards use the separately resolved game artwork, so review the placeholder reference if a future view uses it.

## Playable today

| Area | Current behavior |
| --- | --- |
| Setup | Run Configuration sets run length, Ascension 0–5, and Stripped mode. The info bar summarizes the choices with icons, and only the game card grid scrolls. Game Settings and Start Run stay in the sticky footer. Select at least one game or use Select all to toggle the catalog. A short pool repeats after all selected games have appeared or been rerolled out of. |
| Game stats and sorting | Default follows catalog order. Alphabetical, Most played, and Highest winrate are also available, with a reverse button for all four sorts. Each stage in a completed run counts as one play. The primary objective determines the result, with the worst ranked result counting as a loss. |
| Content | Balatro, Slay the Spire 2, Slay the Spire, Tiny Rogues, Guildrun, Risk of Rain 2, 9Kings, Luck be a Landlord, CloverPit, Minecraft, Stardew Valley, Terraria, Muck, League of Legends, and Valorant have custom objective and modifier catalogs. |
| Generation | Each stage starts with one primary and two secondary objectives. Standard Easy/Normal/Hard weights are 30/50/20 at A0–1, 15/65/20 at A2–3, and 15/45/40 at A4–5. Stripped mode uses 33/34/33 at A0–1 and the standard weights at A2–5. Objective draws prioritize eligible objectives unseen that stage before allowing repeats. |
| Reporting | Reveal each stage, then report objective results. Stretch objectives use the highest milestone selected. Timed objectives are self-reported and use standard difficulty scoring. Primary success unlocks secondary points and adds curse points to the primary objective. The Stage Overview shows curse bonuses by amount and Stretch buttons show milestones only. |
| Retries and economy | Any attempt can be retried with a token. Retries clear attempt marks while preserving the assigned stage, modifiers, and spent items. Each non-final standard stage has a chest that grants 75–100 gold and a relic. When an item reward exceeds capacity, discard an item from the Items bar to enable Take item in the reward row. Stripped mode skips starting relics, items, gold, chests, and shops. Its non-final stages automatically roll independent blessing and curse chances for the next stage using the selected Ascension. Shop rerolls cost 10 gold plus 10 per previous reroll in that shop, with Loyalty Card applying its discount. |
| Items and relics | Hover or focus a slot to discard an item or relic. Utility Belt adds two item slots and can be removed once the remaining items fit. The [relic table](GAME_DESIGN.md#8-relics) lists the current values. Wildcard saves its shortlist across reloads. Transmutation Stone preserves existing boosts, and the Stage Overview shows its preserved points separately once the replacement is marked and eligible to score. Broken Compass prioritizes unseen selected games. In single-game runs it rerolls that game’s objectives and active modifiers. |
| Stage UI | The centered overview shows Ascension, score, retry tokens, and gold. Stage progress sits next to the game title and moves below the inventory divider on starting relic and between-stage screens. The Items menu is collapsed by default and shows its slot count, including when empty. Standard stages offer debug controls to add a relic, item, curse, or blessing and reroll objectives. |
| Scoring | Dice and Golden Dice stack with each other and Bounty Contract. Objective cards name applied consumables. Objective scores and stage bonuses round up to two decimals. After the Ascension multiplier, the final score rounds to the nearest point. Ending a stage counts unmarked objectives as failed, except Valorant and League of Legends primaries, which default to 10th–12th and Loss, respectively. |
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

[Luck be a Landlord](game-design/LUCKBEALANDLORD.md) and [CloverPit](game-design/CLOVERPIT.md) show Easy, Normal, and Hard artwork from their `difficulties` folders. Their Floor and Deadline modifiers update the displayed target while the sprite follows the objective’s scoring tier.

- src/stores/saves.ts handles the browser’s ror.save.v1 snapshot, active-run migrations, completed records, and ranking filters. Active objective text refreshes from the catalog on reload where applicable. Old saves replace unfinished reserve arena stages with selected games and preserve finalized results.
- src/data/games.ts registers the custom catalogs and sample content. src/data/gameAssets.ts discovers game artwork. src/stores/gameSettings.ts handles saved starting choices.
- [src/engine/gameStats.ts](src/engine/gameStats.ts) summarizes per-game plays, wins, losses, and win rates from completed runs and sorts the game catalog.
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

The automated suite has 108 tests. The latest desktop and mobile layouts still need a browser smoke test.
