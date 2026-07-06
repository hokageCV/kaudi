// 4 cowrie shells, each independently mouth-up (1) or mouth-down (0), p = 0.5.
// Count of mouth-up shells maps to a game value. See rules.md for the full table.

const SHELL_COUNT = 4;

const VALUE_BY_UP_COUNT: Record<number, number> = {
  4: 4, // Chowka
  3: 3,
  2: 2,
  1: 1,
  0: 8, // Ashta
};

export function roll_shells(): { up_count: number; value: number } {
  let up_count = 0;
  for (let i = 0; i < SHELL_COUNT; i++) {
    if (Math.random() < 0.5) up_count++;
  }
  return { up_count, value: VALUE_BY_UP_COUNT[up_count] };
}

export function grants_extra_turn(value: number): boolean {
  return value === 4 || value === 8;
}

export function can_enter_with(value: number): boolean {
  return value === 4 || value === 8;
}
