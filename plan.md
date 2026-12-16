# Kaudi: one phone or separate phones

Keep **One phone** as the default (solo vs computer or 2–6 people passing
the phone). Add **Separate phones** for 2–6 people, one seat per phone.
Use the existing static site. No accounts, room service, or extra server.

## Scope and tradeoff

**First release: same Wi-Fi only.** Players must be on the same local
network and trust the host. Use
browser WebRTC data channels with `iceServers: []`. Each guest connects
directly to the host phone. Six players need five connections instead of
the fifteen needed if every phone connected to every other phone.

Without a signaling service, a short room code alone cannot connect two
browsers. Exchange an offer and answer manually, once per guest. No STUN
or TURN means no reliable play across different networks. Even on the same
Wi-Fi, guest isolation or browser address restrictions can block pairing.
Test this on real phones before building the lobby.

**Later: optional internet play.** Keep QR pairing separate from game
commands and state synchronization. A future version could add online
signaling, STUN, and a TURN relay for networks that block direct connections.
Defer those services until remote play is needed.

## Player flow

1. Choose **Separate phones → Host** or **Join**. The host uses the existing
   setup to select player count, names, colors, and roll passing, then takes
   the first seat. Show the remaining seats as waiting or connected.
2. The host selects a waiting seat and shows an invitation QR. The guest
   scans it inside Kaudi and shows a reply QR. The host scans the reply.
   Mark the seat connected only when the data channel opens and both
   phones confirm a compatible game version. Repeat for each guest.
3. The host starts when all seats are connected. Everyone sees the same
   board and turn indicator. Only the current player can roll, select a
   pending roll, or move. The host controls continuing after a win or
   ending the session.
4. If a connection drops, pause and show the missing seat. Allow a brief
   recovery, then let the host pair that seat again and send the current
   board. Discard the old connection. If the host closes or reloads the
   page, the connections end. Choose **Continue game** on the host and
   pair the seats again to resume the saved turn.

## Implementation order

### 1. Prove the connection on two phones

- Build a small `src/lib/multiplayer/peer.ts` using `RTCPeerConnection`
  and one reliable, ordered data channel. Start with copy/paste for both
  directions. Wait for ICE gathering to complete before exporting each
  description so no additional candidate exchange is needed.
- Test a round trip on iOS Safari and Android Chrome over the same Wi-Fi
  using the HTTPS site. Measure the actual offer and answer sizes. Test QR
  scanning at phone-screen size; compress descriptions if needed. Keep
  copy/paste available for large payloads or denied camera access.
- **Go/no-go:** verify two-way messages, screen lock and recovery, and a
  clear timeout with retry. If direct pairing fails on target devices,
  revisit the network constraint before building more UI.

### 2. Play one complete turn across two phones

- In `src/lib/stores/game.svelte.ts`, route local and remote actions through
  the same game functions. Keep networking out of `src/lib/game/`. Save
  progress in the host's usual save slot, including the Wi-Fi mode flag.
  Keep guests' copies in memory.
- Guests send only `{ revision, command }`: roll, select a roll by index,
  or choose a legal action by index. The host identifies the seat from the
  channel, checks turn, revision, and legality, and generates all tosses.
  Use the same checks for the host's own moves.
- After each accepted command, increment the revision and send the full
  `GameState` and last outcome to every guest. Derive legal actions from
  the same rules on each phone. The board
  is small and updates only on actions. This avoids replay logs, clock
  synchronization, and conflicting moves. Reject stale requests and resend
  the latest snapshot. Animate the host's result on every phone.

### 3. Complete setup and recovery

- Add the mode choice in `Welcome.svelte`, reuse `GameSetup.svelte`, and
  add a lobby for seat pairing. Keep one invitation active at a time.
  Close expired connections and release the camera after scanning.
- Wire pause, re-pair, win, continue, and exit into the game UI. Show
  actionable connection errors: retry, check Wi-Fi, or play on one phone.

## Acceptance checks

- Finish a two-phone game and exercise all six seats on a hexagonal board.
  Verify pending rolls, passed rolls, captures, and wins agree on all phones.
- Reject duplicate, stale, illegal, and out-of-turn commands. Disconnect
  mid-turn, re-pair, and verify the same pending rolls without a second toss.
- Confirm solo, pass-and-play, and local save/continue still work after
  hosting or joining. Run `pnpm check`, `pnpm test`, `pnpm smoke-test`,
  and `pnpm build` when implementing.
