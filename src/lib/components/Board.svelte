<script lang="ts">
  import Cell from "./Cell.svelte";
  import Piece from "./Piece.svelte";
  import { BOARD_GRID } from "../game/board";
  import { entry_coord, path_for_player } from "../game/path";
  import { game_store } from "../stores/game.svelte";

  interface PlacedPiece {
    piece_id: string;
    player_index: number;
    color: string;
    row: number;
    col: number;
    waiting: boolean;
    offset_index: number;
    stack_size: number;
  }

  const placed_pieces = $derived.by(() => {
    const by_cell = new Map<string, string[]>();

    for (const player of game_store.state.players) {
      for (const piece of player.pieces) {
        const coord = piece.progress < 0
          ? entry_coord(piece.player_index)
          : path_for_player(piece.player_index)[piece.progress];
        const key = `${coord.row}-${coord.col}`;
        const list = by_cell.get(key) ?? [];
        list.push(piece.id);
        by_cell.set(key, list);
      }
    }

    const result: PlacedPiece[] = [];
    for (const player of game_store.state.players) {
      for (const piece of player.pieces) {
        const coord = piece.progress < 0
          ? entry_coord(piece.player_index)
          : path_for_player(piece.player_index)[piece.progress];
        const key = `${coord.row}-${coord.col}`;
        const cell_pieces = by_cell.get(key) ?? [piece.id];
        result.push({
          piece_id: piece.id,
          player_index: piece.player_index,
          color: player.color,
          row: coord.row,
          col: coord.col,
          waiting: piece.progress < 0,
          offset_index: cell_pieces.indexOf(piece.id),
          stack_size: cell_pieces.length,
        });
      }
    }
    return result;
  });

  function can_act(piece_id: string): boolean {
    return game_store.valid_actions.some((a) => a.piece_id === piece_id);
  }

  function handle_click(piece_id: string) {
    const action = game_store.valid_actions.find((a) => a.piece_id === piece_id);
    if (action) game_store.choose(action);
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
        {@const columns = Math.ceil(Math.sqrt(p.stack_size))}
        <div
          class="absolute pointer-events-none transition-[left,top] duration-300 ease-in-out"
          style:left="{p.col * 20}%"
          style:top="{p.row * 20}%"
          style:width="20%"
          style:height="20%"
        >
          <div
            class="absolute pointer-events-auto p-0.5"
            style:left="{(p.offset_index % columns) * (100 / columns)}%"
            style:top="{Math.floor(p.offset_index / columns) * (100 / columns)}%"
            style:width="{100 / columns}%"
            style:height="{100 / columns}%"
          >
            <Piece
              color={p.color}
              waiting={p.waiting}
              highlighted={can_act(p.piece_id)}
              label="{p.waiting ? 'Enter' : 'Move'} {game_store.state.players[p.player_index].name} piece {Number(p.piece_id.split('-')[1]) + 1}"
              onclick={() => handle_click(p.piece_id)}
            />
          </div>
        </div>
      {/each}
    </div>
  </div>
</div>
