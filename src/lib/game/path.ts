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

// Top player's inner lap: enter from the top-right corner of the inner box,
// circle clockwise, and finish directly below the top house.
const TOP_INNER_PATH: GridCoord[] = [
  { row: 1, col: 3 },
  { row: 2, col: 3 },
  { row: 3, col: 3 },
  { row: 3, col: 2 },
  { row: 3, col: 1 },
  { row: 2, col: 1 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
];

const CENTER: GridCoord = { row: 2, col: 2 };

function rotate_to_player(coord: GridCoord, player_index: number): GridCoord {
  let result = coord;
  for (let i = 0; i < player_index; i++) {
    result = { row: 4 - result.col, col: result.row };
  }
  return result;
}

/**
 * Full path for a player, index 0 = their entry cell, index 24 = center.
 * Index 0-15: outer loop, rotated so this player's entry is position 0.
 * Index 16-23: inner loop, ending on the side of this player's house.
 */
export function path_for_player(player_index: number): GridCoord[] {
  const start = ENTRY_INDEX[player_index];
  const rotated_outer = Array.from(
    { length: 16 },
    (_, i) => OUTER_PATH[(start + i) % 16],
  );
  const inner = TOP_INNER_PATH.map((coord) => rotate_to_player(coord, player_index));
  return [...rotated_outer, ...inner, CENTER];
}

export function entry_coord(player_index: number): GridCoord {
  return OUTER_PATH[ENTRY_INDEX[player_index]];
}
