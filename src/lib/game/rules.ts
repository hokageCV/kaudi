import type { GameState, GridCoord, Piece } from "./types";
import { path_for_player } from "./path";
import {
  advance_progress,
  coord_for_piece,
  is_safe_coord,
  is_house_coord,
  pieces_at_coord,
} from "./movement";
import { grants_extra_turn } from "./shells";
import { board_for_player_count, type Board } from "./board";

export type Action =
  | { kind: "move" | "move_pair"; piece_id: string; target_progress: number }
  | { kind: "start_pair"; piece_id: string; partner_id: string; target_progress: number };

export function pair_for_piece(state: GameState, piece_id: string): [string, string] | undefined {
  return state.pairs.find((pair) => pair.includes(piece_id));
}

function find_piece(state: GameState, piece_id: string): Piece {
  for (const player of state.players) {
    const piece = player.pieces.find((p) => p.id === piece_id);
    if (piece) return piece;
  }
  throw new Error(`piece not found: ${piece_id}`);
}

/**
 * A pair sharing its square with another piece protects everyone there.
 * On other non-house squares, only matching kinds can capture each other.
 */
function captured_on_landing(
  state: GameState,
  moving_piece: Piece,
  coord: GridCoord,
  moving_pair?: [string, string],
  board?: Board,
): Piece[] {
  if (is_safe_coord(coord, board)) return [];
  const occupants = pieces_at_coord(state, coord);
  if (occupants.length >= 3 && occupants.some((occupant) => pair_for_piece(state, occupant.id))) {
    return [];
  }
  return occupants.filter((occupant) => {
    if (occupant.player_index === moving_piece.player_index) return false;
    return Boolean(moving_pair) === Boolean(pair_for_piece(state, occupant.id));
  });
}

export function is_game_over(state: GameState): boolean {
  return state.winner !== null && (!state.keep_playing ||
    state.players.every(({ index }) => player_has_finished(state, index)));
}

export function compute_valid_actions(state: GameState): Action[] {
  if (state.shell_value === null || is_game_over(state)) return [];

  const value = state.shell_value;
  const player = state.players[state.current_player];
  const board = board_for_player_count(state.players.length);
  const home_index = board.outer.length + board.inner.length;
  // The last player cannot earn a capture once all opponents are home.
  const can_enter_inner = player.has_captured || (state.keep_playing === true &&
    state.players.every(({ index }) => index === player.index || player_has_finished(state, index)));
  const actions: Action[] = [];

  for (const piece of player.pieces) {
    if (piece.progress === home_index) continue;

    const pair = pair_for_piece(state, piece.id);
    if (pair && pair[0] !== piece.id) continue; // one action moves both pieces
    if (pair && value % 2 !== 0) continue;

    const target = advance_progress(piece, pair ? value / 2 : value, can_enter_inner, board);
    if (target === null) continue;
    actions.push({
      kind: pair ? "move_pair" : "move",
      piece_id: piece.id,
      target_progress: target,
    });
  }

  if (value % 2 === 0) {
    const available = player.pieces.filter((piece) =>
      is_house_coord(coord_for_piece(piece, board), board) && !pair_for_piece(state, piece.id));
    for (let i = 0; i < available.length; i++) {
      const piece = available[i];
      const target = advance_progress(piece, value / 2, can_enter_inner, board);
      if (target === null) continue;
      for (let j = i + 1; j < available.length; j++) {
        const partner = available[j];
        if (partner.progress !== piece.progress) continue;
        actions.push({
          kind: "start_pair",
          piece_id: piece.id,
          partner_id: partner.id,
          target_progress: target,
        });
      }
    }
  }

  return actions;
}

export interface ActionResult {
  state: GameState;
  captured_player_index: number | null;
  captured_count: number;
  reached_home: boolean;
}

/** Applies a chosen action. Does not advance the turn. */
export function apply_action(state: GameState, action: Action): ActionResult {
  const next: GameState = structuredClone(state);
  const piece = find_piece(next, action.piece_id);
  const player = next.players[piece.player_index];
  const board = board_for_player_count(next.players.length);
  const home_index = board.outer.length + board.inner.length;
  const moving_pair: [string, string] | undefined = action.kind === "start_pair"
    ? [piece.id, action.partner_id]
    : action.kind === "move_pair" ? pair_for_piece(next, piece.id) : undefined;
  if (action.kind === "start_pair") next.pairs.push([piece.id, action.partner_id]);
  const target = action.target_progress;
  const coord = path_for_player(piece.seat_index ?? piece.player_index, board.sides)[target];
  const captured = captured_on_landing(next, piece, coord, moving_pair, board);

  piece.progress = target;
  if (moving_pair) find_piece(next, moving_pair[1]).progress = target;
  for (const victim of captured) victim.progress = 0;
  if (captured.length > 0) {
    player.has_captured = true;
    next.pairs = next.pairs.filter((pair) => !captured.some((p) => pair.includes(p.id)));
  }

  if (action.kind === "move" && !is_house_coord(coord, board) && target !== home_index) {
    const partner = player.pieces.find((other) =>
      other.id !== piece.id &&
      other.progress === target &&
      !pair_for_piece(next, other.id)
    );
    if (partner) next.pairs.push([partner.id, piece.id]);
  }

  const reached_home = target === home_index;
  if (moving_pair && (is_house_coord(coord, board) || reached_home)) {
    next.pairs = next.pairs.filter((pair) => !pair.includes(moving_pair[0]));
  }

  // A 4/8 already credited one toss; a two-piece reward still earns two total.
  const roll_bonus = grants_extra_turn(next.shell_value ?? 0) ? 1 : 0;
  const reward = Math.max(captured.length, reached_home ? (moving_pair ? 2 : 1) : 0);
  next.extra_turn_queue += Math.max(0, reward - roll_bonus);

  if (next.winner === null && player_has_finished(next, player.index)) next.winner = player.index;

  return {
    state: next,
    captured_player_index: captured[0]?.player_index ?? null,
    captured_count: captured.length,
    reached_home,
  };
}

export function player_pieces_home_count(state: GameState, player_index: number): number {
  return state.players[player_index].pieces.filter((p) => p.progress === 0).length;
}

export function player_pieces_finished_count(
  state: GameState,
  player_index: number,
): number {
  const board = board_for_player_count(state.players.length);
  return state.players[player_index].pieces.filter((p) =>
    p.progress === board.outer.length + board.inner.length)
    .length;
}

export function player_has_finished(state: GameState, player_index: number): boolean {
  return player_pieces_finished_count(state, player_index) === state.players[player_index].pieces.length;
}
