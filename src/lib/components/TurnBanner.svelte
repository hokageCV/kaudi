<script lang="ts">
  interface Props {
    player_name: string;
    color: string;
  }

  let { player_name, color }: Props = $props();
</script>

<div
  class="flex items-center gap-2 justify-center rounded-md py-2 px-4 bg-background border border-text/10"
>
  <span
    class="w-2.5 h-2.5 rounded-full"
    style:background-color={color}
    aria-hidden="true"
  ></span>
  <span class="text-sm">
    <strong>{player_name}'s</strong> turn
  </span>
</div>
