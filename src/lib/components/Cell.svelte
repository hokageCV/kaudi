<script lang="ts">
  import type { Snippet } from "svelte";
  import type { CellKind } from "../game/types";

  interface Props {
    kind: CellKind;
    children?: Snippet;
  }

  let { kind, children }: Props = $props();
</script>

<div
  class="aspect-square flex items-center justify-center rounded-md border border-text/10 {kind ===
    'empty'
    ? 'bg-background'
    : kind === 'safe'
      ? 'bg-secondary/30'
      : 'bg-primary/20'}"
>
  {#if children}
    {@render children()}
  {/if}
</div>
