/* Continuous field texture. Interpolate signed samples before tone mapping.
   The same world-space texel remains under each stone as the camera moves. */
(() => {
  'use strict';
  const R = globalThis.Refrain;
  const { layer } = R.Art;
  const detail=2, cell=4*detail;
  const size = 584*detail, rows = 332*detail;
  const { round, abs, min, max } = Math;
  const negative = new Uint32Array(4097);
  const amplitude = new Float32Array(4097);
  // ImageData stores RGBA bytes. Detect byte order once for packed writes.
  const little = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
  function rgba(r,g,b,a) {
    return little ? (r | (g<<8) | (b<<16) | (a<<24)) : ((r<<24) | (g<<16) | (b<<8) | a);
  }
  for(let i=0; i<=4096; i++) {
    const m = max(0,i/640-.021);
    amplitude[i] = (m/(m+.28)) * R.smooth(0,.065,m);
    negative[i] = rgba(1,13,26,round(26*amplitude[i]));
  }
  // The faintest positive texel with nonzero alpha, even on a rising crest.
  const floor = amplitude.findIndex(a => a*116 >= .5)-.5;
  const faint = -amplitude.findIndex(a => a*26 >= .5)+.5;
  function shade(p,prev) {
    if (p<=faint) return negative[min(4096,-round(p))];
    if (p<floor) return 0;
    // The time derivative picks out the leading lip of a positive crest.
    const v = ((p-prev)/(p+23)-.077)*23;
    const lip=1/(1+v*v);
    const alpha=min(73,((49+67*lip)*amplitude[min(4096,(p+.5)|0)]+.5)|0);
    return rgba(184+((22*lip+.5)|0),255,232,alpha);
  }
  class Pressure {
    constructor() {
      this.c = layer(size,rows,true,false);
      this.image = this.c.createImageData(size,rows);
      this.pixels = new Uint32Array(this.image.data.buffer);
    }
    draw(out, game, camera, amount, scale) {
      const {left, top} = camera;
      const width=camera.width*detail,height=camera.height*detail;
      const field = game.field;
      const grid = field.pressure, previous=field.previous, mask = field.solid;
      const x0 = round(field.gridX(left/16)*cell), y0 = round(field.gridY(-top/16)*cell);
      const w = field.width;
      const mul = 640/field.threshold, dest = this.pixels;
      dest.fill(0);
      let draw = false;
      const startX = x0 & -cell, endX = x0+width, endY = y0+height;
      for (let gy = y0 & -cell; gy < endY; gy += cell) {
        if (gy<0 || gy >= (field.height-1)*cell) continue;
        const dy = gy-y0;
        const row = gy/cell*w;
        for(let gx = startX; gx<endX; gx+=cell) {
          if (gx < 0 || gx >= (w-1)*cell) continue;
          const i = row + gx/cell, j = i+w;
          const a = grid[i]*mul, b = grid[i+1]*mul, d = grid[j]*mul, e = grid[j+1]*mul;
          if (abs(a)<floor && abs(b)<floor && abs(d)<floor && abs(e)<floor) continue;
          draw = true;
          const dx = gx-x0;
          const edge = mask[i]|mask[i+1]|mask[j]|mask[j+1];
          const a0=previous[i]*mul,b0=previous[i+1]*mul,d0=previous[j]*mul,e0=previous[j+1]*mul;
          const xlo = max(0,-dx), xhi = min(cell,width-dx);
          if (!edge) {
            // Most squares are open air. Keep the masking math and object
            // lookups out of that inner loop. Interpolate before shading.
            for(let y=max(0,-dy); y<min(cell,height-dy); y++) {
              const v=(y+.5)/cell;
              const s=a+(d-a)*v, k=(b+(e-b)*v-s)/cell;
              const s0=a0+(d0-a0)*v, k0=(b0+(e0-b0)*v-s0)/cell;
              const base=(dy+y)*size+dx;
              for(let x=xlo; x<xhi; x++)
                dest[base+x]=shade(s+k*(x+.5),s0+k0*(x+.5));
            }
            continue;
          }
          for(let y=max(0,-dy); y<min(cell,height-dy); y++) {
            const v = (y+.5)/cell;
            const s = a+(d-a)*v, t = b+(e-b)*v;
            const s0=a0+(d0-a0)*v, t0=b0+(e0-b0)*v;
            const base = (dy+y)*size+dx;
            for(let x=xlo; x<xhi; x++) {
              const u = (x+.5)/cell;
              let p = s+(t-s)*u, prev=s0+(t0-s0)*u;
              // Do not borrow pressure through a wall or across a one-cell ledge.
              if(mask[(v<.5 ? i : j) + (u>=.5 ? 1 : 0)]) continue;
              const blocked = (1-v)*((1-u)*mask[i]+u*mask[i+1]) + v*((1-u)*mask[j]+u*mask[j+1]);
              const air=max(.25,1-blocked);
              dest[base+x]=shade(p/air,prev/air);
            }
          }
        }
      }
      if(!draw) return;
      const c = this.c;
      c.putImageData(this.image,0,0,0,0,width,height);
      // Exclude the visible thickness of every ledge (the acoustic surface
      // itself is just one cell). No dynamic normalisation or inventory tests.
      c.save(); c.scale(detail,detail); c.translate(-left,-top);
      for(const p of game.world.platforms) c.clearRect(p.a*16,-p.y*16,(p.b-p.a)*16,p.y===9?14:10);
      c.restore();
      let hit = 0;
      for (const f of game.recent) if (f.type === 'land') {
        hit = max(hit,R.smooth(3,9,f.height)*(1-R.smooth(.45,1.52,game.time-f.t)));
      }
      out.save();
      out.imageSmoothingEnabled = true; out.imageSmoothingQuality = 'low';
      out.globalAlpha = game.room==='P' ? R.lerp(.15 + .78*hit,1,amount) :
        R.lerp(.055 + .27*hit,.95,amount);
      out.drawImage(c.canvas,0,0,width,height,0,0,camera.width*scale,camera.height*scale);
      out.restore();
    }
  }
  R.Pressure = Pressure;
})();
