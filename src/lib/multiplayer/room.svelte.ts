import { game_store, make_game_store } from "../stores/game.svelte";
import { is_saved_state } from "../game/storage";
import { roll_shells } from "../game/shells";
import type { Action } from "../game/rules";
import { allowed, type Command } from "./commands";
import { Peer } from "./peer";

const failure = "Connection lost or timed out. Check that both phones are on the same Wi-Fi and pair again.";

class Room {
  role = $state<"host" | "guest" | null>(null);
  seat = $state(-1);
  started = $state(false);
  connected = $state<boolean[]>([]);
  ready = $derived(this.connected.length >= 2 && this.connected.every(Boolean));
  playing = $derived(this.ready && this.started);
  private guest_game = make_game_store(false);
  game = $derived(this.role === "guest" ? this.guest_game : game_store);
  private peers = new Map<number, Peer>();
  private revision = 0;
  private waiting = $state(false);
  toss = $state.raw<ReturnType<typeof roll_shells> | null>(null);
  can_act = $derived(!this.role || (this.playing && !this.waiting &&
    !this.toss && this.game.state.current_player === this.seat));

  pairing = $state<number | null>(null);
  code = $state("");
  error = $state("");
  busy = $state(false);

  host() {
    this.role = "host";
    this.seat = 0;
    this.connected = game_store.state.players.map((_, index) => index === 0);
  }

  join() {
    this.role = "guest";
    this.pairing = 0;
  }

  leave() {
    for (const peer of this.peers.values()) peer.close();
    this.peers.clear();
    this.role = null;
    this.seat = -1;
    this.connected = [];
    this.started = false;
    this.revision = 0;
    this.waiting = false;
    this.toss = null;
    this.clear_pairing();
  }

  private clear_pairing() {
    this.pairing = null;
    this.code = "";
    this.error = "";
    this.busy = false;
  }

  cancel() {
    if (this.pairing !== null) {
      this.peers.get(this.pairing)?.close();
      this.peers.delete(this.pairing);
    }
    this.clear_pairing();
    if (this.role === "guest") this.join();
  }

  async pair(seat: number, input?: string) {
    this.busy = true;
    this.error = "";
    this.pairing = seat;
    const host = this.role === "host";
    let peer = this.peers.get(seat);
    if (host && !input && peer) {
      peer.close();
      this.peers.delete(seat);
      peer = undefined;
    }
    try {
      if (!peer) {
        peer = new Peer(
          connected => {
            if (host) {
              this.connected[seat] = connected;
              if (connected && this.pairing === seat) this.clear_pairing();
              this.broadcast();
            } else if (!connected) {
              this.connected[0] = false;
            } else {
              peer?.send({ sync: true });
            }
          },
          data => host ? this.apply(seat, data) : this.receive(data),
          () => {
            this.peers.delete(seat);
            this.connected[seat] = false;
            if (this.pairing === seat) this.clear_pairing();
            if (host) this.broadcast();
            else this.join();
            this.error = failure;
          },
        );
        this.peers.set(seat, peer);
      }
      if (input) await peer.accept(input, host ? "answer" : "offer");
      if (host && input) return; // Wait for the channel to open.
      const code = await peer.local_code();
      if (this.peers.get(seat) !== peer) return;
      this.code = code;
      this.busy = false;
    } catch {
      if (this.peers.get(seat) !== peer) return;
      this.cancel();
      this.error = input ? "Could not read that code. Pair again using a fresh invitation."
        : "Could not create a connection. Check Wi-Fi and use a current browser.";
    }
  }

  start() {
    if (this.role !== "host" || !this.ready) return;
    this.started = true;
    this.broadcast();
  }

  private broadcast() {
    for (const [seat, peer] of this.peers) {
      if (this.connected[seat]) peer.send({
        seat, revision: this.revision, connected: this.connected, started: this.started,
        state: this.game.state, message: this.game.last_message, toss: this.toss,
      });
    }
  }

  private receive(data: unknown) {
    if (!data || typeof data !== "object") return;
    const snapshot = data as Record<string, unknown>;
    const { seat, revision, connected, started, state, message } = snapshot;
    if (!is_saved_state(state) || !state.wifi || !state.pairs || !state.banked_rolls ||
        !Array.isArray(connected) || connected.length !== state.players.length ||
        !connected.every(value => typeof value === "boolean") ||
        typeof seat !== "number" || !Number.isInteger(seat) || seat < 1 || !connected[seat] ||
        typeof revision !== "number" || typeof started !== "boolean" ||
        typeof message !== "string") return;
    const toss = snapshot.toss;
    if (toss !== null && (!toss || typeof toss !== "object" || !("full_faces" in toss) ||
        !Array.isArray(toss.full_faces) || toss.full_faces.length !== 4 ||
        !toss.full_faces.every(face => typeof face === "boolean"))) return;
    this.clear_pairing();
    this.seat = seat;
    this.revision = revision;
    this.connected = connected;
    this.started = started;
    this.waiting = false;
    this.toss = toss as typeof this.toss;
    this.guest_game.receive(state, message);
  }

  choose(action: Action) {
    if (!this.role) game_store.choose(action);
    else this.request({ kind: "move", index: this.game.valid_actions.indexOf(action) });
  }

  request(command: Command) {
    if (!this.can_act) return;
    const request = { revision: this.revision, command };
    if (this.role === "host") this.apply(0, request);
    else {
      this.waiting = true;
      this.peers.get(0)?.send(request);
    }
  }

  private apply(seat: number, request: unknown) {
    const game = game_store;
    if (!this.playing || this.toss ||
        !allowed(request, seat, this.revision, game.state, game.valid_actions.length)) {
      this.broadcast();
      return;
    }
    const command = request.command;
    this.revision++;
    if (command.kind === "roll") {
      const toss = roll_shells();
      this.toss = toss;
      setTimeout(() => {
        if (this.toss !== toss) return;
        game.roll(toss);
        this.toss = null;
        this.broadcast();
      }, 1100);
    } else if (command.kind === "select") game.use_roll(command.index);
    else game.choose(game.valid_actions[command.index]);
    this.broadcast();
  }

  continue() {
    if (this.role === "guest") return;
    this.game.keep_playing();
    if (this.role === "host") {
      this.revision++;
      this.broadcast();
    }
  }
}

export const room = new Room();
