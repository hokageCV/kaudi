<script lang="ts">
  interface Props {
    name: string;
    color: string;
    pieces_home: number; // pieces not yet entered
    pieces_finished: number;
    is_active?: boolean;
  }

  let {
    name,
    color,
    pieces_home,
    pieces_finished,
    is_active = false,
  }: Props = $props();
</script>

<div
  class="flex items-center gap-2 rounded-md border px-3 py-2 transition-colors {is_active
    ? 'border-text bg-secondary/10'
    : 'border-text/10'}"
>
  <span
    class="w-3 h-3 rounded-full shrink-0"
    style:background-color={color}
    aria-hidden="true"
  ></span>
  <span class="text-sm font-medium">{name}</span>
  <span class="text-xs text-text/60 ml-auto">
    {pieces_home} waiting · {pieces_finished}/4 home
  </span>
</div>
