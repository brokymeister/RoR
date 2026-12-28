# RoR — Project Instructions

## Project Overview
RoR is a roguelike-inspired application that generates challenges across multiple video games.

## Technology Stack
- Svelte 5
- TypeScript
- Vite
- Custom CSS
- Local storage for persistence

Do not introduce a backend or additional dependencies unless necessary.

## Development Guidelines
- Read GAME_DESIGN.md before implementing game mechanics.
- Treat confirmed design decisions as the source of truth.
- Separate game logic, game data, application state, and UI components.
- Use reusable components for games, objectives, consumables, and relics.
- Keep game-specific content data-driven.
- Preserve each game-design Markdown file’s original structure, section order, indentation, and objective format. Put additional notes only under the game’s Notes and Compatibility Rules section.
- For each new game, reserve modifier IDs `b1` and `c1` as the default blessing and curse. Use the shared fallback rules in GAME_DESIGN.md and check their stacked wording. Set `stackedName` with `{count}` in the modifier data when the shared numeric wording needs a custom sentence.
- Use placeholder artwork until core functionality is implemented.
- Reference files stored in `public/assets/` with browser URLs beginning `/assets/`. Omit the public directory name from URLs.
- Develop incrementally rather than implementing everything at once.
- Ask before significantly changing established game mechanics.
- Keep explanations concise but informative.

## Design Direction
The application should resemble a roguelike game's interface, with interactive cards, item sprites, dynamic backgrounds, animations, inventories, shops, and scoreboards.

There are no classes or traditional lives. Runs consist of exactly 3, 4, or 5 games.
