<script lang="ts">
  import Cell from "./Cell.svelte";
  import Piece from "./Piece.svelte";
  import PolygonBoard from "./PolygonBoard.svelte";
  import { BOARD_GRID } from "../game/board";
  import { board_for_player_count } from "../game/board";
  import { path_for_player } from "../game/path";
  import { is_game_over, pair_for_piece } from "../game/rules";
  import { can_roll } from "../game/game";
  import { room } from "../multiplayer/room.svelte";
  const game_store = $derived(room.game);
  import type { PieceShape } from "../game/types";

  interface PlacedPiece {
    piece_id: string;
    player_index: number;
    color: string;
    shape: PieceShape;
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
          shape: player.shape,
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
  const active_player = $derived(game_store.state.players[game_store.state.current_player]);
  const roll_available = $derived(can_roll(game_store.state));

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
    if (computer_turn || !room.can_act) return false;
    const pair = pair_for_piece(game_store.state, piece_id);
    if (pairing) {
      if (piece_id === selected_start_piece) return true;
      return starting_pair_actions.some(({ piece_id: first, partner_id: second }) => {
        if (piece_id !== first && piece_id !== second) return false;
        return selected_start_piece === null || selected_start_piece === first || selected_start_piece === second;
      });
    }
    return game_store.valid_actions.some((action) =>
        action.kind !== "start_pair" && action.piece_id === (pair?.[0] ?? piece_id));
  }

  function handle_click(piece_id: string) {
    if (computer_turn || !room.can_act) return;
    if (pairing) {
      if (selected_start_piece === piece_id) {
        selected_start_piece = null;
      } else if (selected_start_piece) {
        const action = starting_pair_actions.find((action) =>
          (action.piece_id === selected_start_piece && action.partner_id === piece_id) ||
          (action.piece_id === piece_id && action.partner_id === selected_start_piece));
        if (action) room.choose(action);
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
    if (action) room.choose(action);
  }
</script>

<div class="w-full mx-auto max-w-xl">
  <div class="mb-3 flex items-center gap-3 rounded-xl border border-text/15 bg-secondary/25 px-3 py-2.5">
    <span class="h-4 w-4 shrink-0 rounded-full border border-text/20" style:background-color={active_player.color} aria-hidden="true"></span>
    <div class="min-w-0">
      <p class="truncate text-sm font-semibold" aria-live="polite">{active_player.name}'s turn{computer_turn ? " · Computer" : ""}</p>
      <p class="text-sm text-text/75">
        {#if computer_turn}
          Playing…
        {:else if !room.can_act}
          {room.toss ? "Tossing shells…" : "Waiting for the next move…"}
        {:else if game_store.state.shell_value !== null && game_store.valid_actions.length > 0}
          Choose a highlighted piece{game_store.state.extra_turn_queue > 0 ? ", or roll again" : ""}
        {:else if roll_available}
          Roll the shells
        {:else}
          Choose a pending roll or wait for the next turn
        {/if}
      </p>
    </div>
  </div>
  {#if board.sides === 4}
  <div class="relative mx-auto w-full max-w-md aspect-square">
    <div class="absolute inset-0 grid grid-cols-5 grid-rows-5">
      {#each BOARD_GRID as row_cells, row (row)}
        {#each row_cells as kind, col (col)}
          {@const house = houses.find(({ coord }) => coord.row === row && coord.col === col)}
          <Cell
            {kind}
            color={house?.color}
            active={!is_game_over(game_store.state) && house?.player_index === game_store.state.current_player}
            inner={row > 0 && row < 4 && col > 0 && col < 4}
          />
        {/each}
      {/each}
    </div>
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
            style:width="{Math.min(42, 100 / columns)}%"
            style:height="{Math.min(42, 100 / rows)}%"
          >
            <Piece
              color={p.color}
              shape={p.shape}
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
   {#if starting_pair_actions.length > 0 && !computer_turn && room.can_act}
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
        {selected_start_piece ? "Select a second piece on the same house." : "Select two of your pieces on the same house."}
      </p>
    {/if}
  {/if}
</div>
