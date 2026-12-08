<script lang="ts">
  import type { Snippet } from "svelte";
  import type { CellKind } from "../game/types";

  interface Props {
    kind: CellKind;
    active?: boolean;
    color?: string;
    children?: Snippet;
  }

  let { kind, active = false, color, children }: Props = $props();
</script>

<div
  class="aspect-square flex items-center justify-center rounded-md border border-text/10 transition-colors {kind ===
    'empty'
    ? 'bg-background'
    : kind === 'safe'
      ? 'bg-secondary/30'
      : 'bg-primary/20'}"
  style:background-color={kind === 'safe' && color
    ? `color-mix(in srgb, ${color} ${active ? 50 : 25}%, var(--background))`
    : undefined}
>
  {#if children}
    {@render children()}
  {/if}
</div>
