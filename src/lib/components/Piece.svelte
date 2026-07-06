<script lang="ts">
  interface Props {
    color: string;
    stacked?: boolean;
  }

  let { color, stacked = false }: Props = $props();
</script>

<div
  class="w-3/5 h-3/5 rounded-full border-2 border-text/20 shadow-sm"
  class:ring-2={stacked}
  class:ring-text={stacked}
  style:background-color={color}
  aria-hidden="true"
></div>
