<script lang="ts">
  import Cell from "./Cell.svelte";
  import Piece from "./Piece.svelte";
  import { BOARD_GRID } from "../game/board";
  import { path_for_player } from "../game/path";
  import { game_store } from "../stores/game.svelte";

  interface PlacedPiece {
    piece_id: string;
    player_index: number;
    color: string;
    row: number;
    col: number;
    offset_index: number; // position within its cell's stack, for visual offset
    stack_size: number;
  }

  const placed_pieces = $derived.by(() => {
    const by_cell = new Map<string, string[]>(); // "row-col" -> piece_ids, for offset/stack size

    for (const player of game_store.state.players) {
      for (const piece of player.pieces) {
        if (piece.progress < 0) continue;
        const coord = path_for_player(piece.player_index)[piece.progress];
        const key = `${coord.row}-${coord.col}`;
        const list = by_cell.get(key) ?? [];
        list.push(piece.id);
        by_cell.set(key, list);
      }
    }

    const result: PlacedPiece[] = [];
    for (const player of game_store.state.players) {
      for (const piece of player.pieces) {
        if (piece.progress < 0) continue;
        const coord = path_for_player(piece.player_index)[piece.progress];
        const key = `${coord.row}-${coord.col}`;
        const cell_pieces = by_cell.get(key) ?? [piece.id];
        result.push({
          piece_id: piece.id,
          player_index: piece.player_index,
          color: player.color,
          row: coord.row,
          col: coord.col,
          offset_index: cell_pieces.indexOf(piece.id),
          stack_size: cell_pieces.length,
        });
      }
    }
    return result;
  });

  function can_act(piece_id: string): boolean {
    return game_store.valid_actions.some(
      (a) => a.kind === "move" && a.piece_id === piece_id,
    );
  }

  function handle_click(piece_id: string) {
    const action = game_store.valid_actions.find(
      (a) => a.kind === "move" && a.piece_id === piece_id,
    );
    if (action) game_store.choose(action);
  }

  // Small diagonal spread so stacked pieces on the same cell are distinguishable.
  function offset_style(offset_index: number, stack_size: number): string {
    if (stack_size <= 1) return "";
    const step = 12; // percent of cell, small nudge per extra piece
    const shift = (offset_index - (stack_size - 1) / 2) * step;
    return `transform: translate(${shift}%, ${shift}%);`;
  }
</script>

<div class="w-full max-w-md mx-auto p-2 bg-background rounded-lg">
  <div class="relative w-full aspect-square">
    <div class="absolute inset-0 grid grid-cols-5 grid-rows-5">
      {#each BOARD_GRID as row_cells, row (row)}
        {#each row_cells as kind, col (col)}
          <Cell {kind} />
        {/each}
      {/each}
    </div>

    <div class="absolute inset-0">
      {#each placed_pieces as p (p.piece_id)}
        <div
          class="absolute flex items-center justify-center p-0.5 transition-[left,top] duration-300 ease-in-out"
          style:left="{p.col * 20}%"
          style:top="{p.row * 20}%"
          style:width="20%"
          style:height="20%"
        >
          <div
            class="w-full h-full flex items-center justify-center"
            style={offset_style(p.offset_index, p.stack_size)}
          >
            <Piece
              color={p.color}
              highlighted={can_act(p.piece_id)}
              label="Move {game_store.state.players[p.player_index].name} piece {Number(p.piece_id.split('-')[1]) + 1}"
              onclick={() => handle_click(p.piece_id)}
            />
          </div>
        </div>
      {/each}
    </div>
  </div>
</div>
