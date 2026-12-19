// Wind is the engine note: pitch and volume follow airspeed, chime on
// delivery, variometer beeps in a thermal. Master gain owns mute/pause so
// every cue (wind, chimes, beeps) obeys one switch.
HP.Sound = function () {
  let ctx = null, master = null, windGain = null, windFilter = null;
  let muted = false, paused = false, lastBeep = 0, lastStallTone = 0;
  function ensure() {
    if (ctx) { if (ctx.state === "suspended" && !paused) ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(ctx.destination);
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      const rng = HP.makeRng(424242);            // seeded: same wind every run
      let last = 0;
      for (let i = 0; i < len; i++) { last = last * 0.96 + (rng() * 2 - 1) * 0.14; data[i] = last * 2.4; }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      windFilter = ctx.createBiquadFilter(); windFilter.type = "bandpass"; windFilter.frequency.value = 620;
      windGain = ctx.createGain(); windGain.gain.value = 0.0;
      src.connect(windFilter).connect(windGain).connect(master);
      src.start();
    } catch (e) { ctx = null; }
  }
  function tone(freq, at, dur, vol, type) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    o.connect(g).connect(master);
    o.start(at); o.stop(at + dur + 0.05);
  }
  const CUES = {
    letter:    [[784, 0], [1047, 0.14], [1319, 0.28]],
    bad:       [[330, 0], [262, 0.14]],
    wrong:     [[392, 0], [392, 0.16]],
    strip:     [[523, 0], [659, 0.13], [784, 0.26]],
    relaunch:  [[440, 0], [587, 0.12], [880, 0.24]],
    rival:     [[988, 0], [740, 0.13]],
    thermal:   [[880, 0], [1175, 0.1]]
  };
  return {
    start: ensure,
    get muted() { return muted; },
    setMuted(m) {
      muted = !!m;
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.03);
      return muted;
    },
    toggleMute() { ensure(); return this.setMuted(!muted); },
    setPaused(p) {
      paused = !!p;
      if (!ctx) return;
      if (paused) ctx.suspend(); else ctx.resume();
    },
    update(st) {
      if (!ctx || paused) return;
      const t = ctx.currentTime;
      const parked = !!st.strip && st.strip.phase !== "launch";
      windGain.gain.setTargetAtTime(
        parked ? 0.012 : HP.clamp((st.speedKt - 40) / 260, 0.015, 0.4), t, 0.12);
      windFilter.frequency.setTargetAtTime(380 + st.speedKt * 5.2, t, 0.12);
      // Variometer: faster, higher beeps the stronger the lift.
      if (st.inThermal && st.varioFpm > 120) {
        const interval = HP.clamp(0.62 - st.varioFpm / 2600, 0.18, 0.6);
        if (t - lastBeep > interval) {
          lastBeep = t;
          tone(720 + HP.clamp(st.varioFpm, 0, 1400) * 0.45, t, 0.09, 0.045);
        }
      }
      if (st.stalled && t - lastStallTone > 0.55) {
        lastStallTone = t;
        tone(196, t, 0.16, 0.07, "triangle");
      }
    },
    cue(name) {
      ensure(); if (!ctx || paused) return;
      const notes = CUES[name] || CUES.letter;
      notes.forEach(([f, off]) => tone(f, ctx.currentTime + off, 0.5, 0.15));
    },
    chime(good) { this.cue(good ? "letter" : "bad"); }
  };
};
