import type { GridCoord } from "./types";

// Perimeter of the 5x5 board, anti-clockwise, starting at the top-middle safe cell.
// 16 cells total (perimeter of a 5x5 grid = 4*5 - 4 = 16).
const OUTER_PATH: GridCoord[] = [
  { row: 0, col: 2 }, // 0  top safe    — player 0 entry
  { row: 0, col: 1 }, // 1
  { row: 0, col: 0 }, // 2
  { row: 1, col: 0 }, // 3
  { row: 2, col: 0 }, // 4  left safe   — player 1 entry
  { row: 3, col: 0 }, // 5
  { row: 4, col: 0 }, // 6
  { row: 4, col: 1 }, // 7
  { row: 4, col: 2 }, // 8  bottom safe — player 2 entry
  { row: 4, col: 3 }, // 9
  { row: 4, col: 4 }, // 10
  { row: 3, col: 4 }, // 11
  { row: 2, col: 4 }, // 12 right safe  — player 3 entry
  { row: 1, col: 4 }, // 13
  { row: 0, col: 4 }, // 14
  { row: 0, col: 3 }, // 15
];

const ENTRY_INDEX = [0, 4, 8, 12] as const;

// One interior cell between each player's entry and the center — the home stretch.
const HOME_STRETCH: GridCoord[] = [
  { row: 1, col: 2 }, // player 0 (top)
  { row: 2, col: 1 }, // player 1 (left)
  { row: 3, col: 2 }, // player 2 (bottom)
  { row: 2, col: 3 }, // player 3 (right)
];

const CENTER: GridCoord = { row: 2, col: 2 };

/**
 * Full path for a player, index 0 = their entry cell, index 17 = center (home).
 * Index 0-15: outer loop, rotated so this player's entry is position 0.
 * Index 16: home stretch cell.
 * Index 17: center.
 */
export function path_for_player(player_index: number): GridCoord[] {
  const start = ENTRY_INDEX[player_index];
  const rotated_outer = Array.from(
    { length: 16 },
    (_, i) => OUTER_PATH[(start + i) % 16],
  );
  return [...rotated_outer, HOME_STRETCH[player_index], CENTER];
}

export function entry_coord(player_index: number): GridCoord {
  return OUTER_PATH[ENTRY_INDEX[player_index]];
}
