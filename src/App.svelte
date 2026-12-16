<script lang="ts">
  import { onMount } from "svelte";
  import Welcome from "./lib/components/Welcome.svelte";
  import GameSetup from "./lib/components/GameSetup.svelte";
  import ThemeToggle from "./lib/components/ThemeToggle.svelte";
  import Board from "./lib/components/Board.svelte";
  import Shells from "./lib/components/Shells.svelte";
  import WinDialog from "./lib/components/WinDialog.svelte";
  import ComputerTurn from "./lib/components/ComputerTurn.svelte";
  import type { Player } from "./lib/game/types";
  import { game_store } from "./lib/stores/game.svelte";
  import { room } from "./lib/multiplayer/room.svelte";
  import Lobby from "./lib/components/Lobby.svelte";
  import { set_sounds_enabled, sounds_enabled } from "./lib/game/sounds";

  const THEME_KEY = "kaudi-theme";

  function saved_theme(): string | null {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch {
      return null;
    }
  }

  let page = $state<"welcome" | "setup" | "wifi" | "host" | "game">("welcome");
  let sound_on = $state(sounds_enabled());
  let dark = $state(document.documentElement.classList.contains("dark"));

  $effect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#171E29" : "#F5EBD8");
  });

  onMount(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const follow_system = (event: MediaQueryListEvent) => {
      if (saved_theme() === null) dark = event.matches;
    };
    media.addEventListener("change", follow_system);
    return () => media.removeEventListener("change", follow_system);
  });

  function toggle_theme() {
    dark = !dark;
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
    } catch {
      // The theme still changes for this session when storage is unavailable.
    }
  }

  function start_game(
    players: Pick<Player, "name" | "color" | "shape" | "controller">[],
    pass_turn_if_no_moves: boolean,
  ) {
    game_store.start_game(players, pass_turn_if_no_moves, page === "host");
    if (page === "host") room.host();
    page = "game";
  }

  function leave() {
    if (room.role) room.leave();
    else game_store.restart();
    page = "welcome";
  }
</script>

{#if page === "welcome"}
  <Welcome
    has_saved_game={game_store.has_saved_game}
    onnew={() => page = "setup"}
    onwifi={() => page = "wifi"}
    oncontinue={() => { if (game_store.state.wifi) room.host(); page = "game"; }}
  />
{:else if page === "setup" || page === "host"}
  <GameSetup
    wifi={page === "host"}
    replacing={game_store.has_saved_game}
    onback={() => page = page === "host" ? "wifi" : "welcome"}
    onstart={start_game}
  />
{:else if page === "wifi" || (room.role && !room.playing)}
  <Lobby onhost={() => page = "host"} onjoin={() => { room.join(); page = "game"; }}
    onback={() => { room.leave(); page = "welcome"; }} />
{:else}
  <main class="min-h-screen flex flex-col items-center gap-4 px-3 py-4 sm:gap-5 sm:p-6 bg-background">
  <header class="flex w-full max-w-xl items-center justify-between gap-3">
    <h1 class="truncate font-serif text-2xl font-semibold tracking-tight text-text">Kaudi{room.role ? ` · ${room.game.state.players[room.seat].name} (you)` : ""}</h1>
    <div class="flex shrink-0 gap-2">
      <ThemeToggle {dark} ontoggle={toggle_theme} />
      <button
        type="button"
        class="flex h-11 w-11 items-center justify-center rounded-full border border-text/25 bg-background text-text transition hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        aria-pressed={sound_on}
        aria-label={sound_on ? "Mute game sounds" : "Enable game sounds"}
        title={sound_on ? "Mute game sounds" : "Enable game sounds"}
        onclick={() => {
          sound_on = !sound_on;
          set_sounds_enabled(sound_on);
        }}
      >
        <svg aria-hidden="true" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M11 5 6.5 9H3v6h3.5l4.5 4V5Z" />
          {#if sound_on}
            <path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" />
          {:else}
            <path d="m16 9 5 6m0-6-5 6" />
          {/if}
        </svg>
      </button>
    </div>
  </header>

  <Board />

  <Shells onrestart={leave} />
  {#if !room.role}<ComputerTurn />{/if}

  <details class="w-full max-w-xl text-sm text-text/75 border-t border-text/15 pt-3">
    <summary class="min-h-8 cursor-pointer font-medium">Players ({room.game.state.players.length})</summary>
    <ol class="mt-2 grid grid-cols-2 gap-2 pb-2 sm:grid-cols-3">
      {#each room.game.state.players as player (player.index)}
        <li class="flex min-w-0 items-center gap-2">
          <span class="h-3 w-3 shrink-0 rounded-full border border-text/20" style:background-color={player.color} aria-hidden="true"></span>
          <span class="min-w-0 break-words">{player.name}{player.controller === "computer" ? " · Computer" : ""}</span>
        </li>
      {/each}
    </ol>
  </details>
  <details class="w-full max-w-xl text-sm text-text/75 border-t border-text/15 pt-3">
    <summary class="cursor-pointer font-medium">How to play</summary>
    <div class="mt-2 space-y-2">
        <p>Each player's pieces start on their marked house square and can move immediately on any roll. The highlighted house plays next. Roll the four shells, then choose a highlighted piece. A 4 or 8 grants another toss if you have a valid move; you can roll again first, then use your pending rolls in any order. If none of your pending rolls can move a piece, your turn ends. Three consecutive 4s or 8s lose the turn and all pending rolls.</p>
      <p>Count the cowries showing their slit side: one to three slits score 1–3. All slits down score 4; all slits up score 8.</p>
      <p>Travel around the outer ring. After a capture and a full outer lap, turn inward and circle the inner ring. Enter the center only from your house's side. Marked houses protect pieces. Bring all four pieces home to win.</p>
        <p>An even roll can move two pieces from your starting house as a pair for half the rolled distance. Pieces meeting outside a house also pair up. Pairs can only capture and be captured by pairs. A square already holding a pair and another piece acts as a safe house, whoever owns the extra piece. Capturing or finishing a pair earns two extra turns. A pair splits on any marked house.</p>
      <p>{room.role ? "The host saves progress. Pair again to resume after closing the page." : "The game saves in this browser. Restart clears your progress."}</p>
    </div>
  </details>

    <WinDialog onrestart={leave} />
  </main>
{/if}

{#if page !== "game"}
<div class="fixed right-4 top-4 z-50 flex gap-2 sm:right-6 sm:top-6">
  <ThemeToggle {dark} ontoggle={toggle_theme} />
</div>
{/if}
