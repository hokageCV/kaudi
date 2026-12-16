<script lang="ts">
  import { room } from "../multiplayer/room.svelte";
  import PairPhone from "./PairPhone.svelte";

  let { onhost, onjoin, onback }: {
    onhost: () => void;
    onjoin: () => void;
    onback: () => void;
  } = $props();
  const host = $derived(room.role === "host");
  const players = $derived(room.game.state.players);
</script>

<main class="min-h-screen bg-secondary px-5 py-7 text-text">
  <div class="mx-auto max-w-md">
    <button class="min-h-11 text-sm text-text/75 hover:underline" onclick={onback}>
      ← {host ? "Close table" : room.role ? "Leave table" : "Back to welcome"}
    </button>
    <p class="theme-label mt-6 text-xs font-bold uppercase tracking-[.3em] text-primary">Separate phones · Wi-Fi</p>
    <h1 class="mt-3 font-serif text-4xl tracking-tight">
      {room.started ? "Game paused." : host ? "Gather your table." : room.role ? "Join the table." : "Who’s hosting?"}
    </h1>
    {#if room.error}<p class="mt-4 text-sm font-semibold" role="alert">{room.error}</p>{/if}
    {#if !room.role}
      <p class="my-5 leading-relaxed text-text/75">Connect everyone to the same Wi-Fi. One player hosts and pairs each of the other phones in turn.</p>
      <button class="primary" onclick={onhost}>Host a game</button>
      <button class="mt-3 min-h-12 w-full rounded-full border border-primary/50 font-semibold" onclick={onjoin}>Join a game</button>
    {:else if room.pairing !== null}
      {#key room.pairing}
        <PairPhone seat={room.pairing} />
      {/key}
    {:else}
      <p class="my-5 text-sm leading-relaxed text-text/75" aria-live="polite">
        {#if host}
          {room.ready ? "Everyone’s here. Ready for the first toss?" : "On each other phone, open Kaudi → Separate phones → Join a game."}
        {:else if !room.connected[0]}
          Trying to reconnect to the host…
        {:else}
          You’re {players[room.seat].name}. Waiting for {room.started ? "everyone to reconnect" : "the host to start"}…
        {/if}
      </p>
      <ol class="divide-y divide-text/15 rounded-xl border border-text/15 bg-background px-4">
        {#each players as player, index}
          <li class="flex min-h-16 items-center gap-3">
            <span class="size-4 shrink-0 rounded-full border border-text/20" style:background={player.color}></span>
            <span class="min-w-0 flex-1 truncate font-medium">{player.name}{index === room.seat ? " (you)" : ""}</span>
            {#if host && !room.connected[index]}
              <button class="min-h-11 rounded-full border border-primary/50 px-4 text-sm font-semibold hover:bg-primary/10"
                onclick={() => room.pair(index)}>Pair phone</button>
            {:else}
              <span class="text-sm text-text/70">{!room.connected[index] ? "Waiting" : index === 0 ? "Host" : "Connected"}</span>
            {/if}
          </li>
        {/each}
      </ol>
      {#if host && !room.started}
        <button class="primary mt-6" disabled={!room.ready} onclick={() => room.start()}>Start game</button>
      {/if}
    {/if}
  </div>
</main>

<style>
  .primary {
    width: 100%; min-height: 3rem; border-radius: 2rem;
    background: var(--primary); color: white; font-weight: 600;
  }
  .primary:disabled { opacity: .45; }
</style>
