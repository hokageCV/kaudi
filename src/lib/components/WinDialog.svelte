<script lang="ts">
  import { game_store } from "../stores/game.svelte";

  interface Props {
    onrestart: () => void;
  }

  let { onrestart }: Props = $props();
  const state = $derived(game_store.state);
  const winner = $derived(state.winner !== null ? state.players[state.winner] : null);
</script>

{#if winner}
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4"
    role="dialog"
    aria-modal="true"
    aria-label="Game over"
  >
    <div class="bg-background rounded-lg shadow-lg p-6 max-w-xs w-full text-center flex flex-col gap-4">
      <span
        class="w-10 h-10 rounded-full mx-auto"
        style:background-color={winner.color}
        aria-hidden="true"
      ></span>
      <p class="text-lg font-semibold text-text">{winner.name} wins!</p>
      <button
        type="button"
        class="text-sm px-4 py-2 rounded-md bg-primary text-background min-h-11"
        onclick={() => {
          game_store.restart();
          onrestart();
        }}
      >
        Play again
      </button>
    </div>
  </div>
{/if}
