<script lang="ts">
  import { onMount } from "svelte";
  import Cowrie from "./Cowrie.svelte";

  interface Props {
    faces: boolean[] | null;
    landing_faces: boolean[] | null;
    rolling: boolean;
  }

  let { faces, landing_faces, rolling }: Props = $props();
  let canvas: HTMLCanvasElement;
  let ready = $state(false);
  let display = $state<{
    update: (faces: boolean[] | null, landing_faces: boolean[] | null, rolling: boolean) => void;
    dispose: () => void;
  } | null>(null);

  onMount(() => {
    let disposed = false;
    const context_lost = (event: Event) => {
      event.preventDefault();
      ready = false;
    };
    canvas.addEventListener("webglcontextlost", context_lost);

    import("./cowries3d").then(async ({ create_cowries_display }) => {
      if (disposed) return;
      const created = await create_cowries_display(canvas);
      if (disposed) {
        created.dispose();
        return;
      }
      display = created;
      ready = true;
    }).catch((error) => {
      console.warn("3D cowries unavailable; using SVG shells", error);
    });

    return () => {
      disposed = true;
      canvas.removeEventListener("webglcontextlost", context_lost);
      display?.dispose();
    };
  });

  $effect(() => {
    display?.update(faces, landing_faces, rolling);
  });
</script>

<div class="relative h-14 w-[12.5rem]" aria-hidden="true">
  <canvas bind:this={canvas} class="h-full w-full" class:invisible={!ready}></canvas>
  {#if !ready}
    <div class="absolute inset-0 flex justify-between">
      {#each { length: 4 }, i (i)}
        <Cowrie index={i} full={faces?.[i] ?? null} {rolling} />
      {/each}
    </div>
  {/if}
</div>

