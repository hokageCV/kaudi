# Kaudi

A cowrie-shell board game for one person against a computer or 2–6 people
sharing a phone or playing on separate phones over Wi-Fi. No accounts or
game server required.

![Kaudi welcome page](screenshots/hero.png)

## Play

Choose **One phone**, set up the players, or continue a saved
game. With one human, you play from Top against the computer at Bottom.
Two to four players use the square board, five use a pentagon, and six use a hexagon.
Pass the device to the player whose house is highlighted. Roll the shells,
then select one of the highlighted pieces on the board. Pieces start on their
home squares and can move immediately on any roll. A 4 or 8 lets you roll
again before moving; choose pending rolls in any order. Two pieces meeting outside
a house form a pair. On an even roll, you can also pair two of your pieces on
the same marked house. A pair moves on even rolls at half speed, can be
captured only by another pair, and splits on landing on any house. A square
with a pair and at least one other piece acts as a safe house for everyone there.
Select a highlighted piece on any board to move it. Captures unlock
the path to the center. The first player to bring all four pieces home wins.
See [RULES.md](RULES.md) for this game's complete variant rules.

Progress is saved in this browser's local storage after each action. Reload
to return to the welcome page and continue, or choose **Restart game** to
clear the save and set up a new game. Private browsing
and browser storage restrictions may prevent saving.

## Separate phones

1. Open the same HTTPS site on every phone and connect to the same Wi-Fi.
   Choose **Separate phones**. One player selects **Host a game**, sets up
   all seats, and selects **Pair phones**. The host plays first.
2. Each guest selects **Join a game**. The host selects **Pair phone** beside
   that guest's seat. The guest scans the invitation inside Kaudi, then the
   host scans the guest's reply. Both codes also work as copyable text.
3. Once everyone is connected, the host selects **Start game**. Keep the
   host page open. If a guest disconnects, play pauses until they reconnect
   or the host pairs that seat again.

The host saves progress in the usual save slot. After a host reload, select
**Continue game**, pair the phones again, then start to resume the saved turn.
Guests don't need a save. WebRTC sends game data directly between phones
without signaling, STUN, or relay servers. Networks that isolate devices
or block local discovery may prevent pairing. Try another Wi-Fi network
or choose **One phone**.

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
