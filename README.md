# RoR

RoR generates roguelike-inspired challenges across 18 video games. Runs span 3, 4, or 5 games. The app tracks objectives, relics, consumables, rewards, and personal records.

Open **Run Configuration** on the game selection screen to choose the run length, Ascension, and mode. The Ascension box shows all modifiers through the selected level. Standard runs include relics, items, chests, and shops. Stripped runs skip the economy and still support Ascensions 0–5.

Sort the game catalog by **Default**, **Alphabetical**, **Most played**, or **Highest winrate**. Use the arrow beside the dropdown to reverse the order. Play counts and win rates come from stage results in completed local runs.

Use **Game Settings** to configure starting choices and primary difficulty where supported. **Run History** lists recent runs and personal best scores. **Stats** shows score trends, objective completion rates, perfect clears, and breakdowns for games and items.

After revealing a stage, hover over **Game Rules** or focus it with the keyboard to see the rules for that game.

On standard stages, select **Use** on an item card to read its description and choose a target or confirm use. The popup stays open when you move the pointer away. Press **Esc**, click **×**, or click outside to close it. The **Items** section appears when you have at least one consumable and shows occupied slots and total capacity.

## Local development

Use Node.js 22.12 or later in the Node.js 22 release line. Clone the repository or download and unzip it from GitHub, then run these commands from the project root in PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the local URL printed by Vite. RoR uses Svelte, TypeScript, and Vite. Saves and display preferences are stored in the browser. A fresh browser or origin starts with an empty save.

## Adding a game

Create a Markdown file in [game-design](game-design/) using the uppercase game ID without hyphens. The Vite dev server fills in missing catalog flags at startup and when a file is added. Review the defaults, then put the rules on one line beginning with `Game Rules:`. The tooltip reads that line directly.

Define objectives and modifiers in `src/data/` and register the game in [games.ts](src/data/games.ts). Keep the TypeScript settings in sync with the catalog flags. The flags document the game and do not configure rolls.

Place sprites in `public/assets/games/<game-folder>/objectives/`. Match the filename to the icon ID, such as `e2.webp` or `b1.png`. Vite discovers these files automatically. See [the design guide](GAME_DESIGN.md) for folder aliases and primary artwork.

## Project handoff

- [AGENTS.md](AGENTS.md) contains project and development instructions.
- [GAME_DESIGN.md](GAME_DESIGN.md) contains confirmed rules and open design questions.
- [Geometry Dash](game-design/GEOMETRYDASH.md) lists rated level targets, attempt limits, secondary objectives, and modifiers.
- [Enter the Gungeon](game-design/ENTERTHEGUNGEON.md) lists the seven Gungeoneers, Chamber targets, secondary objectives, and modifiers.
- [Balatro](game-design/BALATRO.md) contains its objective and modifier catalog, compatibility rules, and artwork IDs.
- [Slay the Spire](game-design/SLAYTHESPIRE.md) and [Slay the Spire 2](game-design/SLAYTHESPIRE2.md) list their objectives, modifiers, and compatibility rules.
- [Luck be a Landlord](game-design/LUCKBEALANDLORD.md) and [CloverPit](game-design/CLOVERPIT.md) document their objective and modifier catalogs.
- [Dungeons & Degenerate Gamblers](game-design/DUNGEONSANDDEGENERATEGAMBLERS.md) documents starting decks, difficulty sliders, objectives, and modifiers.
- [League of Legends](game-design/LEAGUEOFLEGENDS.md) and [Valorant](game-design/VALORANT.md) document match results and placement scoring.
- [PROGRESS.md](PROGRESS.md) describes what is implemented, how to verify it, and where to resume.

## Anonymous feedback

See [feedback deployment](feedback-worker/README.md) to connect RoR’s feedback form to a private Discord channel.
