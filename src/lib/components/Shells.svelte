<script lang="ts">
  import { onDestroy } from "svelte";
  import Cowrie from "./Cowrie.svelte";
  import { can_roll } from "../game/game";
  import { game_store } from "../stores/game.svelte";

  const game_state = $derived(game_store.state);
  const roll_available = $derived(can_roll(game_state));
  let is_rolling = $state(false);
  let roll_timeout: ReturnType<typeof setTimeout> | undefined;

  function handle_roll_click() {
    if (!roll_available || is_rolling) return;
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
      Choose a piece for {game_state.shell_value}{game_state.extra_turn_queue > 0 ? ", or roll again" : ""}
    {/if}
  </div>

  {#if game_state.shell_value !== null && game_state.winner === null}
    <div class="flex flex-wrap items-center justify-center gap-2 text-sm" aria-label="Pending rolls">
      <span>Pending:</span>
      <button type="button" class="rounded-full border-2 border-primary bg-primary/15 px-3 py-1 min-h-9"
        aria-label="Selected roll {game_state.shell_value}" aria-pressed="true">
        {game_state.shell_value}
      </button>
      {#each game_state.banked_rolls as roll, index (index)}
        <button type="button" class="rounded-full border-2 border-text/30 px-3 py-1 min-h-9 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary"
          aria-label="Use roll {roll.value}" aria-pressed="false"
          onclick={() => game_store.use_roll(index)}>
          {roll.value}
        </button>
      {/each}
    </div>
  {/if}

  <button
    type="button"
    class="text-sm px-4 py-1.5 rounded-md bg-primary text-background disabled:opacity-40 min-h-11"
    disabled={!roll_available || is_rolling}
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
