import type { GameState, GridCoord, Piece } from "./types";
import { path_for_player } from "./path";
import { board_for_player_count, board_for_sides, type Board } from "./board";

/** Board coordinate for a piece, including one at its starting house. */
export function coord_for_piece(piece: Piece, board: Board = board_for_sides(4)): GridCoord {
  return path_for_player(piece.seat_index ?? piece.player_index, board.sides)[piece.progress];
}

export function is_safe_coord(coord: GridCoord, board: Board = board_for_sides(4)): boolean {
  return is_house_coord(coord, board) || coords_equal(coord, board.center);
}

export function is_house_coord(coord: GridCoord, board: Board = board_for_sides(4)): boolean {
  return board.houses.some((house) => coords_equal(coord, house));
}

function coords_equal(a: GridCoord, b: GridCoord): boolean {
  return a.row === b.row && a.col === b.col;
}

/** All pieces (any player) sitting on the given coordinate. */
export function pieces_at_coord(state: GameState, coord: GridCoord): Piece[] {
  const found: Piece[] = [];
  const board = board_for_player_count(state.players.length);
  for (const player of state.players) {
    for (const piece of player.pieces) {
      const piece_coord = coord_for_piece(piece, board);
      if (coords_equal(piece_coord, coord)) found.push(piece);
    }
  }
  return found;
}

/**
 * New progress value for a piece moving `steps` forward, or null if the move
 * is illegal. Pieces start at progress 0 on their house square.
 *
 * Gating: a player can't turn into the inner ring (after 4 spaces per side) until
 * they've captured at least one opponent piece (RULES.md). Until then, a
 * piece that would turn into the inner ring keeps circling the outer loop.
 */
export function advance_progress(
  piece: Piece,
  steps: number,
  has_captured: boolean,
  board: Board = board_for_sides(4),
): number | null {
  const outer_length = board.outer.length;
  const home_index = outer_length + board.inner.length;
  const raw_target = piece.progress + steps;

  if (raw_target < outer_length) return raw_target;

  if (piece.progress < outer_length && !has_captured) {
    return raw_target % outer_length; // keep circling the outer ring
  }

  if (raw_target > home_index) return null; // overshoot, exact roll required
  return raw_target;
}
