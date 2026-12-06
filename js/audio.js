/* E2 Weird World 3D — Rich Web Audio BGM, Ambience & SFX */
window.WWAudio = (() => {
  const soundtrack = new Audio('assets/audio/fairy-adventure.ogg');
  soundtrack.loop = true; soundtrack.volume = .24;
  let soundtrackReady = false;
  soundtrack.addEventListener('playing', () => { soundtrackReady = true; });
  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let muted = false;
  let currentTrack = 'hub';
  let seqTimer = null;
  let stepIdx = 0;
  let engineOsc = null;
  let engineGain = null;
  let windGain=null,windFilter=null;

  const TRACKS = {
    hub: {
      bpm: 118,
      wave: 'triangle',
      bassWave: 'sine',
      notes: [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 659.25, 523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25, 392.0],
      bass:  [130.81, 0, 196.0, 0, 146.83, 0, 196.0, 0, 174.61, 0, 130.81, 0, 196.0, 0, 130.81, 0]
    },
    town: {
      bpm: 112,
      wave: 'square',
      bassWave: 'triangle',
      notes: [440, 554.37, 659.25, 554.37, 493.88, 659.25, 739.99, 659.25, 587.33, 739.99, 880, 739.99, 659.25, 554.37, 440, 0],
      bass:  [110, 0, 164.81, 0, 123.47, 0, 185.0, 0, 146.83, 0, 220, 0, 164.81, 0, 110, 0]
    },
    toast: {
      bpm: 128,
      wave: 'triangle',
      bassWave: 'triangle',
      notes: [587.33, 739.99, 880, 739.99, 987.77, 880, 739.99, 587.33, 659.25, 783.99, 987.77, 783.99, 880, 739.99, 587.33, 0],
      bass:  [146.83, 220, 146.83, 220, 196.0, 293.66, 196.0, 293.66, 164.81, 246.94, 164.81, 246.94, 146.83, 0, 146.83, 0]
    },
    library: {
      bpm: 92,
      wave: 'sine',
      bassWave: 'sine',
      notes: [523.25, 622.25, 783.99, 932.33, 783.99, 622.25, 587.33, 783.99, 523.25, 698.46, 880, 1046.5, 932.33, 783.99, 622.25, 523.25],
      bass:  [130.81, 0, 0, 196.0, 116.54, 0, 0, 174.61, 130.81, 0, 0, 174.61, 155.56, 0, 196.0, 0],
      procedural: true,
      arpeggio: [1046.5, 783.99, 622.25, 783.99, 932.33, 783.99, 622.25, 783.99, 1046.5, 880, 698.46, 880, 1174.66, 932.33, 783.99, 932.33],
      pad: [261.63, 0, 0, 0, 233.08, 0, 0, 0, 196, 0, 0, 0, 174.61, 0, 0, 0]
    },
    sea: {
      bpm: 104,
      wave: 'sine',
      bassWave: 'triangle',
      notes: [659.25, 783.99, 987.77, 783.99, 880, 659.25, 587.33, 659.25, 523.25, 659.25, 783.99, 659.25, 587.33, 493.88, 523.25, 0],
      bass:  [130.81, 0, 196.0, 130.81, 174.61, 0, 196.0, 0, 146.83, 0, 196.0, 0, 130.81, 0, 196.0, 0]
    },
    dragon: {
      bpm: 124,
      wave: 'sawtooth',
      bassWave: 'sawtooth',
      notes: [440, 523.25, 659.25, 880, 783.99, 659.25, 587.33, 659.25, 440, 587.33, 698.46, 880, 987.77, 880, 783.99, 659.25],
      bass:  [110, 110, 164.81, 164.81, 146.83, 146.83, 130.81, 196.0, 110, 110, 174.61, 174.61, 196.0, 196.0, 164.81, 164.81]
    },
    space: {
      bpm: 100,
      wave: 'sine',
      bassWave: 'sine',
      notes: [587.33, 880, 1174.66, 880, 659.25, 987.77, 1318.5, 987.77, 523.25, 783.99, 1046.5, 783.99, 493.88, 739.99, 987.77, 739.99],
      bass:  [146.83, 0, 220, 0, 164.81, 0, 246.94, 0, 130.81, 0, 196.0, 0, 123.47, 0, 185.0, 0]
    },
    storm: {
      bpm: 132,
      wave: 'sawtooth',
      bassWave: 'triangle',
      notes: [392, 466.16, 587.33, 466.16, 523.25, 622.25, 783.99, 622.25, 392, 466.16, 698.46, 587.33, 523.25, 466.16, 392, 0],
      bass:  [98, 98, 146.83, 98, 130.81, 130.81, 196, 130.81, 98, 98, 174.61, 146.83, 130.81, 116.54, 98, 0]
    }
  };

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.75;
      musicGain.gain.value = 0.24;
      sfxGain.gain.value = 0.55;
      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, dest, delay = 0, slideTo = null) {
    const c = ensure();
    if (!c || !freq) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(dest || sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noiseBurst(dur, filterFreq, vol, delay = 0) {
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = filterFreq;
    const g = c.createGain();
    const t = c.currentTime + delay;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(sfxGain);
    src.start(t);
  }

  function startMusic(trackKey) {
    if (trackKey) currentTrack = TRACKS[trackKey] ? trackKey : 'hub';
    ensure();
    if (seqTimer) clearInterval(seqTimer);
    const tr = TRACKS[currentTrack] || TRACKS.hub;
    if(tr.procedural){soundtrack.pause();soundtrackReady=false;}else soundtrack.play().catch(() => { soundtrackReady = false; });
    const stepMs = (60 / tr.bpm / 2) * 1000;
    seqTimer = setInterval(() => {
      if (muted || soundtrackReady || !ctx || ctx.state !== 'running') return;
      const t = TRACKS[currentTrack] || TRACKS.hub;
      const i = stepIdx % t.notes.length;
      const n = t.notes[i];
      const b = t.bass[i];
      if (n) tone(n, stepMs / 1000 * 0.9, t.wave, 0.14, musicGain);
      if (b) tone(b, stepMs / 1000 * 1.4, t.bassWave, 0.18, musicGain);
      if (t.arpeggio?.[i]) tone(t.arpeggio[i], stepMs / 1000 * 0.58, 'sine', 0.055, musicGain);
      if (t.pad?.[i]) tone(t.pad[i], stepMs / 1000 * 3.5, 'triangle', 0.045, musicGain);
      if (currentTrack === 'library' && i % 8 === 4) tone(1567.98, stepMs / 1000 * 1.8, 'sine', 0.025, musicGain);
      if (i % 4 === 0) tone(65, 0.07, 'sine', 0.16, musicGain, 0, 32);
      if (i % 4 === 2) noiseBurst(0.04, 3200, 0.04);
      stepIdx++;
    }, stepMs);
  }

  // Pause the soundtrack when the tab / phone app is in the background, resume when it comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { soundtrack.pause(); if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }
    else if (seqTimer) { if (!muted && !TRACKS[currentTrack]?.procedural) soundtrack.play().catch(() => { soundtrackReady = false; }); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); }
  });

  function setTrack(key) {
    if (key === currentTrack && seqTimer) return;
    currentTrack = TRACKS[key] ? key : 'hub';
    stepIdx = 0;
    if (ctx) startMusic(currentTrack);
  }

  function setMuted(m) {
    muted = !!m;
    soundtrack.muted = muted;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.75, ctx.currentTime, 0.05);
    }
    return muted;
  }

  function isMuted() { return muted; }

  function updateEngine(active, speedRatio) {
    if (muted || !ctx || ctx.state !== 'running' || !active) {
      if (engineGain && ctx) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      return;
    }
    if (!engineOsc) {
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 75;
      engineGain.gain.value = 0;
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 420;
      engineOsc.connect(flt);
      flt.connect(engineGain);
      engineGain.connect(sfxGain);
      engineOsc.start();
    }
    const targetFreq = 72 + Math.min(1.6, speedRatio) * 115;
    engineOsc.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.06);
    engineGain.gain.setTargetAtTime(0.08 + Math.min(1, speedRatio) * 0.07, ctx.currentTime, 0.06);
  }

  function updateWind(active,ratio){
    if(!ctx||ctx.state!=='running')return;
    if(active&&!muted&&!windGain){
      const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.45;
      const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
      windFilter=ctx.createBiquadFilter();windFilter.type='lowpass';windFilter.frequency.value=800;
      windGain=ctx.createGain();windGain.gain.value=0;source.connect(windFilter);windFilter.connect(windGain);windGain.connect(sfxGain);source.start();
    }
    if(windGain){const r=Math.min(1.5,Math.max(0,ratio));windGain.gain.setTargetAtTime(active&&!muted?r*.16:0,ctx.currentTime,.3);windFilter.frequency.setTargetAtTime(450+r*1500,ctx.currentTime,.25);}
  }

  const sfx = {
    click() { tone(660, 0.05, 'sine', 0.18); },
    step() { noiseBurst(0.035, 650, 0.06); },
    jump() { tone(240, 0.16, 'triangle', 0.22, sfxGain, 0, 520); },
    land() { tone(110, 0.09, 'sine', 0.2, sfxGain, 0, 55); },
    mount() { tone(330, 0.08, 'triangle', 0.22); tone(494, 0.12, 'triangle', 0.22, sfxGain, 0.06); },
    dismount() { tone(440, 0.08, 'triangle', 0.2); tone(293, 0.12, 'triangle', 0.2, sfxGain, 0.06); },
    boost() {
      noiseBurst(0.28, 1800, 0.18);
      tone(140, 0.28, 'sawtooth', 0.16, sfxGain, 0, 380);
    },
    ramp() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => tone(f, 0.22, 'triangle', 0.2, sfxGain, idx * 0.045));
    },
    dragon() {
      tone(130, 0.42, 'sawtooth', 0.24, sfxGain, 0, 72);
      noiseBurst(0.35, 900, 0.16, 0.05);
    },
    flap() { noiseBurst(0.14, 500, 0.12); tone(160, 0.12, 'sine', 0.1, sfxGain, 0, 100); },
    gravity() {
      tone(620, 0.28, 'sine', 0.22, sfxGain, 0, 180);
      tone(220, 0.28, 'triangle', 0.18, sfxGain, 0.04, 740);
    },
    catapult() {
      tone(180, 0.35, 'triangle', 0.26, sfxGain, 0, 720);
      noiseBurst(0.18, 1400, 0.15);
    },
    reward() {
      [587.33, 739.99, 880, 1174.66].forEach((f, idx) => tone(f, 0.18, 'triangle', 0.22, sfxGain, idx * 0.07));
    },
    portal() {
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => tone(f, 0.2, 'sine', 0.18, sfxGain, idx * 0.05));
    },
    chat() { tone(784, 0.06, 'sine', 0.15); tone(987.77, 0.09, 'sine', 0.15, sfxGain, 0.05); }
  };

  const status = () => ({ musicPlaying: !soundtrack.paused, readyState: soundtrack.readyState, error: soundtrack.error?.message || null, context: ctx?.state, muted });
  return { status, ensure, startMusic, setTrack, setMuted, isMuted, updateEngine, updateWind, sfx };
})();
