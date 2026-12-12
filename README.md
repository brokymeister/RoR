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
- [PROGRESS.md](PROGRESS.md) describes what is implemented, how to verify it, and where to resume.
