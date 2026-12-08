<script lang="ts">
  import { game_store } from "../stores/game.svelte";
  import { HOME_INDEX } from "../game/constants";

  interface Props {
    player_index: number;
  }

  let { player_index }: Props = $props();

  const player = $derived(game_store.state.players[player_index]);
  const is_active = $derived(game_store.state.current_player === player_index);
  const starting_pieces = $derived(
    player.pieces.filter((p) => p.progress === 0),
  );
  const finished_count = $derived(
    player.pieces.filter((p) => p.progress === HOME_INDEX).length,
  );

</script>

<div
  class="flex flex-col gap-1 rounded-md border px-2 py-2 transition-colors {is_active
    ? 'border-text bg-secondary/10'
    : 'border-text/10'}"
>
  <div class="flex items-center gap-2">
    <span
      class="w-3 h-3 rounded-full shrink-0"
      style:background-color={player.color}
      aria-hidden="true"
    ></span>
    <span class="text-sm font-medium">{player.name}</span>
  </div>

  <span class="text-xs text-text/60">{starting_pieces.length} at start · {finished_count}/4 finished</span>
</div>
