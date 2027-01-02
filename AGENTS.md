# The Gaming Gauntlet — Project Instructions

## Project Overview
The Gaming Gauntlet (GG) is a roguelike-inspired application that generates challenges across multiple video games.

## Technology Stack
- Svelte 5
- TypeScript
- Vite
- Custom CSS
- Local storage for persistence

Do not introduce a backend or additional dependencies unless necessary.

## Development Guidelines
- The root `README.md` is the user's player-facing game description. Never edit it unless the user explicitly requests a change to that file. General requests to update Markdown or documentation exclude it. Put developer setup and handoff notes in `PROGRESS.md`, design decisions in `GAME_DESIGN.md`, and feedback deployment instructions in `feedback-worker/README.md`.
- Read GAME_DESIGN.md before implementing game mechanics.
- Treat confirmed design decisions as the source of truth.
- Separate game logic, game data, application state, and UI components.
- Use reusable components for games, objectives, consumables, and relics.
- Keep game-specific content data-driven.
- Get explicit permission before changing in-game descriptions. Preserve the wording of user-supplied edits.
- Treat edits to the `Game Rules:` line in a game catalog as stage tooltip wording only. Change gameplay logic only when explicitly requested.
- Preserve each game-design Markdown file’s original structure, section order, indentation, and objective format. Put additional notes only under the game’s Notes and Compatibility Rules section.
- For each new game, reserve modifier IDs `b1` and `c1` as the default blessing and curse. Use the shared fallback rules in GAME_DESIGN.md and check their stacked wording. Set `stackedName` with `{count}` in the modifier data when the shared numeric wording needs a custom sentence.
- Use placeholder artwork until core functionality is implemented.
- Reference files stored in `public/assets/` with browser URLs beginning `/assets/`. Omit the public directory name from URLs.
- Develop incrementally rather than implementing everything at once.
- Ask before significantly changing established game mechanics.
- Ask before adding gameplay notifications, warnings, or confirmations.
- Ask before adding hoverables, including tooltips and hover panels.
- Keep explanations concise but informative.

## Save Compatibility
- For every change, assess the impact on ongoing runs, completed history, derived stats, exported backups, and saved settings. Include catalog edits and changes to how the UI displays saved data.
- Preserve completed history permanently across updates. Keep original scores and recorded results in history, recaps, and backups. Never rescore completed runs using newer rules.
- Support ongoing runs on a best-effort basis. Preserve progress, rolled objectives, choices, inventory, and finalized stage results wherever possible. Safe gameplay changes and bug fixes may apply to ongoing runs without maintaining old versions of the game engine.
- If an update cannot safely resume an ongoing run, flag it before release and propose a way for players to finish or explicitly abandon the run. Never silently discard progress.
- Keep persisted IDs stable and never reuse retired IDs for different content. Handle renamed or removed content using saved snapshots, legacy lookups, or explicit migrations.
- When persisted formats change, support existing local saves and backup files with versioned migrations where needed. Validate before writing. Leave the original untouched on failure or an unsupported newer version. Ask before making a change that would invalidate or reset player data.
- For changes that affect saved data or its interpretation, test with representative pre-change saves and backups. Cover resume, completion, reload, history, stats, and import/export as applicable. Add regression tests for affected behavior and report compatibility risks or gaps in verification.

## Design Direction
The application should resemble a roguelike game's interface, with interactive cards, item sprites, dynamic backgrounds, animations, inventories, shops, and scoreboards.

There are no classes or traditional lives. Runs consist of exactly 3, 4, or 5 games.
