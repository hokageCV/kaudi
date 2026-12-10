import type { PieceShape } from "./types";

export const PIECE_SHAPES: PieceShape[] = ["button", "stone", "shell"];

export const BOARD_SIZE = 5;
export const PIECES_PER_PLAYER = 4;
export const OUTER_PATH_LENGTH = 16;
export const INNER_PATH_LENGTH = 8;
export const HOME_INDEX = OUTER_PATH_LENGTH + INNER_PATH_LENGTH; // center
export const PATH_VERSION = 2;
export const STATE_VERSION = 2;

export const PLAYER_COLORS = [
  "#ca6b3a", // primary (top player)
  "#8ce0c0", // secondary (left player)
  "#6cadd7", // accent (bottom player)
  "#b083d8", // fourth player, not in core theme, kept muted
  "#c8575e", // fifth
  "#d69b32", // sixth
] as const;

export const COLOR_CHOICES = [
  ...PLAYER_COLORS,
  "#4f9b72", // green
  "#da7c9f", // pink
] as const;

export const PLAYER_NAMES = ["Top", "Left", "Bottom", "Right"] as const;
