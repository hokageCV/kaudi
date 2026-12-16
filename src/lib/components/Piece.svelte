<script lang="ts">
  import PieceFace from "./PieceFace.svelte";
  import type { PieceShape } from "../game/types";

  interface Props {
    color: string;
    shape: PieceShape;
    paired?: boolean;
    highlighted?: boolean;
    selected?: boolean;
    label: string;
    onclick?: () => void;
  }

  let { color, shape, paired = false, highlighted = false, selected = false, label, onclick }: Props = $props();
</script>

<button
  type="button"
  class="relative w-full h-full flex items-center justify-center rounded-full before:pointer-events-none before:absolute before:-inset-1 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text {highlighted
    ? 'cursor-pointer'
    : 'cursor-default'}"
  disabled={!highlighted}
  {onclick}
  aria-label={label}
>
  {#if highlighted}
    <span
      class="pointer-events-none absolute -inset-1 rounded-full bg-amber-300/80 blur-[5px]"
      aria-hidden="true"
    ></span>
  {/if}
  <PieceFace {color} {shape} {paired} {selected} />
  {#if highlighted}
    <span
      class="absolute z-10 w-2 h-2 rounded-full border border-text bg-white shadow-[0_0_0_1px_#facc15]"
      aria-hidden="true"
    ></span>
  {/if}
</button>
