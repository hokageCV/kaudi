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

  function enterable_piece_id(): string | null {
    const action = game_store.valid_actions.find(
      (a) => a.kind === "enter" && waiting_pieces.some((p) => p.id === a.piece_id),
    );
    return action ? action.piece_id : null;
  }

  function handle_enter_click() {
    const piece_id = enterable_piece_id();
    const action = game_store.valid_actions.find(
      (a) => a.kind === "enter" && a.piece_id === piece_id,
    );
    if (action) game_store.choose(action);
  }
</script>

<div
  class="flex items-center gap-2 rounded-md border px-3 py-2 transition-colors {is_active
    ? 'border-text bg-secondary/10'
    : 'border-text/10'}"
>
  <span
    class="w-3 h-3 rounded-full shrink-0"
    style:background-color={player.color}
    aria-hidden="true"
  ></span>
  <span class="text-sm font-medium">{player.name}</span>

  <div class="flex gap-1 ml-2">
    {#each waiting_pieces as piece (piece.id)}
      <div class="w-7 h-7">
        <Piece
          color={player.color}
          highlighted={enterable_piece_id() === piece.id}
          onclick={handle_enter_click}
        />
      </div>
    {/each}
  </div>

  <span class="text-xs text-text/60 ml-auto">{finished_count}/4 home</span>
</div>
