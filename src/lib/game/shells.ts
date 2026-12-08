// Four cowries, each independently landing full-side up or slit-side up.
// Count full sides for 1–4; four slits score 8. See RULES.md.

const SHELL_COUNT = 4;

export function roll_shells(): { full_faces: boolean[]; value: number } {
  const full_faces: boolean[] = [];
  for (let i = 0; i < SHELL_COUNT; i++) {
    full_faces.push(Math.random() < 0.5);
  }
  const full_count = full_faces.filter(Boolean).length;
  return { full_faces, value: full_count || 8 };
}

export function grants_extra_turn(value: number): boolean {
  return value === 4 || value === 8;
}
