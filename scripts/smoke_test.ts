import {
  create_initial_state,
  roll_for_current_player,
  get_valid_actions,
  play_action,
  skip_empty_roll,
} from "../src/lib/game/game";

function simulate_one_game(max_rolls = 20000): { rolls: number; winner: number | null } {
  let state = create_initial_state();
  let rolls = 0;

  while (state.winner === null && rolls < max_rolls) {
    state = roll_for_current_player(state);
    rolls++;
    if (state.shell_value === null) continue; // forfeited turn

    const actions = get_valid_actions(state);
    if (actions.length === 0) {
      state = skip_empty_roll(state);
      continue;
    }

    const chosen = actions[Math.floor(Math.random() * actions.length)];
    state = play_action(state, chosen).state;
  }

  return { rolls, winner: state.winner };
}

const GAMES = 200;
let wins = 0;
let max_rolls_seen = 0;
let timeouts = 0;

for (let i = 0; i < GAMES; i++) {
  const result = simulate_one_game();
  if (result.winner !== null) {
    wins++;
    max_rolls_seen = Math.max(max_rolls_seen, result.rolls);
  } else {
    timeouts++;
  }
}

console.log(`games: ${GAMES}, finished: ${wins}, timeouts: ${timeouts}`);
console.log(`max rolls to finish a game: ${max_rolls_seen}`);

if (timeouts > 0) {
  console.error("FAIL: some games never finished — possible engine bug");
  process.exit(1);
}
console.log("OK: all simulated games completed without crashing");
