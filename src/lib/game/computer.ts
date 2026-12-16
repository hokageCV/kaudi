import { can_roll, get_valid_actions, select_roll } from "./game";
import { board_for_player_count } from "./board";
import { apply_action, compute_valid_actions, is_game_over, player_has_finished, type Action } from "./rules";
import type { GameState } from "./types";

export type ComputerStep =
  | { kind: "roll" }
  | { kind: "select"; index: number }
  | { kind: "move"; action: Action };

// The four shells give these scores with these probabilities.
const ROLLS = [
  { value: 1, weight: 4 },
  { value: 2, weight: 6 },
  { value: 3, weight: 4 },
  { value: 4, weight: 1 },
  { value: 8, weight: 1 },
];

/** Expected loss from a single opponent roll, assuming they take their best capture. */
function capture_risk(state: GameState, player_index: number): number {
  let risk = 0;
  for (const opponent of state.players) {
    if (opponent.index === player_index) continue;
    for (const { value, weight } of ROLLS) {
      const turn = { ...state, current_player: opponent.index, shell_value: value };
      let worst_capture = 0;
      for (const action of compute_valid_actions(turn)) {
        const result = apply_action(turn, action);
        if (result.captured_count === 0) continue;
        const loss = state.players[player_index].pieces.reduce((sum, piece, index) => {
          const after = result.state.players[player_index].pieces[index];
          return sum + (after.progress === 0 && piece.progress !== 0 ? 18 + piece.progress * 2 : 0);
        }, 0);
        worst_capture = Math.max(worst_capture, loss);
      }
      risk += weight / 16 * worst_capture;
    }
  }
  return risk;
}

function score_action(state: GameState, action: Action): number {
  const board = board_for_player_count(state.players.length);
  const home_index = board.outer.length + board.inner.length;
  const player_index = state.current_player;
  const player = state.players[player_index];
  const result = apply_action(state, action);
  if (player_has_finished(result.state, player_index)) return Infinity;

  const next_player = result.state.players[player_index];
  const progress = player.pieces.reduce((sum, piece, index) => {
    const next = next_player.pieces[index];
    // Without a capture, passing the last outer cell wraps to the beginning.
    const distance = next.progress - piece.progress +
      (next.progress < piece.progress && !player.has_captured ? board.outer.length : 0);
    return sum + distance;
  }, 0);
  const finished = next_player.pieces.filter((piece) => piece.progress === home_index).length -
    player.pieces.filter((piece) => piece.progress === home_index).length;
  const capture = state.players.reduce((sum, opponent) => {
    if (opponent.index === player_index) return sum;
    return sum + opponent.pieces.reduce((value, piece, index) =>
      value + (piece.progress !== 0 &&
        result.state.players[opponent.index].pieces[index].progress === 0
        ? 28 + piece.progress * 1.5 : 0), 0);
  }, 0);
  const first_capture = !player.has_captured && next_player.has_captured ? 85 : 0;
  const own_pairs = (game: GameState) => game.pairs.filter(([id]) =>
    game.players[player_index].pieces.some((piece) => piece.id === id)).length;
  const pair_change = own_pairs(result.state) - own_pairs(state);

  return progress * 1.5 + finished * 85 + capture + first_capture -
    pair_change * 10 - capture_risk(result.state, player_index);
}

/** One decision at a time; compare all available rolls before committing to a move. */
export function choose_computer_step(state: GameState, random = Math.random): ComputerStep | null {
  if (is_game_over(state) || state.players[state.current_player].controller !== "computer") return null;

  let best = -Infinity;
  let choices: { index: number; action: Action }[] = [];
  // The active roll is index -1; banked rolls can be swapped in before moving.
  for (let index = -1; index < state.banked_rolls.length; index++) {
    const turn = index === -1 ? state : select_roll(state, index);
    for (const action of get_valid_actions(turn)) {
      const score = score_action(turn, action);
      if (score > best) {
        best = score;
        choices = [{ index, action }];
      } else if (score === best) {
        choices.push({ index, action });
      }
    }
  }
  if (choices.length > 0) {
    // Prefer the active roll in a tie, avoiding needless swaps.
    const active = choices.filter((choice) => choice.index === -1);
    const pool = active.length > 0 ? active : choices;
    const choice = pool[Math.floor(random() * pool.length)];
    return choice.index === -1
      ? { kind: "move", action: choice.action }
      : { kind: "select", index: choice.index };
  }
  return can_roll(state) ? { kind: "roll" } : null;
}
