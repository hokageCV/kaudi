import assert from "node:assert/strict";
import { test } from "node:test";
import { choose_computer_step } from "../src/lib/game/computer";
import { create_initial_state, play_action, resume_game, select_roll } from "../src/lib/game/game";
import { HOME_INDEX } from "../src/lib/game/constants";

function computer_game() {
  const state = create_initial_state(2);
  state.players[1].controller = "computer";
  state.current_player = 1;
  return state;
}

test("computer waits for its turn and rolls when no score is selected", () => {
  const state = computer_game();
  assert.deepEqual(choose_computer_step(state), { kind: "roll" });
  state.current_player = 0;
  assert.equal(choose_computer_step(state), null);
});

test("computer chooses a capture over an ordinary move", () => {
  const state = computer_game();
  state.shell_value = 1;
  state.players[0].pieces[0].progress = 9; // bottom's first non-house square
  for (const piece of state.players[1].pieces.slice(1)) piece.progress = 2;
  assert.deepEqual(choose_computer_step(state), {
    kind: "move",
    action: { kind: "move", piece_id: "p1-0", target_progress: 1 },
  });
});

test("finishing takes priority over a capture, including on the winning move", () => {
  const state = computer_game();
  state.shell_value = 1;
  state.players[1].has_captured = true;
  state.players[1].pieces[1].progress = HOME_INDEX - 1;
  state.players[0].pieces[0].progress = 9;
  assert.deepEqual(choose_computer_step(state), {
    kind: "move",
    action: { kind: "move", piece_id: "p1-1", target_progress: HOME_INDEX },
  });

  for (const piece of state.players[1].pieces) piece.progress = HOME_INDEX;
  state.players[1].pieces[1].progress = HOME_INDEX - 1;
  assert.deepEqual(choose_computer_step(state), {
    kind: "move",
    action: { kind: "move", piece_id: "p1-1", target_progress: HOME_INDEX },
  });
  const step = choose_computer_step(state)!;
  if (step.kind !== "move") throw new Error("expected a move");
  assert.equal(play_action(state, step.action).state.winner, 1);
});

test("equally ranked moves use the supplied random source", () => {
  const state = computer_game();
  state.shell_value = 1;
  assert.deepEqual(choose_computer_step(state, () => 0.99), {
    kind: "move",
    action: { kind: "move", piece_id: "p1-3", target_progress: 1 },
  });
});

test("computer selects a playable pending roll before tossing again", () => {
  const state = computer_game();
  state.players[1].has_captured = true;
  for (const piece of state.players[1].pieces) piece.progress = HOME_INDEX - 1;
  state.shell_value = 2;
  state.banked_rolls = [{ value: 1, faces: [true, false, false, false] }];
  state.extra_turn_queue = 1;
  assert.deepEqual(choose_computer_step(state), { kind: "select", index: 0 });
  assert.equal(choose_computer_step(select_roll(state, 0))?.kind, "move");
});

test("resuming a saved computer roll permits the next action and bonus turns", () => {
  const state = computer_game();
  state.shell_value = 4;
  state.extra_turn_queue = 1;
  const resumed = resume_game(state);
  const step = choose_computer_step(resumed.state, () => 0);
  assert.equal(step?.kind, "move");
  if (!step || step.kind !== "move") throw new Error("expected a move");
  const next = play_action(resumed.state, step.action).state;
  assert.equal(next.current_player, 1);
  assert.notEqual(choose_computer_step(next), null);
  next.winner = 1;
  assert.equal(choose_computer_step(next), null);
});
