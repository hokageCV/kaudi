<script lang="ts">
  import type { Snippet } from "svelte";
  import type { CellKind } from "../game/types";

  interface Props {
    kind: CellKind;
    active?: boolean;
    children?: Snippet;
  }

  let { kind, active = false, children }: Props = $props();
</script>

<div
  class="aspect-square flex items-center justify-center rounded-md border {active
    ? 'border-[3px] border-text shadow-md'
    : 'border-text/10'} {kind ===
    'empty'
    ? 'bg-background'
    : kind === 'safe'
      ? active ? 'bg-secondary/50' : 'bg-secondary/30'
      : 'bg-primary/20'}"
>
  {#if children}
    {@render children()}
  {/if}
</div>
