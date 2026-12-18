Timed objectives: No
Stretch objectives: Yes
Primary objective can fail: Yes
Primary objective difficulties: Floor 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20

Primary Objectives:
    Easy: Defeat the Landlord on Floor 3
    Normal: Defeat the Landlord on Floor 10
    Hard: Defeat the Landlord on Floor 17


Secondary Objectives:
Easy:
    e1: Finish the run with at least 10 common symbols.
    e2: Finish the run with at least 5 animal symbols.
    e3: Finish the run with at least 5 human symbols.
    e4: Finish the run with at least 5 food symbols.
    e5: Destroy at least 1 Gambler.
Normal:
    n1: Destroy at least 10 capsules.
    n2: Destroy at least 4 Ore or Big Ore symbols.
    n3: Fully transform a Coal or a Matryoshka Doll.
    n4: Add at least 5 card suit symbols during the run.
    n5: Add at least 6 beverage symbols during the run.
Hard:
    h1: Destroy at least 4 chest symbols (Lockbox, Safe, Treasure Chest, Mega Chest)
    h2: Have at least 40 symbols in your deck simultaneously.
    h3: Finish the run with at least 25 different symbols.
    h4: Finish the run with no more than 3 Rare symbols.
    h5: Finish the run with at least 3 different Hexes.
Stretched:
    s1: Destroy at least X symbols. (20, 30, 40, 50)
    s2: Earn at least X Coins from a single spin. (100, 200, 300, 400)
Curses:
    c1: Increase the primary objective’s difficulty requirement by 1 Floor.
    c2: You may not use Reroll Tokens.
    c3: You must take the first 3 Hexes offered to you.
Blessings:
	b1: Decrease the primary objective’s difficulty requirement by 1 Floor.
	b2: You may restart the run once for free before Rent 3.

Notes and Compatibility Rules
	Upper bound: Floor 20
	Lower bound: Floor 1
	Apply standard rules to rerolls, curse/blessings, objectives, probabilities

## RoR implementation

- Normal secondary rolls have a 10% base stretch chance and a 0% timed chance.
- The `luck-be-a-landlord` game ID uses `public/assets/games/luckbealandlord/` for its artwork. Numbered backgrounds cycle in ascending order, and the Easy, Normal, and Hard primary sprites live in `difficulties/`.
- Primary sprites follow the objective’s scoring tier while Floor modifiers change the displayed target. The game accent is `#F4D35E`.
