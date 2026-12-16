export type CellKind = "empty" | "safe" | "center";
export type PieceShape = "button" | "stone" | "shell";

export interface GridCoord {
  row: number;
  col: number;
}

export interface Piece {
  id: string;
  player_index: number;
  seat_index?: number; // board house; absent in older four-player saves
  progress: number; // seat-relative: 0 = house; center = 6 * board sides
}

export interface Player {
  index: number;
  name: string;
  color: string;
  shape: PieceShape;
  controller: "human" | "computer";
  pieces: Piece[]; // always 4
  has_captured: boolean; // gates entry to the inner path, see RULES.md
}

export interface GameState {
  wifi?: boolean;
  path_version: number;
  state_version: number;
  pass_turn_if_no_moves: boolean;
  current_player: number;
  shell_value: number | null;
  shell_faces: boolean[] | null; // true = full side up, false = slit side up
  banked_rolls: { value: number; faces: boolean[] }[];
  extra_turn_queue: number; // extra rolls earned but not yet tossed
  streak_count: number; // consecutive 4/8 tosses with no intervening consumed roll
  winner: number | null;
  keep_playing?: boolean; // absent in saves from before post-win play
  players: Player[];
  pairs: [string, string][]; // linked pieces move together until landing on a house
}
