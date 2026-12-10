<script lang="ts">
  import type { PieceShape } from "../game/types";

  interface Props {
    color: string;
    shape: PieceShape;
    paired?: boolean;
    selected?: boolean;
  }

  let { color, shape, paired = false, selected = false }: Props = $props();
</script>

<span
  class="relative block h-full w-full rounded-full"
  class:ring-2={paired}
  class:ring-text={paired}
  class:ring-4={selected}
  class:ring-amber-500={selected}
  aria-hidden="true"
>
  {#if shape === "button"}
    <span class="shirt-button relative block h-full w-full rounded-full" style:background-color={color}>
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
  {:else if shape === "stone"}
    <svg class="h-full w-full drop-shadow-[0_2px_2px_#0005]" viewBox="0 0 40 40" fill="none">
      <path d="M7 13Q10 5 20 5Q30 5 35 15L33 29Q28 36 17 35Q6 33 5 23Z" fill={color} stroke="#241b17" stroke-opacity=".5" stroke-width="1.5" />
      <path d="M9 17Q11 8 21 8Q27 8 31 13Q20 11 12 22Z" fill="white" fill-opacity=".35" />
      <path d="M11 29Q19 34 29 29" stroke="#241b17" stroke-opacity=".25" stroke-width="2" stroke-linecap="round" />
    </svg>
  {:else}
    <svg class="h-full w-full drop-shadow-[0_2px_2px_#0005]" viewBox="0 0 40 40" fill="none">
      <path d="M6 25Q4 17 12 10Q19 4 27 9Q35 13 35 23Q34 30 25 33Q14 37 6 25Z" fill={color} stroke="#241b17" stroke-opacity=".55" stroke-width="1.5" />
      <path d="M8 25Q18 28 32 24Q28 31 22 32Q13 33 8 25Z" fill="#241b17" fill-opacity=".22" />
      <path d="M9 23Q16 11 25 10M12 25Q20 12 27 11M17 26Q26 15 29 13M23 26Q30 19 32 16" stroke="white" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round" />
      <path d="M8 25Q18 29 32 24" stroke="#241b17" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round" />
    </svg>
  {/if}
</span>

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
