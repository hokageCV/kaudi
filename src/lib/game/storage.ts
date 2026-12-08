import type { GameState } from "./types";
import { HOME_INDEX, PIECES_PER_PLAYER } from "./constants";

const STORAGE_KEY = "kaudi-save";

function is_record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function is_saved_state(value: unknown): value is GameState {
  if (!is_record(value) || !Array.isArray(value.players) || value.players.length !== 4) return false;
  if (!Number.isInteger(value.current_player) || (value.current_player as number) < 0 ||
      (value.current_player as number) >= value.players.length) return false;
  if (value.shell_value !== null && ![1, 2, 3, 4, 8].includes(value.shell_value as number)) return false;
  if (!Number.isInteger(value.extra_turn_queue) || (value.extra_turn_queue as number) < 0) return false;
  if (!Number.isInteger(value.streak_count) || (value.streak_count as number) < 0 ||
      (value.streak_count as number) > 2) return false;
  if (value.winner !== null && (!Number.isInteger(value.winner) ||
      (value.winner as number) < 0 || (value.winner as number) >= value.players.length)) return false;

  return value.players.every((player, index) =>
    is_record(player) &&
    player.index === index &&
    typeof player.name === "string" &&
    typeof player.color === "string" &&
    typeof player.has_captured === "boolean" &&
    Array.isArray(player.pieces) &&
    player.pieces.length === PIECES_PER_PLAYER &&
    player.pieces.every((piece: unknown, piece_index: number) =>
      is_record(piece) &&
      piece.id === `p${index}-${piece_index}` &&
      piece.player_index === index &&
      Number.isInteger(piece.progress) &&
      (piece.progress as number) >= -1 &&
      (piece.progress as number) <= HOME_INDEX,
    ),
  );
}

export function save_state(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage unavailable (private mode, quota, etc) — game still works, just won't persist
  }
}

export function load_state(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return is_saved_state(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function clear_state(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
