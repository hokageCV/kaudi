# Rules implemented in Kaudi

This is the local four-player variant implemented by the game. Other Kaudi /
Chowka Bara variants may use different starting, capture, and finish rules.

- Players take turns in order: Top, Left, Bottom, Right. Each has four pieces.
- Four cowrie shells are tossed. The number facing up is the move value
  (1–4); if none face up, the value is 8. A 4 is **Chowka** and an 8 is
  **Ashta**.
- Pieces start on their marked house squares and can move from there by the
  full value of **any** roll. A captured piece returns to its starting house
  and can move again on its next turn.
- Pieces travel counterclockwise around the outer ring. If a player
  has not captured an opponent yet, their pieces keep circling instead of
  turning toward the center.
- After that player's first capture and a complete outer circuit, their
  pieces can turn into the eight-square inner ring. They circle it in the
  opposite direction, ending at the square on their own house's side of
  the center. Only then can they enter the center. Reaching the center
  requires the exact move value; overshooting is not allowed. The first
  player to bring all four pieces home wins.
- A landing on a marked house or the center cannot capture. A lone opponent
  on another square is sent back to its starting area. Passing over an
  occupied square is allowed.
- Two of your pieces meeting on a non-house square form a pair. A third
  piece can share that square without joining the pair. A pair moves
  together only on even rolls, travelling half the rolled number of
  squares (2 → 1, 4 → 2, 8 → 4). It cannot move on an odd roll.
- After an even roll, you may select two unpaired pieces on your starting
  house to form a pair and move them together on that roll. A roll of 4
  moves both pieces 2 squares.
- Only an opposing pair can capture a pair. A single can share a non-house
  square with an opposing pair without capturing it, then move away on a
  later turn. A moving pair can capture both opposing singles and pairs;
  captured pieces return to their starting squares.
- A pair can stay together on a house, or be split for free on its
  owner's turn **before rolling**, at any of the four marked houses. It
  cannot split elsewhere. Both pieces of a pair can finish together.
- Rolling 4 or 8, capturing, or reaching home grants **one** extra turn
  (these rewards do not add together for one move). Three consecutive
  Chowka/Ashta rolls forfeit the current turn. If no move is available after
  a roll, that roll is passed.

The game saves locally in the browser. Restart clears the current game.
