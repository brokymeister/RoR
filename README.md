# RoR

RoR generates roguelike-inspired challenges across multiple video games. Runs span 3, 4, or 5 games. The app tracks objectives, relics, consumables, rewards, and personal records.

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
- [PROGRESS.md](PROGRESS.md) describes what is implemented, how to verify it, and where to resume.
