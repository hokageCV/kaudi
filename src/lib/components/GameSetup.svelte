<script lang="ts">
  import { COLOR_CHOICES, PLAYER_COLORS, PLAYER_NAMES } from "../game/constants";
  import type { Player } from "../game/types";

  interface Props {
    replacing: boolean;
    onback: () => void;
    onstart: (players: Pick<Player, "name" | "color" | "controller">[]) => void;
  }

  let { replacing, onback, onstart }: Props = $props();
  let players = $state(PLAYER_NAMES.map((name, index) => ({
    name,
    color: PLAYER_COLORS[index] as string,
  })));
  let polygon_players = $state(Array.from({ length: 6 }, (_, index) => ({
    name: `Player ${index + 1}`,
    color: PLAYER_COLORS[index] as string,
  })));
  let player_count = $state(2);
  const active_seats = $derived(player_count <= 2 ? [0, 2] :
    Array.from({ length: player_count }, (_, index) => index));
  const solo = $derived(player_count === 1);
  const active_players = $derived(active_seats.map((seat) =>
    solo && seat === 2 ? { name: "Computer", color: PLAYER_COLORS[2] as string } :
    player_count > 4 ? polygon_players[seat] : players[seat]));

  const positions = ["Top", "Left", "Bottom", "Right"];
  const colors = ["Terracotta", "Mint", "Sky", "Lilac", "Coral", "Ochre", "Fern", "Rose"];
  const valid = $derived(
    active_players.every((player) => player.name.trim().length > 0 && player.name.trim().length <= 20) &&
    new Set(active_players.map((player) => player.name.trim().toLocaleLowerCase())).size === active_players.length &&
    new Set(active_players.map((player) => player.color)).size === active_players.length,
  );

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (valid) onstart(active_seats.map((seat, index) => ({
      name: active_players[index].name.trim(),
      color: active_players[index].color,
      controller: solo && seat === 2 ? "computer" : "human",
    })));
  }
</script>

<main class="min-h-screen bg-secondary px-4 py-7 text-text sm:px-8 sm:py-10">
  <div class="mx-auto max-w-4xl">
    <button type="button" class="min-h-11 text-sm font-medium text-text/70 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary" onclick={onback}>
      ← Back to welcome
    </button>
    <div class="mt-8 border-b border-text/15 pb-6 sm:mt-12">
      <p class="text-xs font-bold uppercase tracking-[.3em] text-primary">Before the first toss</p>
      <h1 class="mt-3 font-serif text-4xl tracking-tight sm:text-6xl">Gather your players.</h1>
      <p class="mt-4 max-w-xl text-sm leading-relaxed text-text/70 sm:text-base">
          Play against the computer or gather two to six people. Name your seats and pick your colors.
      </p>
    </div>

    <form onsubmit={submit} class="mt-6 space-y-4 sm:mt-8">
      <fieldset>
         <legend class="mb-2 text-sm font-medium">Human players</legend>
        <div class="flex gap-2">
            {#each [1, 2, 3, 4, 5, 6] as count}
            <label class="cursor-pointer rounded-full border px-5 py-2 text-sm font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary {player_count === count ? 'border-primary bg-primary text-background' : 'border-text/25 bg-background hover:border-primary'}">
              <input type="radio" name="player-count" value={count} bind:group={player_count} class="sr-only" />
              {count}
            </label>
          {/each}
        </div>
        <p class="mt-2 text-sm text-text/65">
            {solo ? "You play from Top; the computer plays from Bottom." : player_count === 2 ? "Two players sit opposite: top and bottom." : player_count > 4 ? `A ${player_count === 5 ? "pentagon" : "hexagon"} board, one side per seat.` : "Players take turns in the seat order shown below."}
        </p>
      </fieldset>
      <div class="grid gap-4 sm:grid-cols-2">
        {#each active_seats as seat, index (seat)}
           {@const player = active_players[index]}
           {@const computer = solo && seat === 2}
          <section class="rounded-xl border border-text/15 bg-background p-5 shadow-[0_3px_0_var(--accent)]">
            <div class="flex items-center gap-3">
              <span class="flex h-9 w-9 items-center justify-center rounded-full font-serif text-lg text-text shadow-sm" style:background-color={player.color}>{index + 1}</span>
              <div>
                 <p class="text-xs font-semibold uppercase tracking-[.2em] text-text/55">Seat {index + 1} · {computer ? "Computer" : "Human"}</p>
                <h2 class="font-serif text-xl">{player_count > 4 ? `Side ${seat + 1}` : positions[seat]}</h2>
              </div>
            </div>

             {#if computer}
               <p class="mt-5 text-sm font-medium">Computer</p>
               <p class="mt-2 flex min-h-11 items-center rounded-md border border-text/15 bg-secondary/30 px-3 text-base">Computer</p>
               <p class="mt-5 text-sm text-text/65">The blue pieces move on their own.</p>
             {:else}
               <label for="player-{seat}" class="mt-5 block text-sm font-medium">Player name</label>
               <input
                 id="player-{seat}"
                 type="text"
                 maxlength="20"
                 autocomplete="off"
                 required
                 bind:value={player.name}
                 class="mt-2 min-h-11 w-full rounded-md border border-text/25 bg-white px-3 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/25"
               />
               <p id="color-label-{seat}" class="mt-5 text-sm font-medium">Piece color</p>
               <div class="mt-2 flex flex-wrap gap-2" role="group" aria-labelledby="color-label-{seat}">
                 {#each COLOR_CHOICES as color, color_index (color)}
                    {@const taken = active_players.some((other_player, other_index) => other_index !== index && other_player.color === color)}
                   <button
                     type="button"
                     class="h-8 w-8 rounded-full border-2 border-text/25 shadow-[inset_0_2px_2px_#ffffff88,0_2px_2px_#00000033] transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:w-9"
                     class:ring-2={player.color === color}
                     class:ring-text={player.color === color}
                     class:ring-offset-2={player.color === color}
                     style:background-color={color}
                     aria-label="{colors[color_index]}{taken ? ' — taken' : ''}"
                     aria-pressed={player.color === color}
                     disabled={taken}
                      onclick={() => player.color = color}
                   ></button>
                 {/each}
               </div>
             {/if}
          </section>
        {/each}
      </div>

      <div class="flex flex-col items-start justify-between gap-4 pt-3 sm:flex-row sm:items-center">
        <p class="max-w-md text-sm text-text/65">
          {#if replacing}
            Starting a new game will replace the saved game on this device.
          {:else}
            Progress is saved on this device as you play.
          {/if}
          {#if !valid}
            <span class="block text-primary">Use a different name and color for each player.</span>
          {/if}
        </p>
        <button
          type="submit"
          disabled={!valid}
          class="min-h-12 rounded-full bg-primary px-7 font-semibold text-white transition hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {replacing ? "Replace save & start" : "Start game"} <span aria-hidden="true">↗</span>
        </button>
      </div>
    </form>
  </div>
</main>
