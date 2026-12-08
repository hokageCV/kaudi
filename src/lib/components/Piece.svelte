<script lang="ts">
  interface Props {
    color: string;
    waiting?: boolean;
    paired?: boolean;
    highlighted?: boolean;
    label: string;
    onclick?: () => void;
  }

  let { color, waiting = false, paired = false, highlighted = false, label, onclick }: Props = $props();
</script>

<button
  type="button"
  class="w-full h-full flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-text {highlighted
    ? 'cursor-pointer'
    : 'cursor-default'}"
  disabled={!highlighted}
  {onclick}
  aria-label={label}
>
  <span
    class="block w-3/5 h-3/5 rounded-full border-2 shadow-sm transition-transform {highlighted
      ? 'border-text scale-110 ring-2 ring-text/40'
      : 'border-text/20'}"
    class:border-dashed={waiting}
    class:ring-2={paired}
    class:ring-text={paired}
    style:background-color={color}
  ></span>
</button>
