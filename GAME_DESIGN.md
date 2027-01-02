# The Gaming Gauntlet — Game Design Specification

## 1. Overview

The Gaming Gauntlet (GG) is a roguelike-inspired challenge application that combines multiple existing video games into a single randomized run. Players select a pool of games, receive randomly generated games and objectives, play the games externally, and report their results in the application. The application manages progression, scoring, rewards, inventory, shops, relics and personal records.

The goal is to create a roguelike of roguelikes: performance in earlier games provides resources and passive effects that influence later games. Players should make meaningful decisions about optional objectives, assistance, curses and score maximization without unnecessarily restricting normal gameplay.

### Confirmed scope
- Runs contain exactly 3, 4 or 5 games.
- No classes. Builds emerge from relics and consumables obtained during a run.
- No traditional lives or forced run termination for failing a game.
- Retries are shared across the run.
- Run History and personal records are local to the player’s browser.
- Games are played outside the app; automatic game integration is not required.

## 2. Run setup and progression

1. Select an eligible game pool.
2. Select a run length (3, 4 or 5 games) and ascension level (0–5).
3. Choose one of three randomly offered starting relics.
4. Generate the selected games and their game-specific primary and secondary objectives.
5. Enter the current stage, inspect objectives and any blessings/curses, and optionally use consumables.
6. Play the game externally and record objective results.
7. Optionally spend a retry to replay the game.
8. Finalize the stage and calculate its score.
9. After each non-final stage, receive rewards automatically, then visit a shop.
10. Proceed to the next stage, or calculate final score and save the run in Run History.

Select at least one game. When the selection is smaller than the run length, games can repeat after each selected game has appeared or been rerolled out of. Each stage rolls its own objectives. The game, objectives, blessings, and curses appear together as soon as the stage starts. Each stage starts with one primary and two secondary objectives before item effects. An objective added by Double Tag appears immediately.

Search filters the sorted catalog as you type, ignoring case, spaces, and punctuation. Hidden games keep their selection state and count toward the selected total. Starting a run clears the search.

The Select all checkbox selects every game when checked and clears the selection when unchecked. It shows a mixed state when only some games are selected.

The sort dropdown lists Alphabetical, Most played, and Highest winrate. The adjacent arrow reverses the current order. A fresh setup starts in Alphabetical order with no games selected. A saved Default sort falls back to Alphabetical A–Z without changing selected games. The sort and direction are saved with the setup when a run begins.

Game Settings follows the sort direction and order on game selection. It always shows the full catalog, even when a search narrows game selection. Players can enable or disable starting choices. The selection heading and reset button use each game’s own term for decks, characters, classes, survivors, Kings, or Gungeoneers. Keep at least one choice enabled per game. Settings persist in the browser and apply when starting a run. Disabled choices are excluded from primary objective rolls, replacements, and blessings that let players choose a starting variant.

A Custom label in the lower-right corner marks games with non-default settings. Game selection shows saved changes. Game Settings previews unsaved edits and removes the label when defaults are restored. The footer confirms how many games changed on a successful save, including resets. Each game counts once.

Games with configurable primary requirements use separate Easy, Normal, and Hard controls. Players can disable individual primary tiers, but at least one must remain enabled. New runs exclude disabled tiers from all primary rolls and replacements. Secondary objectives are unaffected. The assigned requirements stay in tier order and may be equal. Changing the in-game requirement preserves the assigned scoring tier.

Geometry Dash’s **Total Attempts** and Lethal Company’s **Scrap Sales Requirement ($)** use number fields. When a field loses focus, the game adjusts whole numbers to the nearest allowed value so that Easy ≤ Normal ≤ Hard. Geometry Dash requires at least 3, 4, and 5 attempts respectively. Lethal Company requires at least $1 before modifiers. Empty or fractional entries restore the previous value.

Stripped mode is optional at game selection and supports all Ascensions. At levels 0 and 1, primary and secondary objective tiers roll at 33% Easy, 34% Normal, and 33% Hard. From level 2 onward, use the standard Ascension weights. Stripped mode skips the starting relic, items, gold, and the rewards and shop between stages. Finalizing a non-final stage independently rolls blessing and curse chances using the selected Ascension for the next stage, then goes straight to the next stage. Normal retries and objective scoring still apply. Run overview and Run History identify Stripped mode and omit the economy details.

PlateUp! groups recipes by difficulty. Keep at least one recipe enabled per tier or use the tier checkbox to exclude that difficulty from rolls. Day sliders range from 1 to 15 and default to 9, 12, and 15. The recipe blessing lets players switch recipes while keeping the assigned day and scoring tier.

## 3. Games and objectives

Game branding is loaded from `public/assets/games/<game-folder>/`. Name the game card images `logo` and `icon`, and the revealed stage image `background`, with a supported image extension such as `.webp`, `.png`, or `.jpeg`.
For multiple stage backgrounds, use numbered names such as `bg1.jpg` and `bg2.webp`. Each game automatically cycles through its numbered backgrounds in ascending order each time it is revealed, returning to the first after the last. The cycle is saved across runs and reloads. Retries keep the revealed stage’s background. Dungeons & Degenerate Gamblers backgrounds use a 14% zoom to crop the dark edges in the source images.

| Game | Accent |
| --- | --- |
| Balatro | Coral Red `#FF907A` |
| Slay the Spire 2 | Mystic Purple `#C69AF4` |
| Slay the Spire | `#C75B68` |
| Risk of Rain 2 | Sky Blue `#68B5E8` |
| Tiny Rogues | `#5555A8` |
| Guildrun | Emerald Green `#72C99B` |
| 9Kings | `#4E9D98` |
| Luck be a Landlord | `#FDE047` |
| CloverPit | `#8CAA47` |
| Minecraft | `#1B6535` |
| Stardew Valley | `#E9B44C` |
| Terraria | `#32A653` |
| Dungeons & Degenerate Gamblers | `#B85D6B` |
| Muck | `#B58A60` |
| League of Legends | `#087EAB` |
| Valorant | `#FF4655` |
| Enter the Gungeon | `#EABB2D` |
| Clash Royale | `#419DFF` |
| Geometry Dash | `#00E5EF` |
| Lethal Company | `#FF781F` |
| PlateUp! | `#FFA63D` |

Use the game ID as the folder name. Slay the Spire uses `slaythespire` for its `slay-the-spire` ID, and Slay the Spire 2 uses `slaythespire2` for its `sts2` ID. Luck be a Landlord uses `luckbealandlord` for its `luck-be-a-landlord` ID. Stardew Valley uses `stardewvalley` for its `stardew-valley` ID. League of Legends uses `leagueoflegends` for its `league-of-legends` ID. Clash Royale uses `clashroyale` for `clash-royale`. Lethal Company uses `lethalcompany` for `lethal-company`. Browser URLs start with `/assets/games/<game-folder>/`.

Put objective, blessing, and curse icons in the game’s `objectives` folder. The filename before the extension must match the icon ID. Vite discovers WebP, PNG, JPEG, AVIF, GIF, and SVG files automatically. Objective GIFs retain their animation.

For primary cards that use the objective’s scoring tier as artwork, put `easy`, `normal`, and `hard` sprites in the game’s `difficulties` folder. Luck be a Landlord and CloverPit use these sprites even when a modifier changes the target Floor or Deadline.

Reserve b1 and c1 for each game’s default blessing and curse. If no distinct eligible modifier remains, the roll can repeat the compatible default, including when rerolling that default. A default rolled at its difficulty bound still appears and uses its normal scoring rules while leaving the requirement at that bound. Rerolls prefer eligible modifiers that have never appeared in that stage.

Display copies of the same default modifier together with wording that describes their combined effect. Each copy keeps its own effect, reward, and item target. The shared formatter multiplies standard numeric amounts and pluralizes supported units. For custom wording, define `stackedName` in the modifier data and use `{count}` for the number of copies. A single copy displays the original modifier name.

Each supported game has its own pools of primary objectives, secondary objectives, blessings and curses. Content should be data-driven, allowing games to be added without creating new UI pages or rewriting the application logic.

### Primary objectives
The main goal of a stage, such as winning a run or defeating a boss. Difficulty tiers: Easy, Normal, Hard.

### Secondary objectives
Optional objectives that award additional score in the same attempt. The penalty for failing the primary depends on Ascension. Prefer tasks that encourage players to go out of their way to do something interesting rather than arbitrary restrictions.

| Type | Description |
|---|---|
| Normal | Randomly assigned task; complete it for bonus points. |
| Stretch | Multiple milestones with progressively higher score rewards. |
| Timed | Complete a goal within a specified time limit. |

The [Geometry Dash catalog](game-design/GEOMETRYDASH.md) requires 3, 4, or 5 rated levels with default limits of 75, 100, or 125 total attempts. The minimum rating starts at 4 Stars and stays within 1–10. Each b1 adds 10 attempts. Each c1 removes 10 attempts only if at least one attempt per required level remains. Otherwise c3 replaces c1 as the repeatable curse and raises the Star requirement by 1 up to 10. With c4, the first level must leave room for each subsequent level to increase by at least 1 Star. This limits both c4 eligibility and c3 increases to 8 Stars on Easy, 7 on Normal, and 6 on Hard. Further fallback copies still award points. All 12 secondary objectives are standard.

The [Lethal Company catalog](game-design/LETHALCOMPANY.md) requires two quotas and total scrap sales of $500, $800, or $1200 by default. Each default blessing lowers the sales target by $150, down to zero. Each default curse raises it by $150. Normal secondary rolls have a 10% stretch chance and no timed objectives.

The [Enter the Gungeon catalog](game-design/ENTERTHEGUNGEON.md) pairs seven Gungeoneers with Chamber 4, 5, or 6 for Easy, Normal, or Hard. The Oubliette and Abbey objectives exclude each other. The R&G Dept objective requires a Normal or Hard primary. Each copy of the default curse adds two chests to destroy.

The [Clash Royale catalog](game-design/CLASHROYALE.md) scores three Classic 1v1 battles at 50 points per win up to 150. Extra battles count toward wins and secondary objectives. Zero wins fails the primary and applies standard failure penalties and relic effects. Normal secondary rolls have a 10% stretch chance and no timed objectives.

The [Valorant catalog](game-design/VALORANT.md) defines one Normal primary scored by Deathmatch placement. The four placement bands, from 1st–3rd through 10th–12th, award 150, 100, 50, and 0 base points. Finishing the stage without selecting a placement records 10th–12th. For win rate, 1st–9th counts as a win and 10th–12th counts as a loss. Every placement completes the primary, so completed secondary objectives earn full points and no primary failure penalties apply. The extra attempt blessing applies to the external Deathmatch challenge.

The [League of Legends catalog](game-design/LEAGUEOFLEGENDS.md) defines one Normal ARAM Mayhem primary with standard completion and failure controls. Winning awards 100 base points. A loss or unmarked primary counts as a failure and leaves completed secondary scores intact. Existing objectives with saved match results retain their original scoring.

The [Balatro catalog](game-design/BALATRO.md), [Slay the Spire catalog](game-design/SLAYTHESPIRE.md), [Slay the Spire 2 catalog](game-design/SLAYTHESPIRE2.md), [Tiny Rogues catalog](game-design/TINYROGUES.md), [Guildrun catalog](game-design/GUILDRUN.md), [Risk of Rain 2 catalog](game-design/RISKOFRAIN2.md), [9Kings catalog](game-design/9KINGS.md), [Luck be a Landlord catalog](game-design/LUCKBEALANDLORD.md), [CloverPit catalog](game-design/CLOVERPIT.md), and [Muck catalog](game-design/MUCK.md) list those games' implemented objectives and modifiers. Balatro, Guildrun, Luck be a Landlord, CloverPit, and Muck have a 10% stretch chance and a 0% timed chance within Normal difficulty.

Objective definitions should support IDs, descriptions, game ID, category, difficulty, milestone thresholds or time limits where applicable, and compatibility/prerequisite information. Avoid generating impossible combinations, objectives requiring unavailable DLC, or goals that cannot be completed within the selected stage.

The [Dungeons & Degenerate Gamblers catalog](game-design/DUNGEONSANDDEGENERATEGAMBLERS.md) uses the standard objective weights and rolls among enabled starting decks. Its default primary requirements are Play it Safe, Triple Down!, and ALL IN! for Easy, Normal, and Hard. The stage shows the deck and difficulty sprites for the displayed requirement. Its Normal secondary pool includes two stretch objectives with a combined 10% chance and no timed objectives. Super Auto Pets is temporarily unavailable in new runs. Existing saves can still include it.

The [Minecraft catalog](game-design/MINECRAFT.md), [Stardew Valley catalog](game-design/STARDEWVALLEY.md), and [Terraria catalog](game-design/TERRARIA.md) define their respective game rules, objectives, and modifiers. These games roll primary difficulty using the standard odds, then pick uniformly from the eligible objectives in that tier. Primary and secondary objective icons use the catalog IDs as filenames in the game's `objectives` folder. Stardew Valley and Terraria have a 10% stretch chance and a 0% timed chance within Normal difficulty.

## 4. Blessings and curses

Blessings and curses are **game-specific gameplay modifiers**, not global passive effects. They affect the game to which they are assigned, rather than every remaining game. Each game needs its own blessing and curse pool, based on its mechanics.

In Risk of Rain 2, the Artifact of Command blessing excludes the 3D Printer and item-scrapping objectives. The compatibility rule applies to both modifier draws and objective replacements.

Each curse adds 50 base points to the primary objective’s score when the primary objective is completed. Consumables and relics can modify curse rewards and the probability of obtaining blessings or curses. The Stage Overview shows the base curse points with a curse icon and lists any additions and multipliers beside their source icons. The full effect appears on the curse card.

Check adjustments against the primary requirement after applying the modifiers that will remain active. An adjustment must change the requirement to enter the regular roll pool. A default adjustment at its bound is eligible as a fallback. Primary objective replacements must keep active adjustments applicable, including defaults that leave the requirement at a bound.

## 5. Retries

- All stages draw from the same pool of retries.
- The first attempt at each stage is free.
- Start with one retry for a three-game run and two for a four- or five-game run.
- Replaying a stage spends one retry. The Retry button appears once every objective has a marked result, including failures. It is disabled when no retries remain. Perfect attempts can also be retried.
- Using a retry discards the previous result. Only the latest attempt counts, even if it scores lower. Never combine objectives across attempts. Keep the same objectives and start with all results unmarked.
- Finalized stages cannot be revisited.
- If any objective is unmarked, the first click on End stage or Finish run shows “Unmarked objectives, click again to confirm” on two lines beside the action button. Click again to confirm. Changing a mark clears the confirmation. Ending a stage keeps marked results. Unmarked objectives count as failures unless the primary has ranked results that all count as completed. An unmarked ranked primary records its lowest result.
- Running out of retries does not end the run.
- Unused retries award 10 points each at the end of the run, before any applicable bonuses.
- Each Fairy in a Bottle grants one retry that counts toward the unused retry bonus.

Suggested implementation rules, pending confirmation: preserve modifiers during retries, award stage rewards only once when finalized, and spend purchased non-scoring retries first.

## 6. Stage rewards

After each non-final stage, go directly to Rewards, even if the primary failed. Grant rewards exactly once. Resume older saves waiting for a reward roll here. The final stage goes directly to results.

| Reward | Probability / amount |
|---|---|
| Gold | Guaranteed 75–100 gold |
| Random relic | Guaranteed |
| Random consumable | 30% |
| Blessing | 20% |
| Curse | 20% |

When the rewards include an item and the Items bar is full, the right side of the item’s reward row displays “Inventory full! Discard an item to make space.” Take item stays disabled until there is room. Taking the item keeps the rewards screen open. Visit shop or Next stage keeps its usual label and leaves an unclaimed item behind.

Blessing and curse rolls are independent. At base rates, a stage awards both 4% of the time, only a blessing 16%, only a curse 16%, and neither 64%. The prototype applies them to the next stage and preserves them on retry, pending confirmation of timing.

## 7. Consumables

Consumables are single-use items. Base inventory capacity depends on Ascension. Utility Belt adds two slots.

| Item | Price | Effect |
|---|---:|---|
| Primary Scroll | 25 gold | Reroll the primary objective. |
| Secondary Scroll | 25 gold | Reroll a secondary objective. |
| Cursed Scroll | 25 gold | Reroll a blessing or curse. |
| Chorus Fruit | 50 gold | Reroll the current game and all of its objectives. |
| Arcana Pack | 50 gold | Replace an objective with 1 of 3 choices. |
| Staircase | 50 gold | Lower the difficulty of an objective without lowering its score. |
| Purification Powder | 75 gold | Remove a curse. |
| Holy Water | 100 gold | Convert a curse into a random blessing. |
| Lucky Clover | 50 gold | Generate a random blessing. |
| Calling Bell | 25 gold | Generate a random curse that gives 2x score. |
| Double Tag | 50 gold | Generate an additional secondary objective that gives 2x score. |
| Small Dice | 75 gold | Increase the score reward of a secondary objective by 50%. |
| Large Dice | 100 gold | Double the score reward of a secondary objective. |
| Fairy in a Bottle | 100 gold | Gain 1 retry. |
| Pandora's Box | 125 gold | Fill your item slots with random items. |

### Confirmed item rules
- Use consumables at any point during an active stage, even after recording results. Pandora's Box and Fairy in a Bottle are also usable between stages. Finish or cancel any item selection before using another item. Consume the item immediately on successful use. Reporting is on the honor system.
- Rerolls exclude the current objective and duplicates. Arcana Pack can repeat a valid replacement in its offer when fewer than three distinct replacements are available. Arcana Pack uses normal replacement points. Staircase replaces the chosen objective with a random compatible objective of the same category and one difficulty tier lower, preserving the original score reward. Staircase is usable only when a compatible lower-tier objective exists. It clears the replaced objective’s mark and keeps any existing score boost.
- Objective draws during a stage prioritize eligible objectives that have not appeared in that stage. Repeats are allowed once the eligible unseen pool is exhausted, and active objectives are always excluded from replacements. History persists across retries and game swaps within the stage.
- Once the objective is marked complete and eligible to score, the Stage Overview shows the replacement's base value and any points preserved by Staircase separately. Rerolling the objective clears temporary objective bonuses, including preserved Staircase points and Small Dice, Large Dice, or Double Tag boosts. Relics still apply according to their own rules.
- Chorus Fruit rerolls the current game’s objectives and active modifiers when it is the only selected game.

### Prototype behavior
Changed objectives require fresh marks. With multiple selected games, Chorus Fruit chooses another selected game and prioritizes games that have yet to appear in the run. Games rerolled out of count as having appeared. Chorus Fruit regenerates objectives, replaces active modifiers with matching types, and adjusts later assignments after a game change so unseen games come before repeats. It clears all marks. Retries keep changes and spent items stay spent.

Modifier items use the shared default fallback when the distinct eligible pool is exhausted. Rerolls preserve modifier type and reset Calling Bell curses to the standard reward. Game swaps preserve modifier type and point value. Removing or converting a curse forfeits its points. Lucky Clover immediately generates an eligible blessing for the current stage, including the final stage. If a modifier changes the primary objective’s displayed requirement, clear its mark.

Small Dice and Large Dice preserve marks and can stack with each other and with Double Tag on a secondary objective. Percentage increases add together. Two Small Dice give +100%, and two Small Dice with Double Tag give +200% in total. Show repeated modifiers with their count and combined change, such as Small Dice (x2) +100%. Double Tag draws an unused secondary and needs its own result. Staircase keeps boosts. Rerolling an objective removes its boosts, and Chorus Fruit resets extra objectives and boosts. Retries from Fairy in a Bottle are spent first. Pandora's Box fills its own slot and every empty slot with independently drawn random consumables. It keeps all other items.

### Proposed item interaction rules (not finalized)
- Cursed Scroll preserves modifier type (blessing to blessing, curse to curse).
- Chorus Fruit also regenerates the primary objective, because objectives must belong to the replacement game. Preserve active curses without restoring removed ones.
- Purification Powder and Holy Water remove the corresponding curse's potential score reward.
- Calling Bell and Double Tag multiply only their generated curse or objective reward, not the entire stage score.
- Pandora's Box cannot generate itself.

## 8. Relics

Relics grant passive effects while held during the run. Choose one of three at the start or obtain them from stage rewards and shops. Shop relics cost 150 gold each. Hover over a relic slot or focus it with the keyboard to reveal the Discard control. Utility Belt can be discarded once the remaining items fit in the base inventory. Discarding a relic ends its ongoing effects. Gold and retries already granted stay with the player.

| Relic | Effect |
|---|---|
| Loyalty Card | Gain a 20% discount in shops. |
| Utility Belt | +2 item slots. |
| Ghor’s Tome | +20 gold whenever you complete an objective. Gold is awarded for passed objectives when the stage is finalized. |
| Dio’s Best Friend | Gain 1 retry. Unused retries are worth twice as many points. |
| Guardian Angel | +15% blessing probability. |
| Omamori | -15% curse probability. |
| Sixth Chamber | +20% curse and blessing probability. |
| Golden Idol | +50 gold whenever you reveal a curse. |
| Darkstone Periapt | Curses give +10 score. |
| Gambling Chip | Gain one free objective reroll each stage. |
| Master Round | Perfect clearing a stage gives 15% more score. |
| Silver Bullet | The final game gives 10% more score. |
| Black Belt | Hard objectives give +10 score. |
| Textbook | Normal objectives give +5 score. |
| White Flag | Easy objectives are more common. |
| Yoga Mat | Stretch objectives are more common and give +5 score. |
| Snowball | Every consecutive objective completed gives 3% more score, resets on failed objective. |
| Grindstone | Rerolled objectives and curses give +10 score. |
| Band-Aid | Each failed objective gives +5 score. |
| Regal Pillow | Failing a primary or secondary objective guarantees at least one Easy objective in the next stage's starting lineup. |
| Valuable Junk | Secondary objectives give full score even if primary objective is failed. |
| Reroll Voucher | The first reroll in each shop is free. |

These 22 relics form the complete pool for starter choices, stage rewards, and shops. Yoga Mat is eligible when more than half of the selected games support stretch objectives.

Guardian Angel, Omamori, Sixth Chamber, and Golden Idol can appear as starting relics or in earlier stage rewards and shops. They are excluded from the last set of rewards and the following shop.

Golden Idol pays 50 gold per new curse. A curse queued by stage rewards pays when its stage opens. Calling Bell pays immediately during play. Curse rerolls and retries grant no extra payout. Grindstone adds its 10 points once per rerolled objective or curse, even after multiple rerolls.

Band-Aid gives 5 points per failure after the secondary score penalty and before stage score bonuses. Regal Pillow remembers a failure across retries. Multiple failures still guarantee one Easy objective.

Gambling Chip grants one free objective reroll per stage, shared across attempts. Open its relic popover and select Use to choose an eligible objective. It occupies no item slot. After a reroll the panel shows “Used this stage” and disables Use.

Reroll choice buttons share the width of the longest choice in their group, capped by the available space. Objective targets keep their original capitalization and display the objective text without a “Reroll” prefix.

## 9. Shops and economy

Each non-final stage leads to Rewards and then the shop. Run setup shows two shops for three games, three for four games, and four for five games. Each shop offers three consumables and two relics. A queued blessing appears in a green box to the right of the Shop heading. A queued curse appears in a separate red box there. Each box appears only when its modifier is queued. Relics cost 150 gold each before discounts. Consumable prices are listed above.

| Run length | Shop timing (after stage) |
|---|---|
| 3 games | 1 and 2 |
| 4 games | 1, 2, and 3 |
| 5 games | 1, 2, 3, and 4 |

Each run starts with 50 gold. Gold is spent on shop items and resets between runs. Stage rewards and certain relics provide gold. Consider playtesting whether 150 gold relics are affordable early enough to be useful, particularly in three-game runs. Do not add objective gold rewards without a design decision.

Suggested shop rules: no duplicate offers within a shop, exclude owned relics, handle full inventory explicitly, and prevent repeated purchases of the same stock slot. Gold may not become negative.

Rerolling replaces all shop offers under the usual stock eligibility rules. Before discounts, the first paid reroll costs 10 gold, and each subsequent paid reroll in that shop costs 10 more. Reroll Voucher's free reroll leaves the first paid reroll at 10 gold. The price resets at the next shop. Loyalty Card discounts item purchases and shop rerolls by 20%.

## 10. Ascensions

Players choose an ascension at the start of a run. Higher levels increase difficulty and the final score multiplier. The intended progression is cumulative: each higher level retains the earlier restrictions.

| Level | Final score multiplier | Additional modifier |
|---:|---:|---|
| 0 | 1× | No modifiers. |
| 1 | 1.1× | Blessings are less common. |
| 2 | 1.2× | Easy objectives are less common. |
| 3 | 1.3× | Secondary objectives give even less score when failing the primary objective. |
| 4 | 1.5× | Harder objectives are more common. |
| 5 | 2× | Failed objectives increase the chance of receiving a curse. |

Apply the selected level's final multiplier once. At Ascension 1 and above, the base blessing chance from stage rewards drops from 20% to 10% before relic and consumable effects.

Each primary and secondary objective rolls difficulty separately using the objectives eligible for that draw. When all three difficulties are available, the chances are as follows.

| Objective difficulty | Ascensions 0–1 | Ascensions 2–3 | Ascensions 4–5 | Stripped mode (levels 0-1) |
| --- | ---: | ---: | ---: | ---: |
| Easy | 30% | 15% | 15% | 33% |
| Normal | 50% | 65% | 45% | 34% |
| Hard | 20% | 20% | 40% | 33% |

If a difficulty has no eligible objectives, divide each remaining tier's weight by the sum of the remaining weights. For example, if only Normal and Hard are eligible at Ascension 4, Hard has a 47.1% chance (40 ÷ 85).

The final stage uses the same difficulty rolls as earlier stages, including when Chorus Fruit regenerates it.

White Flag moves 10 percentage points from Normal to Easy at every Ascension.

Timed objectives have a 5% base chance within Normal secondary rolls in Slay the Spire, Slay the Spire 2, Tiny Rogues, Risk of Rain 2, 9Kings, Minecraft, and Enter the Gungeon. No relic increases that chance. In these games, Yoga Mat changes the standard, stretch, and timed split from 85/10/5 to 75/20/5.

Scrolls, Gambling Chip, Double Tag, and Arcana Pack roll difficulty before choosing an eligible objective. Arcana Pack can target a primary objective only if the game has at least two primary objectives. Primary targets show two choices in games with two primary objectives and three choices in games with three or more. Secondary targets show three choices regardless of the number of primary objectives. Choices come from the selected objective’s category and use distinct eligible replacements before repeating. Staircase draws uniformly from eligible non-stretch objectives one tier below the selected objective.

At Ascension 5, each failed primary or secondary objective in the finalized attempt adds 25 percentage points to that stage's chance of awarding a curse. The bonus applies only to that stage, stacks with relic effects, and caps the total chance at 100%. For example, two failures raise the base 20% chance to 70% before relic effects. The final stage has no rewards screen.

## 11. Scoring

Score is the main measure of run performance. Gold is a separate spendable resource.

| Difficulty | Primary objective | Secondary objective |
|---|---:|---:|
| Easy | 50 | 25 |
| Normal | 100 | 50 |
| Hard | 150 | 75 |

- Stretch objectives award 20, 40, 60, or 80 base points for the highest completed milestone. The buttons show only the milestones. Earned points appear in the Stage Overview.
- Timed objectives use standard difficulty scoring. Players report completion against the time limit in the objective text.
- Each curse adds 50 base points to the completed primary objective after applying its own curse bonuses.
- Unused retries: 10 points each at run end.
- Consumables and relics modify scores as specified in their tables.
- Ascension applies its multiplier to the final score.
- A failed primary reduces secondary objective scores by 50% at Ascensions 0–2 and 75% at Ascensions 3–5 after other objective bonuses. Band-Aid adds 5 points per failure afterward. Valuable Junk gives secondary objectives full score at every Ascension. Failure does not terminate the run.

### Proposed calculation order (needs confirmation)
1. Determine the completed objectives and applicable curse rewards in the latest attempt.
2. Apply flat bonuses to each eligible objective/curse (Black Belt, Textbook, Darkstone Periapt).
3. Apply percentage bonuses after flat bonuses. Calling Bell multiplies the curse reward after its flat curse bonuses. Add the resulting curse points to the primary before applying its percentage bonuses. Add applicable objective percentages from Small Dice, Large Dice, Double Tag, and Snowball, then apply the combined percentage to the objective.
4. Apply the secondary score penalty if the primary failed and Valuable Junk is absent. Add Band-Aid points, then sum the objective scores.
5. Apply eligible stage modifiers (Master Round, Silver Bullet).
6. Sum finalized stage scores and add the unused retry bonus.
7. Apply the selected ascension multiplier once, then round the final score to the nearest whole point.

Round fractional objective scores and each stage bonus up to two decimal places before summing them. Round each stage total to the nearest whole point after stage bonuses. Use these whole points for the running score and final score calculation.

Display a score breakdown that identifies flat bonuses, grouped percentage bonuses, and stage multipliers. For example, a 50-point secondary with Textbook, two Small Dice, and Double Tag earns `(50 + 5) × (1 + 0.50 + 0.50 + 1.00) = 165 points`. The Stage Overview shows the Textbook, Small Dice and Double Tag icons beside +5, +100% and +100%.

## 12. Run History, Stats and saving

Run History lists completed runs newest first. The Run length, Ascension and Run mode menus start unfiltered. Reset filters clears all three without changing the sort. Treat missing modes as Standard. The table has Score, Stages, Ascension, Mode and Date columns. Left-align Score and center the other values. Selecting a header sorts that column and selecting it again reverses direction without shifting the labels. Mode starts alphabetically and numeric columns start highest first. Break ties by newest date. Highlight the highest matching score in gold and vertically center the personal-record pixel star beside it. Allow horizontal scrolling on narrow screens.

Per-game stats are derived from completed local run history. Each recorded stage counts as one play for its final game. Repeated stages count separately, and retries within a stage add no extra plays. The final primary objective determines the win or loss. For primaries with ranked outcomes, the worst result counts as a loss, including Loss in League of Legends and 10th–12th in Valorant. Win rate is wins divided by wins plus losses. Games without a decided result appear after games with a win rate in the normal Highest winrate order. These stats drive sorting. Records has Overview, Games, Objectives and Run History tabs in that order. Center the tabs and filters. Display average scores rounded to the nearest whole number and sort by their underlying values. The Records views share square-cornered checkbox menus without separate headings. Selected values within a filter are alternatives. Different filters apply together. Selecting every option or clearing the last selection restores All and clears every individual checkbox.

Click anywhere on a run row or activate its arrow to toggle the recap. Show the timestamp on the left and the mode and applicable Perfect Run badges on the right. Center Final Score, Ascension and Multiplier above Objectives, Retries left and Gold left. Show the retry and gold icons beside their values. Relics extend right from the left edge and leftover Items extend left from the right edge. Show item names and descriptions on hover or focus. Stripped runs show dashes for gold, relics and items. Distinguish an empty inventory (None) from an older record without an inventory snapshot (Not recorded).

Each stage expands independently. Its bar shows the stage number, game card artwork or fallback icon, game name, completed objective count and recorded points. Align counts and scores in separate columns. Perfect counts are green. Above the objectives, fill a two-column grid left to right with blessings first, then curses. Keep stack counts and let a single modifier span both columns. Show the divider only when modifiers exist.

Show the final submitted objectives with result marks, descriptions, type and difficulty, and right-aligned earned points. Display zero as 0. Omit attempt numbers and individual score adjustments. The Used row contains only icons for items used on the final attempt. Hide discards. Beneath one divider, show Rewards and Shop details inside the preceding stage when recorded. Group rewards into gold, relic and item, then blessing and curse rows. Right-align shop prices and show No purchases for an empty shop. Show rerolls when used.

Stats filters by run length, Ascension and mode. Overview and Objectives also support multiple games. Count each run featuring a selected game once for run metrics. Include only matching stages for stage metrics. Games ignores the game filter.

Overview shows Runs, Highest Score, Average Score and Highest Ascension above Stages, Objective Winrate, Perfect Stages and Perfect Runs. Show values above labels. A perfect stage clears every objective in that stage. A perfect run clears every objective in every stage.

Score History plots the latest 20 matching runs in chronological order across the full width. Show the score scale and date labels. Hovering or focusing a point shows its recorded score and date on one line, separated by a bullet. Objective winrate by ascension divides completed objectives by all final objectives across matching stages at each level from 0 to 5. Count primary and secondary objectives individually. Show percentages on a fixed 0–100% scale. Across Stats bar charts, retain category labels for empty columns and show 0% when attempts exist with zero completions.

Games uses square card artwork, falling back to an icon or initial. Selecting a game opens its Objectives view. Winrate by difficulty and Winrate by objective type show objective completion percentages above vertical bars and categories below. Both charts share a scale based on the highest visible percentage. Timed and stretch objectives count as Normal secondaries. The table follows the charts directly. Sort by description, attempts, completions, failures or rerolls. In both tables, keep descriptions left-aligned and numbers centered. Reserve arrow space so sorting keeps columns stationary. The Items view remains hidden with data collection enabled.

Save active runs automatically so players may close the application between games. Preserve randomized results on reload rather than generating new rewards. Preserve recorded results and scores across updates. Follow the [save compatibility guidelines](AGENTS.md#save-compatibility) for ongoing runs and older backups. Seeded replay remains a future feature.

Settings exports completed history as one versioned JSON file. Stats are derived from these records. Import validates the file locally and previews the run count before replacing history. Reject malformed, unsupported, empty or oversized backups (over 10 MiB). Preserve existing records on cancellation, validation failure, storage failure or detected changes in another tab. Import and deletion preserve active progress and preferences.

Reloading resumes the saved run with its assigned objectives, modifiers, items, and shop stock. Completed records use the score breakdown captured when the run ended.

## 13. Interface and visual direction

The app should look like a roguelike interface while behaving as a standard application. No game engine is required.

| Screen | Purpose |
|---|---|
| Main menu | Continue an active run, start a new run, open How to Play or visit Records or Settings. |
| Game selection | The run summary sits at the top. Below it, show search, sort order, a direction arrow, Select all, and the selected game count. Only the card grid scrolls. The sticky footer groups Run settings and Game settings on the left, centers Upcoming Games on the page, and places Start Run on the right. |
| Run settings | Choose 3, 4, or 5 stages and Ascension 0–5 using borderless buttons with a solid gold selection and consistent typography. Number each active effect by its level. Show the level 0 description on its own at Ascension 0. Stack Standard and Stripped as mutually exclusive radio options. The question mark beside Stripped mode explains “Play without relics or items” on hover or keyboard focus. The summary updates immediately. |
| Starting relic selection | Choose one of three relic cards with sprites and descriptions. |
| Active stage | Show the game, objectives and available actions immediately. List curses first, then blessings, then Stage Overview. |
| Attempt results | Record objective completion, stretch milestones and timed results; retry or finalize. |
| Rewards | Reveal gold, relic and any other rewards with visual feedback. |
| Shop | Display three consumables and two relics, prices, descriptions and purchase interactions. |
| Final results | RUN COMPLETE heading, highlighted final score, placement, compact game cards, Score Breakdown, and a New Run button that opens game selection. A first or strictly higher score for that run length earns the personal record star. |
| Records | Overview, Games and Objectives use completed local history. The last tab, Run History, lets players filter and sort completed runs and expand rows for recaps. |
| Settings | Display offers Off and On for Reduced Motion and Dim Scenery. Display choices take effect immediately. Run Data offers Export Data, Import Data and Delete All Data. Export and Import use muted lavender outlines, text and icons. Confirm replacement or deletion. |

Center GG above The Gaming Gauntlet. Use opaque buttons up to 280px wide and an opaque replacement prompt up to 304px wide. Continue sits immediately above New Run when an active run exists. Continue, New Run and Keep Current Run use gold borders and dark brown fills.

Loop menu images in numeric filename order with a one-second fade and five-second hold. Keep the main menu bright. Dim the slideshow with a 96% dark purple overlay on game selection, Records, Settings and starting relic selection. How to Play uses the same dim color and duration on its backdrop and fades its panel in over 280 ms. Fade the overlay over 0.25 seconds unless Reduced Motion is enabled. During a run, only starting relic selection uses the slideshow. Keep the current game’s exact background through its rewards, shop and final results, including after a reload.

Records and Settings align GG with game selection and place navigation at the right, with full-height rectangular hover highlights and no duplicate page titles. Both Records header dividers match the content width. Records panels are opaque. Settings uses a borderless panel with the same 9 px corner radius as Run History. Align row labels left and controls right, with 16 px vertical spacing. Place dividers before Run Data and Delete All Data. Their content width is min(990px, 92%). Setup and secondary pages link to Records, Settings and Menu. Opening Records or Settings from game selection does not show a Back button.

Place How to Play below New Run. Use one opaque, scrollable dialog with a fixed heading and close button. Show the introduction, Objectives & Scoring, Run Mechanics and Other Questions in order. Match the score table header to the six mechanic cards. Use the dialog background for the score rows and plain text for the primary penalty. Show each answer directly below its bold question. Close with × or Escape.

Hovering over Upcoming Games or focusing it with the keyboard opens the centered list directly above the button. Clicking does not pin the list. Center each run summary tooltip below its trigger. Allow it to extend into the page margins while keeping it inside the viewport. The Ascension tooltip highlights active effects and includes level 0 only at Ascension 0. Run settings lists the active descriptions vertically. Mode describes the selected mode.

The Send Feedback dialog is fully opaque. The bottom-right Discord link sits to the right of Send Feedback and opens the community invite in a new tab.

The game selection summary, search field, sort menu and reverse button are opaque. The footer is transparent with a divider matching the header. The stage and final score breakdowns use a solid `#242039` background, no border and 4px corners. Starter relics and rewards use transparent columns with 80px sprites, 18px names and 14px descriptions separated from names by 6px. Use translucent gold Choose Relic buttons. Spread rewards evenly across the row, wrap when needed and center Visit Shop. Item, relic, Ascension and Score hover panels use a solid `#151324` background and 4px corners. Reset filters shares the square-cornered filter control style in Run History and Stats.

Main menu and header navigation buttons use Consolas. The New Run summary uses four evenly spaced labels centered above their values. Match the in-game top bar's purple uppercase labels and show the multiplier value in yellow text.

Run settings, Game settings, the Choose dialog and the selection tooltips share an opaque `#1b172b` background, a 1px `#504267` border, and 6px corners. All three dialogs use the same backdrop. Align Cancel in the primary variant dialog with Done in Run settings. Separate settings sections with horizontal dividers. In Game settings, align each slider value with its difficulty label and use regular weight for the value. Clicking a number field focuses it. Enter or leaving the field validates and applies the edit to the draft. Save persists the draft.

The background fills the viewport with a centered crop and fades in over 650 ms after decoding. Stage artwork displays at 24% opacity. The dark overlay increases from 20% opacity at the top to 80% at the bottom. The rewards screen uses a 300 ms fade. These animations respect the app and system reduced-motion settings.

Center run content at `clamp(1000px, 72%, 1440px)` with `max-width: calc(100% - 48px)`. Align the header contents, relics, stage, modifiers and Stage Overview to those margins. Extend the dark top bar and bottom border to both viewport edges. Keep its height consistent across gameplay screens at the same viewport width.

Use flat dark panels and gold-outlined buttons for standard actions, including Run Settings, Game Settings and Start Run. Inside dialogs and inventory popovers, use gray-purple buttons with light text. Keep destructive actions, selections and gameplay indicators visually distinct.

During play, arrange GG, Ascension, Score, Retries, Gold, Items and Menu in that order. Use matching 16px bold uppercase Consolas labels for run information and Items. Place each label before its value and wrap groups on narrow screens. Omit gold and items in Stripped mode. Hover or focus Ascension for cumulative effects numbered by Ascension level and Score for stage scores. Show relics as left-aligned 42px icons on transparent backgrounds below the bar. Omit the relic heading, empty slots and lower divider. To replace an active run, choose Menu, then New run and confirm.

Place the game title beside the purple Game Rules button. Hover or focus it to read the catalog tooltip. Game Rules wording changes only the tooltip. Shrink the title as needed to fit Game Rules on one line and preserve a 16–28 px gap before stage progress when they share a row. Use progress circles without a separate stage or attempt label. Keep progress in the same position across starting relic selection, gameplay, Rewards and Shop. Share the title row across screens, with progress on the right. At 650px or less, put progress above the title. Completed markers and their outgoing connectors are green.

Center the game icon and logo within the left column and give the objective panels the wider right column. Divide the objective area evenly among the three starting rows. Replacements keep the row height, and additional objectives or reroll choices add space. Separate objective rows with horizontal dividers. Fit artwork into a shared slot on the left so sprites keep their proportions and description alignment stays consistent. Prefer the character, deck or other starting variant over a difficulty badge. Keep primary labels yellow and secondary labels purple. Show Stretch on stretch secondary labels. Modifier effects appear in their own rows.

Align point values to the right above ✓ and ✕. Unselected symbols match their outlines. Objective cards preview points with applicable flat relic bonuses, item effects, and curses. Round card previews up to whole points. Keep conditional bonuses and the primary failure penalty in the stage breakdown and actual score. Clash Royale and Valorant use stretch-style controls with win counts and placement bands. They remain ranked primaries for relics and scoring. Ranked primary cards show the score range before selection and the selected value afterward. Stretch secondary buttons show numeric milestones. Stretch secondary cards show the score range when unmarked or failed and the selected milestone's value after selection.

Immediately below the divider, put the white Score Breakdown toggle and arrow on the left, Stage Score in the center and End Stage (Finish Run on the last stage) on the right. Show Retry with its icon beside the end button once all results are marked. The overview starts collapsed. Expand it to show Objective, Base, Modifiers and Score columns. Left-align Objective and center the other columns. Give Modifiers more width by moving Base and Modifiers toward the left. Show the unmodified score in Base and each modifier icon with its signed amount or percentage in Modifiers. Combine curse points under one curse icon, including the increased points from Calling Bell. Blessing and curse icons have no tooltip. Item and relic tooltips show names and descriptions. Omit formulas, rounding notes and the ranked-primary default-result notice. Include a Stage Bonuses row when applicable and end with Stage Score.

Below the objectives, use slim burgundy curse rows and green blessing rows with a bright left border, a unique 30px icon when available, a colored label and white description. Display the combined curse bonus as “+X pts to primary” on the right. Color item targeting buttons red for curses and green for blessings. For variant blessings, place a green Choose button there. Selecting a variant commits it immediately and replaces the button with the chosen name. Secondary reroll blessings put a matching Reroll button on the right. It opens the same objective targeting mode as a Secondary Scroll, dimming ineligible objectives and showing Reroll on eligible secondary cards. Cancel or press Escape to leave targeting. A spent blessing shows Rerolled.

Hover, focus or tap an inventory icon to open its popover. During a stage, place Use to the left of Discard in a centered pair of equal-size buttons. Use applies instant effects immediately or opens objective targeting. Staircase uses “No eligible objectives” when no target fits. Double Tag disables Use when no unused secondary remains. The Utility Belt popover explains how to free enough slots when Discard is disabled. Close after use or discard, on Escape or outside click, or when the mouse leaves the slot and popover. Mouse clicks do not pin the popover open. Between stages, center Discard by itself. Ask before adding new gameplay notices.

After selecting an Arcana Pack target, open “Choose an Objective”. Each card shows difficulty, artwork, description and points. Clicking a card commits that replacement. Require a selection to close the dialog.

Keep stage content close to the relics. Let score rows grow individually when their text wraps.

Group shop offers under Items and Relics. A full inventory dims and disables Buy for consumables while retaining its label. Keep the green blessing and red curse notices beside the Shop title. Queued blessings and curses on the rewards screen read “Revealed in the next stage.” The recap shows Rewards and Shop under the stage that earned them.

Use extra-bold Consolas for the final score number. Add space between the relic bar and `RUN COMPLETE` and keep the `FINAL SCORE` label close to the number. Show placement in bold above the game cards using “This run placed 2nd out of all your 4-stage runs.” with the actual ordinal and length. Earlier runs take precedence on tied scores. First place adds the gold pixel star and “New Personal Record!” before the placement message. Give the game cards space above and below, with arrows showing the order played. Under the cards, Score Breakdown shows the combined stage score, unused retries, subtotal, Ascension multiplier and final score, with padding around row dividers.

The default keyboard focus outline is 1px wide with a 1px offset. Clicking a game card, including with Shift held, suppresses its outline until keyboard navigation resumes.

Inventory item and relic descriptions and outlines clear when the pointer leaves, including after a click. Keyboard focus still reveals the description and highlights the sprite. Normalize small item, relic and generic icon sprites up to 64 px by visible bounds. Larger replacements keep their original framing. Preserve the animated blessing and curse GIFs. Use /assets/icons/retry.webp for retries.

Images have native dragging disabled. Hovering over a completed stage circle in the HUD shows the game played in that stage.

## 14. Technical direction

The Gaming Gauntlet uses Svelte 5 + TypeScript + Vite. Use custom CSS, Svelte reactive state and localStorage initially. Runs and saves operate locally. Anonymous feedback uses a separate [Cloudflare Worker](feedback-worker/README.md) that forwards the message and optional game to Discord. Feedback failures must never block gameplay. Keep scoring, generation and item effects in framework-independent TypeScript modules.

Suggested source organization (create incrementally):

```text
src/
  components/      # GameCard, ObjectiveCard, ItemSlot, RelicIcon, RunHUD
  pages/           # Menu, setup, stage, rewards, shop, results, Run History, Stats
  data/            # Game definitions, consumables, relics, ascensions
    games/
  engine/          # Generation, scoring, rewards, shop, effects
  stores/          # Central reactive run state and persistence
  types/           # Shared TypeScript types
  App.svelte
  app.css
public/
  assets/
    games/
    icons/
    items/
    menu/
    relics/
    sounds/
```

Use a central run state and explicit phases to prevent granting rewards twice, scoring a stage twice or buying an item twice. Model attempts separately from finalized stage results. Track retries from Fairy in a Bottle separately for spending order. Use event-based relic effects or equivalent centralized handlers (acquisition, stage start/end, reward roll, curse acquisition, shop pricing, score calculation, run end). Ensure actions and their random outcomes persist consistently. Test scoring, item combinations, inventory limits, retries and reward idempotency.

## 15. Implementation roadmap

1. Define TypeScript types and a small sample content pool for three games.
2. Create the main menu, reusable cards and basic run setup.
3. Implement a complete three-game run with objective tracking, retries, scoring and results.
4. Add stage rewards, gold, shops and consumable effects.
5. Add starting relic selection, relic acquisition and passive effects.
6. Add all ascensions and supported run lengths.
7. Add autosaving, Run History, personal records and Stats.
8. Test edge cases, playtest economy and score balance, then polish artwork and animations.
9. Expand the game-specific content library.

## 16. Decisions still open

- Whether the base objective count will be configurable later.
- Internal generation timing and game replacement when no unused game remains.
- Exact game-specific objective and modifier pools.
- Modifier timing.
- Objective gold rewards, if any, and shop affordability.
- Interactions between rerolls and other bonuses.
- Relic duplication, probability ordering and inventory precedence.
- Score stacking, Snowball evaluation order, rounding and perfect-clear criteria.
- Which custom game settings to offer, how they are saved, and whether custom runs should share leaderboard rankings with standard runs.

Do not silently treat suggestions in this document as confirmed mechanics. When implementing, use the latest confirmed rules, identify any required assumptions, and seek the user's input before making substantial design changes. Keep this document updated as decisions are finalized.
