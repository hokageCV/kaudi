<script lang="ts">
  import Cell from "./Cell.svelte";
  import Piece from "./Piece.svelte";
  import { BOARD_GRID } from "../game/board";
  import { path_for_player } from "../game/path";
  import { game_store } from "../stores/game";

  interface CellGroup {
    player_index: number;
    piece_ids: string[];
    color: string;
  }

  function groups_at(row: number, col: number): CellGroup[] {
    const by_player = new Map<number, string[]>();
    for (const player of game_store.state.players) {
      for (const piece of player.pieces) {
        if (piece.progress < 0) continue;
        const coord = path_for_player(piece.player_index)[piece.progress];
        if (coord.row !== row || coord.col !== col) continue;
        const list = by_player.get(piece.player_index) ?? [];
        list.push(piece.id);
        by_player.set(piece.player_index, list);
      }
    }
    return Array.from(by_player.entries()).map(([player_index, piece_ids]) => ({
      player_index,
      piece_ids,
      color: game_store.state.players[player_index].color,
    }));
  }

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
</script>

<div
  class="grid grid-cols-5 gap-1 w-full max-w-md mx-auto p-2 bg-background rounded-lg"
>
  {#each BOARD_GRID as row_cells, row (row)}
    {#each row_cells as kind, col (col)}
      <Cell {kind}>
        <div class="flex flex-wrap items-center justify-center gap-0.5 w-full h-full">
          {#each groups_at(row, col) as group (group.player_index)}
            <div class="relative">
              <Piece
                color={group.color}
                stacked={group.piece_ids.length > 1}
                highlighted={group.piece_ids.some(can_act)}
                onclick={() =>
                  handle_click(group.piece_ids.find(can_act) ?? group.piece_ids[0])}
              />
              {#if group.piece_ids.length > 1}
                <span
                  class="absolute -top-1 -right-1 text-[10px] leading-none bg-text text-background rounded-full w-3.5 h-3.5 flex items-center justify-center"
                >
                  {group.piece_ids.length}
                </span>
              {/if}
            </div>
          {/each}
        </div>
      </Cell>
    {/each}
  {/each}
</div>
