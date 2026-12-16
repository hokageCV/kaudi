<script lang="ts">
  import { room } from "../multiplayer/room.svelte";

  let { seat }: { seat: number } = $props();
  const host = $derived(room.role === "host");
  let input = $state("");
  let scanning = $state(false);
  let video = $state<HTMLVideoElement>();
  let status = $state("");
  let image = $state("");

  $effect(() => {
    const code = room.code;
    if (!code) return;
    import("qrcode-generator").then(({ default: qrcode }) => {
      const qr = qrcode(0, "L");
      qr.addData(code);
      qr.make();
      image = qr.createDataURL(5);
    }).catch(() => status = "Use the text code below instead.");
  });

  function accept(code: string) {
    scanning = false;
    input = "";
    status = "";
    void room.pair(seat, code.trim());
  }

  $effect(() => {
    const element = video;
    if (!scanning || !element) return;
    let disposed = false;
    let scanner: import("qr-scanner").default | undefined;
    import("qr-scanner").then(async ({ default: QrScanner }) => {
      if (disposed) return;
      scanner = new QrScanner(element, result => {
        if (!disposed && scanning) accept(result.data);
      }, {
        returnDetailedScanResult: true,
        calculateScanRegion: element => ({
          x: 0, y: 0, width: element.videoWidth, height: element.videoHeight,
        }),
      });
      await scanner.start();
    }).catch(() => {
      if (disposed) return;
      scanning = false;
      status = "Camera unavailable. Allow camera access over HTTPS or paste the code.";
    });
    return () => { disposed = true; scanner?.destroy(); };
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(room.code);
      status = "Code copied";
    } catch {
      status = "Select and copy the text manually.";
    }
  }
</script>

<section class="mt-5 space-y-4 rounded-xl border border-text/15 bg-background p-4 text-center">
  {#if room.busy}
    <p aria-live="polite">{room.code ? "Connecting…" : "Preparing code…"}</p>
  {:else}
    {#if room.code && !scanning}
      <p>{host ? `Have ${room.game.state.players[seat].name} scan this invitation, then scan their reply.` : "Show this reply to the host. Keep it open until connected."}</p>
      {#if image}<img class="mx-auto w-full max-w-80" src={image} alt={host ? "Invitation QR code" : "Reply QR code"} />{/if}
      <details>
        <summary class="cursor-pointer text-sm underline">Show text code</summary>
        <textarea class="mt-2 w-full border p-2 text-xs" aria-label="Pairing code" readonly value={room.code}></textarea>
        <button class="min-h-11 underline" onclick={copy}>Copy code</button>
      </details>
    {/if}
    {#if host || !room.code}
      {#if scanning}
        <video class="max-h-80 w-full" muted playsinline bind:this={video}></video>
        <button class="min-h-11 underline" onclick={() => scanning = false}>Stop camera</button>
      {:else}
        {#if !host}<p>Ask the host to pair your seat, then scan their invitation.</p>{/if}
        <button class="min-h-12 w-full rounded-full bg-primary px-4 font-semibold text-white"
          onclick={() => { scanning = true; status = ""; }}>Scan {host ? "reply" : "invitation"}</button>
        <details>
          <summary class="cursor-pointer text-sm underline">Paste {host ? "reply" : "invitation"} instead</summary>
          <textarea class="mt-3 w-full rounded border p-2 text-sm" aria-label="Paste code" bind:value={input}></textarea>
          <button class="min-h-11 font-semibold disabled:opacity-50" disabled={!input.trim()} onclick={() => accept(input)}>Use code</button>
        </details>
      {/if}
    {/if}
    <p aria-live="polite" class="text-sm">{status}</p>
  {/if}
  {#if host || room.code || room.busy}
    <button class="min-h-11 text-sm underline" onclick={() => { image = ""; room.cancel(); }}>Cancel pairing</button>
  {/if}
</section>
