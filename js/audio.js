// Fully procedural sound: wind, a low drone, footsteps. No audio files needed.
export class Sound {
  init() {
    if (this.ctx) return;
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;

    const wind = c.createBufferSource(); wind.buffer = buf; wind.loop = true;
    const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 0.6;
    const wg = c.createGain(); wg.gain.value = 0.14;
    wind.connect(wf).connect(wg).connect(c.destination); wind.start();
    const lfo = c.createOscillator(); lfo.frequency.value = 0.12;
    const lg = c.createGain(); lg.gain.value = 0.08;
    lfo.connect(lg).connect(wg.gain); lfo.start();

    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 46;
    const of = c.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 120;
    const og = c.createGain(); og.gain.value = 0.025;
    o.connect(of).connect(og).connect(c.destination); o.start();
  }

  setActive(on) {
    if (!this.ctx) return;
    on ? this.ctx.resume() : this.ctx.suspend();
  }

  step(sprint) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = sprint ? 900 : 600;
    const g = c.createGain();
    g.gain.setValueAtTime(sprint ? 0.25 : 0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    s.connect(f).connect(g).connect(c.destination);
    s.start(t, Math.random()); s.stop(t + 0.14);
  }
}
