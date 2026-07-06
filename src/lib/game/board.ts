import type { CellKind } from "./types";

// Row 0 = top, Col 0 = left. Matches plan.md's board array.
export const BOARD_GRID: CellKind[][] = [
  ["empty", "empty", "safe", "empty", "empty"],
  ["empty", "empty", "empty", "empty", "empty"],
  ["safe", "empty", "center", "empty", "safe"],
  ["empty", "empty", "empty", "empty", "empty"],
  ["empty", "empty", "safe", "empty", "empty"],
];

export function cell_kind(row: number, col: number): CellKind {
  return BOARD_GRID[row][col];
}
