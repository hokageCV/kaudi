# Rules implemented in Kaudi

This is the local four-player variant implemented by the game. Other Kaudi /
Chowka Bara variants may use different entry, capture, and finish rules.

- Players take turns in order: Top, Left, Bottom, Right. Each has four pieces.
- Four cowrie shells are tossed. The number facing up is the move value
  (1–4); if none face up, the value is 8. A 4 is **Chowka** and an 8 is
  **Ashta**.
- Pieces start on their marked home squares. A piece enters the path from its
  square only on a 4 or 8. Entering uses the roll; it does not also advance
  the piece. A waiting piece on its home square does not block or capture
  an active piece.
- Entered pieces travel counterclockwise around the outer ring. If a player
  has not captured an opponent yet, their pieces keep circling instead of
  turning toward the center.
- After that player's first capture, a piece can take its inner home stretch.
  Reaching the center requires the exact move value; overshooting is not
  allowed. The first player to bring all four pieces home wins.
- A landing on a marked safe square or the center cannot capture. A lone
  opponent on another square is sent back to its starting area. Two or more
  opponents stacked together block that landing. Own pieces can share a
  square. Passing over an occupied square is allowed.
- Rolling 4 or 8, capturing, or reaching home grants **one** extra turn
  (these rewards do not add together for one move). Three consecutive
  Chowka/Ashta rolls forfeit the current turn. If no move is available after
  a roll, that roll is passed.

The game saves locally in the browser. Restart clears the current game.
