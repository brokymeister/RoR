# The Gaming Gauntlet development handoff

Last updated January 1, 2027

Start with [AGENTS.md](AGENTS.md), then read [GAME_DESIGN.md](GAME_DESIGN.md) for confirmed rules and the relevant [game catalog](game-design/) for objectives and modifiers.

## Where to resume

The Gaming Gauntlet uses GG in the menu and header. Keep the `/RoR/` deployment path, `ror.*` storage keys and `ror.history` backup format. New exports use the `GG-history-` filename prefix.

The catalog has 21 games, 15 consumables and 22 relics. Balatro, Dungeons & Degenerate Gamblers, and Terraria no longer roll timed objectives. The seven remaining timed games use a 5% base chance within Normal secondary rolls and standard Normal scoring.

Golden Idol replaces Bribery. Active saves refresh the relic name and description on load. Each newly revealed curse grants 50 gold. Keep previously awarded gold and recorded names in history. `RecordItem.svelte` resolves the old name to the Golden Idol sprite.

Stopwatch was retired. Loading an active save removes it from inventory and pending loot. Starter choices and unsold shop offers receive an eligible replacement when available. Completed runs keep their original scores and history.

Game Settings persists enabled starting choices and supported difficulty overrides per game. Configurable objective counts, score comparability, and leaderboard grouping for future custom rules remain open.

Records opens on Overview and places Run History last. Average scores display as whole numbers and sorting uses the underlying values. The views share the checkbox menus in `StatsFilter.svelte` and options in `src/data/runFilters.ts`. `Records.svelte` handles row expansion and column sorting. `src/engine/historyRows.ts` filters and sorts a copy of the recorded results. Reset filters keeps the sort order. Stats Overview uses `objectiveCountsByAscension` to count final objective outcomes across matching stages. The Items tab stays hidden via `showItemsTab`. See [section 12](GAME_DESIGN.md#12-run-history-stats-and-saving).

New League of Legends primaries use standard pass/fail marks. Saved League primaries with ranked marks retain their original 125/25 scoring. Active Clash Royale saves retain their selected win counts and apply the zero-win failure rule to unfinalized stages. Finalized outcomes and completed history retain their recorded scores. Regression tests cover reload, completion, history, stats and backup round-trips.

Modifier items use the compatible default fallback when distinct choices are exhausted. The legacy Balatro secondary reduction remains usable in old saves when an eligible target exists. New gameplay notices require approval. Objective replacement and Calling Bell bonus-loss notices and the unused guaranteed-blessing notice were removed. Reward handling still honors the legacy guaranteed-blessing flag if present in a save.

The New Run multiplier is text and has no artwork preload. The full 162-test suite covers artwork references, item handling, and save compatibility. The latest stage layout changes still need browser verification.

The item and relic refresh did not include a general rename migration. Older active runs may contain unrecognized names or changed effects. In particular, old Holy Water removed a curse, while the current item converts one. Before release, check active inventories, shop offers, recap icons and older backups against the previous catalog. Preserve recorded scores. If an active run cannot resume safely, give players a way to finish it before updating or explicitly abandon it.

Balatro objective definitions still reference /favicon.svg as placeholder artwork, but that file is absent in the current working tree. The objective cards use the separately resolved game artwork, so review the placeholder reference if a future view uses it.

Settings exports completed records in version 1 of `ror.history`. New records store the final inventory as an optional `leftoverItems` array of names, preserving duplicates. Missing means unrecorded and an empty array means none remained. Older saves and exports still load. Older builds with strict backup validation may reject exports containing the new field. Keep recorded scores intact and derive stats from the restored records. See [save compatibility](AGENTS.md#save-compatibility).

The community Discord invite is separate from the feedback webhook. The checked-in Worker configuration allows only the GitHub Pages origin. Localhost testing mode has been removed.

The current feedback form sends a required message and optional game. If an older Worker rejects a game ID, the form can retry once with the game name in the message. Deploy the Worker separately when the catalog changes and verify live Discord delivery. See the [deployment guide](feedback-worker/README.md).

## Playable today

| Area | Current behavior |
| --- | --- |
| How to Play | One scrollable dialog in `HowToPlay.svelte` contains the intro, score table, mechanics and static FAQs. The backdrop and panel fade in when opened. Edit the six mechanic cards in `src/data/playGuide.ts`. |
| Setup | Run settings controls length, Ascension 0–5, and the Standard or Stripped mode choice. The text summary stays above the scrollable game grid. Both settings buttons, Upcoming Games, and Start Run stay in the footer. The Upcoming Games list in `UpcomingGames.svelte` includes Peglin and Slotbound. Select at least one game or use Select all to toggle the catalog. A short pool repeats after all selected games have appeared or been rerolled out of. |
| Game stats and sorting | New players start with no selections and Alphabetical sorting. Most played and Highest winrate are also available. All three orders can be reversed. The retired Default option falls back to Alphabetical. Each stage in a completed run counts as one play. The primary objective determines the result, with the worst ranked result counting as a loss. |
| Content | All 21 selectable games have objective and modifier catalogs and a Game Rules tooltip. Seven include timed objectives. Super Auto Pets is temporarily unavailable in new runs. |
| Generation | Each stage starts with one primary and two secondary objectives. Standard Easy/Normal/Hard weights are 30/50/20 at A0–1, 15/65/20 at A2–3, and 15/45/40 at A4–5. Stripped mode uses 33/34/33 at A0–1 and the standard weights at A2–5. Objective draws prioritize eligible objectives unseen that stage before allowing repeats. |
| Reporting | Stages open with all objectives visible. End stage and Finish run ask for a second click when any result is unmarked. Timed objectives are self-reported. Stretch secondaries show numeric milestones. Clash Royale and Valorant use the same control style for ranked results. Objective panels preview whole points with applicable flat relics, item effects, and curses. Conditional scoring and the primary penalty appear in Score Breakdown. |
| Retries and economy | Retry appears after all objectives are marked. It spends one retry and is disabled when none remain. Retries clear attempt marks while preserving the assigned stage, modifiers, and spent items. Each non-final standard stage goes straight to Rewards, which grants 75–100 gold and a relic. When an item reward exceeds capacity, discard an item from the Items bar to enable Take item in the reward row. Stripped mode skips starting relics, items, gold, rewards, and shops. Its non-final stages automatically roll independent blessing and curse chances for the next stage using the selected Ascension. Shop rerolls cost 10 gold plus 10 per previous reroll in that shop, with Loyalty Card applying its discount. |
| Items and relics | Hover or focus a slot to discard an item or relic. Utility Belt adds two item slots and can be removed once the remaining items fit. Pandora’s Box costs 125 gold and fills its own slot and all empty slots with random consumables, excluding itself. Reroll Voucher makes the first reroll in each shop free. The [relic table](GAME_DESIGN.md#8-relics) lists the current values. Arcana Pack saves its shortlist across reloads. Staircase preserves existing boosts, and the Stage Overview shows its preserved points separately once the replacement is marked and eligible to score. Chorus Fruit prioritizes unseen selected games. In single-game runs it rerolls that game’s objectives and active modifiers. |
| Stage UI | The title shrinks to fit Game Rules and the modifier counts. Equal-height objective panels share the stage area beside the centered game branding. Sprites fit into consistent artwork slots. An extra objective or a reroll choice adds space. Objective labels show category, difficulty, and Stretch where applicable. Choose opens the variant picker. Reroll opens secondary targeting through the same objective controls as a scroll. See [interface details](GAME_DESIGN.md#13-interface-and-visual-direction). |
| Scoring | Small Dice and Large Dice stack with each other and Double Tag. A primary failure normally leaves completed secondaries at 50% at Ascensions 0–2 or 25% at Ascensions 3–5. League of Legends losses keep full secondary points. Its primary awards 100 base points on a win. Clash Royale’s zero-win result applies ordinary failure rules. Valorant’s lowest placement still counts as a completed primary. Valuable Junk restores full secondary score. Band-Aid adds 5 points per failure. Stage totals and the final run score round to whole points. |
| Results and records | The finish screen shows placement, played games, Score Breakdown, and a New Run button that opens game selection. The personal-record pixel star also marks the highest matching score in Run History. History has five sortable columns and expandable recaps. `Breakdown.svelte` displays recorded outcomes, used items, rewards and shop details. Stats bar charts leave missing columns blank. |
| Settings | `SettingRow.svelte` shares alignment across Display and Run Data. Display toggles apply immediately and attempt to persist to `ror.reduced` and `ror.quiet`. `HistorySettings.svelte` handles exports, import previews and confirmed replacement or deletion of completed history. The Export and Import buttons use muted lavender outlines, text and icons. |

## Menu and interface artwork

`MenuBackground.svelte` cycles the six menu backgrounds with a one-second fade and five-second hold. `Landscape.svelte` dims the slideshow on setup, secondary pages and starter selection. The retry icon is `/assets/icons/retry.webp`.

`src/data/runArtwork.ts` resolves item and relic filenames. Match case, spaces, punctuation and extensions exactly. `PixelSprite.svelte` uses `spriteBounds.ts` for small replacements up to 64 px. Larger replacements use their native framing and browser smoothing. Measure animated icons across all frames.

## Game cards and stage artwork

Game Selection, Game Settings, and the stage screen share `GameCard.svelte`. The card uses per-game sizing and positioning for icons and logos. Risk of Rain 2 uses one combined image. The Slay the Spire logo sits above its icon where they overlap.

Keep the square corners, uniform gray deselected cards, and 9px grid gap scoped to game selection. Game settings uses square cards with an 8px gap. `PrimaryVariantButtons.svelte` shares the 5px choice button corners between settings and in-run picks. Dialog colors and backdrop are shared in `src/app.css`.

The setup UI changes keep existing settings and save formats, run progress, recorded scores, stats, and backups unchanged. Browser checks remain for edge tooltips, narrow footer layouts, and committing number fields with Enter before saving.

The stage background uses a centered cover crop without a game accent tint. Keep its CSS class separate from the global `.stage` layout. In `App.svelte`, the pre-render effect calls `revealStage` immediately for an unrevealed stage, including older saves. Keep that initialization for background cycling and pending Golden Idol payouts. `src/lib/backgroundStage.ts` reuses the completed stage’s saved image sequence during Rewards, Shop and final results.

The run width and maximum width are defined in `App.svelte`. Records and Settings align GG with game selection and place navigation on the right. Both Records dividers match the content width of min(990px, 92%). `InventoryTestButtons.svelte` derives the debug button area from the left margin. Game selection keeps its own layout. The Ascension list has a separate CSS class from stage modifier descriptions.

`InventoryBar.svelte` anchors the popover to the slot. `Consumables.svelte` handles instant use, targeting, warnings, Arcana Pack and Gambling Chip inside it. Check focus when controls change. Targeting closes the inventory popover. `ObjectivePicker.svelte` requires an Arcana Pack selection. `src/engine/objectives.ts` limits primary targets by the game’s primary count. Secondary targets always offer three cards, including in Valorant. Preserve saved choices in order and repeat valid options to fill short offers. Discard remains available between stages.

`ObjectiveCard.svelte` prefers variant artwork over difficulty badges. `review()` in `src/engine/run.ts` derives the stretch preview before a failure resets Snowball. The stage uses `stretchRange` and `cardPoints` for display. Both include boosts and applicable relics. Use `earned` for scored results. Keep preview data out of recorded outcomes.

### Optimizing new artwork

Keep originals in Git before processing. Add assets under `public/assets/` and commit the source images first. From the project root with development dependencies installed, preview the candidates, apply them, and verify the result.

```sh
npm run optimize-images -- --dry-run
npm run optimize-images
node --experimental-strip-types --test tests/*.test.mjs
npm run build -- --base=/RoR/
```

Review the affected screens and commit both the new WebPs and the removed sources together. Sharp runs locally as a development tool. The script replaces files in place only for savings of at least 5% and 512 bytes. It skips files below 8 KiB, existing WebPs within their limits, animation, vectors, ICOs and conflicting WebP siblings. A second run leaves the optimized files unchanged. To change the size policy, start from the Git originals.

The longest-edge limits in `scripts/optimize-images.mjs` account for the enlarged stage logos, transparent sprite padding, chest and starter relics. Backgrounds keep their full resolution. Static graphics use lossless WebP encoding after any resize. PixelSprite assets use nearest-neighbor sampling. Keep new UI references behind `assetUrl` or `PixelSprite` so the Vite file list can resolve older PNG and JPEG keys to WebP while retaining the original sprite measurements and saved paths. Check any direct CSS or HTML URLs manually when adding new consumers.

[Image audit](image-audit.csv) compares the 861 images at `c9e07b4` with the optimized set. Sizes are bytes. Branding boxes were measured in Edge at 1440 × 1000 in selection, Game Settings and a stage for every game. Other sizes describe CSS ranges or limits by component, before trimming transparent margins. ICO dimensions use the largest frame. Usage lists describe each asset role. The audit is a snapshot and stays outside the production build.

Before the menu slideshow was introduced, on a cold local Vite production preview at `/RoR/`, Edge reported 15,702,281 transferred bytes before optimization and 135,456 after on the main menu. Opening game selection brought the cumulative total to 2,385,262 bytes. The menu warms card artwork on New Run pointer entry or focus. Item sprites load when displayed. Stage preloading covers the current and upcoming rolls and skips speculative downloads of all possible rerolls.

## Objective updates

- [9Kings](game-design/9KINGS.md) adds `t1` for winning within 30 minutes. Timed objectives have a 5% chance within Normal difficulty.
- [Muck](game-design/MUCK.md) adds `e5` for collecting every metal bar and `n5` for defeating a boss without taking damage. Shipwreck repair is now a Hard objective (`h5`) due by Day 9. Muck has no timed objectives.

## Recent catalog updates

- [League of Legends](game-design/LEAGUEOFLEGENDS.md) now requires 800 Ability Power for `h4`. Curse `c3` allows only Mark (Snowball) among summoner spells. Bots mode remains a draft.
- [Minecraft](game-design/MINECRAFT.md) moved the Iron Golem to primary `pn2`. Secondary objectives `n5` and `h4` now require an Emerald and breaking a spawner. Blessing `b2` allows the Bonus Chest. Curses `c7` and `c8` require third-person perspective and 30 FOV, respectively.
- [Geometry Dash](game-design/GEOMETRYDASH.md) now asks players to collect 3 User Coins in a single level for `h2`.

## PlateUp! implementation

[PlateUp!](game-design/PLATEUP.md) rolls one of six recipes per difficulty. Game Settings groups the 18 recipes by tier and keeps at least one enabled in each group. Day sliders range from 1 to 15 and default to 9, 12, and 15. The recipe blessing preserves the assigned day and scoring tier.

## Lethal Company implementation

[Lethal Company](game-design/LETHALCOMPANY.md) has three primary tiers, 15 standard secondaries, one stretch objective, three blessings, and five curses. All 27 sprites are present in the `difficulties` and `objectives` folders under `public/assets/games/lethalcompany/`.

Lethal Company’s scrap sales and Geometry Dash’s attempt limits share the number fields in `GameSettings.svelte`. Both enforce positive, ordered whole numbers on blur. Geometry Dash keeps separate sliders for Stars.

## Geometry Dash implementation

Easy, Normal, and Hard require at least 3, 4, and 5 attempts respectively. When the full 10-attempt reduction would violate that minimum, `c3` replaces `c1` as the repeatable fallback. With `c4`, the Star caps are 8, 7, and 6 respectively. Further fallback copies still award points.

[Geometry Dash](game-design/GEOMETRYDASH.md) has three primary objectives, twelve standard secondaries, three blessings, and four curses. Attempt and Star adjustments update the displayed primary. All 12 secondary sprites and all seven modifier sprites are present in `public/assets/games/geometrydash/objectives/`. The User Coin sprites `n1.gif` and `h2.gif` retain their animation.

## Enter the Gungeon implementation

The [catalog](game-design/ENTERTHEGUNGEON.md) includes 21 primary combinations, 15 standard secondary objectives, three stretch objectives, a 45-minute timed objective, two blessings, and four curses. Gungeoneer Selection controls the starting pool. The choice blessing respects that pool.

## Balatro implementation

The h2 objective requires winning the run without using a Joker with the word Joker in its name. Both c2 and c3 apply until Ante 6. Existing rolls retain their saved text.

- Normal secondary rolls use the [shared objective odds and relic rules](GAME_DESIGN.md#10-ascensions). Stretch milestones pay 20, 40, 60, or 80 base points for the highest milestone reached.
- The assigned deck rolls from all 15 decks. The deck blessing opens a picker, and the chosen deck stays fixed for that stage. The primary card and item previews reflect it. The optional Ante 1 restart is used in Balatro itself.
- The Ante blessing and curse apply relative adjustments of −1 and +2. Stake modifiers move one level in opposite directions. Both kinds of change appear on the primary card.
- Game branding is discovered under public/assets/games/<game-id>/. Secondary objective, blessing, and curse artwork is looked up by icon ID in the game’s objectives folder. Primary Stake and deck icons follow the displayed requirement. Deck and secondary artwork trim transparent padding during rendering. Modifier cards keep their default icon on the left and show available game artwork on the right.

## Slay the Spire implementation

- The original Slay the Spire follows Slay the Spire 2 in game selection and uses the accent color `#C75B68`. Its four characters roll at Ascension 1, 6, or 14 by objective difficulty, and Ascension modifiers respect the 0–20 bounds. [Slay the Spire catalog](game-design/SLAYTHESPIRE.md)
- Slay the Spire artwork lives under `public/assets/games/slaythespire/`. The app cycles through the three numbered backgrounds and trims transparent padding around objective, modifier, and character sprites. Ironclad and Watcher are scaled to match the average visible pixel area of Silent and Defect on objective cards and in character pickers.
- Slay the Spire rolls blessings `b1`–`b3` and curses `c1`–`c5`. The Act 4 objective excludes the three key objectives. The Elite path curse `c2` excludes `s1` and `e5`. [Slay the Spire catalog](game-design/SLAYTHESPIRE.md)
- Slay the Spire 2 rolls blessings `b1`–`b3` and curses `c1`–`c6`. The Elite path curse `c2` excludes `s1` and `e3`. The objective pair `s3` and `h4` is also excluded. [Slay the Spire 2 catalog](game-design/SLAYTHESPIRE2.md)

## Dungeons & Degenerate Gamblers implementation

- The game has 19 starting decks and five in-game difficulty settings. Easy, Normal, and Hard default to Play it Safe, Triple Down!, and ALL IN!. Game Settings provides an ordered slider for each tier.
- Primary cards show the active deck sprite and a difficulty chip beside it. Stretch objective `s1` uses button labels such as “15 cards.” The save loader updates the old “15 more cards” labels and preserves the selected milestone.
- The active curses are `c1`–`c3`. Each stacked `c1` extends the leftmost-card requirement by one opening encounter. The objective pair `n2` and `h2` is excluded. [D&DG catalog](game-design/DUNGEONSANDDEGENERATEGAMBLERS.md)

## Saves and code map

[Luck be a Landlord](game-design/LUCKBEALANDLORD.md) and [CloverPit](game-design/CLOVERPIT.md) show Easy, Normal, and Hard artwork from their `difficulties` folders. Their Floor and Deadline modifiers update the displayed target while the sprite follows the objective’s scoring tier. CloverPit’s Game Settings sliders cap at Deadline 20, and curses can raise targets above 20.

- src/stores/saves.ts handles the browser’s ror.save.v1 snapshot, targeted save migrations, completed records, and ranking filters. Saved runs keep their assigned objectives and catalog snapshots unless a migration explicitly updates them.
- In `src/engine/rewards.ts`, `completeStage()` finalizes the stage and grants pending rewards once. Continue calls `grantPendingRewards()` for older runs paused in `chest`. A saved `loot` phase already has its rewards. Preserve the `chest` field in recorded interludes and backups even though the UI says Rewards.
- The Stardew Valley gold objective adds 2500g as its fourth milestone. `openSave()` extends matching three-milestone rolls and reroll pools in unfinished stages only. Existing marks keep their indices.
- `StageOverview.svelte` renders live scoring from `review()`. Its column widths and mobile overrides control table spacing. `Breakdown.svelte` reads recorded results for recaps and Run History. Keep those scores intact.
- src/data/games.ts registers the selectable catalogs. src/data/gameAssets.ts discovers game artwork. src/stores/gameSettings.ts handles saved starting choices and primary difficulty overrides.
- [src/engine/gameStats.ts](src/engine/gameStats.ts) summarizes per-game plays, wins, losses, and win rates from completed runs and sorts the game catalog.
- src/engine/generation.ts and src/engine/compatibility.ts handle objective draws and eligibility. src/engine/blessings.ts handles displayed primary requirements and deck changes. src/engine/modifierDraw.ts and src/engine/modifiers.ts handle modifier draws and item interactions.
- src/engine/run.ts owns scoring, retries, stage finalization, and totals. src/engine/objectives.ts handles objective consumables and Arcana Pack offers. src/engine/rewards.ts and src/engine/shop.ts handle the between-stage economy.
- src/App.svelte owns the screen and run state. ObjectiveCard.svelte, PrimaryVariantButtons.svelte, NormalizedIcon.svelte, GameCard.svelte, and Landscape.svelte render the game-specific UI.

## Adding a game

1. Create a file in [game-design](game-design/) using the uppercase game ID without hyphens and the `.md` extension. Follow the existing catalog structure. Vite fills in missing catalog flags at dev server startup and when a file is added. Review those defaults and keep the stage tooltip on one line beginning with `Game Rules:`.
2. Define objectives and modifiers in `src/data/` and register the game in [games.ts](src/data/games.ts). Keep the TypeScript settings in sync with the catalog flags. The flags document the game but do not configure rolls.
3. Put sprites in `public/assets/games/<game-folder>/objectives/`. Match filenames to icon IDs, such as `e2.webp` or `b1.png`. Vite discovers these files automatically. See [GAME_DESIGN.md](GAME_DESIGN.md) for folder aliases and primary artwork.

## GitHub Pages and social previews

The [Pages workflow](.github/workflows/deploy.yml) builds with `--base=/RoR/` on pushes to `main`. Keep the title, description, canonical link, Open Graph tags and Twitter large-image card in [index.html](index.html) so crawlers can read them before JavaScript runs. The main menu title in `src/App.svelte` matches the static title. Other screens retain their contextual browser titles.

The canonical and Open Graph URLs point to https://brokymeister.github.io/RoR/. The Open Graph and Twitter tags still reference `/RoR/assets/rorbg.webp`, but `public/assets/rorbg.webp` is missing. Restore the image or update the tags before release. If the site moves or the image changes, update both sets of tags, including the image dimensions and alt text. Verify the built HTML with JavaScript disabled and check the image URL after deployment.

## Local development and verification

Use Node.js 22.12 or later in the Node.js 22 release line. Open the URL printed by Vite after starting the dev server. Use a second terminal for checks while the server runs. Saves and preferences are local to the browser profile and origin. Local development and GitHub Pages have separate saves.

Set `VITE_SHOW_DEBUG_BUTTONS=true` in the ignored `.env.development.local` file for local stage testing. Restart Vite after changes. Leave this flag unset in production.

Run these commands from the project root in PowerShell. Verification used Node.js 22.19.0.

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run check
node --experimental-strip-types --test tests/*.test.mjs
npm.cmd run build -- --base=/RoR/
```

The Svelte and TypeScript checks and production build passed. Of 157 automated tests, 156 passed. The artwork audit in `tests/objectiveStatsIcons.test.mjs` stopped at the existing missing `/assets/icons/x1.png` reference.

Chrome checks covered direct entry to Rewards, resuming older pending rewards, reload without duplicate payouts, Stage Overview expansion, Retry, responsive header alignment, stage entry and reload, item targeting and discard, modifier counts, variant selection, primary artwork and stretch score previews. Regression tests cover background continuity through saved rewards and shops, plus stretch score endpoints before and after failure. Browser verification is pending for the recent menu, guide, starter, reward, stage, Arcana Pack and final score layouts. Still check touch interactions on a physical device, keyboard navigation through long choice lists, and menu transitions with Reduced Motion on and off.
