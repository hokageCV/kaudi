import {
  create_initial_state,
  roll_for_current_player,
  get_valid_actions,
  play_action,
  can_roll,
  resume_game,
  select_roll,
} from "../src/lib/game/game";

function simulate_one_game(player_count: number, max_rolls = 20000): { rolls: number; winner: number | null } {
  let state = create_initial_state(player_count);
  let rolls = 0;

  while (state.winner === null && rolls < max_rolls) {
    if (can_roll(state) && (state.shell_value === null || Math.random() < 0.5)) {
      state = resume_game(roll_for_current_player(state)).state;
      rolls++;
      continue;
    }

    if (state.banked_rolls.length > 0 && Math.random() < 0.5) {
      state = select_roll(state, Math.floor(Math.random() * state.banked_rolls.length));
    }

    const actions = get_valid_actions(state);
    if (actions.length === 0) {
      state = resume_game(state).state;
      continue;
    }

    const chosen = actions[Math.floor(Math.random() * actions.length)];
    state = resume_game(play_action(state, chosen).state).state;
  }

  return { rolls, winner: state.winner };
}

const GAMES = 200;
let wins = 0;
let max_rolls_seen = 0;
let timeouts = 0;

for (let i = 0; i < GAMES; i++) {
  const result = simulate_one_game(2 + i % 3);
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
