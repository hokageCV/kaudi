import type { GridCoord } from "./types";
import { board_for_sides, type Board } from "./board";

/**
 * A seat-relative route. Outer progress covers every outer cell once; after
 * capture, the next step enters the inner ring beside the seat's house.
 * The last inner cell is directly inside that house, then comes the center.
 */
export function path_for_seat(board: Board, seat: number): GridCoord[] {
  if (!Number.isInteger(seat) || seat < 0 || seat >= board.sides) {
    throw new Error("invalid board seat");
  }
  const outer = Array.from({ length: board.outer.length }, (_, index) =>
    board.outer[(4 * seat + index) % board.outer.length]);
  const inner = Array.from({ length: board.inner.length }, (_, index) =>
    board.inner[(board.inner.length - 2 * seat + index) % board.inner.length]);
  return [...outer, ...inner, board.center];
}

/** Square route by default, preserving existing 2–4-player coordinates. */
export function path_for_player(seat: number, sides: 4 | 5 | 6 = 4): GridCoord[] {
  return path_for_seat(board_for_sides(sides), seat);
}
