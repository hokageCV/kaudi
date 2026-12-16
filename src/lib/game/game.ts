import type { GameState, Player } from "./types";
import { PATH_VERSION, PIECES_PER_PLAYER, STATE_VERSION } from "./constants";
import { PLAYER_COLORS, PLAYER_NAMES } from "./constants";
import { board_for_player_count } from "./board";
import { roll_shells, grants_extra_turn } from "./shells";
import { compute_valid_actions, apply_action, is_game_over, player_has_finished, type Action } from "./rules";

const STREAK_FORFEIT_LIMIT = 3;

export function create_initial_state(player_count = 4, pass_turn_if_no_moves = true): GameState {
  const board = board_for_player_count(player_count);
  const seats = player_count === 2 ? [0, 2] : Array.from({ length: player_count }, (_, i) => i);
  const players: Player[] = Array.from({ length: player_count }, (_, index) => ({
    index,
    name: board.sides === 4 ? PLAYER_NAMES[seats[index]] : `Player ${index + 1}`,
    color: PLAYER_COLORS[seats[index]],
    shape: "button",
    controller: "human",
    has_captured: false,
    pieces: Array.from({ length: PIECES_PER_PLAYER }, (_, piece_i) => ({
      id: `p${index}-${piece_i}`,
      player_index: index,
      seat_index: seats[index],
      progress: 0,
    })),
  }));

  return {
    path_version: PATH_VERSION,
    state_version: STATE_VERSION,
    pass_turn_if_no_moves,
    current_player: 0,
    shell_value: null,
    shell_faces: null,
    banked_rolls: [],
    extra_turn_queue: 0,
    streak_count: 0,
    winner: null,
    players,
    pairs: [],
  };
}

/** Consume the selected roll; continue with banked rolls, a bonus toss, or the next player. */
function advance_or_continue(state: GameState): GameState {
  const next = structuredClone(state);
  // The 4/8 streak only counts while every roll in it is still pending.
  // Consuming or passing a roll breaks the streak, even if more rolls remain.
  next.streak_count = 0;
  const following = next.banked_rolls.shift();
  next.shell_value = following?.value ?? null;
  next.shell_faces = following?.faces ?? null;
  if (following || next.extra_turn_queue > 0) {
    return next;
  }
  start_next_turn(next);
  return next;
}

/** End a turn on a cloned state, discarding any rolls that belonged to that player. */
function start_next_turn(next: GameState): void {
  next.shell_value = null;
  next.shell_faces = null;
  next.banked_rolls = [];
  next.extra_turn_queue = 0;
  next.streak_count = 0;
  const previous = next.current_player;
  do {
    next.current_player = (next.current_player + 1) % next.players.length;
  } while (next.keep_playing && next.current_player !== previous && player_has_finished(next, next.current_player));
}

export function continue_after_win(state: GameState): GameState {
  if (state.winner === null || state.keep_playing ||
      state.players.every(({ index }) => player_has_finished(state, index))) return state;
  const next = structuredClone(state);
  next.keep_playing = true;
  start_next_turn(next);
  return next;
}

export function can_roll(state: GameState): boolean {
  return !is_game_over(state) && (state.shell_value === null || state.extra_turn_queue > 0);
}

/**
 * Rolls the shells for the current player. Handles the three-in-a-row
 * Chowka/Ashta forfeit (RULES.md): if triggered, the turn is forfeited and
 * passed on immediately, with shell_value left null.
 */
export function roll_for_current_player(
  state: GameState,
  toss?: ReturnType<typeof roll_shells>,
): GameState {
  if (!can_roll(state)) return state;

  const next = structuredClone(state);
  if (next.shell_value !== null) {
    next.banked_rolls.push({ value: next.shell_value, faces: next.shell_faces ?? [] });
  }
  if (next.extra_turn_queue > 0) next.extra_turn_queue -= 1;
  const { value, full_faces } = toss ?? roll_shells();
  next.shell_value = value;
  next.shell_faces = full_faces;
  next.streak_count = grants_extra_turn(value) ? next.streak_count + 1 : 0;

  if (next.streak_count >= STREAK_FORFEIT_LIMIT) {
    start_next_turn(next);
    return next;
  }

  if (grants_extra_turn(value)) next.extra_turn_queue += 1;
  return next;
}

/** Select any banked roll; its cowrie faces move with its score. */
export function select_roll(state: GameState, index: number): GameState {
  if (state.shell_value === null || !Number.isInteger(index) ||
      index < 0 || index >= state.banked_rolls.length) throw new Error("invalid roll selection");
  const next = structuredClone(state);
  const selected = next.banked_rolls[index];
  next.banked_rolls[index] = { value: next.shell_value!, faces: next.shell_faces ?? [] };
  next.shell_value = selected.value;
  next.shell_faces = selected.faces;
  return next;
}

export function get_valid_actions(state: GameState): Action[] {
  return compute_valid_actions(state);
}

/** Find a playable roll, or pass the turn if none of the pending rolls can move. */
export function resume_game(state: GameState): { state: GameState; actions: Action[] } {
  if (is_game_over(state)) return { state, actions: [] };
  const actions = get_valid_actions(state);
  if (state.shell_value === null || actions.length > 0) return { state, actions };

  for (let index = 0; index < state.banked_rolls.length; index++) {
    const selected = select_roll(state, index);
    const selected_actions = get_valid_actions(selected);
    if (selected_actions.length > 0) {
      return state.extra_turn_queue > 0 ? { state, actions } : { state: selected, actions: selected_actions };
    }
  }

  const next = structuredClone(state);
  start_next_turn(next);
  if (state.pass_turn_if_no_moves && next.current_player !== state.current_player) {
    next.shell_value = state.shell_value;
    next.shell_faces = state.shell_faces;
    const received_actions = get_valid_actions(next);
    if (received_actions.length > 0) {
      // The passed roll is extra; the next player still gets their usual toss.
      next.extra_turn_queue = 1;
      return { state: next, actions: received_actions };
    }
    // Offer the roll only to the next player. If they cannot use it, they start with a toss.
    next.shell_value = null;
    next.shell_faces = null;
  }
  return { state: next, actions: [] };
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
  if (result.state.winner !== null && !result.state.keep_playing) return result;
  if (player_has_finished(result.state, state.current_player)) {
    start_next_turn(result.state);
    return result;
  }
  return { ...result, state: advance_or_continue(result.state) };
}
