export type CellKind = "empty" | "safe" | "center";

export interface GridCoord {
  row: number;
  col: number;
}

export interface Piece {
  id: string;
  player_index: number;
  seat_index?: number; // board house; absent in older four-player saves
  progress: number; // 0 = starting house, 1..15 = outer, 16..23 = inner, 24 = center
}

export interface Player {
  index: number;
  name: string;
  color: string;
  controller: "human" | "computer";
  pieces: Piece[]; // always 4
  has_captured: boolean; // gates entry to the inner path, see RULES.md
}

export interface GameState {
  path_version: number;
  state_version: number;
  current_player: number;
  shell_value: number | null;
  shell_faces: boolean[] | null; // true = full side up, false = slit side up
  banked_rolls: { value: number; faces: boolean[] }[];
  extra_turn_queue: number; // extra rolls earned but not yet tossed
  streak_count: number; // consecutive Chowka/Ashta rolls this turn, caps at 3
  winner: number | null;
  players: Player[];
  pairs: [string, string][]; // linked pieces move together until landing on a house
}
