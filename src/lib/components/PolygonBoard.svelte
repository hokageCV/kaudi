<script lang="ts">
  import Cell from "./Cell.svelte";
  import Piece from "./Piece.svelte";
  import { board_for_player_count } from "../game/board";
  import { path_for_seat } from "../game/path";
  import { pair_for_piece } from "../game/rules";
  import { room } from "../multiplayer/room.svelte";
  const game_store = $derived(room.game);

  interface Props {
    can_act: (piece_id: string) => boolean;
    onpiececlick: (piece_id: string) => void;
    pairing: boolean;
    selected_start_piece: string | null;
  }
  let { can_act, onpiececlick, pairing, selected_start_piece }: Props = $props();

  const board = $derived(board_for_player_count(game_store.state.players.length));
  const cells = $derived([
    ...board.outer.map((coord, index) => ({
      coord, kind: index % 4 === 0 ? "safe" as const : "empty" as const, inner: false,
      seat: index % 4 === 0 ? index / 4 : null,
    })),
    ...board.inner.map((coord) => ({ coord, kind: "empty" as const, seat: null, inner: true })),
    { coord: board.center, kind: "center" as const, seat: null, inner: false },
  ]);
  const positions = $derived.by(() => {
    const occupied = new Map<string, string[]>();
    for (const player of game_store.state.players) {
      for (const piece of player.pieces) {
        const coord = path_for_seat(board, piece.seat_index ?? player.index)[piece.progress];
        const key = `${coord.row},${coord.col}`;
        occupied.set(key, [...(occupied.get(key) ?? []), piece.id]);
      }
    }
    return game_store.state.players.flatMap((player) => player.pieces.map((piece) => {
      const coord = path_for_seat(board, piece.seat_index ?? player.index)[piece.progress];
      const group = occupied.get(`${coord.row},${coord.col}`) ?? [];
      return {
        piece, coord, color: player.color, shape: player.shape, stack_size: group.length,
        offset: group.indexOf(piece.id),
      };
    }));
  });
  const active_player = $derived(game_store.state.players[game_store.state.current_player]);
  const active_seat = $derived(active_player.pieces[0].seat_index ?? active_player.index);
  const active_route = $derived(path_for_seat(board, active_seat));

  function x(col: number): number { return 50 + col * 44; }
  function y(row: number): number { return 50 + row * 44; }
  function points(coords: { row: number; col: number }[]): string {
    return coords.map((coord) => `${x(coord.col)},${y(coord.row)}`).join(" ");
  }
</script>

<div class="relative aspect-square w-full rounded-2xl border border-text/10 bg-secondary/20 shadow-inner" aria-label="{board.sides}-sided Kaudi board">
  <svg class="absolute inset-0 h-full w-full" viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <marker id="next-space-arrow" markerWidth="4" markerHeight="4" refX="3" refY="2" orient="auto">
        <path d="M0 0 L4 2 L0 4 Z" fill={active_player.color} />
      </marker>
    </defs>
    <polygon points={points(board.outer)} fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width=".35" />
    <polygon points={points(board.inner)} fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width=".35" />
    {#each board.houses as _, seat}
      {@const route = path_for_seat(board, seat)}
      <line x1={x(route[board.outer.length - 1].col)} y1={y(route[board.outer.length - 1].row)}
        x2={x(route[board.outer.length].col)} y2={y(route[board.outer.length].row)}
        stroke={seat === active_seat ? active_player.color : "currentColor"}
        stroke-opacity={seat === active_seat ? ".95" : ".35"}
        stroke-width={seat === active_seat ? ".8" : ".4"} stroke-dasharray="1 1" />
    {/each}
    <line x1={x(active_route[0].col)} y1={y(active_route[0].row)}
      x2={x(active_route[1].col)} y2={y(active_route[1].row)}
      stroke={active_player.color} stroke-width=".8" marker-end="url(#next-space-arrow)" />
    <line x1={x(active_route[board.outer.length + board.inner.length - 1].col)}
      y1={y(active_route[board.outer.length + board.inner.length - 1].row)}
      x2="50" y2="50" stroke={active_player.color} stroke-width=".8" stroke-dasharray="1 1" />
  </svg>

  {#each cells as cell, index (index)}
    {@const player = cell.seat === null ? null : game_store.state.players.find((p) =>
      p.pieces[0].seat_index === cell.seat)}
    <div
      class="absolute w-[10.5%] -translate-x-1/2 -translate-y-1/2"
      style:left="{x(cell.coord.col)}%" style:top="{y(cell.coord.row)}%"
    >
      <Cell kind={cell.kind} color={player?.color} active={player?.index === game_store.state.current_player} inner={cell.inner} />
    </div>
  {/each}
  {#each positions as p (p.piece.id)}
    {@const columns = Math.ceil(Math.sqrt(p.stack_size))}
    {@const rows = Math.ceil(p.stack_size / columns)}
    <div class="pointer-events-none absolute w-[10.5%] -translate-x-1/2 -translate-y-1/2"
      style:left="{x(p.coord.col)}%" style:top="{y(p.coord.row)}%" style:height="10.5%">
      <div class="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
        style:left="{(p.offset % columns + 0.5) * 100 / columns}%"
        style:top="{(Math.floor(p.offset / columns) + 0.5) * 100 / rows}%"
        style:width="{Math.min(50, 100 / columns)}%"
        style:height="{Math.min(50, 100 / rows)}%">
        <Piece
          color={p.color}
          shape={p.shape}
          paired={!!pair_for_piece(game_store.state, p.piece.id)}
          highlighted={can_act(p.piece.id)}
          selected={selected_start_piece === p.piece.id}
          label="{pairing && can_act(p.piece.id) ? selected_start_piece === p.piece.id ? 'Cancel pair selection' : 'Select for pair' : pair_for_piece(game_store.state, p.piece.id) ? 'Move pair' : 'Move'} — {game_store.state.players[p.piece.player_index].name} piece {Number(p.piece.id.split('-')[1]) + 1}"
          onclick={() => onpiececlick(p.piece.id)}
        />
      </div>
    </div>
  {/each}
</div>
<p class="mt-2 text-center text-xs text-text/70">Colored guide: next step · inner entry · home</p>
