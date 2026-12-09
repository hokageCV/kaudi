<script lang="ts">
  import Cell from "./Cell.svelte";
  import Piece from "./Piece.svelte";
  import PolygonBoard from "./PolygonBoard.svelte";
  import { BOARD_GRID } from "../game/board";
  import { board_for_player_count } from "../game/board";
  import { path_for_player } from "../game/path";
  import { pair_for_piece } from "../game/rules";
  import { game_store } from "../stores/game.svelte";

  interface PlacedPiece {
    piece_id: string;
    player_index: number;
    color: string;
    row: number;
    col: number;
    offset_index: number;
    stack_size: number;
  }

  const board = $derived(board_for_player_count(game_store.state.players.length));
  const placed_pieces = $derived.by(() => {
    const by_cell = new Map<string, string[]>();

    for (const player of game_store.state.players) {
      for (const piece of player.pieces) {
        const coord = path_for_player(piece.seat_index ?? piece.player_index, board.sides)[piece.progress];
        const key = `${coord.row}-${coord.col}`;
        const list = by_cell.get(key) ?? [];
        list.push(piece.id);
        by_cell.set(key, list);
      }
    }

    const result: PlacedPiece[] = [];
    for (const player of game_store.state.players) {
      for (const piece of player.pieces) {
        const coord = path_for_player(piece.seat_index ?? piece.player_index, board.sides)[piece.progress];
        const key = `${coord.row}-${coord.col}`;
        const cell_pieces = by_cell.get(key) ?? [piece.id];
        result.push({
          piece_id: piece.id,
          player_index: piece.player_index,
          color: player.color,
          row: coord.row,
          col: coord.col,
          offset_index: cell_pieces.indexOf(piece.id),
          stack_size: cell_pieces.length,
        });
      }
    }
    return result;
  });

  const houses = $derived(game_store.state.players.map((player) => ({
    player_index: player.index,
    color: player.color,
    coord: path_for_player(player.pieces[0].seat_index ?? player.index, board.sides)[0],
  })));
  const computer_turn = $derived(game_store.state.players[game_store.state.current_player].controller === "computer");

  let selected_start_piece = $state<string | null>(null);
  let pairing = $state(false);

  $effect(() => {
    game_store.state.current_player;
    game_store.state.shell_value;
    selected_start_piece = null;
    pairing = false;
  });

  const starting_pair_actions = $derived(
    game_store.valid_actions.filter((action) => action.kind === "start_pair"),
  );

  function can_act(piece_id: string): boolean {
    if (computer_turn) return false;
    const pair = pair_for_piece(game_store.state, piece_id);
    if (pairing) return starting_pair_actions.some((action) =>
      action.piece_id === piece_id || action.partner_id === piece_id);
    return game_store.valid_actions.some((action) =>
        action.kind !== "start_pair" && action.piece_id === (pair?.[0] ?? piece_id));
  }

  function handle_click(piece_id: string) {
    if (computer_turn) return;
    if (pairing) {
      if (selected_start_piece === piece_id) {
        selected_start_piece = null;
      } else if (selected_start_piece) {
        const action = starting_pair_actions.find((action) =>
          (action.piece_id === selected_start_piece && action.partner_id === piece_id) ||
          (action.piece_id === piece_id && action.partner_id === selected_start_piece));
        if (action) game_store.choose(action);
        selected_start_piece = null;
        pairing = false;
      } else {
        selected_start_piece = piece_id;
      }
      return;
    }
    const pair = pair_for_piece(game_store.state, piece_id);
    const action = game_store.valid_actions.find((a) =>
      a.kind !== "start_pair" && a.piece_id === (pair?.[0] ?? piece_id));
    if (action) game_store.choose(action);
  }
</script>

<div class="w-full mx-auto bg-background rounded-lg {board.sides === 4 ? 'max-w-md p-2' : 'max-w-xl p-1'}">
  <div class="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Players">
    {#each game_store.state.players as player (player.index)}
      {@const active = game_store.state.winner === null && player.index === game_store.state.current_player}
      <div
        class="flex min-w-0 items-center gap-2 rounded-lg border px-2 py-2 text-sm {active ? 'border-primary bg-primary/10 font-semibold shadow-sm' : 'border-text/15 text-text/70'}"
        aria-current={active ? "true" : undefined}
      >
        <span class="h-3 w-3 shrink-0 rounded-full border border-text/20" style:background-color={player.color} aria-hidden="true"></span>
         <span class="min-w-0 truncate" title={player.name}>{player.name}{player.controller === "computer" ? " · Computer" : ""}</span>
      </div>
    {/each}
  </div>
  {#if board.sides === 4}
  <div class="relative w-full aspect-square">
    <div class="absolute inset-0 grid grid-cols-5 grid-rows-5">
      {#each BOARD_GRID as row_cells, row (row)}
        {#each row_cells as kind, col (col)}
          {@const house = houses.find(({ coord }) => coord.row === row && coord.col === col)}
          <Cell
            {kind}
            color={house?.color}
            active={game_store.state.winner === null && house?.player_index === game_store.state.current_player}
          />
        {/each}
      {/each}
    </div>
    <span class="sr-only" aria-live="polite">
      {game_store.state.players[game_store.state.current_player].name}'s turn
    </span>

    <div class="absolute inset-0">
      {#each placed_pieces as p (p.piece_id)}
        {@const columns = Math.ceil(Math.sqrt(p.stack_size))}
        {@const rows = Math.ceil(p.stack_size / columns)}
        {@const paired = !!pair_for_piece(game_store.state, p.piece_id)}
        <div
          class="absolute pointer-events-none transition-[left,top] duration-300 ease-in-out"
          style:left="{p.col * 20}%"
          style:top="{p.row * 20}%"
          style:width="20%"
          style:height="20%"
        >
          <div
            class="absolute pointer-events-auto -translate-x-1/2 -translate-y-1/2"
            style:left="{(p.offset_index % columns + 0.5) * (100 / columns)}%"
            style:top="{(Math.floor(p.offset_index / columns) + 0.5) * (100 / rows)}%"
            style:width="42%"
            style:height="42%"
          >
            <Piece
              color={p.color}
              paired={paired}
              highlighted={can_act(p.piece_id)}
              selected={selected_start_piece === p.piece_id}
              label="{pairing && can_act(p.piece_id) ? selected_start_piece === p.piece_id ? 'Cancel pair selection' : 'Select for pair' : paired ? 'Move pair' : 'Move'} — {game_store.state.players[p.player_index].name} piece {Number(p.piece_id.split('-')[1]) + 1}"
              onclick={() => handle_click(p.piece_id)}
            />
          </div>
        </div>
      {/each}
    </div>
  </div>
  {:else}
    <PolygonBoard {can_act} onpiececlick={handle_click} {pairing} {selected_start_piece} />
  {/if}
   {#if starting_pair_actions.length > 0 && !computer_turn}
    <button
      type="button"
      class="mt-2 block mx-auto rounded-md px-3 py-2 text-sm bg-secondary/30 hover:bg-secondary/50"
      aria-pressed={pairing}
      onclick={() => {
        pairing = !pairing;
        selected_start_piece = null;
      }}
    >
      {pairing ? "Cancel pair move" : "Move two as a pair"}
    </button>
    {#if pairing}
      <p class="mt-1 text-center text-sm text-text/75">
        {selected_start_piece ? "Select the second piece on your house." : "Select two pieces on your house."}
      </p>
    {/if}
  {/if}
</div>
