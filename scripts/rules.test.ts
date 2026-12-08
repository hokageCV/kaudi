import assert from "node:assert/strict";
import { test } from "node:test";
import {
  create_initial_state,
  get_valid_actions,
  play_action,
  roll_for_current_player,
} from "../src/lib/game/game";
import { advance_progress } from "../src/lib/game/movement";
import { roll_shells } from "../src/lib/game/shells";

test("four and eight allow entry and grant another roll", () => {
  for (const value of [4, 8]) {
    const state = create_initial_state();
    state.shell_value = value;
    assert.equal(get_valid_actions(state).length, 4);
    const next = play_action(state, { kind: "enter", piece_id: "p0-0" }).state;
    assert.equal(next.players[0].pieces[0].progress, 0);
    assert.equal(next.current_player, 0);
    assert.equal(next.shell_value, null);
  }
});

test("ordinary rolls cannot enter, and move the turn after an action", () => {
  const state = create_initial_state();
  state.shell_value = 2;
  assert.deepEqual(get_valid_actions(state), []);
  state.players[0].pieces[0].progress = 0;
  assert.deepEqual(get_valid_actions(state), [
    { kind: "move", piece_id: "p0-0", target_progress: 2 },
  ]);
  const next = play_action(state, get_valid_actions(state)[0]).state;
  assert.equal(next.current_player, 1);
  assert.equal(next.players[0].pieces[0].progress, 2);
});

test("safe cells allow opponents to coexist without capture", () => {
  const state = create_initial_state();
  state.shell_value = 4;
  state.players[1].pieces[0].progress = 12; // top entry safe cell
  const result = play_action(state, { kind: "enter", piece_id: "p0-0" });
  assert.equal(result.captured_player_index, null);
  assert.equal(result.state.players[1].pieces[0].progress, 12);
});

test("a lone opponent is captured; a two-piece stack blocks landing", () => {
  const state = create_initial_state();
  state.shell_value = 1;
  state.players[0].pieces[0].progress = 0;
  state.players[1].pieces[0].progress = 13; // top-left-of-entry, non-safe
  const action = { kind: "move" as const, piece_id: "p0-0", target_progress: 1 };

  const result = play_action(state, action);
  assert.equal(result.captured_player_index, 1);
  assert.equal(result.state.players[1].pieces[0].progress, -1);
  assert.equal(result.state.players[0].has_captured, true);
  assert.equal(result.state.current_player, 0);

  state.players[1].pieces[1].progress = 13;
  assert.deepEqual(get_valid_actions(state), []);
  assert.throws(() => play_action(state, action), /invalid action/);
});

test("own pieces may stack on ordinary cells", () => {
  const state = create_initial_state();
  state.shell_value = 1;
  state.players[0].pieces[0].progress = 0;
  state.players[0].pieces[1].progress = 1;
  const result = play_action(state, { kind: "move", piece_id: "p0-0", target_progress: 1 });
  assert.equal(result.state.players[0].pieces[0].progress, 1);
  assert.equal(result.state.players[0].pieces[1].progress, 1);
});

test("home stretch requires a capture and an exact finish", () => {
  const state = create_initial_state();
  const piece = state.players[0].pieces[0];
  piece.progress = 15;
  assert.equal(advance_progress(piece, 2, false), 1); // circle again
  assert.equal(advance_progress(piece, 2, true), 17);
  piece.progress = 16;
  assert.equal(advance_progress(piece, 2, true), null);

  state.players[0].has_captured = true;
  state.shell_value = 1;
  for (const p of state.players[0].pieces) p.progress = 17;
  piece.progress = 16;
  const result = play_action(state, { kind: "move", piece_id: "p0-0", target_progress: 17 });
  assert.equal(result.reached_home, true);
  assert.equal(result.state.winner, 0);
});

test("three consecutive bonus rolls forfeit the turn", () => {
  const random = Math.random;
  Math.random = () => 0; // all four shells up => 4
  try {
    let state = create_initial_state();
    for (let i = 0; i < 2; i++) {
      state = roll_for_current_player(state);
      assert.equal(state.shell_value, 4);
      state = play_action(state, { kind: "enter", piece_id: `p0-${i}` }).state;
    }
    state = roll_for_current_player(state);
    assert.equal(state.current_player, 1);
    assert.equal(state.shell_value, null);
    assert.equal(state.streak_count, 0);
  } finally {
    Math.random = random;
  }
});

test("shell rolls only produce the documented values", () => {
  for (let i = 0; i < 100; i++) {
    const roll = roll_shells();
    assert.equal(roll.value, roll.up_count === 0 ? 8 : roll.up_count);
  }
});
