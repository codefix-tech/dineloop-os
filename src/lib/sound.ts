export type OrderSoundPreset = "sound1" | "sound2" | "sound3" | "custom";

export interface OrderSoundSettings {
  enabled: boolean;
  preset: OrderSoundPreset;
  volume: number; // 0 to 100
  customAudioDataUrl: string | null;
  customAudioName: string | null;
}

export const ORDER_SOUND_SETTINGS_KEY = "dineloop_sound_settings_v1";

export const DEFAULT_ORDER_SOUND_SETTINGS: OrderSoundSettings = {
  enabled: true,
  preset: "sound1",
  volume: 100,
  customAudioDataUrl: null,
  customAudioName: null,
};

export function loadOrderSoundSettings(): OrderSoundSettings {
  if (typeof window === "undefined") return { ...DEFAULT_ORDER_SOUND_SETTINGS };
  try {
    const raw = localStorage.getItem(ORDER_SOUND_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OrderSoundSettings>;
      return { ...DEFAULT_ORDER_SOUND_SETTINGS, ...parsed };
    }
    const legacy = localStorage.getItem("dineloop_order_sound");
    if (legacy === "0") {
      return { ...DEFAULT_ORDER_SOUND_SETTINGS, enabled: false };
    }
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_ORDER_SOUND_SETTINGS };
}

export function saveOrderSoundSettings(settings: OrderSoundSettings): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ORDER_SOUND_SETTINGS_KEY, JSON.stringify(settings));
    localStorage.setItem("dineloop_order_sound", settings.enabled ? "1" : "0");
  } catch {
    // Ignore storage quota errors
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Unlocks browser audio playback on first user interaction so automatic
 * new-order chimes can play through connected speakers.
 */
export function unlockOrderAudio(): void {
  getAudioContext();
}

function playSynthNotes(
  notes: Array<{ freq: number; delay: number; duration: number; type?: OscillatorType }>,
  volumePercent: number,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const gainPeak = Math.max(0.01, Math.min(1, volumePercent / 100)) * 0.35;
  const now = ctx.currentTime;

  for (const n of notes) {
    const start = now + n.delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = n.type ?? "triangle";
    osc.frequency.setValueAtTime(n.freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + n.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + n.duration + 0.02);
  }
}

function playPresetSynth(preset: OrderSoundPreset, volumePercent: number): void {
  if (preset === "sound2") {
    // Double reception ding-dong
    playSynthNotes(
      [
        { freq: 1046.5, delay: 0, duration: 0.25, type: "sine" },
        { freq: 783.99, delay: 0.2, duration: 0.35, type: "sine" },
        { freq: 1046.5, delay: 0.6, duration: 0.25, type: "sine" },
        { freq: 783.99, delay: 0.8, duration: 0.35, type: "sine" },
      ],
      volumePercent,
    );
    return;
  }

  if (preset === "sound3") {
    // Urgent repeating ringtone
    playSynthNotes(
      [
        { freq: 987.77, delay: 0, duration: 0.14, type: "square" },
        { freq: 1318.51, delay: 0.12, duration: 0.14, type: "square" },
        { freq: 987.77, delay: 0.24, duration: 0.14, type: "square" },
        { freq: 1318.51, delay: 0.36, duration: 0.2, type: "square" },
        { freq: 987.77, delay: 0.68, duration: 0.14, type: "square" },
        { freq: 1318.51, delay: 0.8, duration: 0.22, type: "square" },
      ],
      volumePercent,
    );
    return;
  }

  // sound1 (default): Crisp two-round kitchen bell chime
  playSynthNotes(
    [
      { freq: 880, delay: 0, duration: 0.22 },
      { freq: 1174.66, delay: 0.14, duration: 0.22 },
      { freq: 1318.51, delay: 0.28, duration: 0.26 },
      { freq: 880, delay: 0.56, duration: 0.22 },
      { freq: 1174.66, delay: 0.7, duration: 0.22 },
      { freq: 1318.51, delay: 0.84, duration: 0.28 },
    ],
    volumePercent,
  );
}

/**
 * Plays the configured order alert sound (built-in preset or custom uploaded audio)
 * at the configured speaker volume.
 */
export function playNewOrderSound(override?: OrderSoundSettings): void {
  const settings = override ?? loadOrderSoundSettings();
  const volume = Math.max(0, Math.min(100, settings.volume));
  if (volume === 0) return;

  if (settings.preset === "custom" && settings.customAudioDataUrl) {
    try {
      const audio = new Audio(settings.customAudioDataUrl);
      audio.volume = volume / 100;
      void audio.play().catch(() => {
        playPresetSynth("sound1", volume);
      });
      return;
    } catch {
      // Fallback to built-in chime
    }
  }

  playPresetSynth(settings.preset, volume);
}
