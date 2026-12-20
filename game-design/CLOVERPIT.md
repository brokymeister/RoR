Timed objectives: No
Stretch objectives: Yes
Primary objective can fail: Yes
Primary objective difficulties: Deadline 1–20
Game Settings supports Deadlines 1–20. Curses can raise the target above 20.

Game Rules: The run ends when you complete the primary objective or fail a Deadline.

Primary Objectives:
    Easy: Complete Deadline 8.
	Normal: Complete Deadline 10.
    Hard: Complete Deadline 12.

Secondary Objectives:
Easy:
    e1: Score a Jackpot.
    e2: Equip 3 Lucky Charms with Traits simultaneously.
    e3: Equip 3 Lucky Charms that benefit the same symbol simultaneously.
    e4: Equip 3 Lucky Charms that increase Luck simultaneously.
    e5: Purchase at least 3 Lucky Charms that do not take space.
Normal:
    n1: Complete a Deadline with at least 2 rounds remaining.
    n2: Roll 666 at least 2 times in a single Deadline.
    n3: Reach at least 40% probability on a single symbol.
    n4: Trigger at least 3 different Lucky Charms from a single spin.
    n5: Activate at least 3 different Lucky Charms with a single Red Button press.
Hard:
    h1: Enter Sacred Mode.
    h2: Skip an entire Deadline and open a Memory Pack.
    h3: Obtain all 5 Cadaver Pieces without starting the run with any in your drawers.
    h4: Score an Ultra Jackpot or better.
    h5: Have at least 4 different symbol modifiers on the board simultaneously.
Stretched:
    s1: Increase a symbol’s value to X. (30, 60, 120, 240)
    s2: Earn at least X coins in a single round. (100,000, 10,000,000, 1,000,000,000)
Curses:
    c1: Increase the primary objective’s Deadline requirement by 1 level.
    c2: You must select Fewer Spins at least once per Deadline.
    c3: You cannot spend coins to restock the Store.
    c4: You must skip the first Phone Call.
Blessings:
	b1: Decrease the primary objective’s Deadline requirement by 1 level.
	b2: You may restart the run once for free before reaching Deadline 3.

Notes and Compatibility Rules
	Prevent:
	n1 + h2

	Lower bound: 1
	Upper bound: Infinite

## RoR implementation

- Normal secondary rolls have a 10% base stretch chance and a 0% timed chance.
- Primary objective cards use the Easy, Normal, and Hard sprites in `public/assets/games/cloverpit/difficulties/`. Deadline modifiers change the displayed target while the sprite follows the objective’s scoring tier.
- Game cards use accent color `#8CAA47`, a 5-pixel rightward icon offset, and a logo scaled to 133%.
