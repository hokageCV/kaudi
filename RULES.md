# Rules implemented in Kaudi

This is the local 2–6 player variant implemented by the game. Other Kaudi /
Chowka Bara variants may use different starting, capture, and finish rules.

- Players take turns in seat order. Two players use opposite houses (Top and
  Bottom); three use Top, Left, and Bottom; four use all square houses. Five
  players use a pentagon and six use a hexagon, with one house per side.
  Each has four pieces. Solo play uses the square and an opposing computer.
- Four cowrie shells are tossed. One, two, or three slit sides up score
  1, 2, or 3. All slit sides down score **4 (Chowka)**; all slit sides up
  score **8 (Ashta)**.
- Pieces start on their marked house squares and can move from there by the
  full value of **any** roll. A captured piece returns to its starting house
  and can move again on its next turn.
- Pieces travel counterclockwise around the outer ring. If a player
  has not captured an opponent yet, their pieces keep circling instead of
  turning toward the center.
- After that player's first capture and a complete outer circuit, their
  pieces can turn into the inner ring (eight spaces on the square, ten on the
  pentagon, twelve on the hexagon). They circle it in the
  opposite direction, ending at the square on their own house's side of
  the center. Only then can they enter the center. Reaching the center
  requires the exact move value; overshooting is not allowed. The first
  player to bring all four pieces home wins.
- A landing on a marked house or the center cannot capture. Opposing singles
  on another square are sent back to their starting houses. Passing over an
  occupied square is allowed.
- Two of your pieces meeting on a non-house square form a pair. A third
  piece can share that square without joining the pair. A pair moves
  together only on even rolls, travelling half the rolled number of
  squares (2 → 1, 4 → 2, 8 → 4). It cannot move on an odd roll.
- After an even roll, you may select two of your unpaired pieces on the same
  marked house to form a pair and move them together on that roll. A roll of 4
  moves both pieces 2 squares.
- Only an opposing pair can capture a pair, and a pair can only capture an
  opposing pair. Singles and pairs can share a non-house square without
  capturing each other. A square already occupied by a pair and at least one
  other piece acts as a safe house: nothing there can be captured, regardless
  of who owns the extra piece. Captured pieces return to their starting squares.
- A pair splits immediately on landing on any marked house. Both pieces
  remain there and move independently afterward. Both can finish together.
- Rolling 4 or 8 grants another toss. You may take that toss before moving;
  each rolled value remains available to move later, in any order. Capturing
  or reaching home also grants another toss (these rewards do not add together
  with a 4/8 for the same move). The turn passes when all rolled values are
  used and no tosses remain. Capturing a pair or bringing a pair home grants
  two tosses instead of one, including on a 4/8 move (whose toss is already
  credited). Three consecutive Chowka/Ashta tosses with no intervening roll
  used or passed forfeit the turn and discard all pending rolls. If none of
  your pending rolls has a legal move, your turn ends even if you had a bonus
  toss. By default, the next player receives the selected roll as an extra
  roll if they can use it. They still get their own toss, which they can take
  before or after using the passed roll. If they cannot use the passed roll
  or roll passing is turned off in player setup, they only get their own toss.

The game saves locally in the browser. The welcome page can continue a saved
 game or set up a new 2–6 player game with custom names and distinct colors.
Restart clears the current game and returns to the welcome page.
