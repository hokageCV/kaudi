import { can_roll, get_valid_actions, select_roll } from "./game";
import { apply_action, type Action } from "./rules";
import type { GameState } from "./types";

export type ComputerStep =
  | { kind: "roll" }
  | { kind: "select"; index: number }
  | { kind: "move"; action: Action };

/** One decision at a time; the caller applies it and asks again after the state changes. */
export function choose_computer_step(state: GameState, random = Math.random): ComputerStep | null {
  if (state.winner !== null || state.players[state.current_player].controller !== "computer") return null;

  const actions = get_valid_actions(state);
  if (actions.length > 0) {
    const ranked = actions.map((action) => {
      const result = apply_action(state, action);
      return {
        action,
        score: result.state.winner !== null ? 3 :
          result.reached_home ? 2 : result.captured_player_index !== null ? 1 : 0,
      };
    });
    const best = Math.max(...ranked.map(({ score }) => score));
    const choices = ranked.filter(({ score }) => score === best);
    return { kind: "move", action: choices[Math.floor(random() * choices.length)].action };
  }

  if (state.shell_value !== null) {
    const index = state.banked_rolls.findIndex((_, i) => get_valid_actions(select_roll(state, i)).length > 0);
    if (index !== -1) return { kind: "select", index };
  }
  return can_roll(state) ? { kind: "roll" } : null;
}
