export class EclipseAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private sfxVolume = 0.85;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.sfxVolume <= 0 || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      try {
        this.ctx = new Ctx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const scaledPeak = Math.max(0.0002, gainPeak * this.sfxVolume);
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playHit(heavy = false): void {
    this.tone(heavy ? 180 : 260, heavy ? 55 : 90, heavy ? 0.16 : 0.09, 'triangle', heavy ? 0.14 : 0.08);
  }

  public playCast(slot: 'BASIC' | 'SKILL_1' | 'PASSIVE'): void {
    if (slot === 'BASIC') {
      this.tone(360, 170, 0.07, 'sine', 0.05);
      return;
    }
    if (slot === 'PASSIVE') {
      this.tone(420, 680, 0.14, 'triangle', 0.06);
      this.tone(640, 880, 0.12, 'sine', 0.045, 0.04);
      return;
    }
    this.tone(240, 620, 0.18, 'sawtooth', 0.07);
    this.tone(480, 760, 0.14, 'triangle', 0.05, 0.04);
  }

  public playHeal(): void {
    this.tone(523.25, 659.25, 0.14, 'sine', 0.06);
    this.tone(659.25, 783.99, 0.16, 'sine', 0.05, 0.08);
  }

  public playVictory(): void {
    this.tone(440, 554.37, 0.2, 'triangle', 0.1, 0);
    this.tone(554.37, 659.25, 0.2, 'triangle', 0.1, 0.14);
    this.tone(659.25, 880, 0.36, 'sine', 0.11, 0.28);
  }

  public playDefeat(): void {
    this.tone(349.23, 293.66, 0.22, 'sawtooth', 0.07, 0);
    this.tone(293.66, 196, 0.38, 'triangle', 0.08, 0.18);
  }

  public playKnockout(streak = 1): void {
    // Punchy mobile-arena KO impact + ascending chime
    this.tone(155, 42, 0.24, 'sawtooth', 0.14, 0);
    this.tone(320, 110, 0.16, 'triangle', 0.11, 0.02);
    const root = streak >= 3 ? 659.25 : streak === 2 ? 587.33 : 523.25;
    this.tone(root, root * 1.25, 0.18, 'triangle', 0.09, 0.06);
    this.tone(root * 1.5, root * 2, 0.28, 'sine', 0.09, 0.13);
  }

  public playUiClick(): void {
    this.tone(520, 680, 0.045, 'sine', 0.035);
  }

  public playUiConfirm(): void {
    this.tone(440, 660, 0.08, 'triangle', 0.05);
    this.tone(660, 880, 0.11, 'sine', 0.045, 0.045);
  }
}
