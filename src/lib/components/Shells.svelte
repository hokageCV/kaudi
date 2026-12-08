<script lang="ts">
  import { game_store } from "../stores/game.svelte";

  const game_state = $derived(game_store.state);
  const can_roll = $derived(
    game_state.shell_value === null && game_state.winner === null,
  );
  const facing_up = $derived(
    game_state.shell_value === 8 ? 0 : (game_state.shell_value ?? 0),
  );
  let is_rolling = $state(false);

  function handle_roll_click() {
    if (!can_roll || is_rolling) return;
    is_rolling = true;
    setTimeout(() => {
      is_rolling = false;
      game_store.roll();
    }, 350);
  }
</script>

<div class="flex flex-col items-center gap-2">
  <div class="flex gap-1.5">
    {#each { length: 4 }, i (i)}
      <div
        class="w-6 h-8 rounded-full border transition-transform duration-150 {game_state.shell_value !==
          null && i < facing_up
          ? 'bg-primary border-primary'
          : 'bg-primary/20 border-primary/40'}"
        class:animate-bounce={is_rolling}
        style:animation-delay="{i * 60}ms"
        aria-hidden="true"
      ></div>
    {/each}
  </div>

  <div aria-live="polite" class="text-sm min-h-5">
    {#if game_state.shell_value !== null && game_state.winner === null}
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
    onclick={game_store.restart}
  >
    Restart game
  </button>
</div>
