<script lang="ts">
  interface Props {
    full: boolean | null;
    rolling: boolean;
    index: number;
  }

  let { full, rolling, index }: Props = $props();
</script>

<div
  class="cowrie w-9 h-11 shrink-0"
  class:tossing={rolling}
  style:--angle="{[-18, 12, -9, 21][index]}deg"
  style:animation-delay="{index * 60}ms"
  aria-hidden="true"
>
  <svg viewBox="0 0 64 88" class="w-full h-full drop-shadow-sm">
    <defs>
      <radialGradient id="shell-{index}" cx="37%" cy="30%" r="75%">
        <stop offset="0%" stop-color="#fffdf0" />
        <stop offset="56%" stop-color="#f5e9c9" />
        <stop offset="100%" stop-color="#c6a879" />
      </radialGradient>
    </defs>
    <path
      d="M31 4 C18 2 10 12 7 27 C3 46 10 69 23 79 C31 86 45 80 53 66 C62 51 59 25 49 11 C44 5 37 3 31 4Z"
      fill="url(#shell-{index})"
      stroke="#b69767"
      stroke-width="1.5"
    />
    {#if full === false}
      <path
        d="M32 10 C25 23 24 36 25 47 C26 61 29 72 34 78 C40 66 40 55 39 44 C38 29 36 18 32 10Z"
        fill="#4a3027"
        stroke="#e4d2aa"
        stroke-width="3"
      />
      <path d="M25 28 L31 31 M24 38 L31 40 M25 49 L32 51 M27 60 L33 61 M39 27 L34 30 M40 38 L34 40 M40 49 L34 51 M38 60 L34 61"
        stroke="#fff8e5" stroke-width="2" stroke-linecap="round" />
    {:else}
      <path
        d="M24 13 C14 35 19 63 29 75 M42 13 C51 35 48 60 39 73"
        fill="none"
        stroke="#fffef5"
        stroke-width="2"
        opacity="0.65"
      />
    {/if}
  </svg>
</div>

<style>
  .cowrie {
    transform: rotate(var(--angle));
  }

  .tossing {
    animation: toss 900ms ease-out both;
  }

  @keyframes toss {
    0% { transform: translateY(0) rotate(var(--angle)) rotateY(0); }
    25% { transform: translateY(-24px) rotate(-42deg) rotateY(180deg); }
    55% { transform: translateY(-10px) rotate(48deg) rotateY(420deg); }
    78% { transform: translateY(3px) rotate(-12deg) rotateY(650deg); }
    100% { transform: translateY(0) rotate(var(--angle)) rotateY(720deg); }
  }

  @media (prefers-reduced-motion: reduce) {
    .tossing { animation: none; }
  }
</style>
