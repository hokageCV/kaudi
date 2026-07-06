<script lang="ts">
  interface Props {
    value?: number | null;
  }

  let { value = null }: Props = $props();
</script>

<div class="flex flex-col items-center gap-2">
  <div class="flex gap-1.5">
    {#each { length: 4 }, i (i)}
      <div
        class="w-6 h-8 rounded-full bg-primary/20 border border-primary/40"
        aria-hidden="true"
      ></div>
    {/each}
  </div>
  <button
    class="text-sm px-4 py-1.5 rounded-md bg-primary text-background disabled:opacity-40"
    disabled
  >
    {value === null ? "Roll shells" : `Rolled: ${value}`}
  </button>
</div>
