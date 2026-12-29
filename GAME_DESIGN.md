# RoR — Game Design Specification

## 1. Overview

RoR is a roguelike-inspired challenge application that combines multiple existing video games into a single randomized run. Players select a pool of games, receive randomly generated games and objectives, play the games externally, and report their results in the application. The application manages progression, scoring, rewards, inventory, shops, relics and personal records.

The goal is to create a roguelike of roguelikes: performance in earlier games provides resources and passive effects that influence later games. Players should make meaningful decisions about optional objectives, assistance, curses and score maximization without unnecessarily restricting normal gameplay.

### Confirmed scope
- Runs contain exactly 3, 4 or 5 games.
- No classes. Builds emerge from relics and consumables obtained during a run.
- No traditional lives or forced run termination for failing a game.
- Retry tokens are shared across the run.
- Personal leaderboards, not online competitive leaderboards, are the initial goal.
- Games are played outside the app; automatic game integration is not required.

## 2. Run setup and progression

1. Select an eligible game pool.
2. Select a run length (3, 4 or 5 games) and ascension level (0–5).
3. Choose one of three randomly offered starting relics.
4. Generate the selected games and their game-specific primary and secondary objectives.
5. Enter the current stage, inspect objectives and any blessings/curses, and optionally use consumables.
6. Play the game externally and record objective results.
7. Optionally spend a retry token to replay the game.
8. Finalize the stage and calculate its score.
9. After each non-final stage, open the mandatory reward chest, then visit a shop.
10. Proceed to the next stage, or calculate final score and save the run to the personal leaderboard.

Select at least one game. When the selection is smaller than the run length, games can repeat after each selected game has appeared or been rerolled out of. Each stage rolls its own objectives. The game, objectives, blessings, and curses appear together after four seconds on the stage screen. Select Reveal game to show them immediately. Each stage starts with one primary and two secondary objectives before item effects. An objective added by Bounty Contract appears immediately.

Search filters the sorted catalog as you type, ignoring case, spaces, and punctuation. Hidden games keep their selection state and count toward the selected total. Starting a run clears the search.

The Select all checkbox selects every game when checked and clears the selection when unchecked. It shows a mixed state when only some games are selected.

The sort dropdown lists Alphabetical, Most played, and Highest winrate. The adjacent arrow reverses the current order. A fresh setup starts in Alphabetical order with no games selected. A saved Default sort falls back to Alphabetical A–Z without changing selected games. The sort and direction are saved with the setup when a run begins.

Game Settings lists the game catalog and lets players enable or disable starting choices. The selection heading and reset button use each game’s own term for decks, characters, classes, survivors, Kings, or Gungeoneers. Keep at least one choice enabled per game. Settings persist in the browser and apply when starting a run. Disabled choices are excluded from primary objective rolls, replacements, and blessings that let players choose a starting variant.

Games with configurable primary requirements use separate Easy, Normal, and Hard controls. Players can disable individual primary tiers, but at least one must remain enabled. New runs exclude disabled tiers from all primary rolls and replacements. Secondary objectives are unaffected. The assigned requirements stay in tier order and may be equal. Changing the in-game requirement preserves the assigned scoring tier.

Geometry Dash’s **Total Attempts** and Lethal Company’s **Scrap Sales Requirement ($)** use number fields. When a field loses focus, the game adjusts whole numbers to the nearest allowed value so that Easy ≤ Normal ≤ Hard. Geometry Dash requires at least 3, 4, and 5 attempts respectively. Lethal Company requires at least $1 before modifiers. Empty or fractional entries restore the previous value.

Stripped mode is optional at game selection and supports all Ascensions. At levels 0 and 1, primary and secondary objective tiers roll at 33% Easy, 34% Normal, and 33% Hard. From level 2 onward, use the standard Ascension weights. Stripped mode skips the starting relic, items, gold, and the chest and shop between stages. Finalizing a non-final stage independently rolls blessing and curse chances using the selected Ascension for the next stage, then goes straight to the next game reveal. Normal retry tokens and objective scoring still apply. Run overview and Run History identify Stripped mode and omit the economy details.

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

The [Clash Royale catalog](game-design/CLASHROYALE.md) scores three Classic 1v1 battles at 50 points per win up to 150. Extra battles count toward wins and secondary objectives. Zero wins completes the primary and counts as a loss in game stats. Normal secondary rolls have a 10% stretch chance and no timed objectives.

The [Valorant catalog](game-design/VALORANT.md) defines one Normal primary scored by Deathmatch placement. The four placement bands, from 1st–3rd through 10th–12th, award 150, 100, 50, and 0 base points. Finishing the stage without selecting a placement records 10th–12th. For win rate, 1st–9th counts as a win and 10th–12th counts as a loss. Every placement completes the primary, so completed secondary objectives earn full points and no primary failure penalties apply. The extra attempt blessing applies to the external Deathmatch challenge.

The [League of Legends catalog](game-design/LEAGUEOFLEGENDS.md) defines one Normal ARAM Mayhem primary. Win awards 125 base points and Loss awards 25. Both results complete the primary for secondary scoring and relic effects. Finishing without selecting a match result records Loss.

The [Balatro catalog](game-design/BALATRO.md), [Slay the Spire catalog](game-design/SLAYTHESPIRE.md), [Slay the Spire 2 catalog](game-design/SLAYTHESPIRE2.md), [Tiny Rogues catalog](game-design/TINYROGUES.md), [Guildrun catalog](game-design/GUILDRUN.md), [Risk of Rain 2 catalog](game-design/RISKOFRAIN2.md), [9Kings catalog](game-design/9KINGS.md), [Luck be a Landlord catalog](game-design/LUCKBEALANDLORD.md), [CloverPit catalog](game-design/CLOVERPIT.md), and [Muck catalog](game-design/MUCK.md) list those games' implemented objectives and modifiers. Balatro, Guildrun, Luck be a Landlord, CloverPit, and Muck have a 10% stretch chance and a 0% timed chance within Normal difficulty.

Objective definitions should support IDs, descriptions, game ID, category, difficulty, milestone thresholds or time limits where applicable, and compatibility/prerequisite information. Avoid generating impossible combinations, objectives requiring unavailable DLC, or goals that cannot be completed within the selected stage.

The [Dungeons & Degenerate Gamblers catalog](game-design/DUNGEONSANDDEGENERATEGAMBLERS.md) uses the standard objective weights and rolls among enabled starting decks. Its default primary requirements are Play it Safe, Triple Down!, and ALL IN! for Easy, Normal, and Hard. The stage shows the deck and difficulty sprites for the displayed requirement. Its Normal secondary pool includes two stretch objectives with a combined 10% chance and no timed objectives. Super Auto Pets is temporarily unavailable in new runs. Existing saves can still include it.

The [Minecraft catalog](game-design/MINECRAFT.md), [Stardew Valley catalog](game-design/STARDEWVALLEY.md), and [Terraria catalog](game-design/TERRARIA.md) define their respective game rules, objectives, and modifiers. These games roll primary difficulty using the standard odds, then pick uniformly from the eligible objectives in that tier. Primary and secondary objective icons use the catalog IDs as filenames in the game's `objectives` folder. Stardew Valley and Terraria have a 10% stretch chance and a 0% timed chance within Normal difficulty.

## 4. Blessings and curses

Blessings and curses are **game-specific gameplay modifiers**, not global passive effects. They affect the game to which they are assigned, rather than every remaining game. Each game needs its own blessing and curse pool, based on its mechanics.

In Risk of Rain 2, the Artifact of Command blessing excludes the 3D Printer and item-scrapping objectives. The compatibility rule applies to both modifier draws and objective replacements.

Each curse adds 50 base points to the primary objective’s score when the primary objective is completed. Consumables and relics can modify curse rewards and the probability of obtaining blessings or curses. The Stage Overview lists each contribution under the primary objective as “Curse +50 pts,” using the actual amount. The full effect appears on the curse card.

Check adjustments against the primary requirement after applying the modifiers that will remain active. An adjustment must change the requirement to enter the regular roll pool. A default adjustment at its bound is eligible as a fallback. Primary objective replacements must keep active adjustments applicable, including defaults that leave the requirement at a bound.

## 5. Retry tokens

- A set number of retry tokens is shared across the entire run.
- Each game has an initial attempt that does not cost a token.
- Start with one retry token for a three-game run and two for a four- or five-game run.
- A retry costs one token. The Retry button appears once every objective has a marked result, including failures. It is disabled when no tokens remain. Perfect attempts can also be retried.
- Spending the token discards the previous result. Only the latest attempt counts, even if it scores lower. Never combine objectives across attempts. Keep the same objectives and start with all results unmarked.
- Finalized stages cannot be revisited.
- If any objective is unmarked, the first click on End stage or Finish run shows a warning where the Retry button normally appears. Click again to confirm. Changing a mark clears the confirmation. Ending a stage keeps marked results. Unmarked objectives count as failures except for the Valorant, League of Legends, and Clash Royale primaries, which record their lowest result and count as completed.
- Running out of retry tokens does not end the run.
- Unused retry tokens award 10 points each at the end of the run, before any applicable bonuses.
- Each Retry Ticket grants one retry token that counts toward the unused-token bonus.

Suggested implementation rules, pending confirmation: preserve modifiers during retries, award stage rewards only once when finalized, and spend purchased non-scoring tokens first.

## 6. Reward chests

Every finalized stage except the final one grants a mandatory chest, even if the primary failed. Open it exactly once before shopping or advancing. The final stage goes directly to results. The Open chest button stays in place on hover so its entire face remains clickable.

| Reward | Probability / amount |
|---|---|
| Gold | Guaranteed 75–100 gold |
| Random relic | Guaranteed |
| Random consumable | 30% |
| Blessing | 20% |
| Curse | 20% |

> Chests should drop 75-100 gold now

When a chest awards an item and the Items bar is full, the right side of the item’s reward row displays “Inventory full! Discard an item to make space.” Take item stays disabled until there is room. Taking the item keeps the rewards screen open. Visit shop or Next stage keeps its usual label and leaves an unclaimed item behind.

Blessing and curse rolls are independent. At base rates, a chest gives both 4% of the time, only a blessing 16%, only a curse 16%, and neither 64%. The prototype applies them to the next stage and preserves them on retry, pending confirmation of timing.

## 7. Consumables

Consumables are single-use items. Base inventory capacity depends on Ascension. Utility Belt adds two slots.

| Item | Price | Effect |
|---|---:|---|
| Primary scroll | 25 gold | Reroll primary objective |
| Secondary scroll | 25 gold | Reroll one secondary objective |
| Unstable scroll | 25 gold | Reroll a blessing or curse |
| Broken Compass | 50 gold | Reroll the current game and all of its objectives. |
| Wildcard | 50 gold | Reroll an objective into a choice of up to three replacements of any difficulty |
| Transmutation Stone | 50 gold | Lower the difficulty of an objective without lowering score rewards |
| Holy Water | 75 gold | Remove a curse |
| Holy Chalice | 100 gold | Convert a curse into a random blessing |
| Lucky Clover | 50 gold | Generate a random blessing. |
| Devil’s Contract | 25 gold | Generate a random curse, it gives 2x score |
| Bounty Contract | 50 gold | Generate an additional secondary objective, it gives 2x score |
| Dice | 75 gold | Increase score reward of a secondary objective by 50% |
| Golden Dice | 100 gold | Add a +100% score bonus to a secondary objective |
| Retry ticket | 100 gold | Gain 1 Retry Token. |
| Mystery box | 50 gold | Receive a random consumable |

### Confirmed item rules
- Use consumables at any point during an active stage, even after recording results. Consume the item immediately on successful use. Reporting is on the honor system.
- Rerolls exclude the current objective and duplicates. Wildcard uses normal replacement points. Transmutation Stone replaces the chosen objective with a random compatible objective of the same category and one difficulty tier lower, preserving the original score reward. The Stone is usable only when a compatible lower-tier objective exists. It clears the replaced objective’s mark and keeps any existing score boost.
- Objective draws during a stage prioritize eligible objectives that have not appeared in that stage. Repeats are allowed once the eligible unseen pool is exhausted, and active objectives are always excluded from replacements. History persists across retries and game swaps within the stage.
- Once the objective is marked complete and eligible to score, the Stage Overview shows the replacement's base value and any points preserved by Transmutation Stone separately. Rerolling the objective clears temporary objective bonuses, including preserved Stone points and Dice, Golden Dice, or Bounty Contract boosts. Relics still apply according to their own rules. Warn about affected bonuses before the player commits to a replacement that removes them.
- Broken Compass rerolls the current game’s objectives and active modifiers when it is the only selected game.

### Prototype behavior
Changed objectives require fresh marks. With multiple selected games, Compass chooses another selected game and prioritizes games that have yet to appear in the run. Games rerolled out of count as having appeared. Compass regenerates objectives, replaces active modifiers with matching types, and adjusts later assignments after a game change so unseen games come before repeats. It clears all marks. Retries keep changes and spent items stay spent.

The Phase 5B prototype keeps active modifiers distinct. Rerolls preserve modifier type and reset Devil’s Contract curses to the standard reward. Game swaps preserve modifier type and point value. Removing or converting a curse forfeits its points. Warn about the lost Devil’s Contract bonus before rerolling or converting its curse. Lucky Clover immediately generates a random eligible blessing for the current stage, including the final stage. If a modifier changes the primary objective’s displayed requirement, clear its mark.

Dice and Golden Dice preserve marks and can stack with each other and with Bounty Contract on a secondary objective. Percentage increases add together. Two Dice give +100%, and two Dice with Bounty Contract give +200% in total. Show repeated modifiers with their count and combined change, such as Dice (x2) +100%. A bounty draws an unused secondary and needs its own result. Transmutation keeps boosts. Rerolling an objective removes its boosts, and Broken Compass resets extra objectives and boosts. Tokens from Retry Tickets are spent first. Mystery Box replaces itself in the same slot with a random non-box consumable, even at capacity.

### Proposed item interaction rules (not finalized)
- Unstable Scroll preserves modifier type (blessing to blessing, curse to curse).
- Broken Compass also regenerates the primary objective, because objectives must belong to the replacement game. Preserve active curses without restoring removed ones.
- Holy Water and Holy Chalice remove the corresponding curse's potential score reward.
- Devil’s Contract and Bounty Contract multiply only their generated curse or objective reward, not the entire stage score.
- Mystery Box cannot generate itself.

## 8. Relics

Relics grant passive effects while held during the run. Choose one of three at the start or obtain them from reward chests and shops. Shop relics cost 150 gold each. Hover over a relic slot or focus it with the keyboard to reveal the Discard control. Utility Belt can be discarded once the remaining items fit in the base inventory. Discarding a relic ends its ongoing effects. Gold and retry tokens already granted stay with the player.

| Relic | Effect |
|---|---|
| Loyalty Card | Gain a 20% discount in shops. |
| Utility Belt | +2 item slots. |
| Money Tree | +50 gold right now, +50 gold after each stage. |
| 1-Up Mushroom | +1 retry token, unused token score increased by 100%. |
| Angel’s Feather | +15% blessing probability. |
| Blessed Pendant | -15% curse probability. |
| Monkey’s Paw | +20% curse and blessing probability. |
| Blood Money | +100 gold whenever you reveal a curse. |
| Necronomicon | Curses give +10 score. |
| Remote Control | Gain one free objective reroll each stage. |
| Flawless Diamond | Clearing all objectives in a stage gives 15% more score. |
| Checkered Flag | The final stage gives 10% more score. |
| Black Belt | Hard objectives give +10 score. |
| Textbook | Normal objectives give +5 score. |
| Training Wheels | Easy objectives are more common. |
| Yoga Mat | Stretch objectives are more common and give +5 score. |
| Snowball | Every consecutive objective completed gives 3% more score, resets on failed objective. |
| Eraser | Rerolled objectives and curses give +10 score. |
| Band-Aid | Each failed objective gives +5 score. |
| Pillow | Failing a primary or secondary objective guarantees at least one Easy objective in the next stage's starting lineup. |
| Spare Parts | Secondary objectives give full score even if the primary objective fails. |
| Catalogue | The first reroll in each shop is free. |

These 22 relics form the complete pool for starter choices, reward chests, and shops. Yoga Mat is eligible when more than half of the selected games support stretch objectives.

Angel’s Feather, Blessed Pendant, Monkey’s Paw, and Blood Money can appear as starting relics or in earlier chests and shops. They are excluded from the last chest and the shop that follows it.

Blood Money pays 100 gold when a new curse is first revealed. Chest curses pay when the stage is revealed, manually or automatically. Devil’s Contract pays immediately on a revealed stage, or when you reveal the stage if it was hidden. Curse rerolls and retries grant no extra payout. Eraser adds its 10 points once per rerolled objective or curse, even after multiple rerolls.

Band-Aid gives 5 points per failure after the secondary score penalty and before stage score bonuses. Pillow remembers a failure across retries. Multiple failures still guarantee one Easy objective.

Remote Control grants one free objective reroll per stage, shared across attempts. Show it before the consumables using the same card and action panel. It occupies no item slot and appears even when the inventory is empty. After use, mark the card Used and show Used this stage in its panel.

Reroll choice buttons share the width of the longest choice in their group, capped by the available space. Objective targets keep their original capitalization and display the objective text without a “Reroll” prefix.

## 9. Shops and economy

A shop follows the reward chest after every non-final stage. Run setup shows two shops for three games, three for four games, and four for five games. Each shop offers three consumables and two relics. A queued blessing appears in a green box to the right of the Shop heading. A queued curse appears in a separate red box there. Each box appears only when its modifier is queued. Relics cost 150 gold each before discounts. Consumable prices are listed above.

| Run length | Shop timing (after stage) |
|---|---|
| 3 games | 1 and 2 |
| 4 games | 1, 2, and 3 |
| 5 games | 1, 2, 3, and 4 |

Each run starts with 50 gold. Gold is spent on shop items and resets between runs. Chests and certain relics provide gold. Consider playtesting whether 150 gold relics are affordable early enough to be useful, particularly in three-game runs. Do not add objective gold rewards without a design decision.

Suggested shop rules: no duplicate offers within a shop, exclude owned relics, handle full inventory explicitly, and prevent repeated purchases of the same stock slot. Gold may not become negative.

Rerolling replaces all shop offers under the usual stock eligibility rules. Before discounts, the first paid reroll costs 10 gold, and each subsequent paid reroll in that shop costs 10 more. Catalogue's free reroll leaves the first paid reroll at 10 gold. The price resets at the next shop. Loyalty Card discounts item purchases and shop rerolls by 20%.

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

Apply the selected level's final multiplier once. At Ascension 1 and above, the base blessing chance from chests drops from 20% to 10% before relic and consumable effects.

Each primary and secondary objective rolls difficulty separately using the objectives eligible for that draw. When all three difficulties are available, the chances are as follows.

| Objective difficulty | Ascensions 0–1 | Ascensions 2–3 | Ascensions 4–5 | Stripped mode (levels 0-1) |
| --- | ---: | ---: | ---: | ---: |
| Easy | 30% | 15% | 15% | 33% |
| Normal | 50% | 65% | 45% | 34% |
| Hard | 20% | 20% | 40% | 33% |

If a difficulty has no eligible objectives, divide each remaining tier's weight by the sum of the remaining weights. For example, if only Normal and Hard are eligible at Ascension 4, Hard has a 47.1% chance (40 ÷ 85).

The final stage uses the same difficulty rolls as earlier stages, including when Broken Compass regenerates it.

Training Wheels moves 10 percentage points from Normal to Easy at every Ascension.

Timed objectives have a 5% base chance within Normal secondary rolls in Slay the Spire, Slay the Spire 2, Tiny Rogues, Risk of Rain 2, 9Kings, Minecraft, and Enter the Gungeon. No relic increases that chance. In these games, Yoga Mat changes the standard, stretch, and timed split from 85/10/5 to 75/20/5.

Scrolls, Remote Control, Bounty Contract, and Wildcard roll difficulty before choosing an eligible objective. Wildcard rolls up to three distinct replacements in the selected objective’s category. Transmutation Stone draws uniformly from eligible objectives one tier below the selected objective.

At Ascension 5, each failed primary or secondary objective in the finalized attempt adds 25 percentage points to that stage's reward chest curse chance. The bonus applies only to that chest, stacks with relic effects, and caps the total chance at 100%. For example, two failures raise the base 20% chance to 70% before relic effects. The final stage has no reward chest.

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
- Unused retry tokens: 10 points each at run end.
- Consumables and relics modify scores as specified in their tables.
- Ascension applies its multiplier to the final score.
- A failed primary reduces secondary objective scores by 50% at Ascensions 0–2 and 75% at Ascensions 3–5 after other objective bonuses. Band-Aid adds 5 points per failure afterward. Spare Parts gives secondary objectives full score at every Ascension. Failure does not terminate the run.

### Proposed calculation order (needs confirmation)
1. Determine the completed objectives and applicable curse rewards in the latest attempt.
2. Apply flat bonuses to each eligible objective/curse (Black Belt, Textbook, Necronomicon).
3. Apply percentage bonuses after flat bonuses. Devil’s Contract multiplies the curse reward after its flat curse bonuses. Add the resulting curse points to the primary before applying its percentage bonuses. Add applicable objective percentages from Dice, Golden Dice, Bounty Contract, and Snowball, then apply the combined percentage to the objective.
4. Apply the secondary score penalty if the primary failed and Spare Parts is absent. Add Band-Aid points, then sum the objective scores.
5. Apply eligible stage modifiers (Flawless Diamond, Checkered Flag).
6. Sum finalized stage scores and add the unused retry token bonus.
7. Apply the selected ascension multiplier once, then round the final score to the nearest whole point.

Round fractional objective scores and each stage bonus up to two decimal places before summing them. Round each stage total to the nearest whole point after stage bonuses. Use these whole points for the running score and final score calculation.

Display a score breakdown that identifies flat bonuses, grouped percentage bonuses, and stage multipliers. For example, a 50-point secondary with Textbook, two Dice, and Bounty Contract earns `(50 + 5) × (1 + 0.50 + 0.50 + 1.00) = 165 points`. The Stage Overview shows `Textbook +5 pts`, `Dice (x2) +100%`, and `Bounty Contract +100%`.

## 12. Personal leaderboards and saving

Record completed runs locally, including score, run length, run type, ascension, games, objective results, relics, item use, and retries. Best scores filters by Run length, Run type, and Ascension, in that order, and highlights the top matching run in yellow. All runs can be filtered by Run type. Run type offers All, Stripped, and Standard. All filters default to All each time Run History opens, and older records without a run type count as Standard. Settings offers a confirmed action to delete completed history while preserving the active run.

Per-game stats are derived from completed local run history. Each recorded stage counts as one play for its final game. Repeated stages count separately, and retries within a stage add no extra plays. The final primary objective determines the win or loss. For primaries with ranked outcomes, the worst result counts as a loss, including Loss in League of Legends and 10th–12th in Valorant. Win rate is wins divided by wins plus losses. Games without a decided result appear after games with a win rate in the normal Highest winrate order. These stats drive sorting. The visible Stats tabs are Overview, Games, and Objectives. Overview labels its game filter Runs Featuring. Games ignores that selection, and Objectives labels its filter Game. Overview includes score history for up to 20 matching runs.

The run recap uses colored objective result marks and item and relic icons with descriptions on hover or focus. Each stage lists items and relics discarded during that stage or in the chest and shop before it. It shows unused retry tokens, remaining gold, and the final score equation. Collapsed sections between stages show collected chest rewards, shop purchases at their paid prices, and the number of shop rerolls. Blessing and curse icons appear alongside chest loot, and the modifier name appears in the stage where it applies.

Stats Overview reports Objective Completion Rate and the highest Ascension completed. A perfect stage clears every objective in that stage. A perfect run clears every objective in every stage. Both metrics have tooltips that appear on hover and keyboard focus. Selecting a game limits run metrics to runs featuring that game and stage metrics to stages played in that game.

The Games view uses square `card` artwork from each game's asset folder, with the existing icon or game initial as a fallback. The Objectives view shows completion rates by difficulty and by objective type. Timed and stretch objectives count toward Normal difficulty and are grouped with other secondary objectives for the type breakdown. The Items view is hidden. Keep its implementation and data collection available for later use.

Classifying victories based on primary objective completion remains a proposal.

Save active runs automatically so players may close the application between games. Preserve randomized results on reload rather than generating new rewards. Preserve recorded results and scores across updates. Follow the [save compatibility guidelines](AGENTS.md#save-compatibility) for ongoing runs and older backups. Seeded replay remains a future feature.

Settings exports completed history as one versioned JSON file. Stats are derived from these records. Import validates the file locally and previews the run count before replacing history. Reject malformed, unsupported, empty or oversized backups (over 10 MiB). Preserve existing records on cancellation, validation failure, storage failure or detected changes in another tab. Import and deletion preserve active progress and preferences.

Reloading resumes the saved run with its assigned objectives, modifiers, items, and shop stock. Completed records use the score breakdown captured when the run ended.

## 13. Interface and visual direction

The app should look like a roguelike interface while behaving as a standard application. No game engine is required.

| Screen | Purpose |
|---|---|
| Main menu | Start or continue a run, view leaderboard and settings. |
| Game selection | Choose games from a scrollable card grid. The heading, run summary, sort controls, and selection count with its explanation sit above the grid. The sticky footer places Game Settings on the left and Start Run on the right. Only the card grid scrolls. |
| Run Configuration | Open from game selection to choose 3, 4, or 5 stages, Ascension 0–5, and Stripped mode. The Ascension box expands to show every modifier through the selected level. The summary updates immediately. |
| Starting relic selection | Choose one of three relic cards with sprites and descriptions. |
| Active stage | Game-specific background, primary and secondary objective cards, blessings/curses, score, gold, retries, consumable inventory and relics. |
| Attempt results | Record objective completion, stretch milestones and timed results; retry or finalize. |
| Reward chest | Reveal gold, relic and any other rewards with visual feedback. |
| Shop | Display three consumables and two relics, prices, descriptions and purchase interactions. |
| Final results | Score calculation with a highlighted final total, a collapsed Run overview, a Main menu button, and view-only relic and item bars. A first or strictly higher score for that game count earns the personal record indicator. |
| Leaderboard | Personal best scores and run history, filtered by run length and other relevant settings. |
| Settings | Display has compact Reduce Motion and Dim Scenery controls. Run Data & Stats offers Export Data, Import Data, and Delete All Data. Confirm replacement or deletion. |

The main menu links to Run History, Stats, and Settings. Other screens share a header with Run History, Stats, Settings, and Menu. Back returns to the previous screen when these views are opened during play.

Place How to Play directly below New Run on the main menu only. The four pages are Welcome, Objectives, Mechanics, and Ready to Play. Opening the guide or choosing Randomize Example draws three games. The example text and practice objectives follow that lineup. Practice uses normal scoring in an isolated run and shows points per marked objective. Mechanics shows six descriptions upfront. The final page has five steps, four expandable questions and a button to choose games or continue an existing run. Close with × or Escape.

Place Upcoming Games between Choose your games and Run Configuration. Hover or keyboard focus reveals the planned games. Clicking does not pin the list. Run summary tooltips start directly below the bar and stay within its horizontal edges. Ascension lists all levels and highlights active effects. Mode describes the selected mode.

The bottom-right Discord link sits to the right of Send Feedback and opens the community invite in a new tab.

Use 80% opacity for purple panel and card backgrounds throughout the run, including starting relics, chests, rewards, and shops. Use fully opaque backgrounds for tooltips and action popovers.

Main menu and header navigation buttons use Consolas. The game selection heading uses Georgia. Run Configuration and the summary use Consolas. The four summary sections are evenly spaced. Each label is centered above its value, and its icon is vertically centered to the left. The score multiplier value uses a dedicated icon for each Ascension, and the Mode icon follows Standard or Stripped. Transparent padding is trimmed so the summary icons share a visible height.

On Reveal Game, the question mark and label fade out over 200 ms and the box stays visible as the game card fades in. Its border transitions from yellow to the game’s accent over 650 ms. The title, rules button, objectives, and modifiers fade in over 300 ms as the objective covers fade away. The background fills the viewport with a centered crop and fades in over 650 ms after decoding. Stage artwork displays at 24% opacity. The game’s accent tint peaks at 12% near the upper right, and the dark overlay increases from 20% opacity at the top to 80% at the bottom. The chest screen and revealed rewards use a 300 ms fade. These animations respect the app and system reduced-motion settings.

The centered run overview groups Ascension, score, retry tokens, and gold in equal-width cells with subtle dividers. Hover over or focus Ascension to see a left-aligned bulleted list with a yellow score multiplier and cumulative modifier descriptions from Run Configuration. Items and Relics sit beneath the overview. The title shrinks to keep the Game Rules button on the same line. Hovering over or focusing the button displays the Game Rules text from the catalog. Edits to the Game Rules line change only this tooltip. Gameplay changes require an explicit request. At viewport widths of 650px or less, stage progress moves below the heading. On starting relic, chest, rewards, and shop screens, stage progress is centered below the inventory divider. Completed stage markers and their outgoing connectors are green.

Objective cards name applied consumables, such as Dice and Transmutation Stone. Stage Overview shows the corresponding point breakdown. The Retry button shows the retry token icon alongside its label. Abandon Run sits to the left of the header menu buttons and asks “Are you sure?” before discarding a run.

On standard stages, display occupied and total slots as `Items 2/3` when carrying consumables. Give each copy its own card with a centered icon and name.

Hover, keyboard focus, or a tap opens a panel anchored to the card. Center the description and action buttons. Match the inventory discard panels and extend 12 px past each edge of the card where space permits. If the panel would scroll, widen it until the content fits or it reaches the viewport margins. Keep the panel open as the pointer enters it and as Wildcard switches from targets to replacement choices. Close on successful use, Escape, outside click, or leaving the card and panel when keyboard focus is elsewhere. Show warnings about lost bonuses and extra objectives above the affected actions in the panel. Item use requires no browser confirmation.

Keep a small margin above the RoR bar and below the page content. Use compact spacing between the inventory divider and stage label, between the title and cards, and around objectives, modifiers, and shop offers. Chest and reward screens keep more space around the inventory and progress indicator. On the final score screen, group Run Overview, the score breakdown, placement, and Main Menu button closely. Let score rows grow individually when their text wraps.

The shop uses separate Items and Relics headings. Queued blessings and curses on the rewards screen read “Revealed in the next stage.” The recap groups chest rewards and shop activity under “After Stage X · Rewards & Purchases.”

The results screen uses the heading `Final Score: X`. A single row of compact vertical game cards fades in with the heading, with arrows showing the order played. Run Overview shows completed objectives out of the total, such as “13/15 objectives completed.” Run Score Breakdown shows the individual stage scores and the rounding note beneath Final score. The results footer shows the run’s rank and total number of completed runs at that length, including the just-completed run. Earlier runs take precedence on tied scores. First place adds “New personal record!” before the placement message.

The default keyboard focus outline is 1px wide with a 1px offset. Clicking a game card, including with Shift held, suppresses its outline until keyboard navigation resumes.

Inventory item and relic descriptions and outlines clear when the pointer leaves, including after a click. Keyboard focus still reveals the description and highlights the sprite. Item and relic sprites use a common display size based on visible artwork. Eraser, Loyalty Card, Utility Belt, and Yoga Mat are enlarged and recentered. Flawless Diamond, Snowball, and Training Wheels are recentered.

Images have native dragging disabled. Hovering over a completed stage circle in the HUD shows the game played in that stage.

## 14. Technical direction

Current project: RoR, initialized using Svelte 5 + TypeScript + Vite. Use custom CSS, Svelte reactive state and localStorage initially. Runs and saves operate locally. Anonymous feedback uses a separate [Cloudflare Worker](feedback-worker/README.md) that forwards the message and optional game to Discord. Feedback failures must never block gameplay. Keep scoring, generation and item effects in framework-independent TypeScript modules.

Suggested source organization (create incrementally):

```text
src/
  components/      # GameCard, ObjectiveCard, ItemSlot, RelicIcon, RunHUD
  pages/           # Menu, setup, stage, rewards, shop, results, leaderboard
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
    backgrounds/
    consumables/
    relics/
    sounds/
```

Use a central run state and explicit phases to prevent opening chests twice, scoring a stage twice or buying an item twice. Model attempts separately from finalized stage results. Track tokens from Retry Tickets separately for spending order. Use event-based relic effects or equivalent centralized handlers (acquisition, stage start/end, chest roll, curse acquisition, shop pricing, score calculation, run end). Ensure actions and their random outcomes persist consistently. Test scoring, item combinations, inventory limits, retries and reward idempotency.

## 15. Implementation roadmap

1. Define TypeScript types and a small sample content pool for three games.
2. Create the main menu, reusable cards and basic run setup.
3. Implement a complete three-game run with objective tracking, retries, scoring and results.
4. Add chests, gold, shops and consumable effects.
5. Add starting relic selection, relic acquisition and passive effects.
6. Add all ascensions and supported run lengths.
7. Add autosaving, run history and personal leaderboard.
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
