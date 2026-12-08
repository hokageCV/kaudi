<script lang="ts">
  import Board from "./lib/components/Board.svelte";
  import PlayerPanel from "./lib/components/PlayerPanel.svelte";
  import TurnBanner from "./lib/components/TurnBanner.svelte";
  import Shells from "./lib/components/Shells.svelte";
  import WinDialog from "./lib/components/WinDialog.svelte";
</script>

<main class="min-h-screen flex flex-col items-center gap-3 p-3 sm:gap-4 sm:p-4 bg-background">
  <h1 class="text-lg sm:text-xl font-semibold text-text">Kaudi</h1>

  <TurnBanner />

  <div class="grid grid-cols-2 gap-2 w-full max-w-md">
    {#each { length: 4 }, i (i)}
      <PlayerPanel player_index={i} />
    {/each}
  </div>

  <Board />

  <Shells />

  <details class="w-full max-w-md text-sm text-text/75 border-t border-text/10 pt-3">
    <summary class="cursor-pointer font-medium">How to play</summary>
    <div class="mt-2 space-y-2">
      <p>Each player's pieces start on their marked home square. Pass the device to the player whose turn is shown. Roll the four shells, then choose a highlighted piece. A 4 or 8 lets a waiting piece enter the path and gives another turn.</p>
      <p>Travel around the outer ring. After a capture and a full outer lap, turn inward and circle the inner ring. Enter the center only from your house's side. Marked houses protect pieces. Bring all four pieces home to win.</p>
      <p>Two pieces of your color meeting outside a house form a pair. A pair moves together on even rolls, half as far, and only an opposing pair can capture it. At any marked house, select the pair before rolling to split it for free.</p>
      <p>The game saves in this browser. Restart clears your progress.</p>
    </div>
  </details>

  <WinDialog />
</main>
