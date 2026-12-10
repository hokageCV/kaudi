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
  class="relative w-full h-full flex items-center justify-center rounded-full before:absolute before:-inset-1 before:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text {highlighted
    ? 'cursor-pointer'
    : 'cursor-default'}"
  disabled={!highlighted}
  {onclick}
  aria-label={label}
>
  {#if highlighted}
    <span
      class="absolute -inset-1 rounded-full bg-amber-300/80 blur-[5px]"
      aria-hidden="true"
    ></span>
  {/if}
  <span
    class="shirt-button relative block w-full h-full rounded-full"
    class:ring-2={paired}
    class:ring-text={paired}
    class:ring-4={selected}
    class:ring-amber-500={selected}
    style:background-color={color}
    aria-hidden="true"
  >
    <span class="button-well absolute inset-[23%] rounded-full border border-black/10">
      {#each [0, 1, 2, 3] as hole}
        <span
          class="button-hole absolute w-[22%] aspect-square rounded-full bg-text/80"
          style:left="{hole % 2 === 0 ? 17 : 61}%"
          style:top="{hole < 2 ? 17 : 61}%"
        ></span>
      {/each}
    </span>
  </span>
  {#if highlighted}
    <span
      class="absolute z-10 w-2 h-2 rounded-full border border-text bg-white shadow-[0_0_0_1px_#facc15]"
      aria-hidden="true"
    ></span>
  {/if}
</button>

<style>
  .shirt-button {
    border: 1px solid rgb(0 0 0 / 25%);
    background-image: radial-gradient(circle at 30% 22%, rgb(255 255 255 / 55%), transparent 48%),
      linear-gradient(145deg, rgb(255 255 255 / 28%), transparent 45%, rgb(0 0 0 / 22%));
    box-shadow: inset 0 1px 1px rgb(255 255 255 / 75%),
      inset 0 -2px 2px rgb(0 0 0 / 24%),
      0 2px 2px rgb(0 0 0 / 30%);
  }

  .button-well {
    box-shadow: inset 0 1px 3px rgb(0 0 0 / 28%), 0 1px 0 rgb(255 255 255 / 35%);
  }

  .button-hole {
    box-shadow: inset 0 1px 1px rgb(0 0 0 / 55%), 0 1px 0 rgb(255 255 255 / 65%);
  }
</style>
