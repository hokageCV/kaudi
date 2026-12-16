<script lang="ts">
  import { onDestroy } from "svelte";
  import Cowries3D from "./Cowries3D.svelte";
  import { can_roll } from "../game/game";
  import { is_game_over } from "../game/rules";
  import { room } from "../multiplayer/room.svelte";
  const game_store = $derived(room.game);
  import { play_sound } from "../game/sounds";
  import { roll_shells } from "../game/shells";

  interface Props {
    onrestart: () => void;
  }

  let { onrestart }: Props = $props();
  const game_state = $derived(game_store.state);
  const roll_available = $derived(can_roll(game_state));
  const game_over = $derived(is_game_over(game_state));
  const active_player = $derived(game_state.players[game_state.current_player]);
  const blocked = $derived(active_player.controller === "computer" || !room.can_act);
  const exit_label = $derived(room.role === "host" ? "Close table" : room.role ? "Leave game" : "Restart game");
  let is_rolling = $state(false);
  let pending_toss = $state<ReturnType<typeof roll_shells> | null>(null);
  let roll_timeout: ReturnType<typeof setTimeout> | undefined;
  let restart_dialog: HTMLDialogElement;

  function handle_roll_click() {
    if (!roll_available || is_rolling || blocked) return;
    play_sound("roll");
    if (room.role) {
      room.request({ kind: "roll" });
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      game_store.roll();
      return;
    }
    pending_toss = roll_shells();
    is_rolling = true;
    roll_timeout = setTimeout(() => {
      const toss = pending_toss;
      is_rolling = false;
      pending_toss = null;
      game_store.roll(toss ?? undefined);
      roll_timeout = undefined;
    }, 1100);
  }

  function handle_restart() {
    restart_dialog.close();
    clearTimeout(roll_timeout);
    roll_timeout = undefined;
    is_rolling = false;
    pending_toss = null;
    onrestart();
  }

  onDestroy(() => clearTimeout(roll_timeout));
</script>

<div class="flex w-full max-w-xl flex-col items-center gap-3">
  <div class="rounded-full border border-primary/10 bg-primary/5 px-4 py-2 shadow-inner">
    <Cowries3D faces={game_state.shell_faces} landing_faces={room.toss?.full_faces ?? pending_toss?.full_faces ?? null} rolling={is_rolling || !!room.toss} />
  </div>

  {#if is_rolling || room.toss || (game_state.shell_value !== null && !game_over)}
  <div aria-live="polite" class="text-center text-sm font-medium">
    {#if is_rolling || room.toss}
      Tossing shells…
    {:else}
      Rolled <strong class="text-lg text-primary">{game_state.shell_value}</strong>
      <span class="text-text/70">· {game_state.shell_value === 4 ? "all slits down" : game_state.shell_value === 8 ? "all slits up" : `${game_state.shell_value} ${game_state.shell_value === 1 ? "slit" : "slits"} up`}</span>
    {/if}
  </div>
  {/if}

  {#if game_state.shell_value !== null && game_state.banked_rolls.length > 0 && !game_over}
    <div class="flex flex-wrap items-center justify-center gap-2 text-sm" aria-label="Pending rolls">
      <span>Pending:</span>
       <button type="button" class="rounded-full border-2 border-primary bg-primary/15 px-3 py-1 min-h-9"
         aria-label="Selected roll {game_state.shell_value}" aria-pressed="true" disabled={blocked}>
        {game_state.shell_value}
      </button>
      {#each game_state.banked_rolls as roll, index (index)}
        <button type="button" class="rounded-full border-2 border-text/30 px-3 py-1 min-h-9 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary"
           aria-label="Use roll {roll.value}" aria-pressed="false"
           disabled={blocked}
          onclick={() => room.role ? room.request({ kind: "select", index }) : game_store.use_roll(index)}>
          {roll.value}
        </button>
      {/each}
    </div>
  {/if}

  <button
    type="button"
    class="min-h-12 min-w-44 rounded-xl px-6 py-2 text-sm font-semibold text-black shadow-sm transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45"
    style:background-color={active_player.color}
    disabled={!roll_available || is_rolling || blocked}
    onclick={handle_roll_click}
  >
    Roll shells
  </button>

  {#if game_store.last_message}
    <p aria-live="polite" class="max-w-sm text-center text-sm text-text/75">
      {game_store.last_message}
    </p>
  {/if}

  <button
    type="button"
    class="min-h-11 px-3 text-sm underline text-text/70 hover:text-text focus-visible:outline-2 focus-visible:outline-primary"
    onclick={() => restart_dialog.showModal()}
  >
    {exit_label}
  </button>
</div>

<dialog
  bind:this={restart_dialog}
  aria-labelledby="restart-title"
  aria-describedby="restart-description"
  class="m-auto w-[min(22rem,calc(100%-2rem))] rounded-xl border border-text/15 bg-background p-6 text-text shadow-2xl"
>
  <h2 id="restart-title" class="text-lg font-semibold">{exit_label}?</h2>
  <p id="restart-description" class="mt-2 text-sm text-text/75">
    {room.role === "host" ? "Everyone disconnects. Continue from this phone and pair again to resume." : room.role ? "The game will pause until someone pairs with your seat." : "Your current progress will be lost. This cannot be undone."}
  </p>
  <div class="mt-6 flex justify-end gap-3">
    <button
      type="button"
      class="min-h-11 rounded-md border border-text/20 px-4 text-sm hover:bg-text/5 focus-visible:outline-2 focus-visible:outline-primary"
      onclick={() => restart_dialog.close()}
    >
      Keep playing
    </button>
    <button
      type="button"
      class="min-h-11 rounded-md bg-primary px-4 text-sm text-white hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      onclick={handle_restart}
    >
      {room.role ? exit_label : "Restart"}
    </button>
  </div>
</dialog>

<style>
  dialog::backdrop {
    background: rgb(21 10 6 / 55%);
  }
</style>
