// One offer/answer exchange per seat. Collect all candidates before displaying
// a code: there is no signaling channel for subsequent ICE updates.
const version = "kaudi1";

async function encode(sdp: string) {
  const stream = new Blob([sdp]).stream().pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return btoa(String.fromCharCode(...bytes));
}

async function decode(data: string) {
  const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).text();
}

export class Peer {
  private pc = new RTCPeerConnection({ iceServers: [] });
  private channel = this.pc.createDataChannel(version, { negotiated: true, id: 0 });
  private id = crypto.getRandomValues(new Uint32Array(2)).join("-");
  private timer?: ReturnType<typeof setTimeout>;
  private closed = false;

  constructor(
    on_status: (connected: boolean) => void,
    on_message: (data: unknown) => void,
    private on_failure: () => void,
  ) {
    this.timer = setTimeout(this.fail, 180_000);
    this.channel.onopen = () => {
      if (this.closed) return;
      clearTimeout(this.timer);
      on_status(true);
    };
    this.channel.onmessage = ({ data }) => {
      if (this.closed || typeof data !== "string" || data.length > 65536) return;
      try {
        on_message(JSON.parse(data));
      } catch {
        this.fail();
      }
    };
    this.channel.onclose = this.fail;
    this.channel.onerror = this.fail;
    this.pc.onconnectionstatechange = () => {
      if (this.closed) return;
      if (this.pc.connectionState === "failed") return this.fail();
      if (this.channel.readyState !== "open") return;
      if (this.pc.connectionState === "disconnected") {
        on_status(false);
        clearTimeout(this.timer);
        this.timer = setTimeout(this.fail, 10_000);
      } else if (this.pc.connectionState === "connected") {
        clearTimeout(this.timer);
        on_status(true);
      }
    };
  }

  private fail = () => {
    if (this.closed) return;
    this.close();
    this.on_failure();
  };

  async local_code() {
    await this.pc.setLocalDescription();
    if (this.pc.iceGatheringState !== "complete") {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("ICE timeout")), 10000);
        this.pc.onicegatheringstatechange = () => {
          if (this.pc.iceGatheringState === "complete") {
            clearTimeout(timeout);
            resolve();
          }
        };
      });
    }
    const description = this.pc.localDescription;
    if (!description?.sdp.includes("a=candidate:")) throw new Error("No Wi-Fi candidates");
    return `${version}:${this.id}:${description.type}:${await encode(description.sdp)}`;
  }

  async accept(code: string, type: "offer" | "answer") {
    const [protocol, id, kind, data] = code.trim().split(":");
    if (code.length > 16000 || protocol !== version || kind !== type || !id ||
        (type === "answer" && id !== this.id)) throw new Error("Wrong pairing code");
    this.id = id;
    await this.pc.setRemoteDescription({ type, sdp: await decode(data) });
    if (type === "answer" && !this.closed && this.channel.readyState !== "open") {
      clearTimeout(this.timer);
      this.timer = setTimeout(this.fail, 20_000);
    }
  }

  send(message: unknown) {
    if (this.channel.readyState === "open") this.channel.send(JSON.stringify(message));
  }

  close() {
    this.closed = true;
    clearTimeout(this.timer);
    this.channel.close();
    this.pc.close();
  }
}
