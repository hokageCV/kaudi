import assert from "node:assert/strict";
import { test } from "node:test";
import { can_roll, continue_after_win, create_initial_state, play_action, resume_game, roll_for_current_player, select_roll } from "../src/lib/game/game";
import { choose_computer_step } from "../src/lib/game/computer";
import { load_state, save_state } from "../src/lib/game/storage";
import { HOME_INDEX, PATH_VERSION, STATE_VERSION } from "../src/lib/game/constants";

const values = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  },
  configurable: true,
});

test("a host can resume a six-phone game with pending rolls and the same legal moves", () => {
  const state = create_initial_state(6);
  state.wifi = true;
  state.current_player = 5;
  const bonus = roll_for_current_player(state, { value: 4, full_faces: [true, true, true, true] });
  const turn = roll_for_current_player(bonus, { value: 1, full_faces: [false, true, true, true] });
  save_state(turn);
  const restored = load_state();
  assert.ok(restored);
  assert.deepEqual(resume_game(restored), resume_game(turn));
});

test("a saved roll restores its available moves", () => {
  values.clear();
  const state = create_initial_state();
  state.shell_value = 3;
  save_state(state);

  const restored = load_state();
  assert.ok(restored);
  const resumed = resume_game(restored);
  assert.equal(resumed.state.current_player, 0);
  assert.equal(resumed.actions.length, 4); // 3 is odd: no pair move
  assert.ok(resumed.actions.every((action) =>
    action.kind === "move" && action.target_progress === 3));
});

test("post-win play survives reload, skips finished seats, and lets the last player finish", () => {
  values.clear();
  const state = create_initial_state(3);
  for (const player of state.players) {
    for (const piece of player.pieces) piece.progress = HOME_INDEX;
    player.pieces[0].progress = HOME_INDEX - 1;
  }
  state.players[2].controller = "computer";
  state.players[2].pieces[0].progress = 15;
  const one = { value: 1, full_faces: [false, true, true, true] };
  const eight = { value: 8, full_faces: [false, false, false, false] };
  const first_finish = { kind: "move", piece_id: "p0-0", target_progress: HOME_INDEX } as const;
  const second_finish = { ...first_finish, piece_id: "p1-0" };

  const win = play_action(roll_for_current_player(roll_for_current_player(state, eight), one), first_finish).state;
  save_state(win);
  const restored_win = load_state();
  assert.ok(restored_win);
  assert.equal(can_roll(restored_win), false);
  const continued = continue_after_win(resume_game(restored_win).state);
  assert.equal(continued.current_player, 1);
  assert.equal(continued.shell_value, null);
  assert.equal(continued.extra_turn_queue, 0);
  assert.deepEqual(continued.banked_rolls, []);

  const overshoot = roll_for_current_player(continued, { value: 2, full_faces: [false, false, true, true] });
  assert.equal(resume_game(overshoot).state.current_player, 2);
  const passed = resume_game({ ...overshoot, pass_turn_if_no_moves: false }).state;
  assert.equal(passed.current_player, 2);
  assert.equal(passed.shell_value, null);
  assert.equal(can_roll(passed), true);

  const last_turn = play_action(roll_for_current_player(continued, one), second_finish).state;
  save_state(last_turn);
  const restored_turn = load_state();
  assert.ok(restored_turn);
  assert.equal(restored_turn.winner, 0);
  assert.equal(restored_turn.current_player, 2);
  assert.deepEqual(choose_computer_step(restored_turn), { kind: "roll" });

  const inner_entry = { kind: "move", piece_id: "p2-0", target_progress: 16 } as const;
  const after_entry = play_action(roll_for_current_player(restored_turn, one), inner_entry).state;
  assert.equal(after_entry.current_player, 2); // Skip both finished players on wraparound.
  assert.equal(after_entry.players[2].has_captured, false);
  const final_roll = roll_for_current_player(after_entry, eight);
  const step = choose_computer_step(final_roll);
  assert.equal(step?.kind, "move");
  if (step?.kind !== "move") throw new Error("expected a finishing move");
  const complete = play_action(final_roll, step.action).state;
  assert.equal(complete.winner, 0);
  assert.equal(complete.players[2].pieces[0].progress, HOME_INDEX);
  assert.equal(can_roll(complete), false);
  assert.equal(choose_computer_step(complete), null);
});

test("an even saved roll restores the option to start a pair", () => {
  values.clear();
  const state = create_initial_state();
  state.shell_value = 4;
  save_state(state);
  const restored = load_state();
  assert.ok(restored);
  assert.deepEqual(restored.pairs, []);
  assert.equal(resume_game(restored).actions.filter((action) =>
    action.kind === "start_pair" && action.target_progress === 2).length, 6);
});

test("old saves infer cowrie faces from their saved score", () => {
  values.clear();
  const old_save = JSON.parse(JSON.stringify(create_initial_state()));
  delete old_save.shell_faces;
  old_save.shell_value = 8;
  values.set("kaudi-save", JSON.stringify(old_save));
  assert.deepEqual(load_state()?.shell_faces, [false, false, false, false]);

  old_save.shell_value = 3;
  values.set("kaudi-save", JSON.stringify(old_save));
  assert.deepEqual(load_state()?.shell_faces, [true, false, false, false]);
});

test("a saved toss keeps the actual cowrie faces", () => {
  values.clear();
  const state = create_initial_state();
  state.shell_value = 2;
  state.shell_faces = [false, true, false, true];
  save_state(state);
  assert.deepEqual(load_state()?.shell_faces, [false, true, false, true]);
});

test("custom player names and colors survive a saved game", () => {
  values.clear();
  const state = create_initial_state();
  state.players[0].name = "Ada";
  state.players[0].color = "#4f9b72";
  save_state(state);
  const restored = load_state();
  assert.equal(restored?.players[0].name, "Ada");
  assert.equal(restored?.players[0].color, "#4f9b72");
});

test("piece shapes survive reload and older saves default to buttons", () => {
  values.clear();
  const state = create_initial_state(2);
  state.players[0].shape = "stone";
  state.players[1].shape = "shell";
  save_state(state);
  assert.deepEqual(load_state()?.players.map((player) => player.shape), ["stone", "shell"]);

  const legacy = JSON.parse(JSON.stringify(state));
  for (const player of legacy.players) delete player.shape;
  values.set("kaudi-save", JSON.stringify(legacy));
  assert.deepEqual(load_state()?.players.map((player) => player.shape), ["button", "button"]);

  legacy.players[0].shape = "unknown";
  values.set("kaudi-save", JSON.stringify(legacy));
  assert.equal(load_state(), null);
});

test("computer controller survives reload; old saves default to human", () => {
  values.clear();
  const state = create_initial_state(2);
  state.players[1].controller = "computer";
  state.current_player = 1;
  state.shell_value = 2;
  save_state(state);
  assert.equal(load_state()?.players[1].controller, "computer");
  assert.equal(resume_game(load_state()!).state.current_player, 1);

  const legacy = JSON.parse(JSON.stringify(state));
  for (const player of legacy.players) delete player.controller;
  values.set("kaudi-save", JSON.stringify(legacy));
  assert.deepEqual(load_state()?.players.map((player) => player.controller), ["human", "human"]);
});

test("multiple computer seats survive reload on square and polygon boards", () => {
  for (const count of [2, 4, 5, 6]) {
    values.clear();
    const state = create_initial_state(count);
    for (const player of state.players.slice(1)) player.controller = "computer";
    state.current_player = count - 1;
    state.shell_value = 2;
    save_state(state);

    const restored = load_state();
    assert.ok(restored);
    assert.deepEqual(restored.players.map((player) => player.controller),
      ["human", ...Array(count - 1).fill("computer")]);
    assert.equal(resume_game(restored).state.current_player, count - 1);
  }
});

test("saved games need a human seat", () => {
  values.clear();
  const state = create_initial_state(5);
  for (const player of state.players) player.controller = "computer";
  save_state(state);
  assert.equal(load_state(), null);
});

test("unknown saved controllers are rejected", () => {
  values.clear();
  const state = create_initial_state(2);
  (state.players[1] as { controller: string }).controller = "robot";
  save_state(state);
  assert.equal(load_state(), null);
});

test("two- and three-player games resume with their chosen houses", () => {
  for (const count of [2, 3]) {
    values.clear();
    const state = create_initial_state(count);
    state.shell_value = 2;
    state.current_player = count - 1;
    save_state(state);
    const restored = load_state();
    assert.ok(restored);
    assert.equal(restored.players.length, count);
    assert.equal(restored.players[count - 1].pieces[0].seat_index, 2);
    assert.equal(resume_game(restored).actions.length > 0, true);
  }
});

test("existing four-player saves without seat indexes still load", () => {
  values.clear();
  const state = create_initial_state();
  for (const player of state.players) {
    for (const piece of player.pieces) delete piece.seat_index;
  }
  save_state(state);
  assert.equal(load_state()?.players.length, 4);
});

test("saved pieces cannot claim the wrong house", () => {
  values.clear();
  const state = create_initial_state(2);
  state.players[1].pieces[0].seat_index = 1;
  save_state(state);
  assert.equal(load_state(), null);
});

test("saved cowrie faces must agree with the score", () => {
  values.clear();
  const state = create_initial_state();
  state.shell_value = 8;
  state.shell_faces = [true, true, true, false];
  save_state(state);
  assert.equal(load_state(), null);
});

test("saved pending rolls must have matching cowrie faces", () => {
  values.clear();
  const state = create_initial_state();
  state.shell_value = 2;
  state.banked_rolls = [{ value: 4, faces: [false, false, false, true] }];
  save_state(state);
  assert.equal(load_state(), null);
});

test("a saved roll with no moves is handed to the next player", () => {
  const state = create_initial_state();
  state.shell_value = 2;
  state.players[0].has_captured = true;
  for (const piece of state.players[0].pieces) piece.progress = HOME_INDEX - 1;
  const resumed = resume_game(state);
  assert.equal(resumed.state.current_player, 1);
  assert.equal(resumed.state.shell_value, 2);
  assert.ok(resumed.actions.every((action) => action.piece_id.startsWith("p1-")));
  assert.ok(resumed.actions.length > 0);
});

test("a blocked bonus roll passes immediately, with the setup option controlling who gets the roll", () => {
  const state = create_initial_state(2, false);
  state.players[0].has_captured = true;
  for (const piece of state.players[0].pieces) piece.progress = HOME_INDEX;
  state.players[0].pieces[0].progress = HOME_INDEX - 1;
  state.shell_value = 8;
  state.shell_faces = [false, false, false, false];
  state.extra_turn_queue = 2;
  state.streak_count = 1;
  const four = { value: 4, full_faces: [true, true, true, true] };
  const blocked = roll_for_current_player(state, four);

  save_state(blocked);
  const restored = load_state();
  assert.ok(restored);
  assert.equal(restored.pass_turn_if_no_moves, false);
  const resumed = resume_game(restored);
  assert.equal(resumed.state.current_player, 1);
  assert.equal(resumed.state.shell_value, null);
  assert.equal(resumed.state.shell_faces, null);
  assert.deepEqual(resumed.state.banked_rolls, []);
  assert.equal(resumed.state.extra_turn_queue, 0);
  assert.equal(resumed.state.streak_count, 0);
  assert.deepEqual(resumed.actions, []);
  assert.equal(can_roll(resumed.state), true);

  const legacy = JSON.parse(JSON.stringify(blocked));
  delete legacy.pass_turn_if_no_moves;
  values.set("kaudi-save", JSON.stringify(legacy));
  const restored_legacy = load_state();
  assert.ok(restored_legacy);
  assert.equal(restored_legacy.pass_turn_if_no_moves, true);
  const received = resume_game(restored_legacy);
  assert.equal(received.state.current_player, 1);
  assert.equal(received.state.shell_value, 4);
  assert.deepEqual(received.state.shell_faces, four.full_faces);
  assert.deepEqual(received.state.banked_rolls, []);
  assert.equal(received.state.extra_turn_queue, 1);
  assert.equal(received.state.streak_count, 0);
  assert.ok(received.actions.length > 0);
  save_state(received.state);
  assert.deepEqual(resume_game(load_state()!), received);
});

test("if the next player cannot use the roll, they start with their own toss", () => {
  values.clear();
  const state = create_initial_state(3);
  for (const player of state.players.slice(0, 2)) {
    player.has_captured = true;
    for (const piece of player.pieces) piece.progress = HOME_INDEX;
    player.pieces[0].progress = HOME_INDEX - 1;
  }
  state.shell_value = 2;
  state.shell_faces = [true, false, true, false];
  save_state(state);

  const restored = load_state();
  assert.ok(restored);
  const next = resume_game(restored).state;
  assert.equal(next.current_player, 1);
  assert.equal(next.shell_value, null);
  assert.equal(can_roll(next), true);
});

test("saved pending rolls remain selectable in either order", () => {
  values.clear();
  const state = create_initial_state();
  state.shell_value = 2;
  state.shell_faces = [true, false, true, false];
  state.banked_rolls = [{ value: 4, faces: [true, true, true, true] }];
  save_state(state);
  const restored = load_state();
  assert.ok(restored);
  assert.deepEqual(restored.banked_rolls, state.banked_rolls);
  const selected = select_roll(restored, 0);
  assert.equal(selected.shell_value, 4);
  assert.deepEqual(selected.shell_faces, [true, true, true, true]);
  assert.deepEqual(selected.banked_rolls, [{ value: 2, faces: [true, false, true, false] }]);
  assert.equal(resume_game(selected).actions.filter((action) => action.kind === "start_pair").length, 6);
});

test("loading an old unspent bonus roll credits its extra toss", () => {
  values.clear();
  const old_save = JSON.parse(JSON.stringify(create_initial_state()));
  delete old_save.banked_rolls;
  old_save.shell_value = 4;
  values.set("kaudi-save", JSON.stringify(old_save));
  assert.equal(load_state()?.extra_turn_queue, 1);
});

test("an unusable roll stays banked while another roll can move", () => {
  const state = create_initial_state();
  state.players[0].has_captured = true;
  for (const piece of state.players[0].pieces) piece.progress = HOME_INDEX - 1;
  state.shell_value = 4;
  state.banked_rolls = [{ value: 1, faces: [true, false, false, false] }];
  const resumed = resume_game(state);
  assert.equal(resumed.state.current_player, 0);
  assert.equal(resumed.state.shell_value, 1);
  assert.equal(resumed.actions.length, 4);
  assert.deepEqual(resumed.state.banked_rolls.map((roll) => roll.value), [4]);
});

test("invalid and outdated saves are ignored", () => {
  values.clear();
  values.set("kaudi-save", "{bad json");
  assert.equal(load_state(), null);

  values.set("kaudi-save", JSON.stringify({ ...create_initial_state(), players: [] }));
  assert.equal(load_state(), null);

  const state = create_initial_state();
  state.players[0].pieces[0].progress = 99;
  save_state(state);
  assert.equal(load_state(), null);
});

test("existing saves restore pairs from pieces already sharing a non-house square", () => {
  values.clear();
  const state = create_initial_state();
  state.players[0].pieces[0].progress = 1;
  state.players[0].pieces[1].progress = 1;
  const old_save = JSON.parse(JSON.stringify(state));
  delete old_save.pairs;
  values.set("kaudi-save", JSON.stringify(old_save));
  assert.deepEqual(load_state()?.pairs, [["p0-0", "p0-1"]]);
});

test("saved pairs already on a house detach and can start a new pair on an even roll", () => {
  values.clear();
  const state = create_initial_state();
  state.players[0].pieces[0].progress = 4;
  state.players[0].pieces[1].progress = 4;
  state.pairs = [["p0-0", "p0-1"]];
  state.shell_value = 8;
  save_state(state);
  const restored = load_state();
  assert.ok(restored);
  assert.deepEqual(restored.pairs, []);
  assert.equal(restored.players[0].pieces[0].progress, 4);
  assert.equal(restored.players[0].pieces[1].progress, 4);
  assert.ok(resume_game(restored).actions.some((action) =>
    action.kind === "start_pair" && action.piece_id === "p0-0" &&
    action.partner_id === "p0-1" && action.target_progress === 8));
});

test("impossible saved pairs are rejected", () => {
  values.clear();
  const state = create_initial_state();
  state.players[0].pieces[0].progress = 1;
  state.players[0].pieces[1].progress = 2;
  state.pairs = [["p0-0", "p0-1"]];
  save_state(state);
  assert.equal(load_state(), null);
});

test("old saves keep finished pieces and their old inner-square position", () => {
  values.clear();
  const old_save = JSON.parse(JSON.stringify(create_initial_state()));
  delete old_save.path_version;
  old_save.players[0].pieces[0].progress = 16;
  old_save.players[0].pieces[1].progress = 17;
  values.set("kaudi-save", JSON.stringify(old_save));

  const restored = load_state();
  assert.ok(restored);
  assert.equal(restored.path_version, PATH_VERSION);
  assert.equal(restored.players[0].pieces[0].progress, HOME_INDEX - 1);
  assert.equal(restored.players[0].pieces[1].progress, HOME_INDEX);
});

test("old waiting pieces and captured pieces migrate to their starting house", () => {
  values.clear();
  const old_save = JSON.parse(JSON.stringify(create_initial_state()));
  delete old_save.state_version;
  old_save.players[0].pieces[0].progress = -1;
  old_save.players[1].pieces[2].progress = -1;
  values.set("kaudi-save", JSON.stringify(old_save));

  const restored = load_state();
  assert.ok(restored);
  assert.equal(restored.state_version, STATE_VERSION);
  assert.equal(restored.players[0].pieces[0].progress, 0);
  assert.equal(restored.players[1].pieces[2].progress, 0);
});
