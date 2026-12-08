# Kaudi

A 2–4 player, local pass-and-play cowrie-shell board game. No accounts, server,
or network connection are needed after the site loads.

![Kaudi welcome page](screenshots/hero.png)

## Play

Open the welcome page, set up two to four names and distinct piece colors, or
continue a saved game. Pass the device to the player whose house is highlighted. Roll the shells,
then select one of the highlighted pieces on the board. Pieces start on their
home squares and can move immediately on any roll. A 4 or 8 lets you roll
again before moving; choose pending rolls in any order. Two pieces meeting outside
a house form a pair: it moves on even rolls at half speed, can be captured
only by another pair, and separates on landing on any house. Captures unlock
the path to the center. The first player to bring all four pieces home wins.
See [RULES.md](RULES.md) for this game's complete variant rules.

Progress is saved in this browser's local storage after each action. Reload
to return to the welcome page and continue, or choose **Restart game** to
clear the save and set up a new game. Private browsing
and browser storage restrictions may prevent saving.

## Run locally

Requires Node.js and pnpm.

```sh
pnpm install
pnpm dev
```

Open the URL printed by Vite. To create a static build:

```sh
pnpm build
pnpm preview
```

The `dist/` directory can be served by any static web host at its root.

## Verify

```sh
pnpm check       # Svelte and TypeScript diagnostics
pnpm test        # deterministic rule and save tests
pnpm smoke-test  # 200 simulated games
pnpm build
```

The game engine is in `src/lib/game/`; Svelte components and the reactive
browser store are in `src/lib/components/` and `src/lib/stores/`.
