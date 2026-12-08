<script lang="ts">
  interface Props {
    color: string;
    paired?: boolean;
    highlighted?: boolean;
    selected?: boolean;
    label: string;
    onclick?: () => void;
  }

  let { color, paired = false, highlighted = false, selected = false, label, onclick }: Props = $props();
</script>

<button
  type="button"
  class="relative w-full h-full flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text {highlighted
    ? 'cursor-pointer'
    : 'cursor-default'}"
  disabled={!highlighted}
  {onclick}
  aria-label={label}
>
  {#if highlighted}
    <span
      class="absolute -inset-1 rounded-full bg-amber-300/80 blur-[5px] motion-safe:animate-pulse"
      aria-hidden="true"
    ></span>
  {/if}
  <span
    class="relative block w-full h-full rounded-full border-2 border-text/20 shadow-sm"
    class:ring-2={paired}
    class:ring-text={paired}
    class:ring-4={selected}
    class:ring-amber-500={selected}
    style:background-color={color}
  ></span>
  {#if highlighted}
    <span
      class="absolute w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_3px_1px_rgba(0,0,0,0.35)]"
      aria-hidden="true"
    ></span>
  {/if}
</button>
