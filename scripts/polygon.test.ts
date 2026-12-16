import assert from "node:assert/strict";
import { test } from "node:test";
import {
  create_initial_state, get_valid_actions, play_action, resume_game, select_roll,
} from "../src/lib/game/game";
import { board_for_player_count } from "../src/lib/game/board";
import { advance_progress, coord_for_piece } from "../src/lib/game/movement";
import { load_state, save_state } from "../src/lib/game/storage";

const saves = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key: string) => saves.get(key) ?? null,
    setItem: (key: string, value: string) => saves.set(key, value),
    removeItem: (key: string) => saves.delete(key),
  },
  configurable: true,
});

for (const count of [5, 6]) {
  test(`${count} players: outer wrap, inner entry, exact finish, and winning`, () => {
    const board = board_for_player_count(count);
    const outer = 4 * count;
    const center = 6 * count;
    const state = create_initial_state(count);
    assert.deepEqual(state.players.map((player) => player.pieces[0].seat_index),
      Array.from({ length: count }, (_, index) => index));
    const piece = state.players[0].pieces[0];
    piece.progress = outer - 1;
    assert.equal(advance_progress(piece, 2, false, board), 1);
    assert.equal(advance_progress(piece, 2, true, board), outer + 1);
    state.shell_value = 2;
    assert.equal(get_valid_actions(state).find((action) => action.piece_id === piece.id)?.target_progress, 1);
    state.players[0].has_captured = true;
    assert.equal(get_valid_actions(state).find((action) => action.piece_id === piece.id)?.target_progress, outer + 1);
    const entered = play_action(state, {
      kind: "move", piece_id: piece.id, target_progress: outer + 1,
    }).state;
    assert.equal(entered.players[0].pieces[0].progress, outer + 1);

    piece.progress = center - 1;
    assert.equal(advance_progress(piece, 1, true, board), center);
    assert.equal(advance_progress(piece, 2, true, board), null);
    for (const own of state.players[0].pieces.slice(1)) own.progress = center;
    state.shell_value = 1;
    const won = play_action(state, { kind: "move", piece_id: piece.id, target_progress: center });
    assert.equal(won.reached_home, true);
    assert.equal(won.state.winner, 0);
  });

  test(`${count} players: pair formation, capture immunity, pair capture and house splitting`, () => {
    const state = create_initial_state(count);
    const board = board_for_player_count(count);
    const own = state.players[0].pieces[0];
    const opponent = state.players[1].pieces[0];
    own.progress = 4;
    opponent.progress = 1;
    assert.notDeepEqual(coord_for_piece({ ...own, progress: 1 }, board), coord_for_piece(opponent, board));
    assert.deepEqual(coord_for_piece({ ...own, progress: 5 }, board), coord_for_piece(opponent, board));
    state.shell_value = 1;
    const result = play_action(state, { kind: "move", piece_id: own.id, target_progress: 5 });
    assert.equal(result.captured_player_index, 1);
    assert.equal(result.state.players[1].pieces[0].progress, 0);
    assert.equal(result.state.players[0].has_captured, true);

    const shared = create_initial_state(count);
    shared.shell_value = 1;
    shared.players[0].pieces[0].progress = 3;
    shared.players[0].pieces[1].progress = 2;
    const joined = play_action(shared, { kind: "move", piece_id: "p0-1", target_progress: 3 });
    assert.deepEqual(joined.state.pairs, [["p0-0", "p0-1"]]);
    joined.state.current_player = 1;
    joined.state.shell_value = 1;
    joined.state.players[1].pieces[0].progress = 4 * count - 2;
    // Seat 1's outer progress 4*S-1 is seat 0's progress 3.
    const immune = play_action(joined.state, {
      kind: "move", piece_id: "p1-0", target_progress: 4 * count - 1,
    });
    assert.equal(immune.captured_count, 0);
    assert.deepEqual(immune.state.pairs, [["p0-0", "p0-1"]]);

    joined.state.players[1].pieces[1].progress = 4 * count - 2;
    joined.state.pairs.push(["p1-0", "p1-1"]);
    joined.state.shell_value = 2;
    const captured = play_action(joined.state, {
      kind: "move_pair", piece_id: "p1-0", target_progress: 4 * count - 1,
    });
    assert.equal(captured.captured_count, 2);
    assert.deepEqual(captured.state.pairs, [["p1-0", "p1-1"]]);
    assert.equal(captured.state.players[0].pieces[0].progress, 0);
    assert.equal(captured.state.players[0].pieces[1].progress, 0);

    const starting = create_initial_state(count);
    starting.shell_value = 4;
    starting.extra_turn_queue = 1;
    assert.equal(get_valid_actions(starting).filter((action) => action.kind === "start_pair").length, 6);
    const departed = play_action(starting, {
      kind: "start_pair", piece_id: "p0-0", partner_id: "p0-1", target_progress: 2,
    }).state;
    assert.deepEqual(departed.pairs, [["p0-0", "p0-1"]]);
    departed.shell_value = 4;
    const split = play_action(departed, {
      kind: "move_pair", piece_id: "p0-0", target_progress: 4,
    });
    assert.deepEqual(split.state.pairs, []);
    assert.equal(split.state.players[0].pieces[0].progress, 4);
    assert.equal(split.state.players[0].pieces[1].progress, 4);
    split.state.current_player = 0;
    split.state.shell_value = 2;
    assert.ok(get_valid_actions(split.state).some((action) =>
      action.kind === "start_pair" && action.piece_id === "p0-0" &&
      action.partner_id === "p0-1" && action.target_progress === 5));

    const finishing = create_initial_state(count);
    finishing.players[0].has_captured = true;
    finishing.players[0].pieces[0].progress = 6 * count - 1;
    finishing.players[0].pieces[1].progress = 6 * count - 1;
    finishing.pairs.push(["p0-0", "p0-1"]);
    finishing.shell_value = 1;
    assert.equal(get_valid_actions(finishing).some((action) => action.kind === "move_pair"), false);
    finishing.shell_value = 2;
    const finished = play_action(finishing, {
      kind: "move_pair", piece_id: "p0-0", target_progress: 6 * count,
    });
    assert.equal(finished.reached_home, true);
    assert.deepEqual(finished.state.pairs, []);
    assert.equal(finished.state.players[0].pieces[0].progress, 6 * count);
    assert.equal(finished.state.players[0].pieces[1].progress, 6 * count);
  });

  test(`${count} players: a mid-turn save restores positions and pending bonus rolls`, () => {
    saves.clear();
    const state = create_initial_state(count);
    state.players[0].has_captured = true;
    state.players[0].pieces[0].progress = 4 * count - 1;
    state.shell_value = 4;
    state.shell_faces = [true, true, true, true];
    state.banked_rolls = [{ value: 2, faces: [true, false, true, false] }];
    state.extra_turn_queue = 1;
    save_state(state);
    const restored = load_state();
    assert.ok(restored);
    assert.equal(restored.players[0].pieces[0].progress, 4 * count - 1);
    assert.equal(restored.extra_turn_queue, 1);
    const selected = select_roll(restored, 0);
    assert.equal(selected.shell_value, 2);
    assert.deepEqual(selected.banked_rolls.map((roll) => roll.value), [4]);
    assert.ok(resume_game(selected).actions.some((action) =>
      action.piece_id === "p0-0" && action.target_progress === 4 * count + 1));
    const moved = play_action(selected, {
      kind: "move", piece_id: "p0-0", target_progress: 4 * count + 1,
    }).state;
    save_state(moved);
    assert.equal(load_state()?.players[0].pieces[0].progress, 4 * count + 1);

    const invalid = structuredClone(state);
    invalid.players[0].pieces[0].progress = 6 * count + 1;
    save_state(invalid);
    assert.equal(load_state(), null);
    invalid.players[0].pieces[0].progress = 0;
    invalid.players[0].pieces[0].seat_index = 1;
    save_state(invalid);
    assert.equal(load_state(), null);
    invalid.players[0].pieces[0].seat_index = 0;
    invalid.players[0].pieces[0].progress = 1;
    invalid.players[0].pieces[1].progress = 1;
    invalid.pairs = [["p0-0", "p0-1"]];
    save_state(invalid);
    assert.deepEqual(load_state()?.pairs, [["p0-0", "p0-1"]]);
    assert.ok(resume_game(load_state()!).actions.some((action) =>
      action.kind === "move_pair" && action.piece_id === "p0-0"));
    invalid.players[0].pieces[1].progress = 2;
    save_state(invalid);
    assert.equal(load_state(), null);

    // Older polygon games allowed two singles to share an unsafe cell.
    invalid.players[0].pieces[1].progress = 1;
    invalid.pairs = [];
    save_state(invalid);
    assert.deepEqual(load_state()?.pairs, [["p0-0", "p0-1"]]);
  });
}
