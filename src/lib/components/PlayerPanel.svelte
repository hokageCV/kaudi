<script lang="ts">
  import Piece from "./Piece.svelte";
  import { game_store } from "../stores/game.svelte";

  interface Props {
    player_index: number;
  }

  let { player_index }: Props = $props();

  const player = $derived(game_store.state.players[player_index]);
  const is_active = $derived(game_store.state.current_player === player_index);
  const waiting_pieces = $derived(
    player.pieces.filter((p) => p.progress === -1),
  );
  const finished_count = $derived(
    player.pieces.filter((p) => p.progress === 17).length,
  );

  function can_enter(piece_id: string): boolean {
    return game_store.valid_actions.some(
      (a) => a.kind === "enter" && a.piece_id === piece_id,
    );
  }

  function handle_enter_click(piece_id: string) {
    const action = game_store.valid_actions.find(
      (a) => a.kind === "enter" && a.piece_id === piece_id,
    );
    if (action) game_store.choose(action);
  }
</script>

<div
  class="flex flex-wrap items-center gap-1 rounded-md border px-2 py-2 transition-colors {is_active
    ? 'border-text bg-secondary/10'
    : 'border-text/10'}"
>
  <span
    class="w-3 h-3 rounded-full shrink-0"
    style:background-color={player.color}
    aria-hidden="true"
  ></span>
  <span class="text-sm font-medium">{player.name}</span>

  <div class="flex gap-0.5 ml-1">
    {#each waiting_pieces as piece (piece.id)}
      <div class="w-8 h-8 sm:w-9 sm:h-9">
        <Piece
          color={player.color}
          highlighted={can_enter(piece.id)}
          label="Enter {player.name} piece {Number(piece.id.split('-')[1]) + 1}"
          onclick={() => handle_enter_click(piece.id)}
        />
      </div>
    {/each}
  </div>

  <span class="text-xs text-text/60 ml-auto">{finished_count}/4 home</span>
</div>
