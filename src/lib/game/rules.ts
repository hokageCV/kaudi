import type { GameState, GridCoord, Piece } from "./types";
import { path_for_player } from "./path";
import {
  advance_progress,
  coord_for_piece,
  is_safe_coord,
  pieces_at_coord,
} from "./movement";
import { can_enter_with, grants_extra_turn } from "./shells";
import { HOME_INDEX } from "./constants";

export type Action =
  | { kind: "enter"; piece_id: string }
  | { kind: "move"; piece_id: string; target_progress: number };

type LandingResult = "clear" | "stack" | "capture" | "blocked";

/** What happens if the given player lands on `coord`, ignoring `moving_piece`. */
function landing_result(
  state: GameState,
  moving_piece: Piece,
  coord: GridCoord,
): { result: LandingResult; captured?: Piece } {
  const occupants = pieces_at_coord(state, coord).filter(
    (p) => p.id !== moving_piece.id,
  );
  if (occupants.length === 0) return { result: "clear" };

  const all_own = occupants.every(
    (p) => p.player_index === moving_piece.player_index,
  );
  if (all_own) return { result: "stack" };

  if (is_safe_coord(coord)) return { result: "clear" }; // opponents coexist, no capture

  // Non-safe cell occupied by opponent(s). Per rules.md Option A, a stack of
  // 2+ is uncapturable; a lone piece is captured.
  if (occupants.length >= 2) return { result: "blocked" };
  return { result: "capture", captured: occupants[0] };
}

export function compute_valid_actions(state: GameState): Action[] {
  if (state.winner !== null || state.shell_value === null) return [];

  const value = state.shell_value;
  const player = state.players[state.current_player];
  const actions: Action[] = [];

  for (const piece of player.pieces) {
    if (piece.progress === HOME_INDEX) continue; // already home

    if (piece.progress === -1) {
      if (can_enter_with(value)) {
        const entry_coord = path_for_player(piece.player_index)[0];
        const check = landing_result(state, piece, entry_coord);
        if (check.result !== "blocked") {
          actions.push({ kind: "enter", piece_id: piece.id });
        }
      }
      continue;
    }

    const target = advance_progress(piece, value, player.has_captured);
    if (target === null) continue;

    const target_coord = path_for_player(piece.player_index)[target];
    const check = landing_result(state, piece, target_coord);
    if (check.result !== "blocked") {
      actions.push({ kind: "move", piece_id: piece.id, target_progress: target });
    }
  }

  return actions;
}

function find_piece(state: GameState, piece_id: string): Piece {
  for (const player of state.players) {
    for (const piece of player.pieces) {
      if (piece.id === piece_id) return piece;
    }
  }
  throw new Error(`piece not found: ${piece_id}`);
}

export interface ActionResult {
  state: GameState;
  captured_player_index: number | null;
  reached_home: boolean;
}

/** Applies a chosen action. Does not advance the turn. */
export function apply_action(state: GameState, action: Action): ActionResult {
  const next: GameState = structuredClone(state);
  const piece = find_piece(next, action.piece_id);
  const player = next.players[piece.player_index];

  let reached_home = false;
  let captured_player_index: number | null = null;

  if (action.kind === "enter") {
    const entry_coord = path_for_player(piece.player_index)[0];
    const check = landing_result(next, piece, entry_coord);
    piece.progress = 0;
    if (check.result === "capture" && check.captured) {
      const victim = find_piece(next, check.captured.id);
      captured_player_index = victim.player_index;
      victim.progress = -1;
    }
  } else {
    const target_coord = path_for_player(piece.player_index)[action.target_progress];
    const check = landing_result(next, piece, target_coord);
    piece.progress = action.target_progress;
    if (check.result === "capture" && check.captured) {
      const victim = find_piece(next, check.captured.id);
      captured_player_index = victim.player_index;
      victim.progress = -1;
    }
    reached_home = action.target_progress === HOME_INDEX;
  }

  if (captured_player_index !== null) player.has_captured = true;

  if (grants_extra_turn(next.shell_value ?? 0) || captured_player_index !== null || reached_home) {
    next.extra_turn_queue += 1;
  }

  const all_home = player.pieces.every((p) => p.progress === HOME_INDEX);
  if (all_home) next.winner = player.index;

  return { state: next, captured_player_index, reached_home };
}

export function player_pieces_home_count(state: GameState, player_index: number): number {
  return state.players[player_index].pieces.filter((p) => p.progress === -1).length;
}

export function player_pieces_finished_count(
  state: GameState,
  player_index: number,
): number {
  return state.players[player_index].pieces.filter((p) => p.progress === HOME_INDEX)
    .length;
}
