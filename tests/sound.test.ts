import { afterEach, describe, expect, it, vi } from "vitest";

const originalAudioContext = (globalThis as Record<string, unknown>).AudioContext;

function installMockAudio() {
  const startedSources: Array<{ stop: ReturnType<typeof vi.fn> }> = [];
  const filters: Array<{ type: string; frequency: { value: number } }> = [];
  let bufferSourcesCreated = 0;
  let oscillatorsCreated = 0;

  const makeParam = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });

  const makeSource = () => {
    const src = {
      type: "sine",
      buffer: null,
      frequency: makeParam(),
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    startedSources.push(src);
    return src;
  };

  class MockAudioContext {
    state = "running";
    currentTime = 0;
    sampleRate = 44100;
    destination = {};
    resume = vi.fn().mockResolvedValue(undefined);
    createBuffer = vi.fn((_ch: number, len: number) => ({
      getChannelData: () => new Float32Array(len),
    }));
    createBufferSource = vi.fn(() => {
      bufferSourcesCreated++;
      return makeSource();
    });
    createOscillator = vi.fn(() => {
      oscillatorsCreated++;
      return makeSource();
    });
    createBiquadFilter = vi.fn(() => {
      const f = {
        type: "lowpass",
        frequency: makeParam(),
        Q: makeParam(),
        connect: vi.fn(),
      };
      filters.push(f);
      return f;
    });
    createGain = vi.fn(() => ({
      gain: makeParam(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    }));
    createStereoPanner = vi.fn(() => ({
      pan: makeParam(),
      connect: vi.fn(),
    }));
  }

  (globalThis as Record<string, unknown>).AudioContext = MockAudioContext;

  return {
    startedSources,
    filters,
    getBufferSources: () => bufferSourcesCreated,
    getOscillators: () => oscillatorsCreated,
  };
}

describe("sound effects kuis", () => {
  afterEach(() => {
    vi.resetModules();
    if (originalAudioContext === undefined) {
      delete (globalThis as Record<string, unknown>).AudioContext;
    } else {
      (globalThis as Record<string, unknown>).AudioContext = originalAudioContext;
    }
  });

  it("playClap menjadwalkan tepuk tangan noise burst dan chime ceria", async () => {
    const mock = installMockAudio();
    const { playClap, stopQuizSound } = await import("../src/sound");

    playClap();
    expect(mock.getBufferSources()).toBe(30);
    expect(mock.getOscillators()).toBe(3);
    expect(mock.filters.some((f) => f.type === "bandpass")).toBe(true);
    expect(mock.startedSources.length).toBe(33);

    stopQuizSound();
    expect(mock.startedSources.every((s) => s.stop.mock.calls.length >= 2)).toBe(
      true,
    );
  });

  it("playWrong menjadwalkan buzzer dua nada tet-toot", async () => {
    const mock = installMockAudio();
    const { playWrong } = await import("../src/sound");

    playWrong();
    expect(mock.getOscillators()).toBe(4);
    expect(mock.filters.filter((f) => f.type === "lowpass").length).toBe(2);
    expect(mock.startedSources.length).toBe(4);
  });

  it("aman tanpa error jika AudioContext tidak tersedia", async () => {
    delete (globalThis as Record<string, unknown>).AudioContext;
    const { playClap, playWrong, stopQuizSound } = await import("../src/sound");

    expect(() => playClap()).not.toThrow();
    expect(() => playWrong()).not.toThrow();
    expect(() => stopQuizSound()).not.toThrow();
  });
});
