<script lang="ts">
  import { game_store } from "../stores/game";

  const state = $derived(game_store.state);
  const winner = $derived(state.winner !== null ? state.players[state.winner] : null);
  const current = $derived(state.players[state.current_player]);
</script>

<div
  class="flex items-center gap-2 justify-center rounded-md py-2 px-4 bg-background border border-text/10"
>
  {#if winner}
    <span
      class="w-2.5 h-2.5 rounded-full"
      style:background-color={winner.color}
      aria-hidden="true"
    ></span>
    <span class="text-sm">
      <strong>{winner.name}</strong> wins!
    </span>
  {:else}
    <span
      class="w-2.5 h-2.5 rounded-full"
      style:background-color={current.color}
      aria-hidden="true"
    ></span>
    <span class="text-sm">
      <strong>{current.name}'s</strong> turn
    </span>
  {/if}
</div>
