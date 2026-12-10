<script lang="ts">
  import type { Snippet } from "svelte";
  import type { CellKind } from "../game/types";

  interface Props {
    kind: CellKind;
    active?: boolean;
    color?: string;
    inner?: boolean;
    children?: Snippet;
  }

  let { kind, active = false, color, inner = false, children }: Props = $props();
</script>

<div
  class="relative aspect-square flex items-center justify-center rounded-md border border-text/10 transition-colors {kind ===
    'empty'
     ? inner ? 'bg-secondary/15' : 'bg-background'
    : kind === 'safe'
      ? 'bg-secondary/30'
      : 'bg-primary/20'}"
  style:background-color={kind === 'safe' && color
    ? `color-mix(in srgb, ${color} ${active ? 50 : 25}%, var(--background))`
    : undefined}
>
  {#if kind === "safe"}
    <span class="absolute h-1.5 w-1.5 rounded-full border border-text/30 opacity-60" aria-hidden="true"></span>
  {/if}
  {#if children}
    {@render children()}
  {/if}
</div>
