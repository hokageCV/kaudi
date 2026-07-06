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

  <WinDialog />
</main>
