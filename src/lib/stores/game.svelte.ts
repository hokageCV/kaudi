import {
  create_initial_state,
  roll_for_current_player,
  play_action,
  resume_game,
  can_roll,
  select_roll,
  continue_after_win,
  get_valid_actions,
} from "../game/game";
import { save_state, load_state, clear_state } from "../game/storage";
import { COLOR_CHOICES, PIECE_SHAPES } from "../game/constants";
import { player_has_finished, type Action } from "../game/rules";
import type { GameState, Player } from "../game/types";
import { play_sound } from "../game/sounds";
import { roll_shells } from "../game/shells";

export function make_game_store(persistent = true) {
  const saved = persistent ? load_state() : null;
  const resumed = resume_game(saved ?? create_initial_state());
  let state = $state<GameState>(resumed.state);
  let valid_actions = $state<Action[]>(resumed.actions);
  let has_saved_game = $state(saved !== null);
  let no_moves_last_roll = $state(false);
  let last_message = $state("");

  function persist() {
    if (!persistent) return;
    save_state(state);
    has_saved_game = true;
  }

  function receive(snapshot: GameState, message: string) {
    state = snapshot;
    valid_actions = get_valid_actions(snapshot);
    last_message = message;
  }

  function blocked_turn_message(previous_player: number): string {
    if (state.current_player === previous_player) return "No valid moves — roll again.";
    if (state.shell_value === null) return "No valid moves — turn passed.";
    return `No valid moves — ${state.players[state.current_player].name} gets the ${state.shell_value} as an extra roll.`;
  }

  function roll(toss?: ReturnType<typeof roll_shells>) {
    if (!can_roll(state)) return;
    no_moves_last_roll = false;
    last_message = "";

    const roller_index = state.current_player;
    const rolled = roll_for_current_player($state.snapshot(state), toss);

    if (rolled.shell_value === null) {
      // forfeited via three-in-a-row
      play_sound("forfeit");
      state = rolled;
      valid_actions = [];
      last_message = `${state.players[roller_index].name} rolled Chowka/Ashta 3 times — turn forfeited.`;
      persist();
      return;
    }

    const settled = resume_game(rolled);
    state = settled.state;
    valid_actions = settled.actions;
    if (state.current_player !== roller_index || state.shell_value === null) {
      no_moves_last_roll = true;
      last_message = blocked_turn_message(roller_index);
    } else if (valid_actions.length === 0) {
      last_message = "No move for this roll — roll again or use another pending roll.";
    }
    persist();
  }

  function choose(action: Action) {
    const actor_index = state.current_player;
    const previous_winner = state.winner;
    const result = play_action($state.snapshot(state), action);
    const settled = resume_game(result.state);
    state = settled.state;
    valid_actions = settled.actions;
    no_moves_last_roll = false;

    const actor_name = state.players[actor_index].name;
    if (state.winner !== previous_winner) {
      play_sound("win");
      last_message = `${actor_name} wins!`;
    } else if (result.reached_home && player_has_finished(state, actor_index)) {
      play_sound("home");
      last_message = `${actor_name} brought all their pieces home!`;
    } else if (result.captured_player_index !== null) {
      play_sound("capture");
      const victim_name = state.players[result.captured_player_index].name;
      last_message = `${actor_name} captured ${victim_name}'s ${result.captured_count === 1 ? "piece" : `${result.captured_count} pieces`} — ${result.captured_count === 1 ? "extra turn" : `${result.captured_count} extra turns`}!`;
    } else if (result.reached_home) {
      play_sound("home");
      const pair_finished = action.kind !== "move";
      last_message = `${actor_name} brought ${pair_finished ? "two pieces" : "a piece"} home — ${pair_finished ? "2 extra turns" : "extra turn"}!`;
    } else {
      play_sound("move");
      last_message = "";
    }
    if (state.winner === previous_winner && result.state.shell_value !== null &&
        (state.shell_value === null || state.current_player !== actor_index)) {
      last_message = blocked_turn_message(actor_index);
    }
    persist();
  }

  function keep_playing() {
    const snapshot = $state.snapshot(state);
    if (snapshot.winner === null) return;
    const next = continue_after_win(snapshot);
    if (next === snapshot) return;
    state = next;
    valid_actions = [];
    no_moves_last_roll = false;
    last_message = `${snapshot.players[snapshot.winner].name} won. Play continues.`;
    persist();
  }

  function use_roll(index: number) {
    const settled = resume_game(select_roll($state.snapshot(state), index));
    state = settled.state;
    valid_actions = settled.actions;
    last_message = "";
    persist();
  }

  function start_game(
    players: Pick<Player, "name" | "color" | "shape" | "controller">[],
    pass_turn_if_no_moves = true,
    wifi = false,
  ) {
    if (players.length < 2 || players.length > 6 ||
        !players.some((player) => player.controller === "human") ||
        players.some((player) => player.controller !== "human" && player.controller !== "computer") ||
        players.some((player) => !player.name.trim() || player.name.trim().length > 20 ||
          !COLOR_CHOICES.includes(player.color as typeof COLOR_CHOICES[number]) ||
          !PIECE_SHAPES.includes(player.shape)) ||
        new Set(players.map((player) => player.name.trim().toLocaleLowerCase())).size !== players.length ||
        new Set(players.map((player) => player.color)).size !== players.length) {
      throw new Error("2–6 players with distinct names and colors are required");
    }
    const next = create_initial_state(players.length, pass_turn_if_no_moves);
    if (wifi) next.wifi = true;
    for (let index = 0; index < players.length; index++) {
      next.players[index].name = players[index].name.trim();
      next.players[index].color = players[index].color;
      next.players[index].shape = players[index].shape;
      next.players[index].controller = players[index].controller;
    }
    state = next;
    valid_actions = [];
    no_moves_last_roll = false;
    last_message = "";
    persist();
  }

  function restart() {
    state = create_initial_state();
    valid_actions = [];
    no_moves_last_roll = false;
    last_message = "";
    if (persistent) clear_state();
    has_saved_game = false;
  }

  return {
    get state() {
      return state;
    },
    get has_saved_game() {
      return has_saved_game;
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
    receive,
    use_roll,
    choose,
    keep_playing,
    restart,
    start_game,
  };
}

export const game_store = make_game_store();
