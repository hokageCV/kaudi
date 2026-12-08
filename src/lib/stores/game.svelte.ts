import {
  create_initial_state,
  roll_for_current_player,
  get_valid_actions,
  play_action,
  resume_game,
  can_roll,
  select_roll,
} from "../game/game";
import { save_state, load_state, clear_state } from "../game/storage";
import type { Action } from "../game/rules";
import type { GameState } from "../game/types";

function make_game_store() {
  const resumed = resume_game(load_state() ?? create_initial_state());
  let state = $state<GameState>(resumed.state);
  let valid_actions = $state<Action[]>(resumed.actions);
  let no_moves_last_roll = $state(false);
  let last_message = $state("");

  function roll() {
    if (!can_roll(state)) return;
    no_moves_last_roll = false;
    last_message = "";

    const roller_index = state.current_player;
    state = roll_for_current_player($state.snapshot(state));

    if (state.shell_value === null) {
      // forfeited via three-in-a-row
      valid_actions = [];
      last_message = `${state.players[roller_index].name} rolled Chowka/Ashta 3 times — turn forfeited.`;
      save_state(state);
      return;
    }

    const settled = resume_game(state);
    state = settled.state;
    valid_actions = settled.actions;
    if (state.current_player !== roller_index) {
      no_moves_last_roll = true;
      last_message = "No valid moves — turn passed.";
    } else if (valid_actions.length === 0) {
      last_message = "No move for this roll — roll again or use another pending roll.";
    }
    save_state(state);
  }

  function choose(action: Action) {
    const actor_index = state.current_player;
    const result = play_action($state.snapshot(state), action);
    const settled = resume_game(result.state);
    state = settled.state;
    valid_actions = settled.actions;
    no_moves_last_roll = false;

    const actor_name = state.players[actor_index].name;
    if (state.winner !== null) {
      last_message = `${actor_name} wins!`;
    } else if (result.captured_player_index !== null) {
      const victim_name = state.players[result.captured_player_index].name;
      last_message = `${actor_name} captured ${victim_name}'s ${result.captured_count === 1 ? "piece" : `${result.captured_count} pieces`} — extra turn!`;
    } else if (result.reached_home) {
      last_message = `${actor_name} brought a piece home — extra turn!`;
    } else {
      last_message = "";
    }
    save_state(state);
  }

  function use_roll(index: number) {
    const settled = resume_game(select_roll($state.snapshot(state), index));
    state = settled.state;
    valid_actions = settled.actions;
    last_message = "";
    save_state(state);
  }

  function restart() {
    state = create_initial_state();
    valid_actions = [];
    no_moves_last_roll = false;
    last_message = "";
    clear_state();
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
    get last_message() {
      return last_message;
    },
    roll,
    use_roll,
    choose,
    restart,
  };
}

export const game_store = make_game_store();
