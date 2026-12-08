export type CellKind = "empty" | "safe" | "center";

export interface GridCoord {
  row: number;
  col: number;
}

export interface Piece {
  id: string;
  player_index: number;
  progress: number; // -1 = not entered, 0..16 = on path, 17 = home
}

export interface Player {
  index: number;
  name: string;
  color: string;
  pieces: Piece[]; // always 4
  has_captured: boolean; // gates entry to the inner path, see RULES.md
}

export interface GameState {
  current_player: number;
  shell_value: number | null;
  extra_turn_queue: number;
  streak_count: number; // consecutive Chowka/Ashta rolls this turn, caps at 3
  winner: number | null;
  players: Player[];
  pairs: [string, string][]; // linked pieces move together until split at a house
}
