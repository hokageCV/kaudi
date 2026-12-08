<script lang="ts">
  interface Props {
    full: boolean | null;
    rolling: boolean;
    index: number;
  }

  let { full, rolling, index }: Props = $props();
</script>

<div
  class="cowrie w-11 h-14 shrink-0"
  class:tossing={rolling}
  style:--angle="{[-18, 12, -9, 21][index]}deg"
  style:animation-delay="{index * 60}ms"
  aria-hidden="true"
>
  <svg viewBox="0 0 72 98" class="w-full h-full overflow-visible">
    <defs>
      <radialGradient id="shell-{index}" cx="33%" cy="24%" r="78%">
        <stop offset="0%" stop-color="#fffef5" />
        <stop offset="30%" stop-color="#fff5da" />
        <stop offset="66%" stop-color="#e9d4a7" />
        <stop offset="88%" stop-color="#c6a274" />
        <stop offset="100%" stop-color="#8d6747" />
      </radialGradient>
      <linearGradient id="rim-{index}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e5cca1" />
        <stop offset="55%" stop-color="#ad8155" />
        <stop offset="100%" stop-color="#694b35" />
      </linearGradient>
      <linearGradient id="slit-{index}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#806044" />
        <stop offset="33%" stop-color="#38241e" />
        <stop offset="70%" stop-color="#281a19" />
        <stop offset="100%" stop-color="#a27a54" />
      </linearGradient>
      <radialGradient id="glint-{index}">
        <stop offset="0%" stop-color="#fff" stop-opacity=".85" />
        <stop offset="100%" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
      <filter id="shadow-{index}" x="-50%" y="-100%" width="200%" height="300%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
    </defs>
    <ellipse cx="38" cy="89" rx="23" ry="5" fill="#60452d" opacity=".26" filter="url(#shadow-{index})" />
    <path
      d="M35 6 C19 3 11 16 8 31 C4 48 11 71 25 80 C35 87 48 80 56 65 C63 50 59 23 49 11 C45 7 40 6 35 6Z"
      transform="translate(3 5)"
      fill="url(#rim-{index})"
      stroke="#795536"
      stroke-width="1.5"
    />
    <path
      d="M35 6 C19 3 11 16 8 31 C4 48 11 71 25 80 C35 87 48 80 56 65 C63 50 59 23 49 11 C45 7 40 6 35 6Z"
      fill="url(#shell-{index})"
      stroke="#b48e60"
      stroke-width="1.5"
    />
    <path
      d="M10 37 C10 19 19 8 31 8 C22 17 17 34 18 50 C18 64 25 75 31 80 C17 73 9 55 10 37Z"
      fill="#fffbea"
      opacity=".45"
    />
    <path
      d="M49 14 C59 28 60 51 53 64 C48 74 41 79 34 81 C51 57 53 34 49 14Z"
      fill="#8e6747"
      opacity=".3"
    />
    {#if full === false}
      <path
        d="M35 13 C28 25 26 39 27 50 C28 63 31 72 36 78 C42 67 44 55 42 42 C41 28 39 19 35 13Z"
        fill="url(#slit-{index})"
        stroke="#fff6db"
        stroke-width="4"
      />
      <path d="M28 25 C25 44 29 65 36 76 M42 25 C46 47 43 65 36 76"
        fill="none" stroke="#a78259" stroke-width="1.5" opacity=".7" />
      <path d="M27 30 L34 33 M26 40 L34 42 M27 50 L35 52 M29 61 L35 62 M42 30 L36 33 M43 40 L36 42 M42 50 L36 52 M40 61 L36 62"
        stroke="#fff9e8" stroke-width="2.4" stroke-linecap="round" />
    {:else}
      <path
        d="M29 12 C22 27 22 53 29 71 M43 13 C49 31 47 55 39 73"
        fill="none"
        stroke="#fff9e8"
        stroke-width="2.5"
        opacity=".5"
      />
    {/if}
    <ellipse cx="25" cy="22" rx="13" ry="19" fill="url(#glint-{index})" transform="rotate(-20 25 22)" />
  </svg>
</div>

<style>
  .cowrie {
    transform: perspective(300px) rotate(var(--angle)) rotateX(-12deg);
  }

  .tossing {
    animation: toss 900ms ease-out both;
  }

  @keyframes toss {
    0% { transform: perspective(300px) translateY(0) rotate(var(--angle)) rotateX(-12deg) rotateY(0); }
    25% { transform: perspective(300px) translateY(-24px) rotate(-42deg) rotateX(38deg) rotateY(180deg); }
    55% { transform: perspective(300px) translateY(-10px) rotate(48deg) rotateX(-45deg) rotateY(420deg); }
    78% { transform: perspective(300px) translateY(3px) rotate(-12deg) rotateX(28deg) rotateY(650deg); }
    100% { transform: perspective(300px) translateY(0) rotate(var(--angle)) rotateX(-12deg) rotateY(720deg); }
  }

  @media (prefers-reduced-motion: reduce) {
    .tossing { animation: none; }
  }
</style>
