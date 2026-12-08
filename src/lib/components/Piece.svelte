<script lang="ts">
  interface Props {
    color: string;
    paired?: boolean;
    highlighted?: boolean;
    label: string;
    onclick?: () => void;
  }

  let { color, paired = false, highlighted = false, label, onclick }: Props = $props();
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
    class="block w-full h-full rounded-full border-2 shadow-sm {highlighted
      ? 'border-text ring-2 ring-text/40'
      : 'border-text/20'}"
    class:ring-2={paired}
    class:ring-text={paired}
    style:background-color={color}
  ></span>
</button>
