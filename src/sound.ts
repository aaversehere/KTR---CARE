let audioCtx: AudioContext | null = null;
let activeSources: AudioScheduledSourceNode[] = [];
let activeGains: GainNode[] = [];

type AudioCtor = new () => AudioContext;

function getContext(): AudioContext | null {
  try {
    const scope = globalThis as unknown as {
      AudioContext?: AudioCtor;
      webkitAudioContext?: AudioCtor;
    };
    const Ctor = scope.AudioContext || scope.webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx || audioCtx.state === "closed") {
      audioCtx = new Ctor();
    }
    if (audioCtx.state === "suspended") {
      void audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function stopQuizSound() {
  for (const src of activeSources) {
    try {
      src.stop();
    } catch {
      // Ignore already-stopped nodes.
    }
    try {
      src.disconnect();
    } catch {
      // Ignore disconnected nodes.
    }
  }
  for (const gain of activeGains) {
    try {
      gain.disconnect();
    } catch {
      // Ignore disconnected nodes.
    }
  }
  activeSources = [];
  activeGains = [];
}

export function playClap() {
  try {
    stopQuizSound();
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const sampleRate = ctx.sampleRate || 44100;
    const burstLen = Math.max(1, Math.floor(sampleRate * 0.06));
    const buffer = ctx.createBuffer(1, burstLen, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < burstLen; i++) {
      // Crisp transient noise shaped like a palm clap
      const env = Math.pow(1 - i / burstLen, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    // Celebratory short chime (C5 -> E5 -> G5)
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const start = now + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
      activeSources.push(osc);
      activeGains.push(gain);
    });

    // ~30 staggered hand claps over 1.25s for realistic applause texture
    const clapCount = 30;
    for (let i = 0; i < clapCount; i++) {
      const progress = i / (clapCount - 1);
      const jitter = (Math.random() - 0.5) * 0.03;
      const offset = Math.max(
        0,
        progress < 0.7
          ? 0.04 + (progress / 0.7) * 0.81 + jitter
          : 0.85 + ((progress - 0.7) / 0.3) * 0.4 + jitter,
      );
      const start = now + offset;
      const duration = 0.035 + Math.random() * 0.025;
      const swell =
        progress < 0.2
          ? 0.5 + progress * 2.5
          : progress > 0.75
            ? Math.max(0.25, 1 - (progress - 0.75) * 2.8)
            : 1;
      const peak = (0.08 + Math.random() * 0.1) * swell;

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 950 + Math.random() * 1150;
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      src.connect(filter);
      filter.connect(gain);

      if (typeof ctx.createStereoPanner === "function") {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.random() * 1.2 - 0.6;
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }

      src.start(start);
      src.stop(start + duration + 0.01);
      activeSources.push(src);
      activeGains.push(gain);
    }
  } catch {
    // Ignore audio errors on restricted devices.
  }
}

export function playWrong() {
  try {
    stopQuizSound();
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const scheduleTone = (
      startOffset: number,
      endOffset: number,
      freqs: [number, number],
      endFreqs: [number, number],
      filterHz: number,
      peak: number,
    ) => {
      const start = now + startOffset;
      const end = now + endOffset;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = filterHz;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.012);
      gain.gain.setValueAtTime(peak * 0.9, Math.max(start + 0.02, end - 0.08));
      gain.gain.exponentialRampToValueAtTime(0.001, end);

      filter.connect(gain);
      gain.connect(ctx.destination);

      const types: OscillatorType[] = ["sawtooth", "square"];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = types[idx];
        osc.frequency.setValueAtTime(f, start);
        osc.frequency.linearRampToValueAtTime(endFreqs[idx], end);
        osc.connect(filter);
        osc.start(start);
        osc.stop(end + 0.01);
        activeSources.push(osc);
      });
      activeGains.push(gain);
    };

    // "TET"
    scheduleTone(0.0, 0.16, [220, 233], [216, 229], 950, 0.13);
    // "TOOOOT"
    scheduleTone(0.2, 0.64, [165, 174], [142, 150], 850, 0.15);
  } catch {
    // Ignore audio errors on restricted devices.
  }
}
