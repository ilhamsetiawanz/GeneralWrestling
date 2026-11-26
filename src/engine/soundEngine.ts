/**
 * Pure Web Audio API 8-Bit Chiptune Synthesizer for Gulat Manager 26.
 * Safely degrades to no-op in headless/test environments without AudioContext.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playClick() {
    this.playTone(680, 0.045, 'square', 0.04);
  }

  playBell() {
    this.playTone(1046, 0.25, 'triangle', 0.11, 0);
    this.playTone(1318, 0.25, 'triangle', 0.06, 0);
    this.playTone(1046, 0.22, 'triangle', 0.09, 0.22);
  }

  playStrike() {
    this.playTone(220, 0.09, 'sawtooth', 0.1, 0, 55);
    this.playTone(140, 0.08, 'square', 0.08, 0.02, 45);
  }

  playSlam() {
    this.playTone(130, 0.22, 'sawtooth', 0.12, 0, 42);
    this.playTone(90, 0.24, 'triangle', 0.12, 0.04, 38);
  }

  playAerial() {
    this.playTone(320, 0.12, 'square', 0.07, 0, 780);
    this.playTone(200, 0.12, 'sawtooth', 0.1, 0.12, 55);
  }

  playVictoryFanfare() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === notes.length - 1 ? 0.35 : 0.11, 'square', 0.07, idx * 0.1);
    });
  }
}

export const soundEngine = new SoundEngine();
