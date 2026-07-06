export const BOARD_SIZE = 5;
export const PIECES_PER_PLAYER = 4;
export const OUTER_PATH_LENGTH = 16;
export const HOME_INDEX = 17; // last index in a player's path array (center)

export const PLAYER_COLORS = [
  "#ca6b3a", // primary (top player)
  "#8ce0c0", // secondary (left player)
  "#6cadd7", // accent (bottom player)
  "#b083d8", // fourth player, not in core theme, kept muted
] as const;

export const PLAYER_NAMES = ["Top", "Left", "Bottom", "Right"] as const;
