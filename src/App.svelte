<script lang="ts">
  import Welcome from "./lib/components/Welcome.svelte";
  import GameSetup from "./lib/components/GameSetup.svelte";
  import Board from "./lib/components/Board.svelte";
  import Shells from "./lib/components/Shells.svelte";
  import WinDialog from "./lib/components/WinDialog.svelte";
  import ComputerTurn from "./lib/components/ComputerTurn.svelte";
  import type { Player } from "./lib/game/types";
  import { game_store } from "./lib/stores/game.svelte";
  import { set_sounds_enabled, sounds_enabled } from "./lib/game/sounds";

  let page = $state<"welcome" | "setup" | "game">("welcome");
  let sound_on = $state(sounds_enabled());

  function start_game(players: Pick<Player, "name" | "color" | "controller">[]) {
    game_store.start_game(players);
    page = "game";
  }
</script>

{#if page === "welcome"}
  <Welcome
    has_saved_game={game_store.has_saved_game}
    onnew={() => page = "setup"}
    oncontinue={() => page = "game"}
  />
{:else if page === "setup"}
  <GameSetup
    replacing={game_store.has_saved_game}
    onback={() => page = "welcome"}
    onstart={start_game}
  />
{:else}
  <main class="min-h-screen flex flex-col items-center gap-3 p-3 sm:gap-4 sm:p-4 bg-background">
  <header class="flex w-full max-w-md items-center justify-between">
    <h1 class="text-lg sm:text-xl font-semibold text-text">Kaudi</h1>
    <button
      type="button"
      class="min-h-10 rounded-md border border-text/15 px-3 text-sm text-text/75 hover:bg-secondary/40 focus-visible:outline-2 focus-visible:outline-primary"
      aria-pressed={sound_on}
      aria-label={sound_on ? "Mute game sounds" : "Enable game sounds"}
      onclick={() => {
        sound_on = !sound_on;
        set_sounds_enabled(sound_on);
      }}
    >
      {sound_on ? "Sound on" : "Sound off"}
    </button>
  </header>

  <Board />

  <Shells onrestart={() => page = "welcome"} />
  <ComputerTurn />

  <details class="w-full max-w-md text-sm text-text/75 border-t border-text/10 pt-3">
    <summary class="cursor-pointer font-medium">How to play</summary>
    <div class="mt-2 space-y-2">
       <p>Each player's pieces start on their marked house square and can move immediately on any roll. On a shared game, pass the device to the player whose house is highlighted; in a solo game, the computer takes its own turns. Roll the four shells, then choose a highlighted piece. A 4 or 8 grants another toss: you can roll again first, then use your pending rolls in any order. Three consecutive 4s or 8s lose the turn and all pending rolls.</p>
      <p>Count the cowries showing their slit side: one to three slits score 1–3. All slits down score 4; all slits up score 8.</p>
      <p>Travel around the outer ring. After a capture and a full outer lap, turn inward and circle the inner ring. Enter the center only from your house's side. Marked houses protect pieces. Bring all four pieces home to win.</p>
      <p>After an even roll, you can move two pieces from your starting house as a pair for half the rolled distance. Pieces meeting outside a house also pair up. Only an opposing pair can capture a pair. A pair splits as soon as it lands on any marked house.</p>
      <p>The game saves in this browser. Restart clears your progress.</p>
    </div>
  </details>

    <WinDialog onrestart={() => page = "welcome"} />
  </main>
{/if}
