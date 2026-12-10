<script lang="ts">
  interface Props {
    dark: boolean;
    ontoggle: () => void;
  }

  let { dark, ontoggle }: Props = $props();
</script>

<button
  type="button"
  class="flex h-11 w-11 items-center justify-center rounded-full border border-text/25 bg-background text-text transition hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
  aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
  title={dark ? "Switch to light mode" : "Switch to dark mode"}
  onclick={ontoggle}
>
  {#if dark}
    <svg aria-hidden="true" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
    </svg>
  {:else}
    <svg aria-hidden="true" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z" />
    </svg>
  {/if}
</button>
