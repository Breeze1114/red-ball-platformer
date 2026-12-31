/**
 * 多层 Web Audio 音频引擎（零外部音频资产依赖，但拥有商业独立游戏听感）
 *
 * 特性：
 * - 独立 BGM / SFX 音量总线与总静音开关，自动与设置系统同步
 * - 8 套主题循环编曲 BGM（title / meadow / ice / underwater / volcano / moon / sky / boss）
 * - 主题环境底噪床（草原微风、冰原寒风、水下闷响、火山低鸣、月面星际嗡鸣）
 * - 连续物理拟音（滚动摩擦声、冰面滑行声、推木箱木质摩擦声）
 * - 带随机音高微扰、滤波噪声与多层包络的拟真材质音效 + 连吃星星音阶递增
 */

const THEME_MUSIC = {
  title: {
    tempo: 118,
    wave: 'triangle',
    bassWave: 'sine',
    melody: [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 659.25, 0, 587.33, 0],
    bass: [261.63, 0, 196.0, 0, 220.0, 0, 196.0, 0, 174.61, 0, 196.0, 0, 261.63, 0, 196.0, 0],
    ambient: 'breeze',
  },
  meadow: {
    tempo: 126,
    wave: 'triangle',
    bassWave: 'sine',
    melody: [523.25, 587.33, 659.25, 783.99, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25, 659.25, 587.33, 0, 523.25, 0],
    bass: [130.81, 0, 196.0, 0, 174.61, 0, 196.0, 0, 146.83, 0, 196.0, 0, 130.81, 0, 196.0, 0],
    ambient: 'breeze',
  },
  ice: {
    tempo: 108,
    wave: 'sine',
    bassWave: 'triangle',
    melody: [659.25, 783.99, 987.77, 783.99, 880.0, 0, 783.99, 659.25, 587.33, 739.99, 880.0, 739.99, 659.25, 0, 493.88, 0],
    bass: [164.81, 0, 246.94, 0, 146.83, 0, 220.0, 0, 123.47, 0, 185.0, 0, 164.81, 0, 0, 0],
    ambient: 'frost',
  },
  underwater: {
    tempo: 92,
    wave: 'sine',
    bassWave: 'sine',
    melody: [392.0, 493.88, 587.33, 493.88, 523.25, 0, 440.0, 392.0, 329.63, 392.0, 493.88, 440.0, 392.0, 0, 0, 0],
    bass: [130.81, 0, 0, 164.81, 146.83, 0, 0, 196.0, 110.0, 0, 0, 146.83, 130.81, 0, 0, 0],
    ambient: 'water',
  },
  volcano: {
    tempo: 136,
    wave: 'sawtooth',
    bassWave: 'triangle',
    melody: [293.66, 349.23, 329.63, 293.66, 440.0, 0, 415.3, 349.23, 293.66, 329.63, 349.23, 440.0, 523.25, 440.0, 349.23, 0],
    bass: [146.83, 146.83, 0, 110.0, 130.81, 130.81, 0, 110.0, 116.54, 116.54, 0, 110.0, 146.83, 0, 110.0, 0],
    ambient: 'rumble',
  },
  moon: {
    tempo: 96,
    wave: 'sine',
    bassWave: 'sine',
    melody: [440.0, 0, 523.25, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0, 440.0, 392.0, 440.0, 0, 0, 0],
    bass: [110.0, 0, 0, 164.81, 130.81, 0, 0, 196.0, 98.0, 0, 0, 146.83, 110.0, 0, 0, 0],
    ambient: 'space',
  },
  sky: {
    tempo: 120,
    wave: 'triangle',
    bassWave: 'sine',
    melody: [587.33, 739.99, 880.0, 1174.66, 987.77, 880.0, 739.99, 659.25, 587.33, 659.25, 739.99, 880.0, 739.99, 0, 587.33, 0],
    bass: [146.83, 0, 220.0, 0, 196.0, 0, 220.0, 0, 164.81, 0, 220.0, 0, 146.83, 0, 0, 0],
    ambient: 'breeze',
  },
  boss: {
    tempo: 148,
    wave: 'sawtooth',
    bassWave: 'square',
    melody: [220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 246.94, 220.0, 329.63, 349.23, 329.63, 293.66, 261.63, 246.94, 220.0, 0],
    bass: [110.0, 110.0, 130.81, 110.0, 146.83, 110.0, 130.81, 98.0, 110.0, 110.0, 164.81, 146.83, 130.81, 123.47, 110.0, 98.0],
    ambient: 'rumble',
  },
};

class SynthAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmBus = null;
    this.sfxBus = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.bgmVolume = 0.55;
    this.sfxVolume = 0.8;

    this.currentTheme = null;
    this.stepIndex = 0;
    this.bgmTimer = null;

    // 环境底噪与连续滚动声节点
    this.ambientNodes = null;
    this.rollNodes = null;

    // 连续吃星音阶递进
    this.starCombo = 0;
    this.lastStarTimeMs = 0;
  }

  applySettings(settings = {}) {
    if (typeof settings.bgmVolume === 'number') {
      this.bgmVolume = Math.max(0, Math.min(1, settings.bgmVolume));
    }
    if (typeof settings.sfxVolume === 'number') {
      this.sfxVolume = Math.max(0, Math.min(1, settings.sfxVolume));
    }
    if (typeof settings.muted === 'boolean') {
      this.muted = settings.muted;
    }
    this._syncGains();
  }

  setBgmVolume(vol) {
    this.bgmVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    this._syncGains();
    return this.bgmVolume;
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    this._syncGains();
    return this.sfxVolume;
  }

  _syncGains() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.025);
    this.bgmBus?.gain.setTargetAtTime(this.bgmVolume * 0.42, now, 0.04);
    this.sfxBus?.gain.setTargetAtTime(this.sfxVolume, now, 0.02);
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.bgmBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.bgmBus.connect(this.masterGain);
      this.sfxBus.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this._createNoiseBuffer();
      this._syncGains();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        if (this.currentTheme && !this.bgmTimer) {
          this._startSequencer();
          this._startAmbient(THEME_MUSIC[this.currentTheme]?.ambient);
        }
      }).catch(() => {});
    } else if (this.currentTheme && !this.bgmTimer) {
      this._startSequencer();
      this._startAmbient(THEME_MUSIC[this.currentTheme]?.ambient);
    }
  }

  _createNoiseBuffer() {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 1.5);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  toggleMute() {
    this.muted = !this.muted;
    this._syncGains();
    return this.muted;
  }

  /**
   * 切换当前背景音乐与环境底噪主题
   */
  setMusicTheme(theme = 'meadow') {
    const key = THEME_MUSIC[theme] ? theme : 'meadow';
    if (this.currentTheme === key && this.bgmTimer) return;
    this.currentTheme = key;
    this.stepIndex = 0;
    this._stopSequencer();
    this._stopAmbient();
    if (this.ctx && this.ctx.state === 'running') {
      this._startSequencer();
      this._startAmbient(THEME_MUSIC[key].ambient);
    }
  }

  stopMusic() {
    this.currentTheme = null;
    this._stopSequencer();
    this._stopAmbient();
    this.stopRollSound();
  }

  _stopSequencer() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  _startSequencer() {
    this._stopSequencer();
    const spec = THEME_MUSIC[this.currentTheme];
    if (!spec || !this.ctx) return;
    const stepMs = Math.round((60 / spec.tempo / 2) * 1000); // 八分音符步长
    const tick = () => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.bgmVolume <= 0.005) return;
      const idx = this.stepIndex % spec.melody.length;
      const melFreq = spec.melody[idx];
      const bassFreq = spec.bass[idx];
      const dur = (stepMs / 1000) * 0.92;

      if (melFreq > 0) {
        this._bgmNote(melFreq, dur, spec.wave, spec.wave === 'sawtooth' ? 0.09 : 0.14, spec.wave === 'sawtooth' ? 1100 : 2400);
      }
      if (bassFreq > 0) {
        this._bgmNote(bassFreq, dur * 1.15, spec.bassWave, 0.15, 620);
      }
      // 轻柔节拍底鼓/沙锤（Boss & Volcano 更有律动）
      if (idx % 4 === 0 && (this.currentTheme === 'boss' || this.currentTheme === 'volcano' || this.currentTheme === 'meadow')) {
        this._bgmKick(this.currentTheme === 'boss' ? 0.16 : 0.08);
      } else if (idx % 2 === 1 && (this.currentTheme === 'boss' || this.currentTheme === 'sky')) {
        this._bgmHat(0.032);
      }
      this.stepIndex = (this.stepIndex + 1) % 64;
    };
    tick();
    this.bgmTimer = setInterval(tick, stepMs);
  }

  _bgmNote(freq, durSec, type, peak, cutoffHz = 2000) {
    if (!this.ctx || !this.bgmBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmBus);
    osc.start(now);
    osc.stop(now + durSec + 0.03);
  }

  _bgmKick(peak = 0.1) {
    if (!this.ctx || !this.bgmBus) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.bgmBus);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  _bgmHat(peak = 0.03) {
    if (!this.ctx || !this.bgmBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6200, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.bgmBus);
    src.start(now);
    src.stop(now + 0.055);
  }

  _stopAmbient() {
    if (!this.ambientNodes) return;
    try {
      this.ambientNodes.src.stop();
      this.ambientNodes.gain.disconnect();
    } catch {
      // 忽略已停止节点
    }
    this.ambientNodes = null;
  }

  _startAmbient(kind) {
    this._stopAmbient();
    if (!this.ctx || !this.bgmBus || !this.noiseBuffer || !kind) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (kind === 'water') {
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      gain.gain.value = 0.09;
    } else if (kind === 'rumble') {
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      gain.gain.value = 0.11;
    } else if (kind === 'frost') {
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 2.6;
      gain.gain.value = 0.04;
    } else if (kind === 'space') {
      filter.type = 'bandpass';
      filter.frequency.value = 260;
      filter.Q.value = 3.5;
      gain.gain.value = 0.04;
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 680;
      filter.Q.value = 1.4;
      gain.gain.value = 0.035;
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmBus);
    src.start();
    this.ambientNodes = { src, filter, gain };
  }

  /**
   * 持续滚动 / 冰面滑行 / 推木箱物理摩擦拟音（每帧更新）
   */
  updateRollSound({ speed = 0, onGround = false, surface = 'normal', ballType = 'flesh', pushingCrate = false } = {}) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.sfxBus || !this.noiseBuffer) return;
    if (!this.rollNodes) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 2.2;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus);
      src.start();
      this.rollNodes = { src, filter, gain };
    }

    const now = this.ctx.currentTime;
    const absSpd = Math.abs(speed);
    if (!onGround || absSpd < 0.7 || this.muted || this.sfxVolume <= 0.005) {
      this.rollNodes.gain.gain.setTargetAtTime(0.0001, now, 0.04);
      return;
    }

    const norm = Math.min(1, absSpd / 6.5);
    let freq = 260 + norm * 320;
    let peak = 0.028 * norm;
    if (pushingCrate) {
      freq = 180 + norm * 160;
      peak = 0.065 * norm;
    } else if (surface === 'ice') {
      freq = 1250 + norm * 750;
      peak = 0.032 * norm;
    } else if (ballType === 'iron') {
      freq = 140 + norm * 140;
      peak = 0.055 * norm;
    } else if (ballType === 'balloon') {
      freq = 640 + norm * 340;
      peak = 0.015 * norm;
    }

    this.rollNodes.filter.frequency.setTargetAtTime(freq, now, 0.04);
    this.rollNodes.gain.gain.setTargetAtTime(peak, now, 0.04);
  }

  stopRollSound() {
    if (!this.rollNodes || !this.ctx) return;
    try {
      this.rollNodes.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02);
    } catch {
      // ignore
    }
  }

  _jitter(val, ratio = 0.05) {
    return val * (1 + (Math.random() * 2 - 1) * ratio);
  }

  _tone(freqStart, freqEnd, durationSec, type = 'sine', gainPeak = 0.14, delaySec = 0, jitterRatio = 0.04) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.sfxBus) return;
    const now = this.ctx.currentTime + delaySec;
    const f0 = jitterRatio > 0 ? this._jitter(freqStart, jitterRatio) : freqStart;
    const f1 = jitterRatio > 0 ? this._jitter(freqEnd, jitterRatio) : freqEnd;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), now);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + durationSec + 0.025);
  }

  _noiseBurst(durationSec, filterType = 'bandpass', freq = 900, gainPeak = 0.08, delaySec = 0, Q = 1.2) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.sfxBus || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + delaySec;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.value = Q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    src.start(now);
    src.stop(now + durationSec + 0.02);
  }

  playUiHover() {
    this._tone(580, 680, 0.045, 'sine', 0.055, 0, 0.02);
  }

  playUiClick() {
    this._tone(420, 640, 0.065, 'triangle', 0.09, 0, 0.02);
    this._noiseBurst(0.03, 'highpass', 2200, 0.03);
  }

  playJump(ballType = 'flesh') {
    if (ballType === 'balloon') {
      this._tone(360, 780, 0.16, 'sine', 0.13);
      this._noiseBurst(0.08, 'highpass', 1800, 0.03);
    } else if (ballType === 'iron') {
      this._tone(180, 340, 0.13, 'triangle', 0.15);
      this._noiseBurst(0.06, 'lowpass', 520, 0.07);
    } else {
      this._tone(270, 610, 0.15, 'triangle', 0.14);
      this._tone(150, 260, 0.08, 'sine', 0.07);
    }
  }

  playSwim() {
    this._tone(240, 520, 0.12, 'sine', 0.11);
    this._tone(440, 760, 0.09, 'sine', 0.06, 0.04);
    this._noiseBurst(0.11, 'bandpass', 620, 0.045, 0, 2.2);
  }

  playSplash() {
    this._noiseBurst(0.24, 'bandpass', 780, 0.11, 0, 1.1);
    this._tone(220, 480, 0.14, 'sine', 0.08, 0.02);
  }

  playBumper() {
    this._tone(440, 980, 0.16, 'triangle', 0.15);
    this._tone(660, 1320, 0.14, 'sine', 0.09, 0.03);
  }

  playCrumble() {
    this._tone(200, 82, 0.15, 'sawtooth', 0.08);
    this._noiseBurst(0.18, 'bandpass', 540, 0.11, 0, 1.0);
  }

  playBounce(intensity = 0.5, ballType = 'flesh') {
    const peak = Math.min(0.16, 0.045 + intensity * 0.11);
    if (ballType === 'iron') {
      this._tone(95, 55, 0.14, 'triangle', peak * 1.15);
      this._noiseBurst(0.09, 'lowpass', 420, peak * 0.7);
      return;
    }
    if (ballType === 'balloon') {
      this._tone(210 + intensity * 40, 390 + intensity * 120, 0.12, 'sine', peak * 0.85);
      return;
    }
    const fStart = 120 + intensity * 35;
    const fEnd = 215 + intensity * 125;
    this._tone(fStart, fEnd, 0.11, 'sine', peak);
    this._noiseBurst(0.045, 'lowpass', 650, peak * 0.35);
  }

  playGroundPoundStart() {
    this._tone(520, 240, 0.12, 'triangle', 0.14, 0, 0.02);
    this._tone(880, 440, 0.1, 'sine', 0.09, 0.02, 0.02);
  }

  playGroundPoundLand() {
    this._tone(135, 36, 0.32, 'sine', 0.24, 0, 0.02);
    this._tone(210, 58, 0.24, 'triangle', 0.16, 0, 0.03);
    this._noiseBurst(0.28, 'lowpass', 680, 0.19, 0, 0.8);
    this.playIronClink();
  }

  playShatter() {
    this._noiseBurst(0.24, 'bandpass', 1200, 0.14, 0, 0.9);
    this._tone(340, 110, 0.16, 'square', 0.09, 0);
    this._tone(220, 75, 0.18, 'triangle', 0.1, 0.04);
  }

  playSpring() {
    this._tone(230, 920, 0.25, 'triangle', 0.17);
    this._tone(340, 1080, 0.19, 'sine', 0.09, 0.03);
  }

  playStar() {
    const nowMs = Date.now();
    if (nowMs - this.lastStarTimeMs < 3800) {
      this.starCombo = Math.min(6, this.starCombo + 1);
    } else {
      this.starCombo = 0;
    }
    this.lastStarTimeMs = nowMs;
    const semitone = [0, 2, 4, 5, 7, 9, 12][this.starCombo] || 0;
    const mult = Math.pow(2, semitone / 12);
    this._tone(660 * mult, 880 * mult, 0.09, 'sine', 0.13, 0, 0.01);
    this._tone(990 * mult, 1320 * mult, 0.18, 'triangle', 0.12, 0.065, 0.01);
  }

  playStomp() {
    this._tone(240, 95, 0.12, 'square', 0.11, 0);
    this._tone(380, 680, 0.13, 'triangle', 0.11, 0.035);
    this._noiseBurst(0.08, 'bandpass', 900, 0.08);
  }

  playBossHit() {
    this._tone(160, 58, 0.28, 'sawtooth', 0.15, 0);
    this._tone(480, 220, 0.22, 'triangle', 0.14, 0.03);
    this._noiseBurst(0.24, 'bandpass', 620, 0.15);
  }

  playBossRoar() {
    this._tone(145, 72, 0.45, 'sawtooth', 0.14, 0, 0.02);
    this._tone(110, 54, 0.48, 'square', 0.09, 0.05, 0.02);
    this._noiseBurst(0.38, 'lowpass', 420, 0.12);
  }

  playBossDefeat() {
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._tone(f, f * 1.02, 0.22, 'triangle', 0.14, idx * 0.07, 0);
    });
    this._noiseBurst(0.45, 'lowpass', 720, 0.16, 0);
  }

  playMedalPop(index = 0) {
    const freqs = [587.33, 783.99, 1046.5];
    const base = freqs[Math.min(freqs.length - 1, index)];
    this._tone(base, base * 1.25, 0.18, 'triangle', 0.14, 0, 0);
    this._tone(base * 1.5, base * 1.52, 0.22, 'sine', 0.09, 0.05, 0);
  }

  playSwitch(opened) {
    if (opened) {
      this._tone(440, 660, 0.12, 'triangle', 0.12);
      this._noiseBurst(0.05, 'highpass', 1400, 0.04);
    } else {
      this._tone(420, 260, 0.12, 'triangle', 0.08);
    }
  }

  playCheckpoint() {
    this._tone(523, 523, 0.09, 'triangle', 0.12, 0, 0);
    this._tone(659, 659, 0.09, 'triangle', 0.12, 0.08, 0);
    this._tone(784, 1046, 0.22, 'triangle', 0.13, 0.16, 0);
  }

  playHurt() {
    this._tone(190, 72, 0.22, 'sawtooth', 0.13);
    this._noiseBurst(0.14, 'lowpass', 580, 0.1);
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._tone(f, f * 1.01, 0.22, 'triangle', 0.14, idx * 0.085, 0);
    });
  }

  playBallSwitch(ballType) {
    if (ballType === 'balloon') {
      this._tone(420, 880, 0.14, 'sine', 0.13);
      this._tone(640, 1040, 0.09, 'sine', 0.07, 0.04);
    } else if (ballType === 'iron') {
      this._tone(190, 145, 0.18, 'square', 0.09);
      this._tone(520, 390, 0.22, 'triangle', 0.1, 0.01);
    } else {
      this._tone(240, 440, 0.12, 'triangle', 0.12);
    }
  }

  playBallPickup(ballType) {
    const notes = ballType === 'balloon'
      ? [523, 698, 987, 1318]
      : ballType === 'iron'
        ? [262, 330, 392, 523]
        : [392, 523, 659, 784];
    notes.forEach((f, idx) => {
      this._tone(f, f * 1.02, 0.16, idx === 0 ? 'triangle' : 'sine', 0.13, idx * 0.065, 0);
    });
  }

  playIronClink() {
    this._tone(980, 620, 0.09, 'triangle', 0.09);
    this._tone(1480, 1120, 0.11, 'sine', 0.06, 0.01);
  }

  playKey() {
    this._tone(587, 880, 0.11, 'triangle', 0.13, 0, 0);
    this._tone(880, 1174, 0.14, 'sine', 0.11, 0.07, 0);
    this._tone(1174, 1568, 0.22, 'sine', 0.1, 0.14, 0);
  }

  playGateUnlock() {
    this._tone(220, 330, 0.18, 'triangle', 0.14, 0, 0);
    this._tone(330, 440, 0.18, 'triangle', 0.13, 0.1, 0);
    this._tone(440, 659, 0.26, 'sine', 0.13, 0.2, 0);
  }

  playPortal() {
    this._tone(340, 1020, 0.16, 'sine', 0.12, 0);
    this._tone(880, 420, 0.18, 'triangle', 0.09, 0.08);
  }
}

export const synthAudio = new SynthAudio();
