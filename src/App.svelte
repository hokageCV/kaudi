<script lang="ts">
  import Board from "./lib/components/Board.svelte";
  import PlayerPanel from "./lib/components/PlayerPanel.svelte";
  import TurnBanner from "./lib/components/TurnBanner.svelte";
  import Shells from "./lib/components/Shells.svelte";
  import { PLAYER_COLORS, PLAYER_NAMES } from "./lib/game/constants";
</script>

<main class="min-h-screen flex flex-col items-center gap-4 p-4 bg-background">
  <h1 class="text-xl font-semibold text-text">Kaudi</h1>

  <TurnBanner player_name={PLAYER_NAMES[0]} color={PLAYER_COLORS[0]} />

  <div class="grid grid-cols-2 gap-2 w-full max-w-md">
    {#each PLAYER_NAMES as name, i (name)}
      <PlayerPanel
        {name}
        color={PLAYER_COLORS[i]}
        pieces_home={4}
        pieces_finished={0}
        is_active={i === 0}
      />
    {/each}
  </div>

  <Board />

  <Shells />
</main>
