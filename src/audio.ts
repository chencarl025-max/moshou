import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

// Chinese Pentatonic Scale (宫商角徵羽: D, E, F#, A, B — serene D major pentatonic)
const PENTATONIC_HZ = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];
const GUQIN_BASS_HZ = [146.83, 164.81, 185.0, 220.0, 246.94]; // D3..B3

// Graceful 32-step pentatonic guzheng phrase (-1 = rest, index into PENTATONIC_HZ)
const GUZHENG_MELODY: number[] = [
  0, -1, 3, 4, 5, -1, 4, 3,
  2, -1, 3, -1, 1, -1, 0, -1,
  3, 4, 5, 7, 5, -1, 4, 3,
  2, 3, 1, -1, 0, -1, -1, -1,
  5, -1, 7, 6, 5, -1, 4, 3,
  4, -1, 5, 3, 2, -1, 1, -1,
  0, 2, 3, 5, 4, -1, 3, 2,
  1, -1, 0, -1, 0, -1, -1, -1,
];

const BGM_VOL_STORAGE_KEY = 'moshou_bgm_vol_v1';
const SFX_VOL_STORAGE_KEY = 'moshou_sfx_vol_v1';

function readStoredVol(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const n = Number(raw);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(1, n));
  } catch {
    return fallback;
  }
}

export class InkAudio {
  private manager: AudioManager;
  private bgmStarted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private nextStepTime = 0;
  private intenseMode = false;
  private bgmVolume = readStoredVol(BGM_VOL_STORAGE_KEY, 0.42);
  private sfxVolume = readStoredVol(SFX_VOL_STORAGE_KEY, 0.72);
  private noiseBuffer: AudioBuffer | null = null;
  private lastSfxTime: Record<string, number> = {};

  constructor() {
    this.manager = createAudio({
      bgmVolume: this.bgmVolume,
      sfxVolume: this.sfxVolume,
      muteStorageKey: 'moshou_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    // Procedural Web Audio pentatonic guqin/guzheng BGM requires no network download
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    this.manager.setBgmVolume(this.bgmVolume);
    this.manager.setSfxVolume(this.sfxVolume);
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.startProceduralBgm();
    }
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    this.manager.setBgmVolume(this.bgmVolume);
    try {
      window.localStorage.setItem(BGM_VOL_STORAGE_KEY, String(this.bgmVolume));
    } catch {
      // ignore
    }
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.manager.setSfxVolume(this.sfxVolume);
    try {
      window.localStorage.setItem(SFX_VOL_STORAGE_KEY, String(this.sfxVolume));
    } catch {
      // ignore
    }
  }

  public setIntenseMode(active: boolean): void {
    this.intenseMode = active;
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.startProceduralBgm();
    }
    return muted;
  }

  private startProceduralBgm(): void {
    if (this.bgmTimer !== null) return;
    const schedule = () => {
      if (this.manager.isMuted() || this.bgmVolume <= 0.001) return;
      const ctx = this.manager.context;
      const out = this.manager.bgmGain;
      if (!ctx || !out || ctx.state !== 'running') return;

      const stepDur = this.intenseMode ? 0.24 : 0.36; // Faster pulse during Boss / Night
      if (this.nextStepTime < ctx.currentTime - 0.1 || this.nextStepTime > ctx.currentTime + 1.5) {
        this.nextStepTime = ctx.currentTime + 0.04;
      }

      while (this.nextStepTime < ctx.currentTime + 0.22) {
        this.scheduleBgmStep(ctx, out, this.nextStepTime, this.bgmStep, stepDur);
        this.nextStepTime += stepDur;
        this.bgmStep = (this.bgmStep + 1) % GUZHENG_MELODY.length;
      }
    };
    this.bgmTimer = window.setInterval(schedule, 90);
    schedule();
  }

  private scheduleBgmStep(
    ctx: AudioContext,
    out: GainNode,
    t: number,
    step: number,
    stepDur: number
  ): void {
    // 1. Pentatonic Guzheng / Guqin plucked melody
    const noteIdx = GUZHENG_MELODY[step];
    if (noteIdx >= 0) {
      const freq = PENTATONIC_HZ[noteIdx];
      this.playGuzhengPluck(ctx, out, t, freq, this.intenseMode ? 0.15 : 0.19, 1.35);
      // Occasional delicate octave arpeggio ornament on strong beats
      if (step % 8 === 0 && noteIdx + 2 < PENTATONIC_HZ.length) {
        this.playGuzhengPluck(ctx, out, t + stepDur * 0.45, PENTATONIC_HZ[noteIdx + 2], 0.08, 0.9);
      }
    }

    // 2. Deep resonant Guqin bass drone every 8 steps
    if (step % 8 === 0) {
      const bassIdx = (step / 8) % 2 === 0 ? 0 : 3; // D3 / A3
      this.playGuqinBass(ctx, out, t, GUQIN_BASS_HZ[bassIdx], 0.16, stepDur * 6.5);
    }

    // 3. Urgent low Chinese War Drum layer during Boss fight or Zhulong night phase
    if (this.intenseMode) {
      const beat = step % 8;
      if (beat === 0 || beat === 3 || beat === 4 || beat === 6) {
        const strong = beat === 0 || beat === 4;
        this.playWarDrumHit(ctx, out, t, strong ? 0.34 : 0.2, strong ? 92 : 112);
      }
      if (beat === 2 || beat === 5 || beat === 7) {
        this.playDrumRimTap(ctx, out, t, 0.09);
      }
    }
  }

  private playGuzhengPluck(
    ctx: AudioContext,
    out: GainNode,
    t: number,
    freq: number,
    amp: number,
    decay: number
  ): void {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.004, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.035);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, t);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(freq * 4.2, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.2), t + decay);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + decay);

    const ovG = ctx.createGain();
    ovG.gain.setValueAtTime(0.26, t);

    osc.connect(lp);
    overtone.connect(ovG).connect(lp);
    lp.connect(g).connect(out);

    osc.start(t);
    overtone.start(t);
    osc.stop(t + decay + 0.05);
    overtone.stop(t + decay + 0.05);
  }

  private playGuqinBass(
    ctx: AudioContext,
    out: GainNode,
    t: number,
    freq: number,
    amp: number,
    decay: number
  ): void {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0008, t + decay);
    osc.connect(lp).connect(g).connect(out);
    osc.start(t);
    osc.stop(t + decay + 0.05);
  }

  private playWarDrumHit(ctx: AudioContext, out: GainNode, t: number, amp: number, startHz: number): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.22);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.36);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, t);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(amp * 0.42, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    src.connect(lp).connect(ng).connect(out);
    src.start(t);
    src.stop(t + 0.13);
  }

  private playDrumRimTap(ctx: AudioContext, out: GainNode, t: number, amp: number): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, t);
    osc.frequency.exponentialRampToValueAtTime(280, t + 0.04);
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  /** Dramatic low war-drum entrance rumble when a Stage Boss breaks out of the scroll */
  public playBossWarDrum(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('boss_drum', 500)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;
    this.playWarDrumHit(ctx, out, t, 0.52, 110);
    this.playWarDrumHit(ctx, out, t + 0.22, 0.44, 96);
    this.playWarDrumHit(ctx, out, t + 0.46, 0.62, 84);
  }

  private getCtxAndOut(): { ctx: AudioContext; out: GainNode } | null {
    if (this.manager.isMuted()) return null;
    const ctx = this.manager.context;
    const out = this.manager.sfxGain;
    if (!ctx || !out || ctx.state === 'suspended') return null;
    return { ctx, out };
  }

  private canPlay(key: string, minGapMs: number): boolean {
    const now = performance.now();
    const prev = this.lastSfxTime[key] ?? 0;
    if (now - prev < minGapMs) return false;
    this.lastSfxTime[key] = now;
    return true;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  /** Crisp stone-drop / inkstone tap + pentatonic pluck when building or upgrading */
  public playBuild(isUpgrade = false): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('build', 50)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    // Tactile Go-stone / inkstone clack
    const clack = ctx.createOscillator();
    const clackGain = ctx.createGain();
    clack.type = 'triangle';
    clack.frequency.setValueAtTime(isUpgrade ? 980 : 820, t);
    clack.frequency.exponentialRampToValueAtTime(240, t + 0.045);
    clackGain.gain.setValueAtTime(0.28, t);
    clackGain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    clack.connect(clackGain).connect(out);
    clack.start(t);
    clack.stop(t + 0.06);

    // Resonant pentatonic guzheng pluck
    const notes = isUpgrade ? [PENTATONIC_HZ[3], PENTATONIC_HZ[5]] : [PENTATONIC_HZ[4]];
    notes.forEach((freq, idx) => {
      const start = t + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain).connect(out);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  /** Demolish / sell tower: gentle descending wooden tap */
  public playSell(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('sell', 60)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    [PENTATONIC_HZ[4], PENTATONIC_HZ[1]].forEach((freq, i) => {
      const start = t + i * 0.06;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.16, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(g).connect(out);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  /** 狼毫笔: crisp calligraphy brush-whoosh */
  public playBrushShoot(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('brush', 75)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(2400, t);
    filter.frequency.exponentialRampToValueAtTime(680, t + 0.11);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    src.connect(filter).connect(g).connect(out);
    src.start(t);
    src.stop(t + 0.13);

    // Subtle crisp snap
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760 + Math.random() * 120, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.06);
    og.gain.setValueAtTime(0.08, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(og).connect(out);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  /** 端砚池: resonant watery ink ripple */
  public playInkRipple(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('ripple', 220)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(440, t + 0.18);
    osc.frequency.exponentialRampToValueAtTime(330, t + 0.42);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.46);
  }

  /** 朱砂印: heavy, resonant seal-stamp thud */
  public playSealStamp(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('seal', 140)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    // Deep resonant thud
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, t);
    sub.frequency.exponentialRampToValueAtTime(42, t + 0.24);
    subG.gain.setValueAtTime(0.45, t);
    subG.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    sub.connect(subG).connect(out);
    sub.start(t);
    sub.stop(t + 0.36);

    // Crisp stone-on-paper impact burst
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(950, t);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.28, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    src.connect(lp).connect(ng).connect(out);
    src.start(t);
    src.stop(t + 0.12);

    // Subtle bronze bell overtone
    const bell = ctx.createOscillator();
    const bg = ctx.createGain();
    bell.type = 'triangle';
    bell.frequency.setValueAtTime(293.66, t);
    bg.gain.setValueAtTime(0.1, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    bell.connect(bg).connect(out);
    bell.start(t);
    bell.stop(t + 0.46);
  }

  /** 水墨扇: soft, airy celadon wind-whoosh */
  public playFanWind(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('fan', 140)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.8;
    bp.frequency.setValueAtTime(520, t);
    bp.frequency.exponentialRampToValueAtTime(1450, t + 0.14);
    bp.frequency.exponentialRampToValueAtTime(480, t + 0.36);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

    src.connect(bp).connect(g).connect(out);
    src.start(t);
    src.stop(t + 0.4);

    // Airy xiao flute harmonic
    const flute = ctx.createOscillator();
    const fg = ctx.createGain();
    flute.type = 'sine';
    flute.frequency.setValueAtTime(587.33, t);
    flute.frequency.linearRampToValueAtTime(659.25, t + 0.25);
    fg.gain.setValueAtTime(0.001, t);
    fg.gain.linearRampToValueAtTime(0.07, t + 0.06);
    fg.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    flute.connect(fg).connect(out);
    flute.start(t);
    flute.stop(t + 0.34);
  }

  /** Soft pentatonic chime when an enemy dissolves into ink */
  public playEnemyDefeat(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('defeat', 70)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    const note = PENTATONIC_HZ[Math.floor(Math.random() * 5) + 3];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(note, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  /** Pavilion hit warning */
  public playPavilionHit(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('hit', 150)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(185, t);
    osc.frequency.exponentialRampToValueAtTime(92, t + 0.28);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 520;
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(lp).connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.34);
  }

  /** Wave start drum/chime */
  public playWaveStart(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('wave', 200)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    const notes = [PENTATONIC_HZ[0], PENTATONIC_HZ[3], PENTATONIC_HZ[5]];
    notes.forEach((freq, i) => {
      const s = t + i * 0.09;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, s);
      g.gain.setValueAtTime(0.001, s);
      g.gain.linearRampToValueAtTime(0.16, s + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.55);
      osc.connect(g).connect(out);
      osc.start(s);
      osc.stop(s + 0.58);
    });
  }

  /** Victory or Defeat pentatonic arpeggio */
  public playResult(victory: boolean): void {
    const io = this.getCtxAndOut();
    if (!io) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    const seq = victory
      ? [PENTATONIC_HZ[0], PENTATONIC_HZ[2], PENTATONIC_HZ[3], PENTATONIC_HZ[5], PENTATONIC_HZ[7]]
      : [PENTATONIC_HZ[4], PENTATONIC_HZ[3], PENTATONIC_HZ[1], PENTATONIC_HZ[0]];

    seq.forEach((freq, i) => {
      const s = t + i * 0.12;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, s);
      g.gain.setValueAtTime(0.001, s);
      g.gain.linearRampToValueAtTime(0.18, s + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.8);
      osc.connect(g).connect(out);
      osc.start(s);
      osc.stop(s + 0.85);
    });
  }

  /** UI click tap */
  public playClick(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('click', 40)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, t);
    osc.frequency.exponentialRampToValueAtTime(440, t + 0.035);
    g.gain.setValueAtTime(0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  /** Skill 1 「点墨成兵」: brush-flick + heroic pentatonic sword unsheathe chime */
  public playSkillSummon(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('skill_summon', 150)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    // Metallic-ink sword shimmer sweep
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 4.5;
    bp.frequency.setValueAtTime(1100, t);
    bp.frequency.exponentialRampToValueAtTime(3400, t + 0.16);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.24, t + 0.025);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    src.connect(bp).connect(ng).connect(out);
    src.start(t);
    src.stop(t + 0.24);

    // Rising pentatonic chord (D - A - D5)
    [PENTATONIC_HZ[0], PENTATONIC_HZ[3], PENTATONIC_HZ[5]].forEach((freq, i) => {
      const s = t + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, s);
      g.gain.setValueAtTime(0.001, s);
      g.gain.linearRampToValueAtTime(0.18, s + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.48);
      osc.connect(g).connect(out);
      osc.start(s);
      osc.stop(s + 0.5);
    });
  }

  /** Ink swordsman crisp melee slash */
  public playSwordSlash(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('sword_slash', 95)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.Q.value = 2.8;
    hp.frequency.setValueAtTime(2800, t);
    hp.frequency.exponentialRampToValueAtTime(900, t + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    src.connect(hp).connect(g).connect(out);
    src.start(t);
    src.stop(t + 0.11);
  }

  /** Skill 2 「泼墨天降」: resonant heavenly thunderclap + bronze gong + ink crash */
  public playHeavenlyThunder(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('skill_thunder', 200)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    // Deep heavenly thunder sub-drop
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, t);
    sub.frequency.exponentialRampToValueAtTime(34, t + 0.55);
    subG.gain.setValueAtTime(0.55, t);
    subG.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    sub.connect(subG).connect(out);
    sub.start(t);
    sub.stop(t + 0.75);

    // Crackling thunder noise burst
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3600, t);
    lp.frequency.exponentialRampToValueAtTime(280, t + 0.55);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.42, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
    src.connect(lp).connect(ng).connect(out);
    src.start(t);
    src.stop(t + 0.6);

    // Resonant bronze temple gong overtones
    [146.83, 293.66, 440.0].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16 - idx * 0.03, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
      osc.connect(filter).connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }

  /** 分裂墨母: wet ink-splatter pop */
  public playEnemySplit(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('split', 120)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    [320, 480, 620].forEach((freq, i) => {
      const s = t + i * 0.035;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, s);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, s + 0.07);
      g.gain.setValueAtTime(0.001, s);
      g.gain.linearRampToValueAtTime(0.14, s + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.11);
      osc.connect(g).connect(out);
      osc.start(s);
      osc.stop(s + 0.12);
    });
  }

  /** 招魂墨师: eerie celadon chime wave */
  public playHealWave(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('heal', 260)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    [PENTATONIC_HZ[2], PENTATONIC_HZ[4], PENTATONIC_HZ[6]].forEach((freq, i) => {
      const s = t + i * 0.05;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, s);
      g.gain.setValueAtTime(0.001, s);
      g.gain.linearRampToValueAtTime(0.1, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.4);
      osc.connect(g).connect(out);
      osc.start(s);
      osc.stop(s + 0.42);
    });
  }

  /** 封塔煞雾: sinister mist whoosh + iron chain lock clank */
  public playTowerSeal(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('seal_tower', 180)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.Q.value = 2.4;
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + 0.28);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.24, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    src.connect(lp).connect(ng).connect(out);
    src.start(t);
    src.stop(t + 0.32);

    const clank = ctx.createOscillator();
    const cg = ctx.createGain();
    clank.type = 'triangle';
    clank.frequency.setValueAtTime(240, t + 0.04);
    clank.frequency.exponentialRampToValueAtTime(115, t + 0.22);
    cg.gain.setValueAtTime(0.2, t + 0.04);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    clank.connect(cg).connect(out);
    clank.start(t + 0.04);
    clank.stop(t + 0.26);
  }

  /** 泼墨魔龙: thunderous ink-dragon roar */
  public playDragonRoar(): void {
    const io = this.getCtxAndOut();
    if (!io || !this.canPlay('dragon_roar', 400)) return;
    const { ctx, out } = io;
    const t = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sawtooth';
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, t);
    lp.frequency.exponentialRampToValueAtTime(120, t + 0.85);
    sub.frequency.setValueAtTime(112, t);
    sub.frequency.linearRampToValueAtTime(84, t + 0.35);
    sub.frequency.exponentialRampToValueAtTime(42, t + 0.85);
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(0.32, t + 0.06);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
    sub.connect(lp).connect(sg).connect(out);
    sub.start(t);
    sub.stop(t + 0.95);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.6;
    bp.frequency.setValueAtTime(680, t);
    bp.frequency.exponentialRampToValueAtTime(190, t + 0.72);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.28, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    src.connect(bp).connect(ng).connect(out);
    src.start(t);
    src.stop(t + 0.78);
  }
}
