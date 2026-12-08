type SoundName = "roll" | "move" | "capture" | "home" | "win" | "forfeit";

const STORAGE_KEY = "kaudi-sound-enabled";

let enabled = read_enabled();
let context: AudioContext | undefined;

function read_enabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
}

export function sounds_enabled(): boolean {
  return enabled;
}

export function set_sounds_enabled(value: boolean): void {
  enabled = value;
  try {
    localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // Sound still works for this session when storage is unavailable.
  }
}

function tone(
  audio: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  wave: OscillatorType = "sine",
  volume = 0.12,
  end_frequency = frequency,
): void {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, end_frequency), start + duration);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function shell_rattle(audio: AudioContext, start: number): void {
  const length = Math.floor(audio.sampleRate * 0.16);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let index = 0; index < length; index++) {
    channel[index] = (Math.random() * 2 - 1) * (1 - index / length);
  }
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = 1500;
  filter.Q.value = 0.7;
  gain.gain.setValueAtTime(0.12, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  source.start(start);
}

export function play_sound(name: SoundName): void {
  if (!enabled || typeof window === "undefined") return;
  const AudioContextType = window.AudioContext;
  if (!AudioContextType) return;

  try {
    context ??= new AudioContextType();
    const audio = context;
    if (audio.state === "suspended") void audio.resume();
    const now = audio.currentTime;

    switch (name) {
      case "roll":
        shell_rattle(audio, now);
        tone(audio, 620, now + 0.03, 0.09, "triangle", 0.035, 360);
        break;
      case "move":
        tone(audio, 390, now, 0.11, "triangle", 0.075, 520);
        break;
      case "capture":
        tone(audio, 190, now, 0.15, "triangle", 0.12, 95);
        tone(audio, 570, now + 0.035, 0.07, "square", 0.035, 250);
        break;
      case "home":
        tone(audio, 520, now, 0.18, "sine", 0.1, 660);
        tone(audio, 780, now + 0.1, 0.25, "sine", 0.075, 1040);
        break;
      case "win":
        [523, 659, 784, 1047].forEach((frequency, index) =>
          tone(audio, frequency, now + index * 0.11, 0.35, "sine", 0.09, frequency * 1.01));
        break;
      case "forfeit":
        tone(audio, 360, now, 0.25, "triangle", 0.08, 180);
        break;
    }
  } catch {
    // Audio is decorative; a blocked or unavailable device must not affect play.
  }
}
