/* Refrain · 世界声压。浏览器和无界面验收共用同一求解器。 */
(() => {
  'use strict';
  const R = (globalThis.Refrain ||= {});
  const DENSITY = 4, HZ = 120, PAD = 30, TOP = 20, BOTTOM = -16;
  const WINDOW = 12, HOLD = 6;
  const KEEP = 0.9984, WALL_LOSS = 0.055, THIN_LINK = 0.06;
  const THRESHOLD = 1, FLOWER = 2.8, LAND = 3.3, STEP = 0.12;

  // A finite, zero-sum pressure packet. The carrier belongs to the simulation,
  // independent of the pitch or volume played by Web Audio.
  function packet(ticks) {
    const wave = new Float32Array(ticks);
    for (let i = 0; i < ticks; i++) {
      const t = Math.PI * (i + 0.5) / ticks;
      wave[i] = Math.sin(t) ** 2 * Math.sin(2 * t);
    }
    return wave;
  }
  const note = packet(HZ / 3), foot = packet(HZ / 5);
  const pulses=new Map();
  function bloom(length) {
    if(!length)return note;
    if(!pulses.has(length))pulses.set(length,packet(length));
    return pulses.get(length);
  }

  class Field {
    constructor(world=R.WORLD) {
      this.world = world;
      this.width = world.end * DENSITY + 1 + 2 * PAD;
      this.height = (TOP - BOTTOM) * DENSITY + 1 + 2 * PAD;
      this.threshold = THRESHOLD;
      const size = this.width * this.height;
      this.solid = new Uint8Array(size);
      this.previous = new Float32Array(size);
      this.pressure = new Float32Array(size);
      this.next = new Float32Array(size);
      this._keep = new Float32Array(size);
      this._reflect = new Float32Array(size);
      this._meanSquare = new Float32Array(size);
      this._history = new Float64Array(WINDOW);
      this._sources = [];
      this._centre = world.probes ? -1 : this.cell(world.door.px,world.door.py);
      this.ports = {};
      for(const [id,probe] of Object.entries(world.probes || {})) {
        this.ports[id]={...probe,centre:this.cell(probe.x,probe.y),
          samples:new Float64Array(WINDOW),rms:0};
      }
      if(world.root) {
        // Echo cancellation for the two ears of one rooted plant only.
        // This linear copy tracks its *own* output. No receiver, gate, lift
        // or renderer has access to a stem-isolated mix.
        this._self = {previous:new Float32Array(size),pressure:new Float32Array(size),
          next:new Float32Array(size),_sources:[]};
        const {x,y}=world.root;
        this.ears=[this.cell(x-.75,y+.5),this.cell(x+.75,y+.5)];
      }
      this.reset();
    }

    cell(x,y) { return Math.round(this.gridX(x)) + Math.round(this.gridY(y)) * this.width; }
    gridX(x) { return PAD + x * DENSITY; }
    gridY(y) { return PAD + (TOP - y) * DENSITY; }

    reset(open = false) {
      this.previous.fill(0);
      this.pressure.fill(0);
      this.next.fill(0);
      this._meanSquare.fill(0);
      this._history.fill(0);
      this._sources.length = 0;
      for(const port of Object.values(this.ports)) {
        port.samples.fill(0);
        port.rms = 0;
      }
      if(this._self) {
        for(const key of ['previous','pressure','next']) this._self[key].fill(0);
        this._self._sources.length=0;
      }
      this._cursor = this._over = this.ratio = 0;
      this.triggered = open;
      if (this.opened !== open) this._geometry(open);
    }

    openDoor() {
      if (this.opened) return;
      this.triggered = true;
      this._geometry(true);
    }

    // Bake air runs and Neumann walls only when the level changes. Every
    // missing neighbour contributes 0.25 * centre to the Laplacian.
    _geometry(open) {
      const { width: w, height: h, solid } = this;
      const { ground, platforms, door, end, lining } = this.world;
      this.opened = open;
      const thin = [];
      for (let gx = 0; gx < w; gx++) {
        const x = (gx - PAD) / DENSITY;
        const floor = ground(x);
        const slab = door && x >= door.x && x <= door.x + door.w;
        for (let gy = 0; gy < h; gy++) {
          const y = TOP - (gy - PAD) / DENSITY;
          const i = gy * w + gx;
          const wall = x <= 0 || x >= end || y <= floor || this.world.baffle?.(x,y) ||
            (slab && (!open || y >= door.y + door.h));
          if (solid[i] && !wall) {
            this.previous[i] = this.pressure[i] = this.next[i] = this._meanSquare[i] = 0;
            if(this._self) this._self.previous[i]=this._self.pressure[i]=this._self.next[i]=0;
          }
          solid[i] = wall ? 1 : 0;
        }
      }
      for (const ledge of platforms) {
        const base = w * Math.round(this.gridY(ledge.y));
        for (let x = Math.ceil(this.gridX(ledge.a)); x <= this.gridX(ledge.b); x++) {
          solid[base + x] = 1;
          if(!solid[base+x-w] && !solid[base+x+w]) thin.push(base + x);
        }
      }
      this._thin = Int32Array.from(thin);
      const spans = [];
      for (let y = 1; y < h - 1; y++) {
        const absorb = 0.75 * Math.max(0, 1 - Math.min(y, h - 1 - y) / PAD) ** 2;
        for (let i = y * w + 1, last = i + w - 2; i < last;) {
          if (solid[i]) { i++; continue; }
          spans.push(i);
          do {
            const count = solid[i-1] + solid[i+1] + solid[i-w] + solid[i+w];
            this._reflect[i] = count * 0.25;
            const liningLoss = lining ? lining((i%w-PAD)/DENSITY, TOP-(y-PAD)/DENSITY) : 0;
            this._keep[i] = Math.max(.08,KEEP - absorb - count * WALL_LOSS - liningLoss);
            i++;
          } while (!solid[i] && i < last);
          spans.push(i);
        }
      }
      this._spans = Int32Array.from(spans);
      // Do not silently treat wall cells as zero readings.
      for(const [id,port] of Object.entries(this.ports))
        for(let j=port.centre-w;j<=port.centre+w;j+=w)
          if(solid[j-1]||solid[j]||solid[j+1]) throw Error('Obstructed pickup '+id);
    }

    // In the open gallery an inverted, delayed rear lobe gives the crown
    // directivity. In the alcove the stone rib itself isolates the two
    // mouths. All deposits remain where the packet began.
    sing(root,strength) {
      const {x,y,dir,power}=root;
      const wave=bloom(root.length);
      this._deposit('flower',x+dir*.5,y+.5,FLOWER*power*strength,0,true,wave);
      if(root.rear) this._deposit('flower',x-dir*.25,y+.5,-root.rear*FLOWER*power*strength,6,true,wave);
    }

    // Deposit each packet at its original position. Taking or putting down
    // a flower changes the next packet, never a wave already in flight.
    emit(kind, x, y, value = 1, transfer = 1) {
      if (value <= 0) return;
      let gain;
      // The loose bell's pressure envelope is the same in hand, on the
      // ground and on a moving support. This scales the packet at emission.
      if (kind === 'flower') gain = FLOWER * value * (this.world.bloomGain??1);
      else if (kind === 'land') {
        // Retain the sole tap. Only the impact coupled through the supporting
        // material is softened. The resulting wave reaches every receiver.
        gain = STEP * Math.min(1, value / 0.6) + transfer * LAND * (Math.min(value, 16) / 8.7) ** 2.8;
      }
      else if (kind === 'step') gain = STEP * value;
      else return;
      this._deposit(kind,x,y,gain,0,false,kind==='flower'?bloom(this.world.envelope):null);
    }
    _deposit(kind,x,y,gain,delay,self,shape=null) {
      const { door, end } = this.world;
      x = Math.max(0.25, Math.min(end - 0.25, x));
      if (door && !this.opened && x >= door.x && x <= door.x + door.w) {
        x = x <= door.x + door.w / 2 ? door.x - 0.25 : door.x + door.w + 0.25;
      }
      const gx = this.gridX(x);
      const gy = this.gridY(y + (kind === 'flower' ? 0 : 0.375));
      const cells = [];
      let norm = 0;
      for (let row = Math.floor(gy) - 1; row <= Math.floor(gy) + 2; row++) {
        for (let col = Math.floor(gx) - 1; col <= Math.floor(gx) + 2; col++) {
          const i = col + row * this.width;
          if (this.solid[i] !== 0) continue;
          const weight = Math.max(0, 1.5 - Math.abs(gx - col)) *
            Math.max(0, 1.5 - Math.abs(gy - row));
          if (weight === 0) continue;
          cells.push(i, weight);
          norm += weight;
        }
      }
      if (!norm) return;
      const src={cells,gain:gain/norm,t:-delay,wave:shape||(kind==='step'?foot:note)};
      this._sources.push(src);
      if(self) this._self._sources.push({...src});
    }

    step() {
      this._advance(this,this._meanSquare);
      if(this._self) this._advance(this._self,null);
      if(this._centre>=0) this._probe();
      else {
        for(const key in this.ports) {
          const a=this.ports[key];
          a.rms=this._read(a.centre,a.samples);
        }
      }
      this._cursor = (this._cursor + 1) % WINDOW;
    }
    _advance(grid,ms) {
      const p = grid.pressure, prev = grid.previous, n = grid.next;
      const w = this.width, spans = this._spans, keep = this._keep;
      const reflect = this._reflect;
      // c*dt/dx=0.5: p - 4*0.25*p cancels. Solid cells stay zero.
      for (let s = 0; s < spans.length; s += 2) {
        for (let i = spans[s], end = spans[s+1]; i < end; i++) {
          const v = p[i];
          n[i] = keep[i] * (v - prev[i]) + reflect[i] * v +
            0.25 * (p[i-1] + p[i+1] + p[i-w] + p[i+w]);
          if(ms) ms[i] += 0.13 * (v * v - ms[i]);
        }
      }
      // Thin floating stones couple both faces weakly. Equal and opposite
      // corrections transmit part of a wave without adding a new source.
      const thin = this._thin;
      for (let j = 0; j < thin.length; j++) {
        const up = thin[j] - w, down = thin[j] + w;
        const flux = 0.25 * (this.world.thinLink ?? THIN_LINK) * (p[down] - p[up]);
        n[up] += flux;
        n[down] -= flux;
      }
      for (let s = grid._sources.length - 1; s >= 0; s--) {
        const src = grid._sources[s], cells = src.cells;
        if(src.t<0){src.t++;continue;}
        const force = src.wave[src.t++] * src.gain;
        for (let j = 0; j < cells.length; j += 2) n[cells[j]] += force * cells[j+1];
        if (src.t === src.wave.length) grid._sources.splice(s, 1);
      }
      grid.previous = p;
      grid.pressure = n;
      grid.next = prev;
    }
    external(ear) {
      const i=this.ears[ear];
      return this.pressure[i]-this._self.pressure[i];
    }

    // Square before either spatial or temporal averaging. No visual, player,
    // or inventory state participates in the gate decision.
    _read(centre,history) {
      const p = this.pressure, w = this.width;
      let square = 0;
      for (let j = centre - w; j <= centre + w; j += w) {
        square += p[j-1] ** 2 + p[j] ** 2 + p[j+1] ** 2;
      }
      history[this._cursor] = square;
      let total = 0;
      for (let i = 0; i < WINDOW; i++) total += history[i];
      return Math.sqrt(total / (WINDOW * 9));
    }
    _probe() {
      this.ratio=this._read(this._centre,this._history)/this.threshold;
      this._over = this.ratio >= 1 ? this._over + 1 : 0;
      if (this._over >= HOLD) this.triggered = true;
    }

    // Local smoothed RMS in units of T for leaves, wet stone and dust.
    energy(x, y) {
      const gx = Math.round(this.gridX(x)), gy = Math.round(this.gridY(y));
      if (gx < 0 || gy < 1 || gx >= this.width || gy >= this.height) return 0;
      let i = gy * this.width + gx;
      if (this.solid[i]) i -= this.width;
      return Math.sqrt(this._meanSquare[i]) / this.threshold;
    }
  }
  R.Field = Field;
})();
