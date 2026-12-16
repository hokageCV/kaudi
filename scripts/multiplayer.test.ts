import assert from "node:assert/strict";
import { test } from "node:test";
import { create_initial_state, get_valid_actions, roll_for_current_player } from "../src/lib/game/game";
import { allowed } from "../src/lib/multiplayer/commands";

test("the host checks the channel seat and revision even when another toss is legal", () => {
  const state = create_initial_state(2);
  const request = { command: { kind: "roll" }, revision: 0, seat: 0 };
  assert.equal(allowed(request, 1, 0, state, 0), false);
  assert.equal(allowed(request, 0, 0, state, 0), true);
  const bonus = roll_for_current_player(state, { value: 4, full_faces: [true, true, true, true] });
  assert.equal(allowed(request, 0, 1, bonus, 0), false);
  assert.equal(allowed({ ...request, revision: 1 }, 0, 1, bonus, 0), true);
});

test("only current moves and banked rolls can be selected", () => {
  const bonus = roll_for_current_player(create_initial_state(2), { value: 4, full_faces: [true, true, true, true] });
  const turn = roll_for_current_player(bonus, { value: 1, full_faces: [false, true, true, true] });
  const count = get_valid_actions(turn).length;
  const accepts = (command: unknown) => allowed({ command, revision: 2 }, 0, 2, turn, count);
  assert.equal(accepts({ kind: "move", index: count - 1 }), true);
  assert.equal(accepts({ kind: "select", index: 0 }), true);
  for (const command of [
    null, { kind: "roll" }, { kind: "continue" }, { kind: "move", index: count },
    { kind: "select", index: 1 }, { kind: "move", index: -1 }, { kind: "move", index: 0.5 },
  ]) assert.equal(accepts(command), false);
});
