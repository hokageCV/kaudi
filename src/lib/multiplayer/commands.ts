import { can_roll } from "../game/game";
import { is_game_over } from "../game/rules";
import type { GameState } from "../game/types";

export type Command = { kind: "roll" } | { kind: "select" | "move"; index: number };

// Seat identity comes from the connection, never from the request.
export function allowed(
  request: unknown, seat: number, revision: number, state: GameState, action_count: number,
): request is { revision: number; command: Command } {
  if (seat !== state.current_player || is_game_over(state) ||
      !request || typeof request !== "object" || !("revision" in request) ||
      request.revision !== revision || !("command" in request)) return false;
  const command = request.command;
  if (!command || typeof command !== "object" || !("kind" in command)) return false;
  if (command.kind === "roll") return can_roll(state);
  if (!("index" in command) || typeof command.index !== "number" ||
      !Number.isInteger(command.index) || command.index < 0) return false;
  if (command.kind === "move") return command.index < action_count;
  return command.kind === "select" && command.index < state.banked_rolls.length;
}
