# RoR development handoff

Last updated December 28, 2026

Start with [AGENTS.md](AGENTS.md), then read [GAME_DESIGN.md](GAME_DESIGN.md) for confirmed rules and the relevant [game catalog](game-design/) for objectives and modifiers.

## Where to resume

The catalog has 21 games and 22 relics. Balatro, Dungeons & Degenerate Gamblers, and Terraria no longer roll timed objectives. The seven remaining timed games use a 5% base chance within Normal secondary rolls and standard Normal scoring.

Stopwatch was retired. Loading an active save removes it from inventory and pending loot. Starter choices and unsold shop offers receive an eligible replacement when available. Completed runs keep their original scores and history.

Game Settings persists enabled starting choices and supported difficulty overrides per game. Configurable objective counts, score comparability, and leaderboard grouping for future custom rules remain open.

The Stats screen shows score history, objective completion rates, and perfect stage and run counts from completed local runs. The Games view uses square card artwork where available. The Objectives view groups timed and stretch objectives with other Normal secondary objectives. The Items tab is hidden via `showItemsTab` in `Stats.svelte`. Overview uses Runs Featuring, Games ignores that filter, and Objectives uses Game. Game catalog sorting uses per-game results from completed runs.

Balatro objective definitions still reference /favicon.svg as placeholder artwork, but that file is absent in the current working tree. The objective cards use the separately resolved game artwork, so review the placeholder reference if a future view uses it.

Settings exports completed records in the version 1 `ror.history` format. Stats rebuild from those records. Keep validation in `src/stores/historyBackup.ts` compatible with older exports. Test previous saves and backups when changing persisted data. See [save compatibility](AGENTS.md#save-compatibility).

The community Discord invite is separate from the feedback webhook. The Worker configuration now excludes localhost. Redeploy the Worker separately to apply the change and verify the live configuration.

The current feedback form sends a required message and optional game. Deploy the Worker before publishing the category-free form so older server validation cannot reject it. Confirm live Discord delivery after deployment. See the [deployment guide](feedback-worker/README.md).

## Playable today

| Area | Current behavior |
| --- | --- |
| How to Play | Four pages with a randomized example, isolated practice scoring, six mechanic cards and a first-run checklist with FAQs. The final button respects an active run. |
| Setup | Run Configuration sets run length, Ascension 0–5, and Stripped mode. The info bar summarizes the choices with icons, and only the game card grid scrolls. Game Settings and Start Run stay in the sticky footer. Select at least one game or use Select all to toggle the catalog. A short pool repeats after all selected games have appeared or been rerolled out of. |
| Game stats and sorting | New players start with no selections and Alphabetical sorting. Most played and Highest winrate are also available. All three orders can be reversed. The retired Default option falls back to Alphabetical. Each stage in a completed run counts as one play. The primary objective determines the result, with the worst ranked result counting as a loss. |
| Content | All 21 selectable games have objective and modifier catalogs and a Game Rules tooltip. Seven include timed objectives. Super Auto Pets is temporarily unavailable in new runs. |
| Generation | Each stage starts with one primary and two secondary objectives. Standard Easy/Normal/Hard weights are 30/50/20 at A0–1, 15/65/20 at A2–3, and 15/45/40 at A4–5. Stripped mode uses 33/34/33 at A0–1 and the standard weights at A2–5. Objective draws prioritize eligible objectives unseen that stage before allowing repeats. |
| Reporting | Reveal each stage, then report objective results. Stretch objectives use the highest milestone selected. Timed objectives are self-reported and use standard difficulty scoring. Primary success unlocks secondary points and adds curse points to the primary objective. The Stage Overview shows curse bonuses by amount and Stretch buttons show milestones only. |
| Retries and economy | Any attempt can be retried with a token. Retries clear attempt marks while preserving the assigned stage, modifiers, and spent items. Each non-final standard stage has a chest that grants 75–100 gold and a relic. When an item reward exceeds capacity, discard an item from the Items bar to enable Take item in the reward row. Stripped mode skips starting relics, items, gold, chests, and shops. Its non-final stages automatically roll independent blessing and curse chances for the next stage using the selected Ascension. Shop rerolls cost 10 gold plus 10 per previous reroll in that shop, with Loyalty Card applying its discount. |
| Items and relics | Hover or focus a slot to discard an item or relic. Utility Belt adds two item slots and can be removed once the remaining items fit. The [relic table](GAME_DESIGN.md#8-relics) lists the current values. Wildcard saves its shortlist across reloads. Transmutation Stone preserves existing boosts, and the Stage Overview shows its preserved points separately once the replacement is marked and eligible to score. Broken Compass prioritizes unseen selected games. In single-game runs it rerolls that game’s objectives and active modifiers. |
| Stage UI | The centered overview shows Ascension, score, retry tokens, and gold. Long game titles shrink to fit on one line beside stage progress. Progress moves below the inventory divider on starting relic and between-stage screens. Hover, focus, or tap an item card to reveal actions. Remote Control shares this layout, including when it is the only card. The capacity count covers consumables only. |
| Scoring | Dice and Golden Dice stack with each other and Bounty Contract. After a primary failure, completed secondaries earn 50% at Ascensions 0–2 or 25% at Ascensions 3–5. Spare Parts restores full secondary score, and Band-Aid adds 5 points per failure after the penalty. Objective scores and stage bonuses round up to two decimals. Stage totals round to whole points, and the final run score rounds again after the Ascension multiplier. Unmarked objectives count as failures, with Valorant and League of Legends primaries defaulting to 10th–12th and Loss, respectively. |
| Results and records | The finish screen highlights the final score, shows a personal record for a new high at that game count, and links back to the main menu. Its collapsed Run overview uses the same recap as Run History, with unused retry tokens, item and relic tooltips, colored outcome marks, and collapsible chest and shop details. Older runs lack chest and shop history. Best scores has Run length, Run type, and Ascension filters. Run History shares Run type. All filters start at All when Run History opens. |

## Game cards and stage artwork

Game Selection, Game Settings, and the stage screen share `GameCard.svelte`. The card uses per-game sizing and positioning for icons and logos. Risk of Rain 2 uses one combined image. The Slay the Spire logo sits above its icon where they overlap.

The stage background uses a centered cover crop. Keep its CSS class separate from the global `.stage` layout, whose vertical margins create bars above and below the artwork.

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

On a cold local Vite production preview at `/RoR/`, Edge reported 15,702,281 transferred bytes before optimization and 135,456 after on the main menu. Opening game selection brought the cumulative total to 2,385,262 bytes. The menu warms card artwork on New Run pointer entry or focus. Item sprites load when displayed. Stage preloading covers the current and upcoming rolls and skips speculative downloads of all possible rerolls.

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
- src/data/games.ts registers the selectable catalogs. src/data/gameAssets.ts discovers game artwork. src/stores/gameSettings.ts handles saved starting choices and primary difficulty overrides.
- [src/engine/gameStats.ts](src/engine/gameStats.ts) summarizes per-game plays, wins, losses, and win rates from completed runs and sorts the game catalog.
- src/engine/generation.ts and src/engine/compatibility.ts handle objective draws and eligibility. src/engine/blessings.ts handles displayed primary requirements and deck changes. src/engine/modifierDraw.ts and src/engine/modifiers.ts handle modifier draws and item interactions.
- src/engine/run.ts owns scoring, retries, stage finalization, and totals. src/engine/objectives.ts handles objective consumables and Wildcard offers. src/engine/rewards.ts and src/engine/shop.ts handle the between-stage economy.
- src/App.svelte owns the screen and run state. ObjectiveCard.svelte, PrimaryVariantButtons.svelte, NormalizedIcon.svelte, GameCard.svelte, and Landscape.svelte render the game-specific UI.

## Adding a game

1. Create a file in [game-design](game-design/) using the uppercase game ID without hyphens and the `.md` extension. Follow the existing catalog structure. Vite fills in missing catalog flags at dev server startup and when a file is added. Review those defaults and keep the stage tooltip on one line beginning with `Game Rules:`.
2. Define objectives and modifiers in `src/data/` and register the game in [games.ts](src/data/games.ts). Keep the TypeScript settings in sync with the catalog flags. The flags document the game but do not configure rolls.
3. Put sprites in `public/assets/games/<game-folder>/objectives/`. Match filenames to icon IDs, such as `e2.webp` or `b1.png`. Vite discovers these files automatically. See [GAME_DESIGN.md](GAME_DESIGN.md) for folder aliases and primary artwork.

## Local development and verification

Use Node.js 22.12 or later in the Node.js 22 release line. Open the URL printed by Vite after starting the dev server. Use a second terminal for checks while the server runs. Saves and preferences are local to the browser profile and origin. Local development and GitHub Pages have separate saves.

Run these commands from the project root in PowerShell. Verification used Node.js 22.19.0.

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run check
node --experimental-strip-types --test tests/*.test.mjs
npm.cmd run build -- --base=/RoR/
```

All 133 automated tests passed. A Chrome smoke test covered the empty inventory, duplicate items, and Wildcard selection. Verify the updated hover panels on desktop and touch screens, including moving from a card onto its actions, using Remote Control with an empty inventory, and selecting a Wildcard replacement. Check Upcoming Games on hover and keyboard focus, summary tooltip alignment at narrow widths, and the 80% panel backgrounds on starting relic, reward, and shop screens.
