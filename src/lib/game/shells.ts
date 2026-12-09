// Four cowries, each independently landing full-side up or slit-side up.
// One to three slits score 1–3; all full sides score 4, all slits score 8. See RULES.md.

const SHELL_COUNT = 4;

export function roll_shells(): { full_faces: boolean[]; value: number } {
  const full_faces: boolean[] = [];
  for (let i = 0; i < SHELL_COUNT; i++) {
    full_faces.push(Math.random() < 0.5);
  }
  return { full_faces, value: score_faces(full_faces) };
}

export function score_faces(full_faces: boolean[]): number {
  const slit_count = full_faces.filter((full) => !full).length;
  return slit_count === 0 ? 4 : slit_count === SHELL_COUNT ? 8 : slit_count;
}

export function grants_extra_turn(value: number): boolean {
  return value === 4 || value === 8;
}
