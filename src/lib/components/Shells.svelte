<script lang="ts">
  import { onDestroy } from "svelte";
  import Cowrie from "./Cowrie.svelte";
  import { game_store } from "../stores/game.svelte";

  const game_state = $derived(game_store.state);
  const can_roll = $derived(
    game_state.shell_value === null && game_state.winner === null,
  );
  let is_rolling = $state(false);
  let roll_timeout: ReturnType<typeof setTimeout> | undefined;

  function handle_roll_click() {
    if (!can_roll || is_rolling) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      game_store.roll();
      return;
    }
    is_rolling = true;
    roll_timeout = setTimeout(() => {
      is_rolling = false;
      game_store.roll();
      roll_timeout = undefined;
    }, 1100);
  }

  function handle_restart() {
    if (!window.confirm("Restart the game? Your current progress will be lost.")) return;
    clearTimeout(roll_timeout);
    roll_timeout = undefined;
    is_rolling = false;
    game_store.restart();
  }

  onDestroy(() => clearTimeout(roll_timeout));
</script>

<div class="flex flex-col items-center gap-2">
  <div class="flex gap-2 rounded-full border border-primary/10 bg-primary/5 px-4 py-2 shadow-inner">
    {#each { length: 4 }, i (i)}
      <Cowrie index={i} full={game_state.shell_faces?.[i] ?? null} rolling={is_rolling} />
    {/each}
  </div>

  <div aria-live="polite" class="text-sm min-h-5">
    {#if is_rolling}
      Tossing shells…
    {:else if game_state.shell_value !== null && game_state.winner === null}
      Rolled {game_state.shell_value} — choose a highlighted piece
    {/if}
  </div>

  <button
    type="button"
    class="text-sm px-4 py-1.5 rounded-md bg-primary text-background disabled:opacity-40 min-h-11"
    disabled={!can_roll || is_rolling}
    onclick={handle_roll_click}
  >
    Roll shells
  </button>

  <p aria-live="polite" class="text-xs text-text/60 text-center max-w-xs min-h-4">
    {game_store.last_message}
  </p>

  <button
    type="button"
    class="text-xs underline text-text/60"
    onclick={handle_restart}
  >
    Restart game
  </button>
</div>
