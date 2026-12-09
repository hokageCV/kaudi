import type { CellKind, GridCoord } from "./types";

// Row 0 = top, Col 0 = left.
export const BOARD_GRID: CellKind[][] = [
  ["empty", "empty", "safe", "empty", "empty"],
  ["empty", "empty", "empty", "empty", "empty"],
  ["safe", "empty", "center", "empty", "safe"],
  ["empty", "empty", "empty", "empty", "empty"],
  ["empty", "empty", "safe", "empty", "empty"],
];

export function cell_kind(row: number, col: number): CellKind {
  return BOARD_GRID[row][col];
}

export interface Board {
  sides: 4 | 5 | 6;
  outer: GridCoord[]; // counterclockwise, starting at the top house
  inner: GridCoord[]; // clockwise, starting just right of the top house
  center: GridCoord;
  houses: GridCoord[];
}

const square_outer: GridCoord[] = [
  { row: 0, col: 2 }, { row: 0, col: 1 }, { row: 0, col: 0 },
  { row: 1, col: 0 }, { row: 2, col: 0 }, { row: 3, col: 0 },
  { row: 4, col: 0 }, { row: 4, col: 1 }, { row: 4, col: 2 },
  { row: 4, col: 3 }, { row: 4, col: 4 }, { row: 3, col: 4 },
  { row: 2, col: 4 }, { row: 1, col: 4 }, { row: 0, col: 4 },
  { row: 0, col: 3 },
];

const square_inner: GridCoord[] = [
  { row: 1, col: 3 }, { row: 2, col: 3 }, { row: 3, col: 3 },
  { row: 3, col: 2 }, { row: 3, col: 1 }, { row: 2, col: 1 },
  { row: 1, col: 1 }, { row: 1, col: 2 },
];

const square: Board = {
  sides: 4,
  outer: square_outer,
  inner: square_inner,
  center: { row: 2, col: 2 },
  houses: Array.from({ length: 4 }, (_, seat) => square_outer[4 * seat]),
};

function between(a: GridCoord, b: GridCoord, fraction: number): GridCoord {
  return {
    row: a.row + (b.row - a.row) * fraction,
    col: a.col + (b.col - a.col) * fraction,
  };
}

function polygon(sides: 5 | 6): Board {
  // Vertex 0 is the left end of the top side; vertices proceed counterclockwise.
  const vertices = Array.from({ length: sides }, (_, index) => {
    const angle = -Math.PI / 2 - Math.PI / sides - index * 2 * Math.PI / sides;
    return { row: Math.sin(angle), col: Math.cos(angle) };
  });
  const vertex = (index: number) => vertices[((index % sides) + sides) % sides];
  const outer = Array.from({ length: sides }, (_, side) => {
    const start = vertex(side - 1);
    const corner = vertex(side);
    const end = vertex(side + 1);
    return [
      between(start, corner, 0.5), // house
      between(start, corner, 0.75),
      corner,
      between(corner, end, 0.25),
    ];
  }).flat();
  const inner_vertex = (index: number) => between({ row: 0, col: 0 }, vertex(index), 0.5);
  const inner_midpoint = (index: number) =>
    between(inner_vertex(index - 1), inner_vertex(index), 0.5);
  // From the top-right inner corner, clockwise through each side midpoint.
  const inner = Array.from({ length: sides }, (_, index) => [
    inner_vertex(-1 - index),
    inner_midpoint(-1 - index),
  ]).flat();
  return {
    sides,
    outer,
    inner,
    center: { row: 0, col: 0 },
    houses: Array.from({ length: sides }, (_, seat) => outer[4 * seat]),
  };
}

const pentagon = polygon(5);
const hexagon = polygon(6);

export function board_for_sides(sides: 4 | 5 | 6): Board {
  return sides === 4 ? square : sides === 5 ? pentagon : hexagon;
}

export function board_for_player_count(count: number): Board {
  if (!Number.isInteger(count) || count < 2 || count > 6) {
    throw new Error("Kaudi needs 2–6 seats");
  }
  return count <= 4 ? square : count === 5 ? pentagon : hexagon;
}
