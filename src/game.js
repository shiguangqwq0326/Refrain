/* Fixed-step gameplay. No DOM, audio context, wall clock or renderer dependencies. */
(() => {
  'use strict';
  const R = globalThis.Refrain;
  if(typeof module==='object' && module.exports) {
    require('./rooms.js');
    require('./mechanisms.js');
  }
  const { WORLD: W, clamp, smooth, lerp } = R;
  const dt = 1 / W.hz, D = W.door, E = 1e-7;
  const stepSize = 1.5;
  const rooted = W.roots.concat(W.grove);

  function playerAt(x, y) {
    return { x, y, vx: 0, vy: 0, dir: -1, grounded: true, peak: y, stride: 0,
      land: 10, impact: 0, coyote: 0, buffer: 0, support: null, pickup: 10 };
  }

  // Collision edges are vertical on each step. On the descending ramp use
  // the centre of the foot, avoiding a false landing at every simulation tick.
  function supportAt(world, x, feet) {
    for (const s of world.risers) if (Math.abs(x - s.x) <= W.foot + E && feet >= s.y - E) return s.y;
    for (const c of world.cliffs) if (x >= c.x && x <= c.x + W.foot + E && feet >= c.y - E) return c.y;
    return world.ground(x);
  }
  function newGate(open=false) {
    return {phase:open?'open':'closed',age:open?1:-1,fraction:+open,
      arcs:open?[1,1,1]:[0,0,0],dwell:0};
  }

  class Game {
    constructor({ onEvent = null, flowerSound = true } = {}) {
      this.onEvent = onEvent;
      this.flowerSound = flowerSound;
      this.restart();
    }
    restart() {
      this.room='P'; this.world=W;
      if(this.field?.world===W) this.field.reset();
      else this.field=new R.Field(W);
      this.roomTick=0; this.finished=false; this.endingAge=-1; this.stay=false;
      this.history={}; this.lift=this.root=this.circuit=null;
      this.entry=null; this.stranded=0; this.wiltReason='';
      this.generation=1; this.flowerId=1;
      this.tick = 0;
      this.time = 0;
      this.beat = -1;
      this.player = playerAt(W.spawn.x, W.spawn.y);
      this.flower = { ...W.lily, carry: false };
      this.gate = newGate();
      this.finale = false;
      this.finaleAge = -1;
      this.movedAt = -1;
      this.learned = { move: false, jump: false, listen: false, take: false, put:false };
      this.hintUntil=-1;
      this.takeStride=0;
      this.camera = { x: 13.35, y: 3.6, z: 1, lead: 0 };
      this.prompt = { id: 'move', alpha: 1, x: 16, y: -1.55 };
      this.listen = 0;
      this.lastNote = -10;
      this.lastStrength = 0;
      this.afterTake = -10;
      this.checkpoint = { x: W.spawn.x, y: 0 };
      this.recent = [];
      this.stepsUntil = .52;
    }
    get opened() { return this.gate.phase === 'open'; }
    get title() {
      return this.movedAt < 0 ? 1 : 1 - smooth(0, 1.2, this.time - this.movedAt);
    }
    get handRoom() {
      const p = this.player, w=this.world, d=w.door;
      let edge = p.dir < 0 ? 0 : w.end;
      if(d && !this.opened) {
        if(p.dir<0 && p.x>d.x) edge=d.x+d.w;
        if(p.dir>0 && p.x<d.x) edge=d.x;
      }
      if (p.dir < 0) {
        for (const cliff of w.cliffs) if (cliff.x < p.x && cliff.y > p.y + .7) edge = Math.max(edge,cliff.x);
      } else {
        for (const rise of w.risers) if (rise.x > p.x && rise.y > p.y + .7) edge = Math.min(edge,rise.x);
      }
      return Math.max(0, Math.round((edge - p.x) * p.dir * W.unit));
    }
    // R restores a playable segment without reversing a latched stone gate.
    recover() {
      if(this.room!=='P') {
        const open=this.gate.phase==='open'||this.gate.phase==='rising';
        this._load(this.entry,open,true);
        return;
      }
      const cp = this.checkpoint, p = this.player, f = this.flower;
      const latched = this.gate.phase !== 'closed';
      this.field.reset(latched);
      this.gate = newGate(latched);
      this.player = playerAt(cp.x, cp.y);
      this.player.dir = p.dir;
      if (cp.y === 9) this.player.support = W.platforms[0];
      if (!f.carry) {
        // A bulb left in the original gallery returns to the high shelf.
        // Beyond the gate, recall only a bulb taken into the descent.
        if (f.x >= D.x && cp.x > 57.5) {
          const x = cp.x + .94;
          this.flower = { x, y: W.ground(x), dir: -1, carry: false };
        } else this.flower = { ...W.lily, carry: false };
      } else this._carry();
      this.listen = 0;
      this.lastNote = this.afterTake = -10;
      this.stepsUntil = .52;
      this.recent.length = 0;
      this.camera.lead = 0;
      this._camera(true);
      this.prompt.alpha = 0;
    }
    // The arrival snapshot owns no live platform references. Going back to a
    // checkpoint cannot resurrect old packets, queued impacts or another bulb.
    enter(id,fall=false) {
      const w=R.ROOMS[id], held=this.flower?.carry;
      const saved=this.history[id];
      this.history[this.room]={
        open:!!this.world.door && this.gate.phase!=='closed',
        flower:!held&&this.flower ? {...this.flower} : null, id:held?null:this.flowerId
      };
      const flower=held ? {...this.flower} : saved ? saved.flower :
        w.bulb ? {...w.bulb,carry:false} : null;
      const number=held ? this.flowerId : saved ? saved.id : flower ? ++this.generation : null;
      this.entry={room:id,flower:flower&&{...flower},number};
      this._load(this.entry,!!saved?.open,false,fall);
      this._send('room',{id});
    }
    _load(entry,open,recovery,fall=false) {
      this.room=entry.room;
      const w=this.world=R.ROOMS[this.room];
      this.roomTick=0;
      this.flower=entry.flower && {...entry.flower};
      this.flowerId=entry.number;
      this.root=w.root ? new R.Root(w.root) : null;
      this.lift=w.lift ? new R.Lift(w.lift) : null;
      this.field=new R.Field(w);
      if(open) this.field.reset(true);
      this.circuit=new R.Circuit(w.door?.condition);
      this.gate=newGate(open);
      if(!w.door) this.gate.phase='absent';
      const p=this.player=playerAt(w.spawn.x,w.spawn.y);
      p.dir=(this.room==='1-4'||this.room==='end')?-1:1;
      if(fall) {
        p.y=p.peak=9.5; p.grounded=false;
        p.vy=-1;
      }
      if(this.flower?.carry) this._carry();
      this.stranded=0; this.wiltReason='';
      this.checkpoint={...w.spawn};
      this.lastNote=this.afterTake=-10;
      this.hintUntil=-1; this.lastStrength=0; this.takeStride=0;
      this.prompt={id:'',alpha:0,x:0,y:0};
      this.recent.length=0; this.stepsUntil=.52;
      this.camera={x:15,y:fall?7.04:6.25,z:1,lead:0};
      if(recovery) this.listen=0;
      if(this.room==='end') {
        this.finished=false; this.endingAge=-1; this.stay=false;
      }
    }
    state() {
      const p = this.player, f = this.flower||this.root;
      return { time: this.time, x: p.x, y: p.y, vx: p.vx, grounded: p.grounded,
        room:this.room,roomTick:this.roomTick,gateX:this.world.door?.x,
        flowerX: f?.x??-100, flowerY: f?.y??0, carry: !!f?.carry, opened: this.opened,
        rootX:this.root?.x,rootY:this.root?.y,second:!!(this.root&&this.flower),
        finished:this.finished, life:this.flower?.life || 'live',
        openAge: this.opened ? this.gate.age : -1, beat: this.beat, listen: this.listen,
        finale: this.room==='P' && this.finale, finaleAge: this.finaleAge };
    }
    _send(type, data = {}) {
      if (type !== 'beat' || data.note) {
        const src = type === 'beat' ? this.flower||this.root||this.player :
          type === 'gate' ? this.world.door : this.player;
        this.recent.push({ type, t: this.time, x: src.x, y: src.y, ...data });
      }
      if (this.onEvent) this.onEvent(type, data, this.state());
    }
    _carry() {
      const f = this.flower, p = this.player, w=this.world, d=w.door;
      const sealed=d&&!this.opened;
      f.x = clamp(p.x + p.dir * .625, sealed&&p.x>d.x?d.x+d.w+.28:.28,
        sealed&&p.x<d.x?d.x-.28:w.end-.28);
      f.y = p.y + 1.19;
      f.dir = p.dir;
      if (w.ground(f.x) + .25 > f.y) f.x = p.x + p.dir * .06;
    }
    canTake() {
      const p = this.player, f = this.flower, w=this.world, d=w.door;
      if (!f || f.carry || f.life || Math.hypot(p.x - f.x, p.y - f.y) > 1.3) return false;
      if (d&&!this.opened && (p.x >= d.x) !== (f.x >= d.x)) return false;
      if (w.ground(f.x) > p.y + .35 || w.ground(p.x) > f.y + .35) return false;
      return !w.platforms.some(s => f.y === s.y && p.y < s.y - .35);
    }
    placement() {
      const p=this.player,w=this.world,d=w.door;
      if(!this.flower?.carry||!p.grounded) return null;
      const x=p.x+p.dir*.81;
      if(x<.32||x>w.end-.32||(d&&!this.opened&&x>d.x-.32&&x<d.x+d.w+.32)) return null;
      let s=p.support;
      const lift=this.lift;
      if(lift && lift.y===0 && p.y===0) s=x>=lift.a&&x<=lift.b?lift:null;
      if(s && (x<s.a+.22 || x>s.b-.22)) return null;
      const y=s?s.y:w.ground(x);
      if(Math.abs(y-p.y)>.2) return null;
      const collides=r=>Math.abs(r.y-y)<.3 && Math.abs(r.x-x)<.56;
      if(this.room==='P'?rooted.some(collides):this.root&&collides(this.root)) return null;
      if(!s && Math.abs(w.ground(x-.15)-w.ground(x+.15))>.2) return null;
      return {x,y,dir:p.dir,carry:false,onLift:!!lift&&s===lift};
    }
    _interact() {
      const p = this.player, f = this.flower;
      if(!f) return;
      if (!f.carry) {
        if (!this.canTake()) return;
        f.carry = true;
        f.onLift=false;
        this.learned.take = true;
        this.afterTake = this.time;
        this.takeStride=p.stride; this.hintUntil=-1;
        p.pickup = 0;
        this._carry();
        this._send('take');
      } else {
        const target=this.placement();
        if(!target) return;
        Object.assign(f,target);
        this.learned.put=true;
        this._send('put');
      }
    }
    _jump() {
      const p = this.player;
      p.vy = W.jump;
      p.grounded = false;
      p.support = null;
      p.buffer = p.coyote = 0;
      p.peak = p.y;
      p.land = 10;
      this.learned.jump = true;
      this._send('jump');
    }
    _land(y, platform) {
      const p = this.player;
      const height = Math.max(0, p.peak - y);
      p.y = p.peak = y;
      p.vy = 0;
      p.grounded = true;
      p.support = platform;
      this.stepsUntil = .86;
      if (height < .08) return;
      p.land = 0;
      p.impact = height;
      const final = this.room==='P' && !this.finale && y === -13 && p.x >= 82;
      if (final) {
        this.finale = true;
        this.finaleAge = 0;
      }
      if (this.flower?.carry) this._carry();
      this.field.emit('land', p.x, y, height, platform?.coupling);
      this._send('land', { height, final });
    }
    _physics(input) {
      const p = this.player,w=this.world,d=w.door;
      const axis = Number(!!input.right) - Number(!!input.left);
      if (input.jump) p.buffer = .12;
      p.land += dt;
      p.pickup += dt;
      if (axis) p.dir = axis;
      if (p.buffer > 0 && (p.grounded || p.coyote > E)) this._jump();
      p.buffer = Math.max(0, p.buffer - dt);
      p.coyote = Math.max(0, p.coyote - dt);
      let x = clamp(p.x + axis * W.speed * dt, .5, w.end - .5);
      if (axis > 0) {
        for (const edge of w.risers) {
          if (p.x <= edge.x - W.foot + E && p.y < edge.y - E) x = Math.min(x, edge.x - W.foot);
        }
      } else if (axis < 0) {
        for (const edge of w.cliffs) {
          if (p.x >= edge.x + W.foot - E && p.y < edge.y - E) x = Math.max(x, edge.x + W.foot);
        }
      }
      const ceiling = d ? d.y+d.h-W.height : Infinity;
      if (d && !this.opened) {
        x = p.x<d.x ? Math.min(x,d.x-.50) : Math.max(x,d.x+d.w+.50);
      } else if (p.y > ceiling + E) {
        if (p.x <= d.x - W.foot + E) x = Math.min(x, d.x - W.foot);
        if (p.x >= d.x + d.w + W.foot - E) x = Math.max(x, d.x + d.w + W.foot);
      }
      const dist = Math.abs(x - p.x);
      p.vx = (x - p.x) * W.hz;
      p.x = x;
      if (dist > E && !this.learned.move) {
        this.movedAt = this.time;
        this.learned.move = true;
      }
      let y = supportAt(w,x,p.y), platform = null;
      for (const s of w.platforms) {
        if (s.y <= p.y + E && x >= s.a - W.foot && x <= s.b + W.foot && s.y > y) {
          y = s.y;
          platform = s;
        }
      }
      const car=this.lift;
      if(car && x>=car.a-W.foot && x<=car.b+W.foot && car.y<=p.y+E && car.y>=y) {
        y=car.y; platform=car;
      }
      if (p.grounded && Math.abs(p.y - y) <= .09) {
        p.y = p.peak = y;
        p.support = platform;
        p.stride += dist;
        this.stepsUntil -= dist;
        if (this.stepsUntil <= 0) {
          this.stepsUntil += stepSize;
          this.field.emit('step', x, y, 1);
          this._send('step');
        }
      } else {
        if (p.grounded) {
          p.coyote = .1;
          p.peak = p.y;
          p.grounded = false;
          p.support = null;
        }
        p.y += (p.vy - W.gravity * dt * .5) * dt;
        p.vy -= W.gravity * dt;
        if (d && this.opened && x > d.x - W.foot && x < d.x + d.w + W.foot && p.y > ceiling) {
          p.y = ceiling; p.vy = Math.min(p.vy, 0);
        }
        p.peak = Math.max(p.peak, p.y);
        // Platforms above the previous sole have already been excluded.
        // Uphill, the new floor can be higher than BOTH vertical samples.
        if (p.vy <= 0 && p.y <= y + E) {
          this._land(y, platform);
          if (p.buffer > E) this._jump();
        }
      }
      if (car) {
        const attached=p.grounded && p.support===car;
        car.move(attached,this.roomTick);
        if(attached) p.y=p.peak=car.y;
        if(this.flower?.onLift) this.flower.y=car.y;
      }
      if (this.flower?.carry) this._carry();
      if (input.interact) this._interact();
      if (p.grounded && this.room==='P') this._checkpoint();
    }
    _checkpoint() {
      const { x, y, support } = this.player;
      let cx, cy;
      // A toe can overhang the next section before any descent has happened.
      if (support) {
        if (y !== 9) return;
        cx = 41.5; cy = 9;
      } else if (x >= 82 && y === -13) { cx = 87; cy = -13; }
      else if (x >= 72 && y === -4) { cx = 75; cy = -4; }
      else if (x >= 62 && y === 0) { cx = 65; cy = 0; }
      else if (x >= 57.5) { cx = 59; cy = W.ground(59); }
      else if (x >= 46) { cx = 52.75; cy = 3; }
      else if (x >= 31) { cx = 33; cy = 3; }
      else { cx = 16; cy = 0; }
      if (this.checkpoint.x !== cx) this.checkpoint = { x: cx, y: cy };
    }
    _music() {
      // When an unsupported stem springs back against the stone rib it
      // sends one short mechanical tap into the air. Like a footfall this
      // propagates through the field. It never schedules a musical beat.
      const root=this.root;
      if(this.flowerSound && root?.recoil && root.dir<0 && this.roomTick===root.turn+1) {
        this.field.sing(root,root.recoil);
      }
      if ((this.tick - 1) % W.beatTicks !== 0) return;
      this.beat++;
      const k = this.beat % W.notes.length, note = W.notes[k], strength = W.accents[k];
      if (note) {
        const f = this.flower;
        this.lastNote = this.time;
        this.lastStrength = strength;
        if(this.flowerSound && f && !f.life) {
          const x = f.carry ? f.x : f.x + f.dir * .25;
          const y = f.carry ? f.y : f.y + .5;
          this.field.emit('flower', x, y, strength);
        }
        if(this.flowerSound && this.root) this.field.sing(this.root,strength);
      }
      this._send('beat', { beat: this.beat, note, strength,dir:this.root?.dir });
    }
    _door() {
      const p = this.player, g = this.gate, field = this.field;
      const still = p.grounded && Math.abs(p.vx) < .01 && p.x > 49 && g.phase === 'closed';
      g.dwell = still ? g.dwell + dt : 0;
      if (g.phase === 'closed') {
        if(!this.circuit) for (let i = 0; i < 3; i++) {
          const lit = smooth(.10 + .30 * i, .27 + .30 * i, field.ratio);
          g.arcs[i] = Math.min(i===2?.80:1,Math.max(lit, g.arcs[i] * .972));
        }
        if (this.circuit ? this.circuit.fired : field.triggered) {
          g.phase = 'rising';
          g.latchedAt=this.roomTick;
          g.age = 0;
          this._send('gate');
        }
      } else if (g.phase === 'rising') {
        g.age += dt;
        g.fraction = smooth(0, .75, g.age);
        for (let i = 0; i < 3; i++) g.arcs[i] = Math.min(1, g.arcs[i] + dt * 10);
        if (g.age + E >= .75) {
          g.phase = 'open';
          g.fraction = 1;
          g.age = 0;
          field.openDoor();
        }
      } else g.age += dt;
    }
    _camera(snap = false) {
      const p = this.player, c = this.camera, x = p.x;
      const follow = (v, to, k) => snap ? to : lerp(v, to, 1 - Math.exp(-dt * k));
      if(this.room!=='P') {
        const base=this.room==='1-1'?6.75:this.room==='1-2'?6.35:5.9;
        c.y=follow(c.y,base+smooth(8,11,p.y)*.88,6);
        return;
      }
      c.lead = follow(c.lead, p.vx * .30, 3.9);
      // Settle on a shared composition at the instrument. Avoid a hard pan
      // on each of the three hops. Unlock the view only as we pass through.
      let tx = Math.max(13.35, x - 2.65 + 2.65*smooth(16, 35, x) + c.lead*smooth(16, 33, x));
      if (x < 6) tx = 13.35 - smooth(6, 0, x) * 2.6;
      const onShelf = smooth(35, 41, x) * smooth(3, 7, p.y) * .84;
      tx = lerp(tx, 46.55, Math.max(smooth(35, 45, x), onShelf));
      tx = lerp(tx, x + c.lead + 1.2, smooth(49.5, 61, x) * this.gate.fraction);
      if (!this.opened) tx = Math.min(46.55, tx);
      const arrival = smooth(74, 82, x);
      tx = lerp(tx, Math.min(89.2, x + 3.5), arrival);
      let ty = 3.6 + smooth(23, 34, x) * 4.1;
      ty += 1.9 * smooth(5.2, 9.5, p.y) * smooth(55, 48, x);
      ty -= smooth(55, 63, x) * 3.7;
      ty -= smooth(66, 73, x) * 4.2;
      ty -= smooth(73, 80.5, x) * 6.28;
      ty -= smooth(-6, -12.6, p.y) * .85;
      ty += .40 * smooth(0, 4, this.finaleAge);
      const cx = follow(c.x, tx, 5.1);
      c.x = snap ? cx : clamp(cx, c.x - 11.9*dt, c.x + 11.9*dt);
      c.y = follow(c.y, ty, 5.3);
      c.z = follow(c.z, 1 - .15 * smooth(70, 82, x), 3.25);
    }
    _hint() {
      const l = this.learned, p = this.player, h = this.prompt;
      let id = '', x = 0, y = 0;
      const spot=!l.put && this.placement();
      if(spot && (p.stride-(this.takeStride||0)>.48 || this.time-this.afterTake>1.25)) {
        if(this.hintUntil===-1) this.hintUntil=this.time+2.5;
        if(this.time<this.hintUntil) {
          id='put'; x=spot.x; y=spot.y+1.2;
        }
      } else if (!l.take && this.canTake()) {
        id = 'take'; x = this.flower.x; y = this.flower.y + 1.74;
      } else if (this.room!=='P') {
        if(!l.listen && this.world.door && this.gate.phase==='closed' &&
            Math.abs(p.x-this.world.door.x)<5) {
          id='listen'; x=this.world.door.x+(p.x<this.world.door.x?-1.5:3); y=this.world.door.y+3;
        }
      } else if (!l.move) {
        id = 'move'; x = 16; y = -1.55;
      } else if (!l.jump && p.x > 22.25 && p.x <= 27) {
        id = 'jump'; x = 27.8; y = 2.13;
      } else if (!l.listen && p.x >= 48 && p.y < 5 && this.gate.phase === 'closed') {
        id = 'listen'; x = 53.5; y = 6.4;
      }
      if(!spot) this.hintUntil=-1;
      if(h.id==='put' && !spot) {
        h.id=''; h.alpha=0;
      }
      if (h.id !== id) {
        h.alpha = Math.max(0, h.alpha - dt * 6);
        if (h.alpha < E) Object.assign(h, { id, x, y, alpha: 0 });
      } else {
        h.x=x; h.y=y;
        h.alpha = id ? Math.min(1, h.alpha + dt * 5.5) : 0;
      }
    }
    _devices() {
      const {field,root,lift,circuit,roomTick:t}=this;
      if(root && root.hear(field,t)) this._send('turn',{dir:root.dir,x:root.x,y:root.y});
      if(lift) lift.sample(field.ports.L,t);
      circuit.sample(field.ports,t,this.gate.phase==='closed');
      if(circuit.hit) this._send('hit',{due:circuit.due});
      if(circuit.h) this._send('pulse',{q:circuit.q});
    }
    _retry() {
      const f=this.flower, w=this.world, car=this.lift, p=this.player;
      if(!w.sprout || !f) return;
      if(f.life) {
        if(++f.age<60) return;
        if(f.life==='wilting') {
          const [x,y]=w.sprout;
          this.flower={x,y,dir:-1,carry:false,life:'growing',age:0};
          this.flowerId=++this.generation;
          if(this.root) this.root=new R.Root(w.root);
          this._send('sprout',{x,y});
        } else {
          delete f.life; delete f.age;
          this.wiltReason='';
          this._send('grown',{x:f.x,y:f.y});
        }
        return;
      }
      // With the lift parked, neither high perch is within one jump of
      // the flat floor. A bulb on the grate will come back by itself.
      const stuck=this.gate.phase==='closed' && !f.carry && !f.onLift && p.grounded &&
        f.y-p.y>W.jump**2/(2*W.gravity)+.4 && p.y===0 && car.state==='base' &&
        !car.powered && this.circuit.due<0 && !this.circuit.h;
      this.stranded=stuck?this.stranded+1:0;
      if(this.stranded===216) {
        this.stranded=0;
        f.life='wilting'; f.age=0;
        this.wiltReason='unreachable-perch';
        this._send('wilt',{x:f.x,y:f.y,reason:this.wiltReason});
      }
    }
    _exit(input) {
      const p=this.player,w=this.world;
      if(this.room==='P') {
        if(this.finale && input.right && !input.left && p.x>=96.75) this.enter('1-1');
      } else if(this.room==='end') {
        if(!this.finished && p.x<=w.exit && p.grounded) {
          this.finished=true; this.endingAge=0;
          this._send('end');
        }
      } else if(w.door && !this.opened) return;
      else if(w.exit<1) {
        if(input.left && !input.right && p.x<=w.exit) this.enter(w.next);
      } else if(input.right && !input.left && p.x>=w.exit) {
        this.enter(w.next,w.next==='1-4');
      }
    }
    step(input = {}) {
      this.time = ++this.tick * dt;
      this.roomTick++;
      if(this.finished) this.endingAge+=dt;
      if (this.finale) this.finaleAge += dt;
      this.listen = clamp(this.listen + (input.listen ? dt / .25 : -dt / .35));
      if (this.listen<E || this.listen>1-E) this.listen = Math.round(this.listen);
      if (this.listen>=.58) this.learned.listen = true;
      this._physics(input);
      this._music();
      this.field.step();
      if(this.circuit) this._devices();
      this._door();
      if(this.circuit) this._retry();
      this._camera();
      this._hint();
      while (this.recent.length && this.recent[0].t < this.time - 3) this.recent.shift();
      this._exit(input);
    }
  }
  R.Game = Game;
})();
