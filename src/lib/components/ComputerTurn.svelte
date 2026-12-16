<script lang="ts">
  import { choose_computer_step } from "../game/computer";
  import { is_game_over } from "../game/rules";
  import { play_sound } from "../game/sounds";
  import { game_store } from "../stores/game.svelte";

  $effect(() => {
    const state = game_store.state;
    if (is_game_over(state) || state.players[state.current_player].controller !== "computer") return;
    const step = choose_computer_step($state.snapshot(state));
    if (!step) return;

    const timeout = setTimeout(() => {
      // A restart, replacement, or unmount must never apply an old decision.
      if (game_store.state !== state) return;
      if (step.kind === "roll") {
        play_sound("roll");
        game_store.roll();
      } else if (step.kind === "select") {
        game_store.use_roll(step.index);
      } else {
        game_store.choose(step.action);
      }
    }, 800);
    return () => clearTimeout(timeout);
  });
</script>
