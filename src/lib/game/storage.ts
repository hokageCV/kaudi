import type { GameState } from "./types";
import { HOME_INDEX, PATH_VERSION, PIECES_PER_PLAYER, PIECE_SHAPES, STATE_VERSION } from "./constants";
import { board_for_player_count } from "./board";
import { coord_for_piece, is_house_coord } from "./movement";
import { score_faces } from "./shells";

const STORAGE_KEY = "kaudi-save";

function is_record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function is_saved_state(value: unknown): value is GameState {
  if (!is_record(value) || !Array.isArray(value.players) ||
      value.players.length < 2 || value.players.length > 6) return false;
  const player_count = value.players.length;
  const board = board_for_player_count(player_count);
  const home_index = board.outer.length + board.inner.length;
  // Only square boards predate the current save versions.
  if (player_count > 4 && (value.path_version === undefined ||
      value.state_version === undefined || value.pairs === undefined ||
      value.banked_rolls === undefined)) return false;
  if (value.path_version !== undefined && value.path_version !== PATH_VERSION) return false;
  if (value.state_version !== undefined && value.state_version !== STATE_VERSION) return false;
  if (value.wifi !== undefined && typeof value.wifi !== "boolean") return false;
  if (value.pass_turn_if_no_moves !== undefined && typeof value.pass_turn_if_no_moves !== "boolean") return false;
  if (!Number.isInteger(value.current_player) || (value.current_player as number) < 0 ||
      (value.current_player as number) >= value.players.length) return false;
  if (value.shell_value !== null && ![1, 2, 3, 4, 8].includes(value.shell_value as number)) return false;
  if (value.shell_faces !== undefined && value.shell_faces !== null) {
    if (!Array.isArray(value.shell_faces) || value.shell_faces.length !== 4 ||
        !value.shell_faces.every((face) => typeof face === "boolean")) return false;
    if (value.shell_value !== null && score_faces(value.shell_faces) !== value.shell_value) return false;
  }
  if (value.banked_rolls !== undefined) {
    if (!Array.isArray(value.banked_rolls) ||
        (value.shell_value === null && value.banked_rolls.length > 0) ||
        !value.banked_rolls.every((roll: unknown) => {
          if (!is_record(roll) || ![1, 2, 3, 4, 8].includes(roll.value as number) ||
              !Array.isArray(roll.faces) || roll.faces.length !== 4 ||
              !roll.faces.every((face) => typeof face === "boolean")) return false;
          return score_faces(roll.faces) === roll.value;
        })) return false;
  }
  if (!Number.isInteger(value.extra_turn_queue) || (value.extra_turn_queue as number) < 0) return false;
  if (!Number.isInteger(value.streak_count) || (value.streak_count as number) < 0 ||
      (value.streak_count as number) > 2) return false;
  if (value.winner !== null && (!Number.isInteger(value.winner) ||
      (value.winner as number) < 0 || (value.winner as number) >= value.players.length)) return false;
  if (value.keep_playing !== undefined && typeof value.keep_playing !== "boolean") return false;
  if (value.keep_playing && value.winner === null) return false;

  const seats = player_count === 2 ? [0, 2] : Array.from({ length: player_count }, (_, i) => i);
  const players_valid = value.players.every((player, index) =>
    is_record(player) &&
    player.index === index &&
    typeof player.name === "string" &&
    typeof player.color === "string" &&
    (player.shape === undefined || PIECE_SHAPES.includes(player.shape as typeof PIECE_SHAPES[number])) &&
    (player.controller === undefined || player.controller === "human" || player.controller === "computer") &&
    typeof player.has_captured === "boolean" &&
    Array.isArray(player.pieces) &&
    player.pieces.length === PIECES_PER_PLAYER &&
    player.pieces.every((piece: unknown, piece_index: number) =>
      is_record(piece) &&
      piece.id === `p${index}-${piece_index}` &&
      piece.player_index === index &&
      (piece.seat_index === seats[index] ||
        (player_count === 4 && piece.seat_index === undefined)) &&
      Number.isInteger(piece.progress) &&
      (piece.progress as number) >= (value.state_version === undefined ? -1 : 0) &&
      (piece.progress as number) <= (value.path_version === undefined ? 17 : home_index),
    ),
  );
  if (!players_valid) return false;
  if (value.wifi && value.players.some(player => player.controller !== "human")) return false;
  if (!value.players.some((player) => player.controller === "human" || player.controller === undefined)) return false;

  // Saves created before pairing was introduced have no pairs field.
  if (value.pairs === undefined) return true;
  if (!Array.isArray(value.pairs)) return false;
  const seen = new Set<string>();
  const pieces = (value.players as GameState["players"]).flatMap((player) => player.pieces);
  return value.pairs.every((pair: unknown) => {
    if (!Array.isArray(pair) || pair.length !== 2 ||
        typeof pair[0] !== "string" || typeof pair[1] !== "string" ||
        pair[0] === pair[1] || seen.has(pair[0]) || seen.has(pair[1])) return false;
    const first = pieces.find((piece) => piece.id === pair[0]);
    const second = pieces.find((piece) => piece.id === pair[1]);
    if (!first || !second || first.player_index !== second.player_index ||
        first.progress < 0 ||
        first.progress === (value.path_version === undefined ? 17 : home_index) ||
        first.progress !== second.progress) return false;
    seen.add(pair[0]);
    seen.add(pair[1]);
    return true;
  });
}

function migrate_path(state: GameState): void {
  if (state.path_version === PATH_VERSION) return;
  for (const player of state.players) {
    for (const piece of player.pieces) {
      if (piece.progress === 16) piece.progress = HOME_INDEX - 1;
      else if (piece.progress === 17) piece.progress = HOME_INDEX;
    }
  }
  state.path_version = PATH_VERSION;
}

function restore_legacy_pairs(state: GameState): void {
  const board = board_for_player_count(state.players.length);
  if (state.pairs && board.sides === 4) return;
  state.pairs ??= [];
  for (const player of state.players) {
    for (const piece of player.pieces) {
      if (piece.progress < 0) continue;
      const coord = coord_for_piece(piece, board);
      if (piece.progress === board.outer.length + board.inner.length ||
          is_house_coord(coord, board) ||
          state.pairs.some((pair) => pair.includes(piece.id))) continue;
      const partner = player.pieces.find((other) =>
        other.id !== piece.id &&
        other.progress === piece.progress &&
        !state.pairs.some((pair) => pair.includes(other.id))
      );
      if (partner) state.pairs.push([piece.id, partner.id]);
    }
  }
}

function migrate_start(state: GameState): void {
  if (state.state_version === STATE_VERSION) return;
  for (const player of state.players) {
    for (const piece of player.pieces) {
      if (piece.progress === -1) piece.progress = 0;
    }
  }
  state.state_version = STATE_VERSION;
}

function detach_pairs_on_houses(state: GameState): void {
  const pieces = new Map(state.players.flatMap((player) => player.pieces).map((piece) => [piece.id, piece]));
  const board = board_for_player_count(state.players.length);
  state.pairs = state.pairs.filter(([first_id]) =>
    !is_house_coord(coord_for_piece(pieces.get(first_id)!, board), board));
}

function restore_shell_faces(state: GameState): void {
  if (state.shell_faces) return;
  const value = state.shell_value;
  state.shell_faces = value === null
    ? null
    : Array.from({ length: 4 }, (_, index) =>
        index < (value === 4 ? 4 : value === 8 ? 0 : 4 - value));
}

function restore_banked_rolls(state: GameState): void {
  if (state.banked_rolls) return;
  state.banked_rolls = [];
  // Earlier versions granted the bonus after moving, rather than on the toss.
  if (state.shell_value === 4 || state.shell_value === 8) state.extra_turn_queue += 1;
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
    if (!is_saved_state(parsed)) return null;
    migrate_path(parsed);
    restore_legacy_pairs(parsed);
    migrate_start(parsed);
    detach_pairs_on_houses(parsed);
    restore_shell_faces(parsed);
    restore_banked_rolls(parsed);
    parsed.pass_turn_if_no_moves ??= true;
    for (const player of parsed.players) {
      player.controller ??= "human";
      player.shape ??= "button";
    }
    return parsed;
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
