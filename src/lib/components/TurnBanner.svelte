<script lang="ts">
  import { game_store } from "../stores/game.svelte";

  const state = $derived(game_store.state);
  const current = $derived(state.players[state.current_player]);
</script>

<div
  class="flex items-center gap-2 justify-center rounded-md py-2 px-4 bg-background border border-text/10"
>
  <span
    class="w-2.5 h-2.5 rounded-full"
    style:background-color={current.color}
    aria-hidden="true"
  ></span>
  <span class="text-sm" aria-live="polite">
    {#if state.winner !== null}
      Game over
    {:else}
      <strong>{current.name}'s</strong> turn · {state.shell_value === null ? 'roll shells' : 'move a piece'}
    {/if}
  </span>
</div>
