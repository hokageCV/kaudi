<script lang="ts">
  import { game_store } from "../stores/game";

  const state = $derived(game_store.state);
  const can_roll = $derived(state.shell_value === null && state.winner === null);
  const no_moves = $derived(game_store.no_moves_last_roll);
</script>

<div class="flex flex-col items-center gap-2">
  <div class="flex gap-1.5">
    {#each { length: 4 }, i (i)}
      <div
        class="w-6 h-8 rounded-full bg-primary/20 border border-primary/40"
        aria-hidden="true"
      ></div>
    {/each}
  </div>

  <button
    type="button"
    class="text-sm px-4 py-1.5 rounded-md bg-primary text-background disabled:opacity-40"
    disabled={!can_roll}
    onclick={game_store.roll}
  >
    {#if state.shell_value === null}
      Roll shells
    {:else}
      Rolled: {state.shell_value}
    {/if}
  </button>

  {#if no_moves}
    <p class="text-xs text-text/60">No valid moves — turn passed.</p>
  {/if}

  {#if state.winner !== null}
    <button
      type="button"
      class="text-xs underline text-text/60"
      onclick={game_store.restart}
    >
      Play again
    </button>
  {/if}
</div>
