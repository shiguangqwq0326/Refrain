/* Acoustic devices. Their only inputs are signed-field RMS samples and the
   120 Hz clock. In particular a strong pulse and a quiet window never latch
   separately for a later verdict. */
(() => {
  'use strict';
  const R=globalThis.Refrain;
  const QUIET=228, TRAVEL=114, HOLD_A=630, HOLD_B=180;
  class Strike {
    constructor() { this.ready=true; this.run=0; }
    read(value,threshold,blocked=false) {
      if(value<threshold) {
        this.run=0;
        if(!blocked) this.ready=true;
      } else if(!blocked && this.ready && ++this.run===6) {
        this.ready=false; this.run=0;
        return true;
      }
      return false;
    }
  }

  class Circuit {
    constructor(condition) {
      this.condition=condition;
      this.strikes={A:new Strike(),B:new Strike(),H:new Strike()};
      this.a=this.b=this.low=0;
      this.h=this.q=this.hit=this.fired=false;
      this.due=this.received=this.lastH=this.lastQ=-1;
    }
    sample(ports,tick,armed=true) {
      this.h=this.hit=this.fired=false;
      if(ports.A) {
        // Half-open intervals [hit, hit+life), both aged before testing.
        for(const key of ['A','B']) {
          const p=ports[key], id=key.toLowerCase();
          this[id]=this.strikes[key].read(p.rms,p.threshold)
            ? (key==='A'?HOLD_A:HOLD_B) : Math.max(0,this[id]-1);
        }
      }
      if(ports.Q) {
        if(ports.Q.rms>=ports.Q.threshold) {
          if(this.low>0) this.lastQ=tick;
          this.low=0;
        } else this.low++;
        this.q=this.low>=QUIET;
      }
      // Pressure and expiring contacts keep running after the slab starts
      // moving. A latched door cannot schedule another opening or pulse.
      if(!armed) return false;
      if(ports.H) {
        const p=ports.H;
        this.hit=this.strikes.H.read(p.rms,p.threshold,this.due>=0);
        if(this.hit) {
          this.received=tick;
          this.due=tick+(ports.Q ? TRAVEL : 0);
        }
        if(tick===this.due) {
          this.h=true; this.lastH=tick; this.due=-1;
        }
      }
      switch(this.condition) {
        case 'Q+H': this.fired=this.q && this.h; break;
        case 'A+B': this.fired=this.a>0 && this.b>0; break;
        case 'H': this.fired=this.h; break;
      }
      return this.fired;
    }
  }

  // The first wavefront reaches one ear before the other. A short envelope,
  // a dominance test and a refractory time reject footsteps and late echoes.
  class Root {
    constructor(spec) {
      Object.assign(this,spec);
      this.dir=-1;
      this.env=[0,0]; this.run=0; this.side=0;
      this.arrival=this.turn=this.last=-1000;
      this.lastDir=-1; this.confidence=0;
    }
    hear(field,t) {
      for(let i=0;i<2;i++) {
        const v=field.external(i);
        this.env[i]+=.24*(v*v-this.env[i]);
      }
      const [l,r]=this.env, side=r>l?1:-1;
      const strong=Math.max(l,r)>this.sense**2 && Math.max(l,r)>Math.min(l,r)*1.38;
      this.run=strong ? (this.side===side ? this.run+1 : 1) : 0;
      this.side=side;
      let target=this.dir;
      if(this.run>=4 && t-this.arrival>=61) {
        this.confidence=side===this.lastDir && t-this.arrival<=208 ? this.confidence+1 : 1;
        this.arrival=t; this.lastDir=side;
        if(!this.repeat || side===-1 || this.confidence>=2) {
          this.last=t;
          target=side;
        }
      }
      if(t-this.last>(this.repeat?206:288)) target=-1;
      if(target!==this.dir) {
        this.dir=target; this.turn=t;
        return true;
      }
      return false;
    }
  }

  class Lift {
    constructor(spec) {
      Object.assign(this,spec);
      this.y=0; this.state='base';
      this.signal=new Strike();
      this.prime=this.last=this.start=this.since=-1000;
      this.powered=false; this.glow=0; this.absent=0; this.board=0;
      this.rest=0; this.travel=0; this.coasting=false;
    }
    get coupling() { return this.state==='base'?1:this.impactTransfer; }
    // The deep well has a sensitive running winding, and a higher inrush
    // threshold to set the counterweight in motion from rest.
    sample(port,t) {
      const threshold=this.state==='base' ? this.ignition || port.threshold : port.threshold;
      const ratio=port.rms/threshold;
      this.glow=Math.max(this.glow*.98,R.clamp(ratio));
      if(this.signal.read(port.rms,threshold) && t-this.last>50) {
        // A lone impact can prime, but cannot start, the deep counterweight.
        // Wait for a second distinct front before switching to the running coil.
        if(!this.primeGap || this.state!=='base' || t-this.prime>=this.primeGap) {
          if(!this.primeGap || this.state!=='base' || t-this.prime<=this.reserve) {
            this.last=t;
            if(this.state==='base') this.start=t;
          }
          this.prime=t;
        }
      }
      this.powered=t-this.last<=(this.reserve||198);
    }
    move(aboard,t) {
      const was=this.y;
      this.board=aboard ? this.board+1 : 0;
      this.absent=aboard ? 0 : this.absent+1;
      if(this.state==='base' && this.board>=12 && this.powered) {
        this.state='up'; this.since=t;
      }
      if(this.state==='up') {
        if(!this.powered || this.absent>80) this.state='down';
        else if(aboard) {
          this.y=Math.min(this.top,this.y+this.speed/120);
          if(this.y>=this.top-1e-8) {
            this.y=this.top; this.state='top'; this.rest=this.grace; this.coasting=false;
          }
        }
      } else if(this.state==='top') {
        // A rider leaving the deep shaft starts one uninterrupted coast.
        // Returning to a silent car cannot spend the same charge twice.
        if(!aboard) this.coasting=true;
        if(aboard && this.powered && (!this.timedTop || !this.coasting)) {
          this.rest=this.grace; this.coasting=false;
        } else if(--this.rest<=0) this.state='down';
      }
      if(this.state==='down') {
        this.y=Math.max(0,this.y-this.descent/120);
        if(this.y<=1e-8) {
          this.y=0; this.state='base';
          this.board=0;
          if(this.timedTop) {
            this.prime=this.start=this.last=-1000;
            this.powered=false;
          }
        }
      }
      this.travel=this.y-was;
      return this.travel;
    }
  }
  R.Timing={QUIET,TRAVEL,HOLD_A,HOLD_B};
  Object.assign(R,{Circuit,Root,Lift});
})();
