<script lang="ts">
  import { room } from "../multiplayer/room.svelte";
  import { is_game_over } from "../game/rules";

  interface Props {
    onrestart: () => void;
  }

  let { onrestart }: Props = $props();
  const state = $derived(room.game.state);
  const winner = $derived(state.winner !== null ? state.players[state.winner] : null);
</script>

{#if winner && is_game_over(state)}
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
      {#if state.keep_playing}
        <p class="text-sm text-text/75">Everyone brought their pieces home.</p>
      {:else if room.role === "guest"}
        <p>Waiting for the host to continue.</p>
      {:else}
        <button
          type="button"
          class="text-sm px-4 py-2 rounded-md border border-primary text-primary min-h-11 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          onclick={() => room.continue()}
        >
          Keep playing
        </button>
      {/if}
      <button
        type="button"
        class="text-sm px-4 py-2 rounded-md bg-primary text-white min-h-11"
        onclick={onrestart}
      >
        {room.role ? "Leave game" : "Play again"}
      </button>
    </div>
  </div>
{/if}
