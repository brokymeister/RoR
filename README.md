# RoR

RoR generates roguelike-inspired challenges across multiple video games. Runs span 3, 4, or 5 games. The app tracks objectives, relics, consumables, rewards, and personal records.

Standard runs include relics, items, chests, and shops. Stripped runs skip the economy, use 33% Easy, 34% Normal, and 33% Hard objective odds, and automatically roll independent 20% blessing and curse chances for the next stage.

## Local development

Use Node.js 22 and run these commands from the project root in PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev
```

RoR uses Svelte, TypeScript, and Vite. Saves and display preferences are stored in the browser. A fresh browser or origin starts with an empty save.

## Project handoff

- [AGENTS.md](AGENTS.md) contains project and development instructions.
- [GAME_DESIGN.md](GAME_DESIGN.md) contains confirmed rules and open design questions.
- [Balatro](game-design/BALATRO.md) contains its objective and modifier catalog, compatibility rules, and artwork IDs.
- [Slay the Spire](game-design/SLAYTHESPIRE.md) and [Slay the Spire 2](game-design/SLAYTHESPIRE2.md) list their objectives, modifiers, and compatibility rules.
- [Luck be a Landlord](game-design/LUCKBEALANDLORD.md) and [CloverPit](game-design/CLOVERPIT.md) document their objective and modifier catalogs.
- [League of Legends](game-design/LEAGUEOFLEGENDS.md) and [Valorant](game-design/VALORANT.md) document match results and placement scoring.
- [PROGRESS.md](PROGRESS.md) describes what is implemented, how to verify it, and where to resume.
