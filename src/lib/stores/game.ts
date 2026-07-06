import {
  create_initial_state,
  roll_for_current_player,
  get_valid_actions,
  play_action,
  skip_empty_roll,
} from "../game/game";
import type { Action } from "../game/rules";
import type { GameState } from "../game/types";

function make_game_store() {
  let state = $state<GameState>(create_initial_state());
  let valid_actions = $state<Action[]>([]);
  let no_moves_last_roll = $state(false);

  function roll() {
    if (state.shell_value !== null) return; // already rolled, must act first
    no_moves_last_roll = false;
    state = roll_for_current_player(state);
    if (state.shell_value === null) {
      // forfeited via three-in-a-row, nothing to act on
      valid_actions = [];
      return;
    }
    valid_actions = get_valid_actions(state);
    if (valid_actions.length === 0) {
      no_moves_last_roll = true;
      state = skip_empty_roll(state);
    }
  }

  function choose(action: Action) {
    state = play_action(state, action);
    valid_actions = [];
    no_moves_last_roll = false;
  }

  function restart() {
    state = create_initial_state();
    valid_actions = [];
    no_moves_last_roll = false;
  }

  return {
    get state() {
      return state;
    },
    get valid_actions() {
      return valid_actions;
    },
    get no_moves_last_roll() {
      return no_moves_last_roll;
    },
    roll,
    choose,
    restart,
  };
}

export const game_store = make_game_store();
