import assert from "node:assert/strict";
import { test } from "node:test";
import {
  create_initial_state,
  get_valid_actions,
  play_action,
  roll_for_current_player,
  select_roll,
  can_roll,
  resume_game,
} from "../src/lib/game/game";
import { advance_progress, coord_for_piece } from "../src/lib/game/movement";
import { roll_shells } from "../src/lib/game/shells";
import { path_for_player } from "../src/lib/game/path";
import { HOME_INDEX } from "../src/lib/game/constants";

test("two players start opposite and alternate turns", () => {
  const state = create_initial_state(2);
  assert.deepEqual(state.players.map((player) => coord_for_piece(player.pieces[0])), [
    { row: 0, col: 2 },
    { row: 4, col: 2 },
  ]);
  state.shell_value = 2;
  const second_turn = play_action(state, { kind: "move", piece_id: "p0-0", target_progress: 2 }).state;
  assert.equal(second_turn.current_player, 1);
  second_turn.shell_value = 1;
  const first_turn = play_action(second_turn, { kind: "move", piece_id: "p1-0", target_progress: 1 }).state;
  assert.equal(first_turn.current_player, 0);
  assert.deepEqual(coord_for_piece(first_turn.players[1].pieces[0]), path_for_player(2)[1]);
});

test("three players use top, left, and bottom houses", () => {
  const state = create_initial_state(3);
  assert.deepEqual(state.players.map((player) => coord_for_piece(player.pieces[0])), [
    { row: 0, col: 2 },
    { row: 2, col: 0 },
    { row: 4, col: 2 },
  ]);
});

test("all rolls move pieces directly from their starting house", () => {
  for (const value of [1, 2, 3, 4, 8]) {
    const state = create_initial_state();
    state.shell_value = value;
    if (value === 4 || value === 8) state.extra_turn_queue = 1; // bonus earned on toss
    assert.equal(get_valid_actions(state).filter((action) => action.kind === "move").length, 4);
    const next = play_action(state, {
      kind: "move", piece_id: "p0-0", target_progress: value,
    }).state;
    assert.equal(next.players[0].pieces[0].progress, value);
    assert.equal(next.current_player, value === 4 || value === 8 ? 0 : 1);
    assert.equal(next.shell_value, null);
  }
});

test("a normal roll moves a piece at the starting house and passes the turn", () => {
  const state = create_initial_state();
  state.shell_value = 2;
  assert.deepEqual(get_valid_actions(state).filter((action) => action.kind === "move"), state.players[0].pieces.map((piece) => ({
    kind: "move", piece_id: piece.id, target_progress: 2,
  })));
  const next = play_action(state, {
    kind: "move", piece_id: "p0-0", target_progress: 2,
  }).state;
  assert.equal(next.current_player, 1);
  assert.equal(next.players[0].pieces[0].progress, 2);
});

test("safe cells allow opponents to coexist without capture", () => {
  const state = create_initial_state();
  state.shell_value = 4;
  state.extra_turn_queue = 1;
  const result = play_action(state, {
    kind: "move", piece_id: "p0-0", target_progress: 4,
  }); // left player's starting house
  assert.equal(result.captured_player_index, null);
  assert.equal(result.state.players[1].pieces[0].progress, 0);
});

test("a lone opponent is captured; a single may coexist with an opposing pair", () => {
  const state = create_initial_state();
  state.shell_value = 1;
  state.players[0].pieces[0].progress = 0;
  state.players[1].pieces[0].progress = 13; // top-left-of-entry, non-safe
  const action = { kind: "move" as const, piece_id: "p0-0", target_progress: 1 };

  const result = play_action(state, action);
  assert.equal(result.captured_player_index, 1);
  assert.equal(result.state.players[1].pieces[0].progress, 0);
  assert.equal(result.state.players[0].has_captured, true);
  assert.equal(result.state.current_player, 0);
  result.state.current_player = 1;
  result.state.shell_value = 3;
  assert.ok(get_valid_actions(result.state).some((move) =>
    move.piece_id === "p1-0" && move.target_progress === 3));

  state.players[1].pieces[1].progress = 13;
  state.pairs.push(["p1-0", "p1-1"]);
  const coexist = play_action(state, action);
  assert.equal(coexist.captured_player_index, null);
  assert.equal(coexist.state.players[1].pieces[0].progress, 13);
  assert.equal(coexist.state.players[1].pieces[1].progress, 13);
  assert.equal(coexist.state.players[0].pieces[0].progress, 1);
});

test("two own pieces meeting off a house form a pair", () => {
  const state = create_initial_state();
  state.shell_value = 1;
  state.players[0].pieces[0].progress = 0;
  state.players[0].pieces[1].progress = 1;
  const result = play_action(state, { kind: "move", piece_id: "p0-0", target_progress: 1 });
  assert.equal(result.state.players[0].pieces[0].progress, 1);
  assert.equal(result.state.players[0].pieces[1].progress, 1);
  assert.deepEqual(result.state.pairs, [["p0-1", "p0-0"]]);
});

test("meeting on a marked house does not form a pair", () => {
  const state = create_initial_state();
  state.players[0].pieces[0].progress = 15;
  state.players[0].pieces[1].progress = 0;
  state.shell_value = 1;
  const next = play_action(state, { kind: "move", piece_id: "p0-0", target_progress: 0 }).state;
  assert.deepEqual(next.pairs, []);
});

test("pairs only move on even rolls, advancing half the value", () => {
  const state = create_initial_state();
  state.players[0].pieces[0].progress = 1;
  state.players[0].pieces[1].progress = 1;
  state.pairs.push(["p0-0", "p0-1"]);
  state.shell_value = 3;
  assert.deepEqual(get_valid_actions(state).filter((action) => action.kind === "move_pair"), []);

  for (const [value, target] of [[2, 2], [4, 3], [8, 5]]) {
    state.shell_value = value;
    assert.deepEqual(get_valid_actions(state).filter((action) => action.kind === "move_pair"), [
      { kind: "move_pair", piece_id: "p0-0", target_progress: target },
    ]);
  }
  state.shell_value = 2;
  const next = play_action(state, get_valid_actions(state)[0]).state;
  assert.equal(next.players[0].pieces[0].progress, 2);
  assert.equal(next.players[0].pieces[1].progress, 2);
  assert.deepEqual(next.pairs, [["p0-0", "p0-1"]]);
});

test("an even roll can move two starting pieces as a newly formed pair", () => {
  const state = create_initial_state();
  assert.deepEqual(get_valid_actions(state), []);
  state.shell_value = 4;
  state.extra_turn_queue = 1;
  const actions = get_valid_actions(state).filter((action) => action.kind === "start_pair");
  assert.equal(actions.length, 6);
  assert.ok(actions.every((action) => action.target_progress === 2));
  assert.throws(() => play_action(state, {
    kind: "start_pair", piece_id: "p0-0", partner_id: "p0-0", target_progress: 2,
  }), /invalid action/);
  assert.throws(() => play_action(state, {
    kind: "start_pair", piece_id: "p0-0", partner_id: "p1-0", target_progress: 2,
  }), /invalid action/);
  assert.throws(() => play_action(state, {
    kind: "start_pair", piece_id: "p0-0", partner_id: "p0-1", target_progress: 4,
  }), /invalid action/);

  const moved = play_action(state, actions[0]).state;
  assert.deepEqual(moved.pairs, [["p0-0", "p0-1"]]);
  assert.deepEqual(state.pairs, []);
  assert.equal(moved.players[0].pieces[0].progress, 2);
  assert.equal(moved.players[0].pieces[1].progress, 2);
  assert.equal(moved.current_player, 0);
});

test("odd rolls cannot start a pair, and fewer than two pieces at start cannot either", () => {
  const state = create_initial_state();
  state.shell_value = 3;
  assert.equal(get_valid_actions(state).some((action) => action.kind === "start_pair"), false);
  state.shell_value = 2;
  for (const piece of state.players[0].pieces.slice(1)) piece.progress = 1;
  assert.equal(get_valid_actions(state).some((action) => action.kind === "start_pair"), false);
});

test("a newly formed pair captures an opposing pair on its first move", () => {
  const state = create_initial_state();
  state.shell_value = 4;
  state.extra_turn_queue = 1; // credited when the 4 was tossed
  state.players[1].pieces[0].progress = 14; // top's outer square 2
  state.players[1].pieces[1].progress = 14;
  state.pairs.push(["p1-0", "p1-1"]);
  const result = play_action(state, {
    kind: "start_pair", piece_id: "p0-0", partner_id: "p0-1", target_progress: 2,
  });
  assert.equal(result.captured_count, 2);
  assert.deepEqual(result.state.pairs, [["p0-0", "p0-1"]]);
  assert.equal(result.state.players[1].pieces[0].progress, 0);
  assert.equal(result.state.players[1].pieces[1].progress, 0);
  assert.equal(result.state.extra_turn_queue, 2); // 4 already granted the first toss
});

test("a third piece can share a pair's square without joining it", () => {
  const state = create_initial_state();
  state.players[0].pieces[0].progress = 1;
  state.players[0].pieces[1].progress = 1;
  state.pairs.push(["p0-0", "p0-1"]);
  state.players[0].pieces[2].progress = 0;
  state.shell_value = 1;
  const next = play_action(state, { kind: "move", piece_id: "p0-2", target_progress: 1 }).state;
  assert.deepEqual(next.pairs, [["p0-0", "p0-1"]]);
  assert.equal(next.players[0].pieces[2].progress, 1);
});

test("a pair captures another pair, returning both victims to start", () => {
  const state = create_initial_state();
  state.players[0].pieces[0].progress = 1;
  state.players[0].pieces[1].progress = 1;
  state.pairs.push(["p0-0", "p0-1"]);
  state.players[1].pieces[0].progress = 12;
  state.players[1].pieces[1].progress = 12;
  state.pairs.push(["p1-0", "p1-1"]);
  state.current_player = 1;
  state.shell_value = 2;

  const result = play_action(state, {
    kind: "move_pair", piece_id: "p1-0", target_progress: 13,
  });
  assert.equal(result.captured_player_index, 0);
  assert.equal(result.state.players[0].pieces[0].progress, 0);
  assert.equal(result.state.players[0].pieces[1].progress, 0);
  assert.equal(result.state.players[1].pieces[0].progress, 13);
  assert.equal(result.state.players[1].pieces[1].progress, 13);
  assert.deepEqual(result.state.pairs, [["p1-0", "p1-1"]]);
  assert.equal(result.state.current_player, 1);
  assert.equal(result.state.extra_turn_queue, 2);
  const first_bonus = roll_for_current_player(result.state, {
    value: 1, full_faces: [false, true, true, true],
  });
  assert.equal(first_bonus.extra_turn_queue, 1);
  const second_bonus = roll_for_current_player(first_bonus, {
    value: 2, full_faces: [false, false, true, true],
  });
  assert.equal(second_bonus.extra_turn_queue, 0);
  assert.equal(second_bonus.current_player, 1);
});

test("a pair coexists with a single and both partners finish together", () => {
  const state = create_initial_state();
  state.players[0].pieces[0].progress = 0;
  state.players[0].pieces[1].progress = 0;
  state.pairs.push(["p0-0", "p0-1"]);
  state.players[1].pieces[0].progress = 13; // one step ahead of top entry
  state.shell_value = 2;
  const capture = play_action(state, {
    kind: "move_pair", piece_id: "p0-0", target_progress: 1,
  });
  assert.equal(capture.captured_count, 0);
  assert.equal(capture.state.players[1].pieces[0].progress, 13);
  assert.equal(capture.state.players[0].has_captured, false);
  assert.equal(capture.state.current_player, 1);

  const finish = create_initial_state();
  finish.players[0].has_captured = true;
  finish.players[0].pieces[0].progress = HOME_INDEX - 1;
  finish.players[0].pieces[1].progress = HOME_INDEX - 1;
  finish.pairs.push(["p0-0", "p0-1"]);
  finish.shell_value = 2;
  const home = play_action(finish, {
    kind: "move_pair", piece_id: "p0-0", target_progress: HOME_INDEX,
  });
  assert.equal(home.reached_home, true);
  assert.equal(home.state.players[0].pieces[0].progress, HOME_INDEX);
  assert.equal(home.state.players[0].pieces[1].progress, HOME_INDEX);
  assert.deepEqual(home.state.pairs, []);
  assert.equal(home.state.extra_turn_queue, 2);
  assert.equal(home.state.current_player, 0);
});

for (const third_owner of [0, 1, 2]) {
  test(`a pair plus a third piece owned by player ${third_owner} protects the whole square`, () => {
    const state = create_initial_state();
    state.players[1].pieces[0].progress = 13;
    state.players[1].pieces[1].progress = 13;
    state.pairs.push(["p1-0", "p1-1"]);
    const third_progress = [1, 13, 9][third_owner];
    state.players[third_owner].pieces[2].progress = third_progress;

    for (const action of [
      { kind: "move", piece_id: "p0-0", target_progress: 1 },
      { kind: "start_pair", piece_id: "p0-0", partner_id: "p0-1", target_progress: 1 },
    ] as const) {
      state.shell_value = action.kind === "move" ? 1 : 2;
      const result = play_action(state, action);
      assert.equal(result.captured_count, 0);
      assert.equal(result.state.players[0].pieces[0].progress, 1);
      assert.equal(result.state.players[1].pieces[0].progress, 13);
      assert.equal(result.state.players[1].pieces[1].progress, 13);
      assert.equal(result.state.players[third_owner].pieces[2].progress, third_progress);
      assert.equal(result.state.players[0].has_captured, false);
      assert.equal(result.state.extra_turn_queue, 0);
    }
  });
}

test("a pair finish on a 4 earns two tosses total", () => {
  const state = create_initial_state();
  state.players[0].has_captured = true;
  state.players[0].pieces[0].progress = HOME_INDEX - 2;
  state.players[0].pieces[1].progress = HOME_INDEX - 2;
  state.pairs.push(["p0-0", "p0-1"]);
  state.shell_value = 4;
  state.extra_turn_queue = 1;
  const result = play_action(state, {
    kind: "move_pair", piece_id: "p0-0", target_progress: HOME_INDEX,
  });
  assert.equal(result.state.extra_turn_queue, 2);
  assert.equal(result.state.current_player, 0);
});

test("a pair detaches immediately on any marked house", () => {
  for (const [progress, value, target] of [
    [3, 2, 4],  // left house
    [7, 2, 8],  // bottom house
    [11, 2, 12], // right house
    [15, 2, 0], // own house after an outer lap
  ]) {
    const state = create_initial_state();
    state.players[0].pieces[0].progress = progress;
    state.players[0].pieces[1].progress = progress;
    state.pairs.push(["p0-0", "p0-1"]);
    state.shell_value = value;
    const next = play_action(state, {
      kind: "move_pair", piece_id: "p0-0", target_progress: target,
    }).state;
    assert.deepEqual(next.pairs, []);
    assert.equal(next.players[0].pieces[0].progress, target);
    assert.equal(next.players[0].pieces[1].progress, target);
    next.current_player = 0;
    next.shell_value = 3;
    assert.ok(get_valid_actions(next).some((action) =>
      action.kind === "move" && action.piece_id === "p0-0"));
  }
});

test("an 8 can start a pair from another player's house and it splits at the next house", () => {
  const state = create_initial_state();
  for (const piece of state.players[0].pieces.slice(0, 3)) piece.progress = 4;
  state.shell_value = 3;
  assert.equal(get_valid_actions(state).some((action) => action.kind === "start_pair"), false);
  state.shell_value = null;
  const rolled = roll_for_current_player(state, {
    value: 8, full_faces: [false, false, false, false],
  });
  const actions = get_valid_actions(rolled).filter((action) => action.kind === "start_pair");
  assert.equal(actions.length, 3);
  assert.ok(actions.every((action) => action.target_progress === 8 &&
    action.piece_id !== "p0-3" && action.partner_id !== "p0-3"));

  const { state: next, captured_count } = play_action(rolled, actions[0]);
  assert.deepEqual(next.pairs, []);
  assert.equal(next.players[0].pieces[0].progress, 8);
  assert.equal(next.players[0].pieces[1].progress, 8);
  assert.equal(next.players[0].pieces[2].progress, 4);
  assert.equal(captured_count, 0);

  const rerolled = roll_for_current_player(next, {
    value: 2, full_faces: [false, false, true, true],
  });
  assert.ok(get_valid_actions(rerolled).some((action) =>
    action.kind === "start_pair" && action.piece_id === "p0-0" &&
    action.partner_id === "p0-1" && action.target_progress === 9));
});

test("each player circles the inner box and enters the center from their own side", () => {
  const final_approaches = [
    { row: 1, col: 2 }, // top
    { row: 2, col: 1 }, // left
    { row: 3, col: 2 }, // bottom
    { row: 2, col: 3 }, // right
  ];
  for (let i = 0; i < 4; i++) {
    const path = path_for_player(i);
    assert.equal(path.length, HOME_INDEX + 1);
    assert.equal(new Set(path.slice(0, 16).map((p) => `${p.row},${p.col}`)).size, 16);
    assert.equal(new Set(path.slice(16, 24).map((p) => `${p.row},${p.col}`)).size, 8);
    assert.deepEqual(path[23], final_approaches[i]);
    assert.deepEqual(path[HOME_INDEX], { row: 2, col: 2 });
    for (let j = 1; j < path.length; j++) {
      assert.equal(Math.abs(path[j].row - path[j - 1].row) +
        Math.abs(path[j].col - path[j - 1].col), 1);
    }
  }
  assert.deepEqual(path_for_player(0).slice(16, 24), [
    { row: 1, col: 3 }, { row: 2, col: 3 },
    { row: 3, col: 3 }, { row: 3, col: 2 },
    { row: 3, col: 1 }, { row: 2, col: 1 },
    { row: 1, col: 1 }, { row: 1, col: 2 },
  ]);
});

test("the inner lap requires a capture and the center requires an exact roll", () => {
  const state = create_initial_state();
  const piece = state.players[0].pieces[0];
  piece.progress = 15;
  assert.equal(advance_progress(piece, 2, false), 1); // circle again
  assert.equal(advance_progress(piece, 2, true), 17);
  assert.equal(advance_progress(piece, 1, true), 16); // turn inward
  piece.progress = HOME_INDEX - 1;
  assert.equal(advance_progress(piece, 2, true), null);

  state.players[0].has_captured = true;
  state.shell_value = 1;
  for (const p of state.players[0].pieces) p.progress = HOME_INDEX;
  piece.progress = HOME_INDEX - 1;
  const result = play_action(state, { kind: "move", piece_id: "p0-0", target_progress: HOME_INDEX });
  assert.equal(result.reached_home, true);
  assert.equal(result.state.winner, 0);
});

test("the next player can use a passed roll and still take their own toss", () => {
  const state = create_initial_state(2);
  state.players[0].has_captured = true;
  state.players[0].pieces.forEach((piece) => piece.progress = HOME_INDEX);
  state.players[0].pieces[0].progress = HOME_INDEX - 1;
  state.shell_value = 3;
  state.shell_faces = [true, true, true, false];

  assert.deepEqual(get_valid_actions(state), []);
  const { state: next, actions } = resume_game(state);
  assert.equal(next.current_player, 1);
  assert.equal(next.shell_value, 3);
  assert.deepEqual(next.shell_faces, state.shell_faces);
  assert.equal(can_roll(next), true);

  const move = actions.find((action) => action.kind === "move");
  assert.ok(move);
  const after_move = play_action(next, move).state;
  assert.equal(after_move.current_player, 1);
  assert.equal(after_move.shell_value, null);
  assert.equal(can_roll(after_move), true);

  const own_toss = roll_for_current_player(after_move, { value: 2, full_faces: [true, true, false, false] });
  assert.equal(own_toss.current_player, 1);
  assert.equal(own_toss.shell_value, 2);
  assert.equal(own_toss.extra_turn_queue, 0);
});

test("three consecutive bonus rolls forfeit when all rolls remain pending", () => {
  const random = Math.random;
  Math.random = () => 0; // all four full sides up => 4
  try {
    let state = create_initial_state();
    for (let i = 0; i < 3; i++) {
      state = roll_for_current_player(state);
      if (i < 2) assert.equal(state.shell_value, 4);
    }
    assert.equal(state.current_player, 1);
    assert.equal(state.shell_value, null);
    assert.equal(state.streak_count, 0);
  } finally {
    Math.random = random;
  }
});

test("a 4 can be banked before a 2, then spent in either order", () => {
  const random = Math.random;
  try {
    for (const first_value of [4, 2]) {
      let draw = 0;
      Math.random = () => draw++ < 4 ? 0 : draw % 2 === 0 ? 0 : 1;
      let state = roll_for_current_player(create_initial_state());
      assert.equal(state.shell_value, 4);
      assert.equal(state.extra_turn_queue, 1);
      state = roll_for_current_player(state);
      assert.equal(state.shell_value, 2);
      assert.deepEqual(state.banked_rolls.map((roll) => roll.value), [4]);
      assert.equal(state.extra_turn_queue, 0);
      assert.equal(can_roll(state), false);

      if (first_value === 4) state = select_roll(state, 0);
      assert.equal(state.shell_value, first_value);
      state = play_action(state, {
        kind: "move", piece_id: "p0-0", target_progress: first_value,
      }).state;
      assert.equal(state.current_player, 0);
      assert.equal(state.shell_value, first_value === 4 ? 2 : 4);
      state = play_action(state, {
        kind: "move", piece_id: "p0-1", target_progress: state.shell_value!,
      }).state;
      assert.equal(state.current_player, 1);
      assert.deepEqual(state.banked_rolls, []);
      assert.equal(state.players[0].pieces[0].progress, first_value);
    }
  } finally {
    Math.random = random;
  }
});

test("three consecutive bonus tosses discard every banked roll", () => {
  const random = Math.random;
  try {
    let draw = 0;
    Math.random = () => Math.floor(draw++ / 4) === 1 ? 1 : 0;
    let state = create_initial_state();
    state = roll_for_current_player(state); // 4
    state = roll_for_current_player(state); // 8
    assert.deepEqual(state.banked_rolls.map((roll) => roll.value), [4]);
    state = roll_for_current_player(state); // 4: forfeit
    assert.equal(state.current_player, 1);
    assert.equal(state.shell_value, null);
    assert.deepEqual(state.banked_rolls, []);
    assert.equal(state.extra_turn_queue, 0);
    assert.equal(state.streak_count, 0);
  } finally {
    Math.random = random;
  }
});

test("moving a pending roll breaks the consecutive bonus-toss streak", () => {
  let state = create_initial_state();
  state = roll_for_current_player(state, { value: 4, full_faces: [true, true, true, true] });
  state = roll_for_current_player(state, { value: 8, full_faces: [false, false, false, false] });

  state = select_roll(state, 0); // Move the 4 while the 8 remains pending.
  state = play_action(state, {
    kind: "move", piece_id: "p0-0", target_progress: 4,
  }).state;
  assert.equal(state.shell_value, 8);
  assert.equal(state.streak_count, 0);

  state = roll_for_current_player(state, { value: 8, full_faces: [false, false, false, false] });
  assert.equal(state.current_player, 0);
  assert.equal(state.shell_value, 8);
  assert.equal(state.streak_count, 1);
  assert.deepEqual(state.banked_rolls.map((roll) => roll.value), [8]);
});

test("a capture on a bonus roll does not add another toss", () => {
  const state = create_initial_state();
  state.shell_value = 4;
  state.extra_turn_queue = 1;
  // Left's progress 13 is Top's outer progress 1; reach it with a 4 from 13.
  state.players[0].pieces[0].progress = 13;
  state.players[1].pieces[0].progress = 13;
  const result = play_action(state, {
    kind: "move", piece_id: "p0-0", target_progress: 1,
  });
  assert.equal(result.captured_count, 1);
  assert.equal(result.state.extra_turn_queue, 1);
});

test("shell rolls only produce the documented values", () => {
  for (let i = 0; i < 100; i++) {
    const roll = roll_shells();
    const slit_count = roll.full_faces.filter((full) => !full).length;
    assert.equal(roll.value, slit_count === 0 ? 4 : slit_count === 4 ? 8 : slit_count);
  }
});

test("a prepared toss lands on its chosen faces", () => {
  const toss = { full_faces: [false, true, false, true], value: 2 };
  const state = roll_for_current_player(create_initial_state(), toss);
  assert.deepEqual(state.shell_faces, toss.full_faces);
  assert.equal(state.shell_value, toss.value);
});

test("one to three slits score 1–3, all slits down score 4, and all up score 8", () => {
  const random = Math.random;
  try {
    for (const [faces, score] of [
      [[false, true, true, true], 1],
      [[false, false, true, true], 2],
      [[false, false, false, true], 3],
      [[true, true, true, true], 4],
      [[false, false, false, false], 8],
    ] as const) {
      let index = 0;
      Math.random = () => faces[index++] ? 0 : 1;
      assert.deepEqual(roll_shells(), { full_faces: [...faces], value: score });
    }
  } finally {
    Math.random = random;
  }
});
