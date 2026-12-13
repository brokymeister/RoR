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

The selectable game pool includes Balatro, Slay the Spire 2, Tiny Rogues, Guildrun, Risk of Rain 2, and 9Kings. Minecraft, Stardew Valley, CloverPit, Luck be a Landlord, Dungeons & Degenerate Gamblers (D&DG), Bingle Bingle, Muck, Super Auto Pets, Terraria, and Slay the Spire are selectable with shared placeholder objectives and modifiers.

Selecting exactly one game fills all stages with that game and rolls objectives separately for each stage. If more than one game is selected, the pool must contain at least as many distinct games as the run length, and games cannot repeat. Use Reveal game upon entering each stage to show the game, objectives, blessings, and curses together. Each stage starts with one primary and two secondary objectives before item effects. An objective added by Bounty Contract appears immediately.

## 3. Games and objectives

Game branding is loaded from `public/assets/games/<game-folder>/`. Name the game card images `logo` and `icon`, and the revealed stage image `background`, with a supported image extension such as `.webp`, `.png`, or `.jpeg`.
For multiple stage backgrounds, use numbered names such as `background1.jpg` and `background2.webp`. Each game cycles through its numbered backgrounds in ascending order as it appears in a run.
Use the game ID as the folder name. Slay the Spire 2 uses `slaythespire2` for its `sts2` ID. Browser URLs start with `/assets/games/<game-folder>/`.

Put objective, blessing, and curse icons in the game’s `objectives` folder. The filename before the extension must match the icon ID. Use an image format the browser can display.

Reserve b1 and c1 for each game’s default blessing and curse. If no distinct eligible modifier remains, the roll can repeat the eligible default. Rerolling a modifier still requires a different result. Define the defaults so they remain applicable when the other choices run out.

Each supported game has its own pools of primary objectives, secondary objectives, blessings and curses. Content should be data-driven, allowing games to be added without creating new UI pages or rewriting the application logic.

### Primary objectives
The main goal of a stage, such as winning a run or defeating a boss. Difficulty tiers: Easy, Normal, Hard.

### Secondary objectives
Optional objectives that award additional score only when the primary objective succeeds in the same attempt. Prefer tasks that encourage players to go out of their way to do something interesting rather than arbitrary restrictions.

| Type | Description |
|---|---|
| Normal | Randomly assigned task; complete it for bonus points. |
| Stretch | Multiple milestones with progressively higher score rewards. |
| Timed | Complete a goal within a specified time limit. |

The [Balatro catalog](game-design/BALATRO.md), [Slay the Spire 2 catalog](game-design/SLAYTHESPIRE2.md), and [Tiny Rogues catalog](game-design/TINYROGUES.md) list the implemented objectives and modifiers. Other games use sample content.

Objective definitions should support IDs, descriptions, game ID, category, difficulty, milestone thresholds or time limits where applicable, and compatibility/prerequisite information. Avoid generating impossible combinations, objectives requiring unavailable DLC, or goals that cannot be completed within the selected stage.

## 4. Blessings and curses

Blessings and curses are **game-specific gameplay modifiers**, not global passive effects. They affect the game to which they are assigned, rather than every remaining game. Each game needs its own blessing and curse pool, based on its mechanics.

For example, a Risk of Rain 2 blessing might enable Artifact of Command, while a curse might enable Artifact of Fragility. These are illustrative content ideas and must be checked for compatibility with objectives and game availability.

Curses award 50 points each if the primary objective is completed. Consumables and relics can modify curse rewards and the probability of obtaining blessings or curses.

An adjustment can roll only if it changes the primary requirement after the modifiers that will remain active. A primary objective replacement must also keep its active requirement adjustments applicable.

## 5. Retry tokens

- A set number of retry tokens is shared across the entire run.
- Each game has an initial attempt that does not cost a token.
- Start with one retry token for a three-game run and two for a four- or five-game run.
- A retry costs one token and requires at least one failed objective in the latest attempt. A failed secondary qualifies even when the primary succeeded. A perfect attempt cannot be retried.
- Spending the token discards the previous result. Only the latest attempt counts, even if it scores lower. Never combine objectives across attempts. Keep the same objectives and start with all results unmarked.
- Finalized stages cannot be revisited.
- Running out of retry tokens does not end the run.
- Unused score-eligible tokens award 10 points each at the end of the run, before any applicable bonuses.
- Retry Tickets grant extra tokens that do not contribute to the unused-token score bonus.

Suggested implementation rules, pending confirmation: preserve modifiers during retries, award stage rewards only once when finalized, and spend purchased non-scoring tokens first.

## 6. Reward chests

Every finalized stage except the final one grants a mandatory chest, even if the primary failed. Open it exactly once before shopping or advancing. The final stage goes directly to results.

| Reward | Probability / amount |
|---|---|
| Gold | Guaranteed 50–100g |
| Random relic | Guaranteed |
| Random consumable | 30% |
| Blessing | 20% |
| Curse | 20% |

These are the latest chest rules, superseding the original 50/50 blessing-or-curse chest design.

Blessing and curse rolls are independent. At base rates, a chest gives both 4% of the time, only a blessing 16%, only a curse 16%, and neither 64%. The prototype applies them to the next stage and preserves them on retry, pending confirmation of timing.

## 7. Consumables

Consumables are single-use items. Default inventory capacity is three slots, with an extra slot from Backpack.

| Item | Price | Effect |
|---|---:|---|
| Primary Scroll | 75g | Reroll the primary objective. |
| Secondary Scroll | 50g | Reroll one secondary objective. |
| Unstable Scroll | 50g | Reroll a blessing or curse. |
| Broken Compass | 100g | Reroll a game; also reroll secondary objectives and curses/blessings. |
| Wildcard | 100g | Choose an objective, then pick from up to three randomly rolled replacements of the same difficulty. |
| Transmutation Stone | 125g | Lower an objective's difficulty without lowering its score reward. |
| Holy Water | 75g | Remove a curse. |
| Holy Chalice | 150g | Convert a curse into a random blessing. |
| Lucky Clover | 100g | Guarantee a blessing from the next chest. |
| Devil’s Contract | 50g | Generate a random curse that gives 2× its score reward. |
| Bounty Contract | 75g | Generate an additional secondary objective that gives 2× its score reward. |
| Dice | 75g | Increase the score reward of a secondary objective by 50%. |
| Golden Dice | 150g | Double the score reward of a secondary objective. |
| Retry Ticket | 150g | Grant an extra retry token that does not contribute to the unused-token score bonus. |
| Mystery Box | 75g | Receive a random consumable. |

### Confirmed item rules
- Use consumables at any point during an active stage, even after recording results. Consume the item immediately on successful use. Reporting is on the honor system.
- Rerolls exclude the current objective and duplicates. Wildcard uses normal replacement points. Transmutation Stone lowers difficulty one tier and preserves the original points.
- Broken Compass can swap in a placeholder game when no selected game remains unused.

### Prototype behavior
Changed objectives require fresh marks. Compass swaps with a reserve game (randomly chosen from unused selected games at setup, with Placeholder Arena as the fallback), regenerates objectives and replaces active modifiers with matching types. It clears all marks. Retries keep changes and spent items stay spent.

The Phase 5B prototype keeps active modifiers distinct. Rerolls and game swaps preserve modifier type and point value, including the doubled reward from Devil’s Contract. Removing or converting a curse forfeits its points. Modifier changes preserve objective marks. Lucky Clover cannot stack or be used after the last chest.

The Phase 5C prototype applies one boost per secondary objective. Dice and Golden Dice preserve marks and cannot stack with each other or Bounty Contract. A bounty draws an unused secondary and needs its own result. Transmutation keeps boosts. Replacing an objective removes its boost, and Broken Compass resets extra objectives and boosts. Retry Tickets are spent before scoring tokens. Mystery Box replaces itself in the same slot with a random non-box consumable, even at capacity.

### Proposed item interaction rules (not finalized)
- Unstable Scroll preserves modifier type (blessing to blessing, curse to curse).
- Broken Compass also regenerates the primary objective, because objectives must belong to the replacement game. Preserve active curses without restoring removed ones.
- Holy Water and Holy Chalice remove the corresponding curse's potential score reward.
- Lucky Clover guarantees the blessing roll without preventing the separate curse roll.
- Devil’s Contract and Bounty Contract multiply only their generated curse or objective reward, not the entire stage score.
- Dice and Golden Dice cannot stack on the same objective by default; interactions with Bounty Contract and other bonuses need confirmation.
- Mystery Box cannot generate itself.

## 8. Relics

Relics are permanent passive items for the duration of the current run. They are obtained by choosing one of three at the start, from reward chests, and from shops. Shop relics cost 200g each.

| Relic | Effect |
|---|---|
| Traveling Merchant’s Tote | Immediately receive one random consumable; 20% shop discount. |
| Golden Tooth | Immediately receive 50g; receive 50g after each stage. |
| Crown of Greed | Gain 0.5 score per unspent gold at the end of the run. |
| Phoenix Feather | Gain one retry token; unused-token score increased by 100%. |
| Angel’s Feather | +15% blessing probability. |
| Devil’s Horn | +15% curse probability. |
| Pristine Tiara | Perfectly clearing a stage grants 25% more stage score. |
| Silver Trophy | Secondary objectives grant +10 score. |
| Excalibur | Hard objectives grant +20 score. |
| Hunting Bow | Generate one additional secondary objective per game. |
| Backpack | +1 consumable slot. |
| Snowball | Every consecutive objective completed gives 5% more score; resets upon any objective failure. |
| King’s Scepter | The final game awards 25% more score. |
| Scholar’s Lens | Rerolled objectives and curses grant 10% more score. |
| Black Heart | Receive 50g whenever a curse is acquired. |
| Evil Tome | Curses grant +20 score. |

### Intended synergies
- Curse build: Devil’s Horn, Black Heart, Evil Tome, Devil’s Contract.
- Secondary objective build: Hunting Bow, Silver Trophy, Pristine Tiara, Bounty Contract, Dice and Golden Dice.
- Economy build: Traveling Merchant’s Tote, Golden Tooth, Crown of Greed.
- Completion/streak build: Snowball, Pristine Tiara and Phoenix Feather.

### Proposed relic rules (not finalized)
- No duplicate relics; unlimited relic inventory separate from consumables.
- Relics activate immediately upon acquisition, without retroactive changes to finalized scores.
- Angel’s Feather and Devil’s Horn add 15 percentage points, not a relative 15% increase.
- Phoenix Feather's gifted token is score-eligible, unlike purchased tokens.
- Backpack expands inventory capacity from three slots to four.
- Snowball uses a deterministic objective evaluation order; consider capping its bonus at 50%.
- Scholar’s Lens applies its bonus only once per objective/curse, regardless of repeated rerolls.
- Black Heart should not generate additional gold for repeatedly rerolling the same curse; define removal and reacquisition interactions to avoid farming.
- Evil Tome and other curse score bonuses apply only when the primary objective is completed with the curse active.
- Define how Silver Trophy and Excalibur interact with stretch milestones, and whether Transmutation retains hard-objective relic bonuses.

### Prototype behavior (pending confirmation)

- Relics are unique. Chest relics activate before resolving that chest’s modifier chances and inventory capacity. Angel’s Feather and Devil’s Horn each add 15 percentage points. A full inventory allows swapping or declining the Tote gift.
- Black Heart pays for new chest and contract curses, including new contracts after a removal. Rerolls and Compass swaps never pay gold. Scholar’s Lens counts scrolls and Compass replacements once per objective or curse. Wildcard is a choice and does not count as a reroll.
- Flat bonuses precede additive item, Lens and Snowball percentages on objectives. On curses, apply the Devil’s Contract multiplier before Scholar’s Lens, so a 50-point contract curse becomes 110 points after a reroll with the Lens. Further rerolls keep the same bonus. Transmutation retains Excalibur eligibility. Snowball starts at +5% on the first success, caps at +50%, follows display order and carries across finalized stages. Each failed mark resets the streak. Discarded attempts have no effect.
- All objectives must pass for Pristine Tiara. Its bonus adds to King’s Scepter on the last stage. Phoenix Feather grants a scoring token. Crown of Greed includes final Golden Tooth income. Round only the final total to the nearest integer.

## 9. Shops and economy

A shop follows the reward chest after every non-final stage. Run setup shows two shops for three games, three for four games, and four for five games. Each shop offers three consumables and two relics. Relics cost 200g each before discounts. Consumable prices are listed above.

| Run length | Shop timing (after stage) |
|---|---|
| 3 games | 1 and 2 |
| 4 games | 1, 2, and 3 |
| 5 games | 1, 2, 3, and 4 |

Each run starts with 50g. Gold is spent on shop items and resets between runs. Chests and certain relics provide gold. Consider playtesting whether 200g relics are affordable early enough to be useful, particularly in three-game runs. Do not add objective gold rewards without a design decision.

Suggested shop rules: no duplicate offers within a shop, exclude owned relics, handle full inventory explicitly, and prevent repeated purchases of the same stock slot. Gold may not become negative.

## 10. Ascensions

Players choose an ascension at the start of a run. Higher levels increase difficulty and the final score multiplier. The intended progression is cumulative: each higher level retains the earlier restrictions.

| Level | Final score multiplier | Additional modifier |
|---:|---:|---|
| 0 | 1× | No modifiers. |
| 1 | 1.1× | Blessings are less common. |
| 2 | 1.2× | Easy objectives are less common. |
| 3 | 1.3× | The final stage contains a guaranteed hard objective. |
| 4 | 1.5× | Harder objectives are more common. |
| 5 | 2× | Failed objectives increase the chance of a curse. |

Apply the selected level's final multiplier once. At Ascension 1 and above, the base blessing chance from chests drops from 20% to 10% before relic and consumable effects.

Each primary and secondary objective rolls difficulty separately using the objectives eligible for that draw. When all three difficulties are available, the chances are as follows.

| Objective difficulty | Ascensions 0–1 | Ascensions 2–3 | Ascensions 4–5 |
| --- | ---: | ---: | ---: |
| Easy | 30% | 15% | 15% |
| Normal | 50% | 65% | 45% |
| Hard | 20% | 20% | 40% |

If a difficulty has no eligible objectives, divide each remaining tier's weight by the sum of the remaining weights. For example, if only Normal and Hard are eligible at Ascension 4, Hard has a 47.1% chance (40 ÷ 85).

At Ascension 3 and above, if the final stage rolls no Hard objective, replace one primary or secondary objective with a compatible Hard objective. This guarantee also applies when Broken Compass regenerates the final stage. Individual objective items can change the resulting objectives afterward.

Random replacements and extra objectives use the same difficulty weights. They draw a tier first, then an eligible objective, excluding other variants of active tasks. Wildcard draws its shortlist from the selected objective's current difficulty.

At Ascension 5, each failed primary or secondary objective in the finalized attempt adds 25 percentage points to that stage's reward chest curse chance. The bonus applies only to that chest, stacks with Devil’s Horn, and caps the total chance at 100%. For example, two failures raise the base 20% chance to 70% before relic effects. The final stage has no reward chest.

## 11. Scoring

Score is the main measure of run performance. Gold is a separate spendable resource.

| Difficulty | Primary objective | Secondary objective |
|---|---:|---:|
| Easy | 50 | 25 |
| Normal | 100 | 50 |
| Hard | 150 | 75 |

- Stretch objectives award 20, 40, 60, or 80 base points for the highest completed milestone.
- Timed objectives use standard difficulty scoring. Players report completion against the time limit in the objective text.
- Curses: 50 points each if the primary objective is completed.
- Unused eligible retry tokens: 10 points each at run end.
- Consumables and relics modify scores as specified in their tables.
- Ascension applies its multiplier to the final score.
- A failed primary makes the stage worth zero points. Keep secondary completion records, but award no secondary points or bonuses. Failure does not terminate the run.

### Proposed calculation order (needs confirmation)
1. Determine the completed objectives and applicable curse rewards in the latest attempt.
2. Apply flat bonuses to each eligible objective/curse (Silver Trophy, Excalibur, Evil Tome).
3. Apply objective/curse multipliers (Dice, Golden Dice, contracts, Scholar’s Lens and Snowball where applicable).
4. Sum these values into the stage score.
5. Apply eligible stage modifiers (Pristine Tiara, King’s Scepter).
6. Sum finalized stage scores and add end-of-run bonuses (retry tokens, Crown of Greed).
7. Apply the selected ascension multiplier once, then round consistently.

Additive stacking within a multiplier category is a possible default, not a confirmed rule. Define the exact ordering, stacking, rounding and perfect-clear requirements before implementing final scoring. Display a score breakdown for transparency.

## 12. Personal leaderboards and saving

Record completed runs locally, including score, run length, ascension, games, objective results, relics, item use, retries and any other relevant score inputs. The leaderboard filters by run length and optionally by ascension. Settings offers a confirmed action to delete completed history while preserving the active run.

Distinguishing finished runs, victories (all primary objectives completed), and perfect victories (all objectives completed) is a proposed classification, not a requirement yet.

Save active runs automatically so players may close the application between games. Preserve randomized results on reload rather than generating new rewards. Local save export/import and seeded replay are desirable later features, not required for the first prototype.

## 13. Interface and visual direction

The app should look like a roguelike interface while behaving as a standard application. No game engine is required.

| Screen | Purpose |
|---|---|
| Main menu | Start or continue a run, view leaderboard and settings. |
| Game selection | Select games using interactive cards with game artwork and names. |
| Run setup | Select 3–5 games, ascension and other confirmed configuration options. |
| Starting relic selection | Choose one of three relic cards with sprites and descriptions. |
| Active stage | Game-specific background, primary and secondary objective cards, blessings/curses, score, gold, retries, consumable inventory and relics. |
| Attempt results | Record objective completion, stretch milestones and timed results; retry or finalize. |
| Reward chest | Reveal gold, relic and any other rewards with visual feedback. |
| Shop | Display three consumables and two relics, prices, descriptions and purchase interactions. |
| Final results | Score breakdown, objective completion, acquired items and run summary. |
| Leaderboard | Personal best scores and run history, filtered by run length and other relevant settings. |
| Settings | Toggle reduced motion and dim scenery, or clear completed history with confirmation. |

The main menu links to Records and Settings. Other screens share a header with Records, Settings, and Menu. When Records or Settings is opened from play, Back returns to the same run screen.

Use reusable interactive cards, distinct primary/secondary styling, item sprites with hover/click descriptions, inventory slots, clear completion/failure feedback, and a consistent HUD. Backgrounds can change by game and screen. Animations may include card flips, chest reveals, score counters, item acquisition and background crossfades. Use placeholder art first; later use consistent transparent sprites and appropriately licensed game artwork.

## 14. Technical direction

Current project: RoR, initialized using Svelte 5 + TypeScript + Vite. Use custom CSS, Svelte reactive state and localStorage initially. No backend, database, game engine or additional dependencies unless justified. Keep scoring, generation and item effects in framework-independent TypeScript modules.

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

Use a central run state and explicit phases to prevent opening chests twice, scoring a stage twice or buying an item twice. Model attempts separately from finalized stage results. Keep score-eligible and purchased retry tokens distinguishable. Use event-based relic effects or equivalent centralized handlers (acquisition, stage start/end, chest roll, curse acquisition, shop pricing, score calculation, run end). Ensure actions and their random outcomes persist consistently. Test scoring, item combinations, inventory limits, retries and reward idempotency.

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
