import assert from "node:assert/strict";
import { test } from "node:test";
import { board_for_player_count, board_for_sides } from "../src/lib/game/board";
import { path_for_player, path_for_seat } from "../src/lib/game/path";

const old_outer = [
  [0, 2], [0, 1], [0, 0], [1, 0],
  [2, 0], [3, 0], [4, 0], [4, 1],
  [4, 2], [4, 3], [4, 4], [3, 4],
  [2, 4], [1, 4], [0, 4], [0, 3],
];
const old_inner = [
  [1, 3], [2, 3], [3, 3], [3, 2],
  [3, 1], [2, 1], [1, 1], [1, 2],
];

test("two through four players retain the exact square routes", () => {
  for (const count of [2, 3, 4]) {
    assert.equal(board_for_player_count(count), board_for_sides(4));
  }
  for (let seat = 0; seat < 4; seat++) {
    const rotate = ([row, col]: number[]) => {
      for (let turn = 0; turn < seat; turn++) [row, col] = [4 - col, row];
      return { row, col };
    };
    const expected = [
      ...Array.from({ length: 16 }, (_, index) => {
        const [row, col] = old_outer[(4 * seat + index) % 16];
        return { row, col };
      }),
      ...old_inner.map(rotate),
      { row: 2, col: 2 },
    ];
    assert.deepEqual(path_for_player(seat), expected);
    assert.deepEqual(path_for_seat(board_for_sides(4), seat), expected);
  }
});

for (const sides of [5, 6] as const) {
  test(`${sides}-sided board has shared cells and a complete route for every seat`, () => {
    const board = board_for_player_count(sides);
    assert.equal(board.sides, sides);
    assert.equal(board.outer.length, 4 * sides);
    assert.equal(board.inner.length, 2 * sides);
    assert.equal(board.houses.length, sides);

    const routes = board.houses.map((house, seat) => {
      const route = path_for_seat(board, seat);
      assert.equal(route.length, 6 * sides + 1);
      assert.equal(route[0], house);
      assert.equal(route[4 * sides], board.inner[(2 * sides - 2 * seat) % (2 * sides)]);
      assert.equal(route[6 * sides - 1], board.inner[(2 * sides - 2 * seat - 1 + 2 * sides) % (2 * sides)]);
      assert.equal(route[6 * sides], board.center);
      assert.equal(new Set(route.slice(0, 4 * sides)).size, 4 * sides);
      assert.equal(new Set(route.slice(4 * sides, 6 * sides)).size, 2 * sides);
      assert.equal(board.outer.indexOf(house), 4 * seat);
      return route;
    });
    // The next seat is a rotation by one side, not a new set of physical cells.
    for (let seat = 0; seat < sides; seat++) {
      const next = routes[(seat + 1) % sides];
      const route = routes[seat];
      assert.equal(next[0], route[4]);
      assert.equal(next[4 * sides], route[6 * sides - 2]);
      assert.equal(new Set(next.slice(0, 4 * sides)).size, new Set(route.slice(0, 4 * sides)).size);
      assert.equal(route[5], next[1]); // same unsafe cell, different progress
      assert.notEqual(route[1], next[1]); // same progress, different cells
    }
    assert.ok(board.houses.every((house) => !board.inner.includes(house)));
  });
}
