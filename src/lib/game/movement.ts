import type { GameState, GridCoord, Piece } from "./types";
import { path_for_player } from "./path";
import { cell_kind } from "./board";
import { HOME_INDEX, OUTER_PATH_LENGTH } from "./constants";

/** Board coordinate for a piece, or null if it hasn't entered yet. */
export function coord_for_piece(piece: Piece): GridCoord | null {
  if (piece.progress < 0) return null;
  return path_for_player(piece.player_index)[piece.progress];
}

export function is_safe_coord(coord: GridCoord): boolean {
  return cell_kind(coord.row, coord.col) !== "empty";
}

export function is_house_coord(coord: GridCoord): boolean {
  return cell_kind(coord.row, coord.col) === "safe";
}

function coords_equal(a: GridCoord, b: GridCoord): boolean {
  return a.row === b.row && a.col === b.col;
}

/** All entered pieces (any player) sitting on the given coordinate. */
export function pieces_at_coord(state: GameState, coord: GridCoord): Piece[] {
  const found: Piece[] = [];
  for (const player of state.players) {
    for (const piece of player.pieces) {
      const piece_coord = coord_for_piece(piece);
      if (piece_coord && coords_equal(piece_coord, coord)) found.push(piece);
    }
  }
  return found;
}

/**
 * New progress value for a piece moving `steps` forward, or null if the move
 * is illegal. Piece must already be entered (progress >= 0) — entering is a
 * separate action, see rules.ts.
 *
 * Gating: a player can't turn into the inner ring (progress 16-23) until
  * they've captured at least one opponent piece (RULES.md). Until then, a
 * piece that would turn into the inner ring keeps circling the outer loop
 * instead (wraps modulo 16).
 */
export function advance_progress(
  piece: Piece,
  steps: number,
  has_captured: boolean,
): number | null {
  if (piece.progress < 0) return null;
  const raw_target = piece.progress + steps;

  if (raw_target < OUTER_PATH_LENGTH) return raw_target;

  if (piece.progress < OUTER_PATH_LENGTH && !has_captured) {
    return raw_target % OUTER_PATH_LENGTH; // keep circling the outer ring
  }

  if (raw_target > HOME_INDEX) return null; // overshoot, exact roll required
  return raw_target;
}
