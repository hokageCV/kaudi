<script lang="ts">
  import Board from "./lib/components/Board.svelte";
  import Shells from "./lib/components/Shells.svelte";
  import WinDialog from "./lib/components/WinDialog.svelte";
</script>

<main class="min-h-screen flex flex-col items-center gap-3 p-3 sm:gap-4 sm:p-4 bg-background">
  <h1 class="text-lg sm:text-xl font-semibold text-text">Kaudi</h1>

  <Board />

  <Shells />

  <details class="w-full max-w-md text-sm text-text/75 border-t border-text/10 pt-3">
    <summary class="cursor-pointer font-medium">How to play</summary>
    <div class="mt-2 space-y-2">
      <p>Each player's pieces start on their marked house square and can move immediately on any roll. Pass the device to the player whose house is highlighted, roll the four shells, then choose a highlighted piece. A 4 or 8 grants another toss: you can roll again first, then use your pending rolls in any order. Three consecutive 4s or 8s lose the turn and all pending rolls.</p>
      <p>Count the cowries showing their full side: one to four full sides score 1–4. Four slit sides score 8.</p>
      <p>Travel around the outer ring. After a capture and a full outer lap, turn inward and circle the inner ring. Enter the center only from your house's side. Marked houses protect pieces. Bring all four pieces home to win.</p>
      <p>After an even roll, you can move two pieces from your starting house as a pair for half the rolled distance. Pieces meeting outside a house also pair up. Only an opposing pair can capture a pair. A pair splits as soon as it lands on any marked house.</p>
      <p>The game saves in this browser. Restart clears your progress.</p>
    </div>
  </details>

  <WinDialog />
</main>
