export class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxMaster: GainNode | null = null;
  private boostGain: GainNode | null = null;
  private boostFilter: BiquadFilterNode | null = null;
  private started = false;
  private lastHitAudioT = -1;

  private getSfxTarget(): AudioNode | null {
    return this.sfxMaster ?? this.ctx?.destination ?? null;
  }

  init(): void {
    try {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.started) return;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.started = true;

      // +20000% louder SFX master bus (+5000% + 15000% added on top of 2.0x baseline = 402.0)
      // Connected directly to destination without a compressor so peaks are never ducked/attenuated
      this.sfxMaster = this.ctx.createGain();
      this.sfxMaster.gain.value = 402.0;
      this.sfxMaster.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 1.5);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      this.boostFilter = this.ctx.createBiquadFilter();
      this.boostFilter.type = 'bandpass';
      this.boostFilter.frequency.value = 320;
      this.boostFilter.Q.value = 1.1;

      this.boostGain = this.ctx.createGain();
      this.boostGain.gain.value = 0;

      noise.connect(this.boostFilter);
      this.boostFilter.connect(this.boostGain);
      this.boostGain.connect(this.sfxMaster);
      noise.start();
    } catch {
      // Audio playback blocked or unsupported
    }
  }

  setBoost(active: boolean, ratio = 0.5): void {
    if (!this.ctx || !this.boostGain || !this.boostFilter) return;
    const t = this.ctx.currentTime;
    this.boostGain.gain.setTargetAtTime(active ? 0.16 : 0, t, 0.04);
    this.boostFilter.frequency.setTargetAtTime(240 + ratio * 360, t, 0.06);
  }

  playJump(flip = false): void {
    const target = this.getSfxTarget();
    if (!this.ctx || !target) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = flip ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(flip ? 210 : 150, t);
    osc.frequency.exponentialRampToValueAtTime(flip ? 520 : 340, t + 0.14);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(target);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  playHit(intensity = 0.6): void {
    const target = this.getSfxTarget();
    if (!this.ctx || !target) return;
    const t = this.ctx.currentTime;
    if (this.lastHitAudioT >= 0 && t - this.lastHitAudioT < 0.035) return;
    this.lastHitAudioT = t;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140 + intensity * 90, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    gain.gain.setValueAtTime(Math.min(0.45, Math.max(0.05, intensity * 0.38)), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain);
    gain.connect(target);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  playLuckyHit(mult: number): void {
    const target = this.getSfxTarget();
    if (!this.ctx || !target) return;
    const now = this.ctx.currentTime;
    const notes =
      mult >= 20
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0]
        : mult >= 15
          ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
          : mult >= 10
            ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
            : mult >= 4
              ? [440, 587.33, 880]
              : [440, 659.25];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t0 = now + i * 0.04;
      osc.type = mult >= 5 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(mult >= 15 ? 0.14 : mult >= 10 ? 0.12 : 0.09, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(gain);
      gain.connect(target);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  }

  playPickup(big = false): void {
    const target = this.getSfxTarget();
    if (!this.ctx || !target) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(big ? 520 : 660, t);
    osc.frequency.exponentialRampToValueAtTime(big ? 1040 : 880, t + 0.12);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain);
    gain.connect(target);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  playBeep(high = false): void {
    const target = this.getSfxTarget();
    if (!this.ctx || !target) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(high ? 880 : 440, t);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (high ? 0.35 : 0.16));
    osc.connect(gain);
    gain.connect(target);
    osc.start(t);
    osc.stop(t + 0.36);
  }

  playGoalExplosion(): void {
    const target = this.getSfxTarget();
    if (!this.ctx || !target) return;
    const t = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, t);
    sub.frequency.exponentialRampToValueAtTime(24, t + 1.35);
    sg.gain.setValueAtTime(0.65, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 1.45);
    sub.connect(sg);
    sg.connect(target);
    sub.start(t);
    sub.stop(t + 1.5);

    const len = Math.floor(this.ctx.sampleRate * 1.8);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.55));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, t);
    lp.frequency.exponentialRampToValueAtTime(180, t + 1.5);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.55, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 1.75);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(target);
    src.start(t);

    [220, 277.18, 329.63].forEach((freq) => {
      if (!this.ctx) return;
      const h = this.ctx.createOscillator();
      const hg = this.ctx.createGain();
      h.type = 'sawtooth';
      h.frequency.setValueAtTime(freq, t + 0.05);
      hg.gain.setValueAtTime(0.001, t);
      hg.gain.linearRampToValueAtTime(0.07, t + 0.14);
      hg.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
      h.connect(hg);
      hg.connect(target);
      h.start(t);
      h.stop(t + 1.55);
    });
  }

  dispose(): void {
    this.setBoost(false);
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.sfxMaster = null;
    this.boostGain = null;
    this.boostFilter = null;
    this.started = false;
    this.lastHitAudioT = -1;
  }
}
