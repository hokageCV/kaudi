<script lang="ts">
  interface Props {
    color: string;
    stacked?: boolean;
    highlighted?: boolean;
    onclick?: () => void;
  }

  let { color, stacked = false, highlighted = false, onclick }: Props = $props();
</script>

<button
  type="button"
  class="w-3/5 h-3/5 rounded-full border-2 shadow-sm transition-transform {highlighted
    ? 'border-text scale-110 cursor-pointer'
    : 'border-text/20 cursor-default'}"
  class:ring-2={stacked}
  class:ring-text={stacked}
  style:background-color={color}
  disabled={!highlighted}
  {onclick}
  aria-label="piece"
></button>
