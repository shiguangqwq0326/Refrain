// 《Refrain》序章 · 雨廊
// The simulation owns the only beat clock. Audio is a listener, never a trigger.
(() => {
  'use strict';

  const R = globalThis.Refrain ||= {};
  const beat = 0.75;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = (a, b, x) => {
    const f = clamp((x - a) / (b - a));
    return f * f * (3 - 2 * f);
  };
  function stream(seed) {
    return () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };
  }

  // A struck tine, wooden bar or reed. Each vibrational mode has an independent
  // attack, decay, tuning and phase. Use a damped rotation instead of a wavetable.
  function instrument(ctx, root, seconds, modes) {
    const rate = 24000;
    const buffer = ctx.createBuffer(1, Math.ceil(rate * seconds), rate);
    const out = buffer.getChannelData(0);
    for (const [ratio, level, decay, rise, phase = 0] of modes) {
      const angle = 2 * Math.PI * hz(root) * ratio / rate;
      const damp = Math.exp(-1 / (rate * decay));
      const a = Math.cos(angle) * damp, b = Math.sin(angle) * damp;
      const attack = Math.exp(-1 / (rate * rise));
      let x = level * Math.cos(phase), y = level * Math.sin(phase), ramp = 1;
      const n = Math.min(out.length, Math.ceil(7.5 * decay * rate));
      for (let i = 0; i < n; ++i) {
        out[i] += y * (1 - ramp);
        const t = x * a - y * b;
        y = x * b + y * a;
        x = t;
        ramp *= attack;
      }
    }
    const tail = Math.floor(rate * .18);
    for (let i = 0; i < tail; ++i) out[out.length - 1 - i] *= i / tail;
    return { buffer, root };
  }

  // Partials are intentionally a little inharmonic. Only this stop plays before
  // the gate. The softer, lower wooden answer belongs to the gallery beyond it.
  function samples(ctx) {
    const glass = instrument(ctx, 74, 4.25, [
      [1, .62, .78, .006], [.9979, .23, 1.07, .012, .48],
      [.505, .083, .11, .009, .64], [1.003, .09, .43, .007, -.3],
      [2.002, .27, .42, .003, 1], [2.008, .11, .71, .012, 1.8],
      [2.694, .052, .32, .003], [3.008, .148, .16, .004, .32],
      [4.026, .083, .21, .001, .7], [5.07, .052, .075, .002],
      [6.13, .031, .13, .002, 1.4], [7.28, .027, .07, .001]
    ]);
    const wood = instrument(ctx, 62, 1.9, [
      [1, .87, .26, .003], [2.004, .19, .088, .002],
      [3.98, .46, .058, .001, .3], [4.06, .14, .117, .003],
      [9.67, .11, .024, .0008], [13.15, .05, .01, .0007]
    ]);
    const echo = instrument(ctx, 69, 3.6, [
      [1, .80, .79, .021], [1.0025, .27, .62, .032, .54],
      [2.002, .34, .36, .015], [3, .065, .4, .009, 2],
      [4.02, .053, .13, .005], [5.005, .03, .09, .002, .6]
    ]);
    const random = stream(934821);
    const noise = ctx.createBuffer(1, 48000, 24000);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; ++i) samples[i] = 2 * random() - 1;
    return { glass, wood, echo, noise, impulse: hall(ctx, random) };
  }

  function bank(ctx, prepared) {
    const buffers = prepared?.impulse.sampleRate === ctx.sampleRate ? prepared : samples(ctx);
    const wave = partials => ctx.createPeriodicWave(
      new Float32Array(partials.length + 1), new Float32Array([0, ...partials])
    );
    const cello = wave([1, .56, .38, .14, .18, .067, .091, .09, .044, .038, .027, .025, .024, .013]);
    const flute = wave([1, .23, .078, .024, .016, .01]);
    return { ...buffers, cello, flute };
  }

  // A stereo stone arcade. Near reflections precede the diffuse tail and
  // treble decays sooner. Set the impulse energy explicitly for all sample rates.
  function hall(ctx, random) {
    const rate = ctx.sampleRate;
    const ir = ctx.createBuffer(2, Math.ceil(3.25 * rate), rate);
    const decay = Math.exp(-1 / (.55 * rate));
    const treble = Math.exp(-1 / (.32 * rate));
    const damping = 1 - Math.exp(-10200 / rate);
    for (let ch = 0; ch < 2; ++ch) {
      const out = ir.getChannelData(ch);
      let lo = 0, env = 1, hi = 1, power = 0;
      const start = Math.floor(rate * (.028 + .005 * ch));
      for (let i = start; i < out.length; ++i) {
        const v = random() * 2 - 1;
        lo += damping * (v - lo);
        const s = env * (lo + .58 * hi * (v - lo)) * Math.min(1, (i - start) / (rate * .075));
        power += s * s;
        out[i] = s;
        env *= decay;
        hi *= treble;
      }
      const gain = .7 / Math.sqrt(power);
      for (let i = start; i < out.length; ++i) out[i] *= gain;
      for (const t of [.018, .034, .051, .088, .122]) {
        out[Math.round(rate * (t + random() * .008))] += .21 * (1 - t * 5);
      }
    }
    return ir;
  }

  // Two phrases form a four-bar question and answer. The next pair moves
  // through G minor and a suspended dominant before settling over D.
  // bass, two inner strings, four notes for the wooden bars
  const harmony = [
    [38, 53, 57, 50, 57, 64, 69],
    [34, 50, 57, 53, 62, 65, 69],
    [33, 48, 53, 53, 60, 67, 69],
    [36, 50, 55, 52, 55, 62, 67],
    [31, 46, 53, 50, 58, 62, 69],
    [34, 50, 57, 53, 60, 62, 69],
    [33, 48, 55, 52, 55, 60, 64],
    [38, 50, 57, 50, 57, 62, 65]
  ];
  // Each short, breath-length answer is [eighth, pitch, length in eighths].
  const counterline = [
    [[4, 81, 2.7], [7, 79, 1]],
    [[0, 81, 3.5], [5, 79, 1], [6, 77, 1.7]],
    [[2, 84, 3.4], [6, 81, 1.9]],
    [],
    [[2, 81, 1.7], [4, 86, 1.7], [6, 84, 1.8]],
    [[0, 81, 3], [4, 79, 1.8], [6, 77, 1.4]],
    [[1, 79, 3.5], [5, 81, 1], [6, 84, 1.8]],
    [[0, 81, 5]]
  ];
  // Eighth-note accents, -1 is a rest.
  const figures = [
    [-1, 0, 2, -1, -1, 1, 3, -1], [0, -1, -1, 1, 2, -1, -1, -1],
    [-1, 0, -1, 2, -1, -1, 1, 3], [1, -1, 2, -1, -1, 0, -1, -1],
    [0, -1, -1, 1, 2, -1, 3, -1], [-1, 0, 2, -1, -1, 1, -1, 3],
    [0, -1, -1, 1, -1, 2, 3, -1], [0, -1, 1, -1, -1, -1, -1, -1]
  ];

  class Score {
    constructor() {
      this.ctx = null;
      this.paused = false;
      this.muted = false;
    }

    // Build the longer PCM buffers as plain data during image loading. This
    // opens no audio device, creates no context and cannot play a note.
    prepare() {
      if (this.ctx || this.prepared || !globalThis.AudioBuffer) return;
      try {
        this.prepared = samples({
          sampleRate: 48000,
          createBuffer: (numberOfChannels, length, sampleRate) =>
            new AudioBuffer({ numberOfChannels, length, sampleRate })
        });
      } catch { this.prepared = null; }
    }

    // Only called by a user gesture. Blocked or missing audio cannot stop play.
    unlock() {
      if (this.paused) return false;
      if (!this.ctx || this.ctx.state === 'closed') {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return false;
        try {
          this.ctx = new Audio({ latencyHint: 'interactive' });
          this.bank = bank(this.ctx, this.prepared);
          this.prepared = null;
          this._setup();
        } catch {
          this.ctx?.close().catch(() => {});
          this.ctx = null;
          return false;
        }
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return true;
    }

    mute(value) {
      this.muted = !!value;
      if (this.ctx) this._to(this.output.gain, this.muted ? 0 : 1, .006);
    }

    pause(value) {
      this.paused = !!value;
      if (!this.ctx || this.ctx.state === 'closed') return;
      this.lastTime = -Infinity;
      const change = this.paused ? this.ctx.suspend() : this.ctx.resume();
      change.catch(() => {});
    }

    reset() {
      if (!this.ctx || this.ctx.state === 'closed') return;
      const t = this.ctx.currentTime;
      const old = this.output;
      old.gain.cancelScheduledValues(t);
      old.gain.setTargetAtTime(0, t, .003);
      // Disconnect the old return when its looping bed falls silent. Unlike a
      // wall-clock timeout, this follows the audio clock even across suspension.
      this.wind.addEventListener('ended', () => old.disconnect(), { once: true });
      for (const s of this.sources) s.stop(t + .022);
      this._setup();
    }

    _setup() {
      const c = this.ctx;
      this.sources = new Set();
      this.targets = new WeakMap();
      this.random = stream(94765);
      this.rain = stream(10831);
      this.firstBeat = this.lastBeat = this.lastTime = -Infinity;
      this.gatePlayed = this.finalPlayed = false;
      this.gateRooms = new Set();
      this.foot = 1;
      this.output = this._gain(c.destination, +!this.muted);
      const safety = c.createWaveShaper();
      const curve = new Float32Array(4097);
      for (let i = 0; i < curve.length; ++i) {
        const x = i / 2048 - 1, a = Math.abs(x);
        curve[i] = a < .68 ? x : Math.sign(x) * (.68 + .24 * Math.tanh((a - .68) / .24));
      }
      safety.curve = curve;
      safety.connect(this.output);
      const main = this._filter(safety, 'highpass', 32);
      const room = c.createConvolver();
      room.normalize = false;
      room.buffer = this.bank.impulse;
      room.connect(this._filter(main, 'highpass', 135));
      const channel = (wet, gain = 1) => {
        const fader = this._gain(main, gain);
        fader.connect(this._gain(room, wet));
        return fader;
      };
      this.near = channel(.15);
      this.stone = channel(.36);
      this.air = channel(.12, 0);
      this.petal = channel(.34, 0);
      this.direction = this._pan(this.petal, 0);
      this.distance = this._filter(this.direction, 'lowpass', 2100);
      this.grip = this._gain(this.distance, 1);
      // A second spatial return for the same original part. No extra notes,
      // changes of tempo or duplicated beat callbacks at chamber boundaries.
      this.rootLevel = channel(.34,0);
      this.rootPan = this._pan(this.rootLevel,0);
      this.grip.connect(this._filter(this.rootPan,'lowpass',5550));
      this.gallery = channel(.41, 0);
      this.valley = channel(.52, 0);
      this._weather();
    }

    _gain(to, value) {
      const g = this.ctx.createGain();
      g.gain.value = value;
      g.connect(to);
      return g;
    }
    _pan(to, pan) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      p.connect(to);
      return p;
    }
    _filter(to, type, hz, Q = 0) {
      const f = this.ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = hz;
      f.Q.value = Q;
      f.connect(to);
      return f;
    }
    _to(param, value, tau) {
      if (Math.abs(value - this.targets.get(param)) < .0001) return;
      this.targets.set(param, value);
      param.setTargetAtTime(value, this.ctx.currentTime, tau);
    }
    _start(node, time, end, offset = 0) {
      const playing = this.sources;
      playing.add(node);
      node.onended = () => playing.delete(node);
      if (offset) node.start(time, offset);
      else node.start(time);
      if (end) node.stop(end);
    }

    // Continuous rain on leaves and a slower wind pass on the opposite side.
    _weather() {
      const c = this.ctx;
      for (const [pan, freq, amp, rate, lfo] of [
        [-.66, 2490, .018, .93, .071], [.72, 3680, .014, .79, .053],
        [-.40, 310, .045, .53, .112], [.53, 490, .031, .43, .081]
      ]) {
        const noise = c.createBufferSource();
        noise.buffer = this.bank.noise;
        noise.loop = true;
        noise.playbackRate.value = rate;
        const filter = this._filter(this._pan(this.air, pan), 'bandpass', freq, .87);
        const pulse = c.createOscillator();
        this.wind = pulse;
        pulse.frequency.value = lfo;
        pulse.connect(this._gain(filter.frequency, freq * .28));
        noise.connect(this._gain(filter, amp));
        this._start(noise, c.currentTime, 0, this.random());
        this._start(pulse, c.currentTime);
      }
    }

    update(s) {
      if (!this.ctx || this.paused) return;
      const dx = s.flowerX - s.x;
      const d = Math.hypot(dx, s.flowerY - s.y);
      const near = s.carry ? 1 : clamp((22.7 - d) / 20);
      const volume = near * (.70 + .30 * near);
      const valley = s.finale ? smooth(0, 1.15, s.finaleAge) : 0;
      // Silence the accompaniment for the last part of the *fall*, not
      // while waiting on the lip of the cliff. The impact itself stays dry.
      const hush = !s.finale && s.x > 81.8 ? smooth(-5, -8, s.y) : 0;
      const door = s.opened ? smooth(32, 54, s.x) : 0;
      const duck = 1 - hush * .98;
      const live=!s.life || s.life==='live';
      const blend=s.second&&live?.78:1;
      this._to(this.petal.gain, live ? volume*duck*blend : 0, .036);
      const reach=s.second?clamp((22.7-Math.hypot(s.rootX-s.x,s.rootY-s.y))/20):0;
      this._to(this.rootLevel.gain,reach*(live?.51:1),.06);
      if(s.second) this._to(this.rootPan.pan,.62*Math.tanh((s.rootX-s.x)/11),.073);
      this._to(this.direction.pan, s.carry ? 0 : .62 * Math.tanh(dx / 11), .073);
      this._to(this.distance.frequency, 1600 + 6500 * near, .065);
      this._to(this.gallery.gain, door * (1 - valley) * duck, .046);
      this._to(this.valley.gain, s.finale ? 1 : 0, .032);
      this._to(this.air.gain, (.45 + .20 * door + .16 * valley) *
        (1 - .46 * (s.listen || 0)) * (1 - .7 * hush), .105);
    }

    // Noise through a moving band, shared by felt, cloth, boot sole and grit.
    _brush(to, t, dur, from, toHz, gain, attack = .003, q = 1) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.bank.noise;
      const f = this._filter(to, 'bandpass', from, q);
      f.frequency.setValueAtTime(from, t);
      f.frequency.exponentialRampToValueAtTime(toHz, t + dur);
      const e = this._gain(f, 0);
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(gain * Math.sqrt(1100 / from), t + attack);
      e.gain.exponentialRampToValueAtTime(gain * .007, t + dur * .87);
      e.gain.linearRampToValueAtTime(0, t + dur);
      n.connect(e);
      this._start(n, t, t + dur, this.random() * .92);
    }

    _thump(to, t, from, toHz, dur, gain) {
      const o = this.ctx.createOscillator();
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(toHz, t + dur * .27);
      const e = this._gain(to, 0);
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(gain, t + .003);
      e.gain.exponentialRampToValueAtTime(.00001, t + dur);
      o.connect(e);
      this._start(o, t, t + dur);
    }

    _key(to, t, instrument, note, amp) {
      const n = this.ctx.createBufferSource();
      n.buffer = instrument.buffer;
      n.playbackRate.value = 2 ** ((note - instrument.root + .025 * (this.random() - .5)) / 12);
      n.connect(this._gain(to, amp));
      this._start(n, t);
    }

    // Two slightly different bows breathe around the pitch. Shorter crescendos
    // give the far, high line a flute-like onset rather than another mallet.
    _bow(to, t, note, dur, amp, pan, high = false) {
      const c = this.ctx;
      const path = this._pan(to, pan);
      const env = this._gain(path, 0);
      const rise = Math.min(dur * .28, high ? .24 : .42);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(amp, t + rise);
      env.gain.linearRampToValueAtTime(amp * .73, t + dur * .72);
      env.gain.setTargetAtTime(0, t + dur * .72, Math.min(.28, dur * .28));
      const vibrato = c.createOscillator(), depth = c.createGain();
      vibrato.frequency.value = (high ? 4.8 : 3.95) + .65 * this.random();
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(high ? 7 : 4, t + rise * 1.45);
      vibrato.connect(depth);
      this._start(vibrato, t, t + dur + 1.35);
      if (high) this._brush(path, t, .51, 1770, 2320, .015, .096, .7);
      for (const direction of [-1, 1]) {
        const n = c.createOscillator();
        n.setPeriodicWave(high ? this.bank.flute : this.bank.cello);
        n.frequency.value = hz(note);
        n.detune.setValueAtTime(direction * 3.8 - 5, t);
        n.detune.linearRampToValueAtTime(direction * 2.9, t + .18);
        n.detune.linearRampToValueAtTime(direction * 5.1, t + dur);
        depth.connect(n.detune);
        n.connect(env);
        this._start(n, t, t + dur + 1.35);
      }
    }

    _foot(t, height) {
      const foot = height == null;
      const h = foot ? 0 : clamp(height / 10);
      const force = foot ? .20 + this.random() * .07 + .016 * this.foot : .36 + .64 * Math.sqrt(h);
      const f = .84 + this.random() * .29;
      const to = this._pan(this.near, foot ? .065 * (this.foot *= -1) : 0);
      this._brush(to, t, .095 + .1 * h, 1960 * f, 910, .42 * force);
      this._brush(to, t + .005, .135 + .145 * h, 530 * f, 214, .49 * force, .007, .68);
      this._thump(to, t, 166 * f, 94 - 36 * h, .17 + .40 * h, force * (.14 + .19 * h));
      this._thump(this.stone, t + .007, 318, 289, .31 + .24 * h, .039 * force);
      this._brush(to, t + .035, .18 + this.random() * .12, 3310, 1610, .115 * force, .043);
      if (foot) {
        const toe = t + .022 + this.random() * .026;
        this._brush(to, toe, .094, 1250 * f, 410, .23 * force, .008, .69);
      }
      if (!foot) {
        for (let i = 0; i < 2 + 6 * h; i++) {
          const at = t + .023 + this.random() * (.062 + h * .22);
          this._brush(to, at, .048, 1650 + this.random() * 2800, 900, .11 * force);
        }
      }
    }

    _gate(t, x, x0=R.WORLD?.door.x ?? 55) {
      const separation = x0 - x;
      const to = this._gain(this._pan(this.stone, .55 * Math.tanh(separation / 9)),
        1 - .77 * smooth(4, 24, Math.abs(separation)));
      this._thump(to, t, 132, 63, .54, .19);
      this._brush(to, t, .91, 176, 78, .31, .26, .87);
      this._brush(to, t + .12, .69, 425, 120, .18, .31);
      for (let i = 0; i < 16; ++i) {
        const at = t + .041 * (i + this.random());
        this._brush(to, at, .154, 270 + 390 * this.random(), 220, .07 + .09 * this.random(), .026);
        this._brush(to, at + .028, .093, 1260 + this.random() * 1300, 615, .053, .011);
      }
      this._thump(to, t + .728, 161, 78, .42, .16);
      this._brush(to, t + .732, .27, 1180, 380, .29);
      this._bow(this.gallery, t + .71, 38, 2.36, .067, .18);
    }

    _chord(t) {
      // Immediate heel accent and an open D-A sonority. The conducted part
      // waits for the next beat regardless of where this fall started.
      this._thump(this.stone, t + .006, 92, hz(38), 1.46, .24);
      this._thump(this.stone, t + .011, 154, hz(50), 1.88, .17);
      for (const [offset, note, amp, pan] of [
        [.024, 57, .14, -.21], [.067, 64, .096, .33],
        [.126, 69, .071, -.46], [.222, 74, .054, .49]
      ]) this._key(this._pan(this.stone, pan), t + offset, this.bank.echo, note, amp);
      this._brush(this.stone, t + .012, .94, 2600, 5570, .108, .155, .62);
    }

    _ensemble(t, index, finaleAge) {
      // Reconstruct the bar if the scene is reset or the device becomes
      // available mid-phrase. A beat exactly on the impact belongs to the hit.
      if (this.firstBeat < 0) this.firstBeat = index - Math.max(0, Math.ceil((finaleAge - .001) / beat) - 1);
      const age = index - this.firstBeat;
      const pos = index % 4;
      const bar = Math.floor(index / 4) - Math.floor(this.firstBeat / 8) * 2;
      const i = bar % harmony.length, chord = harmony[i];
      const spare = bar % 16 === 8 || bar % 16 === 9;
      const to = this.valley;
      if (age === 0 || pos === 0) {
        const dur = (4 - pos) * beat;
        this._bow(to, t, chord[0], dur, .079, -.08);
        this._bow(to, t + .074, chord[2], dur, .041, .35);
        if (!spare) this._bow(to, t + .20, chord[1], dur, .046, -.42);
      }
      if (age >= 1) {
        const figure = figures[(i + (bar % 16 >= 8 && i % 2 ? 2 : 0)) % figures.length];
        for (let eighth = 0; eighth < 2; ++eighth) {
          const pick = figure[2 * pos + eighth];
          if (pick < 0 || (spare && eighth)) continue;
          const path = this._pan(to, -.48 + pick * .16);
          this._key(path, t + eighth * beat / 2 + .009, this.bank.wood,
            chord[3 + pick], (eighth ? .098 : .124) * (spare ? .72 : 1));
        }
      }
      if (age >= 2 && !spare) {
        for (const [eighth, note, length] of counterline[i]) {
          if (Math.floor(eighth / 2) !== pos) continue;
          const at = t + .019 + (eighth % 2) * beat / 2;
          this._bow(to, at, note, length * beat / 2, .029, .48, true);
        }
      }
    }

    _beat(data, s, time) {
      const { beat: index, note, strength } = data;
      if (this.lastBeat === index) return;
      // Correct small display-frame jitter without queuing catch-up beats.
      const t = this.lastBeat + 1 === index && Math.abs(time - this.lastTime - beat) < .046
        ? Math.max(time - .004, Math.min(time + .023, this.lastTime + beat))
        : time;
      this.lastBeat = index;
      this.lastTime = t;
      // Occasional rain on stone, deliberately off the musical grid.
      const drops = Math.floor(this.rain() * 4);
      for (let i = 0; i < drops; i++) {
        const near = this._pan(this.air, this.rain() * 1.8 - .9);
        const at = t + this.rain() * beat, pitch = 1350 + 3200 * this.rain();
        this._brush(near, at, .035 + .055 * this.rain(), pitch, pitch * .61, .035 + .08 * this.rain(), .001);
        if (this.rain() < .23) this._thump(near, at, pitch * .32, pitch * .46, .072, .028);
      }
      const d = Math.hypot(s.flowerX - s.x, s.flowerY - s.y);
      if (note != null) {
        const swell = Math.sin(index * 2 * Math.PI / 32);
        const touch = (.97 + .06 * this.random() + .073 * swell) * strength;
        if (s.carry || d < 25.5 || s.second) {
          this._key(this.grip, t, this.bank.glass, note, .231 * touch);
          this._brush(this.grip, t, .102, 1740 + 530 * swell, 650, .079 * touch);
        }
        if (s.opened && !s.carry && d > 11) {
          const weight = smooth(11, 21, d);
          const path = this._pan(s.finale ? this.valley : this.gallery, .24);
          this._key(path, t + .012, this.bank.echo,
            s.finale ? note : note - 12, (s.finale ? .185 : .097) * touch * weight);
        }
      }
      if (s.finale) {
        if (s.finaleAge > 0) this._ensemble(t, index, s.finaleAge);
      } else if (s.opened && index % 4 === 0 && s.openAge > .82) {
        const bar = harmony[Math.floor(index / 4) % harmony.length];
        this._bow(this.gallery, t, bar[0], 2.82, .061, .11);
      }
    }

    event(type, data, s) {
      if (!this.ctx || this.paused || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime + .005;
      switch (type) {
        case 'beat':
          this._beat(data, s, t);
          break;
        case 'step':
          this._foot(t);
          break;
        case 'jump':
          this._brush(this.near, t, .17, 1350, 3300, .088, .017);
          this._brush(this.near, t + .034, .38, 660, 2010, .064, .069, .69);
          this._thump(this.near, t, 143, 85, .14, .051);
          break;
        case 'land':
          this._foot(t, data.height);
          if (data.final && !this.finalPlayed) {
            this.finalPlayed = true;
            this._chord(t);
          }
          break;
        case 'take':
        case 'put': {
          const up = type === 'take';
          this._brush(this.near, t, .23, up ? 410 : 1320, up ? 2250 : 520, .102, .032);
          this._brush(this.near, t + .048, .36, 2950, 1740, .071, .050);
          if (up) {
            const gain = this.grip.gain;
            gain.cancelScheduledValues(t);
            gain.setTargetAtTime(.23, t, .019);
            gain.setTargetAtTime(1, t + .206, .049);
          } else {
            this._thump(this.near, t, 169, 108, .16, .067);
          }
          break;
        }
        case 'gate':
          if (!this.gateRooms.has(s.room)) this._gate(t,s.x,s.gateX);
          this.gateRooms.add(s.room);
          this.gatePlayed = true;
          break;
      }
    }
  }

  R.Score = Score;
})();
