<script lang="ts">
  import Cell from "./Cell.svelte";
  import Piece from "./Piece.svelte";
  import { BOARD_GRID } from "../game/board";
  import { entry_coord } from "../game/path";
  import { PLAYER_COLORS } from "../game/constants";
  import type { GridCoord } from "../game/types";

  // Milestone 1: static demo state, one piece parked at each player's entry cell.
  // Real piece positions come from game state in Milestone 2.
  const demo_pieces = [0, 1, 2, 3].map((player_index) => ({
    player_index,
    coord: entry_coord(player_index),
  }));

  function piece_at(row: number, col: number) {
    return demo_pieces.find(
      (p: { coord: GridCoord }) => p.coord.row === row && p.coord.col === col,
    );
  }
</script>

<div
  class="grid grid-cols-5 gap-1 w-full max-w-md mx-auto p-2 bg-background rounded-lg"
>
  {#each BOARD_GRID as row_cells, row (row)}
    {#each row_cells as kind, col (col)}
      <Cell {kind}>
        {#if piece_at(row, col)}
          <Piece color={PLAYER_COLORS[piece_at(row, col)!.player_index]} />
        {/if}
      </Cell>
    {/each}
  {/each}
</div>
