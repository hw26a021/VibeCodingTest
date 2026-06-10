// Responsive, lightweight and pure Web Audio API synthesizer for retro tactical sounds.

class SoundSynthesizer {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  private initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private playTone(
    freqs: number[],
    durations: number[],
    type: OscillatorType = 'sine',
    volume: number = 0.1,
    slide: boolean = false
  ) {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const gainNode = this.ctx.createGain();
      gainNode.gain.setValueAtTime(0, now);
      gainNode.connect(this.ctx.destination);

      let time = now;
      freqs.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        osc.type = type;
        osc.connect(gainNode);

        const duration = durations[idx] || 0.1;

        if (idx === 0) {
          osc.frequency.setValueAtTime(freq, time);
          gainNode.gain.linearRampToValueAtTime(volume, time + 0.02);
        } else if (slide) {
          osc.frequency.exponentialRampToValueAtTime(freq, time);
        } else {
          osc.frequency.setValueAtTime(freq, time);
        }

        osc.start(time);
        osc.stop(time + duration);
        time += duration;

        // Cleanup
        setTimeout(() => {
          osc.disconnect();
        }, (time - now + 0.5) * 1000);
      });

      gainNode.gain.setValueAtTime(volume, time - 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, time);

      setTimeout(() => {
        gainNode.disconnect();
      }, (time - now + 0.5) * 1000);
    } catch (e) {
      console.warn('Audio play error:', e);
    }
  }

  playClick() {
    this.playTone([600, 1200], [0.03, 0.03], 'sine', 0.08);
  }

  playDeploy() {
    // Cyber hum/upgrade sound
    this.playTone([180, 240, 360], [0.08, 0.08, 0.15], 'triangle', 0.12);
  }

  playCapture() {
    // Cheerful arpeggio
    this.playTone([261.63, 329.63, 392.00, 523.25], [0.1, 0.1, 0.1, 0.25], 'sine', 0.15);
  }

  playFlagCaptured() {
    // Flag celebration fanfare!
    this.playTone([392.00, 392.00, 523.25, 659.25, 783.99], [0.12, 0.12, 0.12, 0.12, 0.35], 'triangle', 0.18);
  }

  playBattle() {
    // Explosive noise-like crash
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const bufferSize = this.ctx.sampleRate * 0.3; // 300ms
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      // Fill buffer with random noise filtered for explosion feel
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noiseNode = this.ctx.createBufferSource();
      noiseNode.buffer = buffer;

      // Filter to make it warmer / more explosive
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.exponentialRampToValueAtTime(80, now + 0.25);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

      noiseNode.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noiseNode.start(now);
      noiseNode.stop(now + 0.35);

      // Add a metallic laser sweep over the top
      this.playTone([400, 100], [0.2], 'sawtooth', 0.08, true);
    } catch (e) {
      console.warn('Explosion synth error:', e);
    }
  }

  playSuccess() {
    // Major chord sweep (C major)
    this.playTone([523.25, 659.25, 783.99, 1046.50], [0.15, 0.15, 0.15, 0.4], 'sine', 0.2);
  }

  playDefeat() {
    // Sad downward slope
    this.playTone([392.00, 349.23, 311.13, 220.00], [0.18, 0.18, 0.18, 0.5], 'triangle', 0.2, true);
  }
}

export const sound = new SoundSynthesizer();
