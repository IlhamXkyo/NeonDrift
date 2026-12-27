/**
 * NeonDrift: Procedural Web Audio Sound FX & In-Car Radio
 * Real-time synthesized audio with zero external mp3 files.
 */

class SoundSystem {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.masterGain = null;

    // Engine sound nodes
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;

    // Tire screech nodes
    this.skidSource = null;
    this.skidFilter = null;
    this.skidGain = null;

    // Lo-fi radio nodes
    this.radioInterval = null;
    this.radioGain = null;

    // Musical scale for night drive groove (A Minor / C Major)
    // Low, mellow jazz-chords for late night highway cruising
    this.chords = [
      [220.00, 261.63, 329.63, 392.00], // Am7
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [261.63, 329.63, 392.00, 493.88], // Cmaj7
      [196.00, 246.94, 293.66, 349.23]  // G7
    ];
    this.chordStep = 0;
  }

  async init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    // Master
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.7, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    // Setup Engine Synth
    this.setupEngine();

    // Setup Tire Skid Synth
    this.setupTireSkid();

    // Setup Radio
    this.setupRadio();
  }

  setupEngine() {
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.setValueAtTime(0.12, this.ctx.currentTime);

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(180, this.ctx.currentTime);
    this.engineFilter.Q.setValueAtTime(3.0, this.ctx.currentTime);

    // Dual sawtooth oscillators for aggressive sport engine rumble
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.setValueAtTime(45, this.ctx.currentTime);

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.setValueAtTime(90, this.ctx.currentTime);

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc1.start();
    this.engineOsc2.start();
  }

  setupTireSkid() {
    // Generate 2 seconds of white noise buffer for screech
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    this.skidSource = this.ctx.createBufferSource();
    this.skidSource.buffer = noiseBuffer;
    this.skidSource.loop = true;

    this.skidFilter = this.ctx.createBiquadFilter();
    this.skidFilter.type = 'bandpass';
    this.skidFilter.frequency.setValueAtTime(1200, this.ctx.currentTime);
    this.skidFilter.Q.setValueAtTime(4.5, this.ctx.currentTime);

    this.skidGain = this.ctx.createGain();
    this.skidGain.gain.setValueAtTime(0, this.ctx.currentTime);

    this.skidSource.connect(this.skidFilter);
    this.skidFilter.connect(this.skidGain);
    this.skidGain.connect(this.masterGain);

    this.skidSource.start();
  }

  setupRadio() {
    this.radioGain = this.ctx.createGain();
    this.radioGain.gain.setValueAtTime(0.18, this.ctx.currentTime);
    this.radioGain.connect(this.masterGain);

    // Lookahead scheduler driven by AudioContext.currentTime to avoid JS timer jitter.
    this.nextBeatTime = this.ctx.currentTime + 0.05;
    const scheduleAheadTime = 0.15;

    const scheduler = () => {
      if (!this.ctx) return;

      if (this.ctx.state === 'running') {
        while (this.nextBeatTime < this.ctx.currentTime + scheduleAheadTime) {
          if (!this.isMuted) {
            const t = this.nextBeatTime;
            this.playKick(t);
            this.playHiHat(t + 0.25);
            this.playHiHat(t + 0.5);
            this.playHiHat(t + 0.75);
            this.playChord(this.chords[this.chordStep], t);
          }
          this.chordStep = (this.chordStep + 1) % this.chords.length;
          this.nextBeatTime += 1.0;
        }
      } else {
        this.nextBeatTime = this.ctx.currentTime + 0.05;
      }

      this.radioInterval = setTimeout(scheduler, 40);
    };

    scheduler();
  }

  playKick(time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(130, time);
    osc.frequency.exponentialRampToValueAtTime(35, time + 0.15);
    gain.gain.setValueAtTime(0.25, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    osc.connect(gain);
    gain.connect(this.radioGain);
    osc.start(time);
    osc.stop(time + 0.22);
  }

  playHiHat(time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(8000, time);
    gain.gain.setValueAtTime(0.025, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    osc.connect(gain);
    gain.connect(this.radioGain);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  playChord(frequencies, time) {
    frequencies.forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.035, time + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.8);
      osc.connect(gain);
      gain.connect(this.radioGain);
      osc.start(time);
      osc.stop(time + 1.9);
    });
  }

  updateEngine(speedKmh, isBoosting) {
    if (!this.ctx || this.isMuted) return;

    // Calculate simulated RPM based on speed and gears
    const speedRatio = Math.min(speedKmh / 240, 1.0);
    const baseFreq = 40 + speedRatio * 85 + (isBoosting ? 25 : 0);
    const filterCutoff = 180 + speedRatio * 900 + (isBoosting ? 300 : 0);

    const now = this.ctx.currentTime;
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(filterCutoff, now, 0.08);
  }

  updateSkid(intensity) {
    if (!this.ctx) return;
    const targetGain = this.isMuted ? 0 : Math.min(intensity * 0.22, 0.25);
    this.skidGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
  }

  silenceEffects() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.skidGain) this.skidGain.gain.setTargetAtTime(0, now, 0.03);
    if (this.engineOsc1) this.engineOsc1.frequency.setTargetAtTime(40, now, 0.08);
    if (this.engineOsc2) this.engineOsc2.frequency.setTargetAtTime(80, now, 0.08);
    if (this.engineFilter) this.engineFilter.frequency.setTargetAtTime(180, now, 0.08);
  }

  playNearMiss() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1760, now + 0.2);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playTurboBlowOff() {
    if (!this.ctx || this.isMuted) return;
    // Characteristic turbo flutter sound
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.25);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playCrash() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Deep crunch impact
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(20, now + 0.6);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.75);
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.ctx && this.masterGain) {
      if (!this.isMuted && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.7, this.ctx.currentTime, 0.05);
    }
    return !this.isMuted;
  }

  cleanup() {
    if (this.radioInterval !== null) {
      clearTimeout(this.radioInterval);
      this.radioInterval = null;
    }
    if (this.masterGain) {
      this.masterGain.disconnect();
      this.masterGain = null;
    }
    if (this.ctx) {
      if (this.ctx.state !== 'closed') {
        this.ctx.close();
      }
      this.ctx = null;
    }
  }
}

window.SoundSystem = SoundSystem;
