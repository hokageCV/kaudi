import type { GameState, Player } from "./types";
import { coord_for_piece, is_house_coord } from "./movement";
import { PATH_VERSION, PIECES_PER_PLAYER, STATE_VERSION } from "./constants";
import { PLAYER_COLORS, PLAYER_NAMES } from "./constants";
import { roll_shells, grants_extra_turn } from "./shells";
import { compute_valid_actions, apply_action, type Action } from "./rules";

const STREAK_FORFEIT_LIMIT = 3;

export function create_initial_state(player_count = 4): GameState {
  const players: Player[] = Array.from({ length: player_count }, (_, index) => ({
    index,
    name: PLAYER_NAMES[index],
    color: PLAYER_COLORS[index],
    has_captured: false,
    pieces: Array.from({ length: PIECES_PER_PLAYER }, (_, piece_i) => ({
      id: `p${index}-${piece_i}`,
      player_index: index,
      progress: 0,
    })),
  }));

  return {
    path_version: PATH_VERSION,
    state_version: STATE_VERSION,
    current_player: 0,
    shell_value: null,
    extra_turn_queue: 0,
    streak_count: 0,
    winner: null,
    players,
    pairs: [],
  };
}

/** Moves to the next roll: either the same player's queued extra turn, or the next player. */
function advance_or_continue(state: GameState): GameState {
  const next = structuredClone(state);
  if (next.extra_turn_queue > 0) {
    next.extra_turn_queue -= 1;
    next.shell_value = null;
    return next;
  }
  next.current_player = (next.current_player + 1) % next.players.length;
  next.shell_value = null;
  next.streak_count = 0;
  return next;
}

/**
 * Rolls the shells for the current player. Handles the three-in-a-row
 * Chowka/Ashta forfeit (RULES.md): if triggered, the turn is forfeited and
 * passed on immediately, with shell_value left null.
 */
export function roll_for_current_player(state: GameState): GameState {
  if (state.winner !== null) return state;

  const next = structuredClone(state);
  const { value } = roll_shells();
  next.shell_value = value;
  next.streak_count = grants_extra_turn(value) ? next.streak_count + 1 : 0;

  if (next.streak_count >= STREAK_FORFEIT_LIMIT) {
    next.extra_turn_queue = 0;
    next.streak_count = 0;
    next.shell_value = null;
    next.current_player = (next.current_player + 1) % next.players.length;
    return next;
  }

  return next;
}

export function get_valid_actions(state: GameState): Action[] {
  return compute_valid_actions(state);
}

export function can_split_pair(state: GameState, piece_id: string): boolean {
  if (state.shell_value !== null || state.winner !== null) return false;
  const pair = state.pairs.find((members) => members.includes(piece_id));
  if (!pair) return false;
  const piece = state.players[state.current_player].pieces.find((p) => p.id === piece_id);
  const coord = piece && coord_for_piece(piece);
  return !!coord && is_house_coord(coord);
}

/** Splitting at any marked house is free, before the player's roll. */
export function split_pair(state: GameState, piece_id: string): GameState {
  if (!can_split_pair(state, piece_id)) throw new Error("pair cannot split here");
  const next = structuredClone(state);
  next.pairs = next.pairs.filter((pair) => !pair.includes(piece_id));
  return next;
}

/** Restore the action choices for a saved roll, or pass an unusable roll. */
export function resume_game(state: GameState): { state: GameState; actions: Action[] } {
  const actions = get_valid_actions(state);
  if (state.shell_value !== null && actions.length === 0) {
    return { state: skip_empty_roll(state), actions: [] };
  }
  return { state, actions };
}

export interface TurnEvent {
  state: GameState;
  captured_player_index: number | null;
  captured_count: number;
  reached_home: boolean;
}

/** Applies the chosen action and progresses the turn (extra turn or next player). */
export function play_action(state: GameState, action: Action): TurnEvent {
  if (!get_valid_actions(state).some((valid) =>
    valid.kind === action.kind &&
    valid.piece_id === action.piece_id &&
    valid.target_progress === action.target_progress &&
    (valid.kind !== "start_pair" || (action.kind === "start_pair" &&
      valid.partner_id === action.partner_id))
  )) {
    throw new Error("invalid action for the current roll");
  }
  const result = apply_action(state, action);
  if (result.state.winner !== null) {
    return {
      state: result.state,
      captured_player_index: result.captured_player_index,
      captured_count: result.captured_count,
      reached_home: result.reached_home,
    };
  }
  return {
    state: advance_or_continue(result.state),
    captured_player_index: result.captured_player_index,
    captured_count: result.captured_count,
    reached_home: result.reached_home,
  };
}

/** Call when get_valid_actions returns [] after a roll — no move possible this roll. */
export function skip_empty_roll(state: GameState): GameState {
  return advance_or_continue(state);
}
