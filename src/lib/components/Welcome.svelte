<script lang="ts">
  import Cowrie from "./Cowrie.svelte";
  import { PLAYER_COLORS } from "../game/constants";

  interface Props {
    has_saved_game: boolean;
    onnew: () => void;
    onwifi: () => void;
    oncontinue: () => void;
  }

  let { has_saved_game, onnew, onwifi, oncontinue }: Props = $props();
  let share_status = $state("");

  async function share_page() {
    const share_data = {
      title: "Kaudi",
       text: "Play Kaudi against the computer or with friends.",
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(share_data);
      } else {
        await navigator.clipboard.writeText(share_data.url);
        share_status = "Link copied";
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        share_status = "Could not share";
      }
    }
  }
</script>

<main class="min-h-screen overflow-hidden bg-background text-text">
  <div class="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-7 sm:px-10 lg:px-16">
    <header class="flex items-center justify-between border-b border-text/20 pb-5">
      <span class="font-serif text-xl tracking-[.15em]">KAUDI</span>
    </header>

    <div class="grid flex-1 items-center gap-10 py-12 lg:grid-cols-[1fr_.9fr] lg:gap-16">
      <div class="relative z-10 max-w-xl">
        <p class="theme-label mb-5 text-xs font-bold uppercase tracking-[.35em] text-primary">The board is waiting</p>
        <h1 class="font-serif text-[clamp(4rem,11vw,8.5rem)] leading-[.84] tracking-[-.07em]">
          Roll.<br /><span class="text-primary italic">Race.</span><br />Return.
        </h1>
        <p class="mt-8 max-w-md text-base leading-relaxed text-text/75 sm:text-lg">
          Four cowrie shells, one winding road to the center.
          Gather around and make your move.
        </p>

        <div class="mt-10 flex flex-wrap items-center gap-4">
          <button
            type="button"
            class="min-h-12 rounded-full bg-primary px-7 font-semibold text-white transition hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            onclick={onnew}
          >
            One phone <span aria-hidden="true">↗</span>
          </button>
          <button type="button" class="min-h-12 rounded-full border border-primary/45 px-6 font-semibold hover:bg-primary/10" onclick={onwifi}>
            Separate phones
          </button>
          {#if has_saved_game}
            <button
              type="button"
              class="min-h-12 rounded-full border border-primary/45 px-7 font-semibold transition hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
              onclick={oncontinue}
            >
              Continue game
            </button>
          {/if}
        </div>
        {#if has_saved_game}
          <p class="mt-4 text-sm text-text/65">Your last game is saved on this device.</p>
        {/if}
      </div>

      <div class="relative mx-auto flex w-full max-w-[26rem] items-center justify-center aspect-square" aria-hidden="true">
        <div class="absolute inset-[6%] rotate-[-9deg] rounded-[2rem] border border-primary/25 bg-secondary shadow-[20px_24px_0_var(--accent),0_30px_70px_var(--secondary)]"></div>
        <div class="absolute inset-[11%] rotate-[-9deg] overflow-hidden rounded-2xl bg-secondary p-[4%] shadow-inner">
          <div class="grid h-full grid-cols-5 grid-rows-5 gap-[3%]">
            {#each Array(25) as _, index}
              <div class="rounded-[20%] border border-primary/25 {index === 12 ? 'bg-primary' : [2, 10, 14, 22].includes(index) ? 'bg-accent' : 'bg-background'}"></div>
            {/each}
          </div>
        </div>
        <div class="absolute left-[18%] top-[17%] h-9 w-9 rounded-full border-4 border-text/40 shadow-md sm:h-11 sm:w-11" style:background-color={PLAYER_COLORS[0]}></div>
        <div class="absolute right-[14%] top-[40%] h-9 w-9 rounded-full border-4 border-text/40 shadow-md sm:h-11 sm:w-11" style:background-color={PLAYER_COLORS[1]}></div>
        <div class="absolute bottom-[18%] right-[27%] h-9 w-9 rounded-full border-4 border-text/40 shadow-md sm:h-11 sm:w-11" style:background-color={PLAYER_COLORS[2]}></div>
        <div class="absolute -bottom-4 left-[8%] flex rotate-[-22deg] gap-1 rounded-full bg-text p-3 shadow-lg">
          {#each [true, false, true, false] as full, index}
            <Cowrie {full} {index} rolling={false} />
          {/each}
        </div>
      </div>
    </div>

    <footer class="flex items-center justify-between border-t border-text/20 pt-4">
       <span class="text-xs text-text/60">A game to play your way.</span>
      <div class="flex items-center gap-3">
        <span class="text-xs text-text/65" aria-live="polite">{share_status}</span>
        <button
          type="button"
          class="min-h-10 rounded-full border border-primary/45 px-5 text-sm font-semibold transition hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          onclick={share_page}
        >
          Share Kaudi <span aria-hidden="true">↗</span>
        </button>
      </div>
    </footer>
  </div>
</main>
