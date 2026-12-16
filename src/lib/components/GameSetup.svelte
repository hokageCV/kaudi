<script lang="ts">
  import { COLOR_CHOICES, PIECE_SHAPES, PLAYER_COLORS, PLAYER_NAMES } from "../game/constants";
  import type { Player } from "../game/types";
  import PieceFace from "./PieceFace.svelte";

  interface Props {
    replacing: boolean;
    wifi: boolean;
    onback: () => void;
    onstart: (
      players: Pick<Player, "name" | "color" | "shape" | "controller">[],
      pass_turn_if_no_moves: boolean,
    ) => void;
  }

  let { replacing, wifi, onback, onstart }: Props = $props();
  let players = $state(PLAYER_NAMES.map((name, index) => ({
    name,
    color: PLAYER_COLORS[index] as string,
    shape: "button" as Player["shape"],
    controller: "human" as "human" | "computer",
  })));
  let polygon_players = $state(Array.from({ length: 6 }, (_, index) => ({
    name: `Player ${index + 1}`,
    color: PLAYER_COLORS[index] as string,
    shape: "button" as Player["shape"],
    controller: "human" as "human" | "computer",
  })));
  let player_count = $state(2);
  let pass_turn_if_no_moves = $state(true);
  const active_seats = $derived(player_count <= 2 ? [0, 2] :
    Array.from({ length: player_count }, (_, index) => index));
  const solo = $derived(player_count === 1);
  const active_players = $derived(active_seats.map((seat) =>
    solo && seat === 2 ? { name: "Computer", color: PLAYER_COLORS[2] as string, shape: "button" as const, controller: "computer" as const } :
    player_count > 4 ? polygon_players[seat] : players[seat]));
  function controller_for(seat: number, player: Pick<Player, "controller">) {
    return solo ? (seat === 2 ? "computer" : "human") : player.controller;
  }
  function set_controller(seat: number, controller: "human" | "computer") {
    if (player_count > 4) polygon_players[seat].controller = controller;
    else players[seat].controller = controller;
  }

  const colors = ["Terracotta", "Mint", "Sky", "Lilac", "Coral", "Ochre", "Fern", "Rose"];
  const valid = $derived(
    active_players.some((player, index) => controller_for(active_seats[index], player) === "human") &&
    active_players.every((player) => player.name.trim().length > 0 && player.name.trim().length <= 20) &&
    new Set(active_players.map((player) => player.name.trim().toLocaleLowerCase())).size === active_players.length &&
    new Set(active_players.map((player) => player.color)).size === active_players.length,
  );

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (valid) onstart(active_seats.map((seat, index) => ({
      name: active_players[index].name.trim(),
      color: active_players[index].color,
      shape: active_players[index].shape,
      controller: controller_for(seat, active_players[index]),
    })), pass_turn_if_no_moves);
  }
</script>

<main class="min-h-screen bg-secondary px-4 py-7 text-text sm:px-8 sm:py-10">
  <div class="mx-auto max-w-4xl">
    <button type="button" class="min-h-11 text-sm font-medium text-text/70 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary" onclick={onback}>
      ← Back
    </button>
    <div class="mt-8 border-b border-text/15 pb-6 sm:mt-12">
      <p class="theme-label text-xs font-bold uppercase tracking-[.3em] text-primary">Before the first toss</p>
      <h1 class="mt-3 font-serif text-4xl tracking-tight sm:text-6xl">Gather your players.</h1>
      <p class="mt-4 max-w-xl text-sm leading-relaxed text-text/70 sm:text-base">
          {wifi ? "You’re the first player. Name each seat, then pair the other phones over Wi-Fi." : "Play against the computer or fill two to six seats with people and computers. Name your seats and pick your colors."}
      </p>
    </div>

    <form onsubmit={submit} class="mt-6 space-y-4 sm:mt-8">
      <fieldset>
          <legend class="mb-2 text-sm font-medium">Players</legend>
        <div class="flex gap-2">
            {#each wifi ? [2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6] as count}
            <label class="cursor-pointer rounded-full border px-5 py-2 text-sm font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary {player_count === count ? 'border-primary bg-primary text-white' : 'border-text/25 bg-background hover:border-primary'}">
              <input type="radio" name="player-count" value={count} bind:group={player_count} class="sr-only" />
              {count}
            </label>
          {/each}
        </div>
        <p class="mt-2 text-sm text-text/65">
            {solo ? "You play from Top; the computer plays from Bottom." : player_count === 2 ? "Two players sit opposite: top and bottom." : player_count > 4 ? `A ${player_count === 5 ? "pentagon" : "hexagon"} board, one side per seat.` : "Players take turns in the seat order shown below."}
        </p>
      </fieldset>
      <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-text/15 bg-background/85 px-4 py-3">
        <input type="checkbox" bind:checked={pass_turn_if_no_moves}
          aria-describedby="pass-turn-description"
          class="mt-0.5 size-5 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" />
        <span>
          <span class="block text-sm font-semibold">Pass the roll when there are no valid moves</span>
          <span id="pass-turn-description" class="mt-1 block text-sm text-text/65">
            If none of your pending rolls can move a piece, your turn ends. With this on, the next player can use your current roll in addition to their own toss. With it off, they only get their own toss.
          </span>
        </span>
      </label>
      <div class="grid gap-4 sm:grid-cols-2">
        {#each active_seats as seat, index (seat)}
          {@const player = active_players[index]}
          {@const computer = solo && seat === 2}
          <section class="overflow-hidden rounded-xl border border-text/15 bg-background/85 shadow-[0_2px_8px_#38271912]">
            <div class="p-5 sm:p-6">
              <div class="flex items-center justify-between gap-3">
                <p class="text-[10px] font-semibold uppercase tracking-[.16em] text-text/50">Seat {String(index + 1).padStart(2, "0")}</p>
                  {#if !solo && !wifi}
                  <div class="inline-flex shrink-0 rounded-lg border border-text/15 bg-secondary/35 p-0.5" role="group" aria-label="Seat {index + 1} played by">
                    {#each ["human", "computer"] as controller}
                      <button
                        type="button"
                        aria-label={controller === "human" ? "Human" : "Computer"}
                        aria-pressed={player.controller === controller}
                        title={controller === "human" ? "Human" : "Computer"}
                        class="flex h-11 w-11 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary {player.controller === controller ? 'bg-primary text-white shadow-sm' : 'text-text/60 hover:bg-background hover:text-text'}"
                        onclick={() => set_controller(seat, controller as "human" | "computer")}
                      >
                        {#if controller === "human"}
                          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-6 w-6">
                            <circle cx="12" cy="7" r="3.5" />
                            <path d="M4.5 20v-1.5a7.5 7.5 0 0 1 15 0V20H4.5Z" />
                          </svg>
                        {:else}
                          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-6 w-6">
                            <rect x="3" y="3.5" width="18" height="14" rx="2" />
                            <path d="M9 21h6m-3-3.5V21" />
                            <circle cx="9" cy="10" r=".7" fill="currentColor" stroke="none" />
                            <circle cx="15" cy="10" r=".7" fill="currentColor" stroke="none" />
                          </svg>
                        {/if}
                      </button>
                    {/each}
                  </div>
                {:else}
                  <span class="rounded-full border border-text/15 px-3 py-1 text-xs font-medium text-text/65">{wifi ? index === 0 ? "You" : "Guest" : computer ? "Computer" : "Human"}</span>
                {/if}
              </div>
              <div class="mt-5">
                {#if computer}
                  <p class="text-xs font-medium text-text/65">Player name</p>
                  <p class="mt-2 flex min-h-11 items-center rounded-md border border-text/15 bg-secondary/30 px-3 text-base">Computer</p>
                {:else}
                  <label for="player-{seat}" class="block text-xs font-medium text-text/65">Player name</label>
                  <input
                    id="player-{seat}"
                    type="text"
                    maxlength="20"
                    autocomplete="off"
                    required
                    bind:value={player.name}
                    class="mt-2 min-h-11 w-full rounded-md border border-text/20 bg-background px-3 text-base text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  <div class="mt-8">
                    <p class="text-[11px] font-semibold uppercase tracking-[.12em] text-text/65">Piece configuration</p>
                    <div class="mt-1 flex flex-wrap gap-0.5" role="group" aria-label="Piece color">
                      {#each COLOR_CHOICES as color, color_index (color)}
                        {@const taken = active_players.some((other_player, other_index) => other_index !== index && other_player.color === color)}
                        <button
                          type="button"
                          class="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-25"
                          aria-label="{colors[color_index]}{taken ? ' — taken' : ''}"
                          aria-pressed={player.color === color}
                          disabled={taken}
                          onclick={() => player.color = color}
                        ><span class="h-7 w-7 rounded-full border border-text/20 shadow-[inset_0_1px_2px_#ffffff99,0_1px_2px_#38271933] transition-transform hover:scale-110 {player.color === color ? 'ring-2 ring-text ring-offset-2 ring-offset-background' : ''}" style:background-color={color}></span></button>
                      {/each}
                    </div>
                    <div class="mt-2 flex flex-wrap gap-1 border-t border-text/10 pt-3 lg:grid lg:grid-cols-3 lg:gap-2" role="group" aria-label="Piece shape">
                      {#each PIECE_SHAPES as shape}
                        <button
                          type="button"
                          class="flex min-h-11 items-center justify-center gap-1 rounded-lg border px-2 text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary {player.shape === shape ? 'border-primary bg-primary/10' : 'border-text/15 hover:bg-secondary/40'}"
                          aria-pressed={player.shape === shape}
                          onclick={() => player.shape = shape}
                        >
                          <span class="block h-5 w-5 shrink-0"><PieceFace color={player.color} {shape} /></span>
                          {shape === "shell" ? "Half-shell" : shape === "stone" ? "Stone" : "Button"}
                        </button>
                      {/each}
                    </div>
                  </div>
                {/if}
              </div>
            </div>
          </section>
        {/each}
      </div>

      <div class="flex flex-col items-start justify-between gap-4 pt-3 sm:flex-row sm:items-center">
        <p class="max-w-md text-sm text-text/65">
          {#if wifi}
            {replacing ? "Pairing will replace the saved game on this phone." : "Progress is saved on the host phone."} Keep this page open while playing.
          {:else if replacing}
            Starting a new game will replace the saved game on this device.
          {:else}
            Progress is saved on this device as you play.
          {/if}
          {#if !valid}
             <span class="theme-label block text-primary">Keep at least one human and use a different name and color for each seat.</span>
          {/if}
        </p>
        <button
          type="submit"
          disabled={!valid}
          class="min-h-12 rounded-full bg-primary px-7 font-semibold text-white transition hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {wifi ? "Pair phones" : replacing ? "Replace save & start" : "Start game"} <span aria-hidden="true">↗</span>
        </button>
      </div>
    </form>
  </div>
</main>
