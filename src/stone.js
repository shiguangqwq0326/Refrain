/* Procedural pixel masonry. All randomness here is local to the art pass. */
(() => {
  'use strict';
  const R = globalThis.Refrain, W = R.WORLD;
  const { clamp, lerp } = R;
  const { floor, round, abs, sqrt, PI } = Math;

  function random(seed) {
    return () => {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      return (seed >>> 0) * (1 / 4294967296);
    };
  }
  function layer(w, h, alpha = true, cpu = true) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    // Pixel-art sheets are redrawn from thousands of tiny runs, then sampled
    // as textures. Keeping those on the CPU avoids a first-frame GPU stall.
    // The output canvas and continuous pressure texture may stay accelerated.
    const c = canvas.getContext('2d', { alpha, willReadFrequently:cpu });
    c.imageSmoothingEnabled = false;
    return c;
  }
  function grad(c, x, y, u, v, stops) {
    const g = c.createLinearGradient(x, y, u, v);
    for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
    return g;
  }
  function glow(c, x, y, w, h, color, opacity = 1) {
    if (opacity < .002 || w <= 0 || h <= 0) return;
    c.save(); c.translate(x, y); c.scale(w, h);
    c.globalAlpha *= Math.min(opacity, 1);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color); g.addColorStop(.5, color + '5a'); g.addColorStop(1, color + '00');
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(round(x), round(y), round(w), round(h));
  }
  function line(c, x, y, u, v, color) {
    x = round(x); y = round(y); u = round(u); v = round(v);
    const dx = abs(u - x), sx = x < u ? 1 : -1, dy = -abs(v - y), sy = y < v ? 1 : -1;
    let err = dx + dy;
    c.fillStyle = color;
    for (;;) {
      c.fillRect(x, y, 1, 1);
      if (x === u && y === v) break;
      const t = 2 * err;
      if (t >= dy) { err += dy; x += sx; }
      if (t <= dx) { err += dx; y += sy; }
    }
  }
  function arc(c, x, y, radius, a, b, color) {
    const length = Math.max(1, Math.ceil((b - a) * radius * 2));
    let lastX = 9999, lastY = 9999;
    c.fillStyle = color;
    for (let i = 0; i <= length; i++) {
      const theta = lerp(a, b, i / length);
      const u = round(x + radius * Math.cos(theta)), v = round(y + radius * Math.sin(theta));
      if (u !== lastX || v !== lastY) c.fillRect(u, v, 1, 1);
      lastX = u; lastY = v;
    }
  }
  // A dark bed joint, cool shadow, body, bevel, mossy highlight.
  const rock = [
    ['#0c1929', '#132234', '#172a3d', '#203349', '#293c4e'],
    ['#102033', '#192b40', '#22364a', '#2c4257', '#394d5d'],
    ['#132233', '#213346', '#2d4358', '#3e5665', '#576c76'],
    ['#18283a', '#2d4153', '#40576a', '#5a707b', '#7f9392'],
    ['#152735', '#36475a', '#506673', '#738389', '#afafa0']
  ];
  const greens = [
    ['#122b36', '#1e3940', '#29484a', '#354f49', '#516148'],
    ['#21373c', '#324b43', '#465e46', '#5f7547', '#879052'],
    ['#364843', '#536542', '#748345', '#9b9f51', '#cbbe6e'],
    ['#40513b', '#69733e', '#9a9641', '#c2ad48', '#ffe090']
  ];

  class Mason {
    constructor(c, seed) {
      this.c = c; this.rand = random(seed);
    }
    n(a, b) { return floor(this.rand() * (b - a + 1)) + a; }
    pixel(x, y, color, w = 1, h = 1) { rect(this.c, x, y, w, h, color); }

    // Individually chipped ashlar with low-contrast mineral flecks.
    block(x, y, w, h, l = 1, side = 1) {
      if (h < 1 || w < 2) return;
      const c = this.c, p = rock[l], r = this.rand;
      rect(c, x, y, w, h, p[0]);
      rect(c, x + 1, y + 1, w - 1, h - 2, p[2]);
      rect(c, x + 2, y + 1, w - 3, 1, p[3]);
      rect(c, x + (side < 0 ? w - 1 : 1), y + 2, 1, h - 3, p[1]);
      rect(c, x + (side > 0 ? w - 1 : 1), y + 2, 1, h - 4, p[3]);
      for (let i = 0, count = Math.max(1, w * h / 10); i < count; i++) {
        const ax = this.n(1, w - 2), ay = this.n(1, h - 2);
        const tone = ay > h - 4 ? 1 : r() > .51 ? 3 : 1;
        this.pixel(x + ax, y + ay, p[tone] + (r() < .84 ? '68' : 'ab'), r() > .71 ? 2 : 1);
        if (r() < .18 && ay + 2 < h) this.pixel(x + ax, y + ay + 1, p[tone] + '63', 2);
      }
      for (let i = 0; i < w / 10; i++) {
        const px = x + this.n(1, w - 2), chip = r() > .6;
        this.pixel(px, y + 1, chip ? p[1] : p[4] + '87', r() > .68 ? 1 : 2);
        if (chip) this.pixel(px, y + 2, p[3]);
        this.pixel(x + this.n(1, w - 2), y + h - 2, p[1], 2);
      }
      if (h > 8 && w > 10 && r() < .23) {
        let px = this.n(x + 4, x + w - 5);
        for (let j = 1, count = this.n(4, h - 2); j < count; j++) {
          px = clamp(px + this.n(-1, 1), x + 1, x + w - 2);
          this.pixel(px, y + j, p[0] + '94');
          if (r() < .6) this.pixel(px + 1, y + j, p[4] + '40');
        }
      }
    }
    wall(x, y, w, h, l, row = 16, side = 1) {
      for (let j = 0; j < h; j += row) {
        for (let k = 0; k < w;) {
          let bw = Math.min(w - k, this.n(13, 31));
          if (w - k - bw < 8) bw = w - k;
          this.block(x + k, y + j, bw, Math.min(h - j, row),
            clamp(l + (this.rand() > .79 ? this.n(-1, 1) : 0), 0, 4), side);
          k += bw;
        }
      }
    }
    // Flat top faces share the exact y-coordinate used for contact.
    course(x, y, w, light = 1) {
      const c = this.c, r = this.rand;
      const colors = [
        ['#66858a','#859d95','#a1ac9c','#c4c6a6'],
        ['#809597','#9fad9c','#c6c5a4','#f8e3a9'],
        ['#909c84','#cebf85','#ffe396','#fff2bd']
      ][light];
      rect(c, x, y + 6, w, 3, '#0c192bbb');
      for (let k = 0; k < w;) {
        let bw = Math.min(w - k, this.n(12, 25));
        if (w - k - bw < 7) bw = w - k;
        const px = x + k, h = r() < .4 ? 7 : 6;
        this.block(px, y, bw, h, this.n(2, 3));
        rect(c, px + 1, y + 1, bw - 2, 1, colors[0]);
        rect(c, px, y, bw - 1, 1, colors[this.n(1, 2)]);
        for (let j = 0; j < bw * .55; j++) {
          const u = this.n(0, bw - 2);
          this.pixel(px + u, y + (r() > .60 ? 1 : 0), colors[this.n(0, 3)], this.n(1, 2));
          if (r() > .69) this.pixel(px + u, y + this.n(2, 4), '#91ac902e', 2);
        }
        rect(c, px + 1, y + 2, this.n(2, Math.max(bw - 3, 2)), 1, colors[0] + '72');
        rect(c, px + bw - 2, y + 1, 1, 1, '#354d5b');
        rect(c, px + bw - 1, y, 1, 1, '#3e5660');
        if (r() > .47) this.sprig(px + this.n(1, bw - 2), y + 1, this.n(2, 5), light + 1);
        k += bw;
      }
    }
    sprig(x, y, n, l, size = 1) {
      const c = this.c, r = this.rand, p = greens[l];
      for (let i = 0; i < n; ++i) {
        const dx = this.n(-3, 3) * size, dy = this.n(1, 4) * size;
        const j = x + this.n(-3, 3);
        line(c, j, y, j + dx, y - dy, p[this.n(1, 3)]);
        if (r() > .4) this.pixel(j + dx, y - dy, p[4], r() > .8 ? 2 : 1);
      }
    }
    leaf(x, y, side, l, size = 1) {
      const p = greens[l], r = this.rand;
      const len = this.n(2, 4) * size;
      const tilt = this.n(-1, 1);
      for (let j = 0; j < len; j++) {
        const w = Math.max(1, round(len * .68 * (1 - j / len)));
        const xx = x + side * (j + 1);
        const yy = y + round((j / len) ** 2 * len * .9) + tilt;
        this.pixel(side > 0 ? xx : xx - w + 1, yy, p[j < 1 ? 2 : 1], w, this.n(1, 2));
        this.pixel(xx, yy, p[r() < .25 ? 4 : 3]);
      }
    }
    vine(x, y, len, l, wide = 1) {
      const c = this.c, r = this.rand, seed = r() * 10;
      let last = x, level = l;
      for (let i = 0; i < len; i++) {
        const xx = x + round(Math.sin(i / 7 + seed) * 1.45 + Math.cos(i * .15 + seed));
        if (i > len * .7 && r() < .16) level = Math.max(0, l - 1);
        line(c, last, y + i - 1, xx, y + i, greens[level][1]);
        if (r() < (i > len * .75 ? .25 : .58)) this.leaf(xx, y + i, r() < .5 ? 1 : -1, level, wide);
        if (r() < .2) this.pixel(xx, y + i, greens[level][3]);
        last = xx;
      }
    }
    moss(x, y, w, l, hang = 5) {
      const r = this.rand, p = greens[l];
      for (let j = 0; j < w; j++) {
        const amp = Math.sin(j / w * PI), u = x + j;
        if (r() < .7 * amp) {
          const height = this.n(1, 4);
          this.pixel(u, y - height + 1, p[this.n(0, 2)], 1, height + 1);
          this.pixel(u, y - height + 1, p[this.n(2, 4)], this.n(1, 2));
        }
        if (r() < amp * .2) this.vine(u, y, this.n(3, hang), Math.max(0, l - this.n(0, 1)));
        if (r() < .21) this.sprig(u, y, this.n(1, 3), l);
      }
    }
    // Circular motif repeated on the two ends of the walk.
    seal(x, y, r, l) {
      const c = this.c, p = rock[l];
      for (const rad of [r + 4, r, r - 3, 3]) {
        arc(c, x, y, rad, 0, PI * 2, p[0] + 'd6');
        arc(c, x, y + 1, rad, PI, PI * 2, p[4]);
        arc(c, x, y + 1, rad, 0, PI, p[3]);
      }
      for (let j = 0; j < 16; j++) {
        const t = j * PI / 8, co = Math.cos(t), si = Math.sin(t);
        line(c, x + co * r, y + si * r, x + co * (r+4), y + si * (r+4), p[0]);
      }
    }
    // Below the walkway: an old wall of blind arches, far darker than the
    // playable surface so its carved capitals cannot be read as platforms.
    footing(x, y, w, h) {
      const c = this.c;
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      this.wall(x, y, w, h, 0, 15);
      for (let j = x + 26; j < x + w + 44; j += 78) {
        const cy = y + 39;
        for (let u = -30; u <= 30; u++) {
          const dy = round(sqrt(900 - u * u));
          this.pixel(j + u, cy - dy, '#101f30c7', 1, 45 + dy);
        }
        for (let n = 0; n < 3; n++) {
          const rr = 31 - n * 5;
          arc(c, j, cy, rr, PI, PI * 2, '#0a1828bc');
          arc(c, j, cy - 1, rr, PI, PI * 2, '#294057bb');
          for (const dir of [-1, 1]) rect(c, j + dir * rr, cy, 1, 40, '#0d1a2a');
        }
        for (let q = 1; q < 12; q++) {
          const t = q * PI / 12;
          line(c, j - 30 * Math.cos(t), cy - 30 * Math.sin(t),
            j - 27 * Math.cos(t), cy - 27 * Math.sin(t), '#0c192887');
        }
        // A worn boss, loosely echoing the instrument on the upper floor.
        arc(c,j,cy-3,6,0,PI*2,'#0d1926');
        arc(c,j,cy-2,6,PI*.12,PI*.9,'#293e4b');
        arc(c,j,cy-3,5,PI,PI*1.96,'#203547');
        if(this.rand()<.43) this.vine(j+this.n(-19,19),cy+3,this.n(5,17),0);
        this.wall(j + 32, y + 8, 14, h, 0, 12);
        this.block(j + 29, y + 8, 20, 5, 1);
        this.block(j + 30, y + 14, 18, 4, 0);
        if (this.rand() > .3) this.moss(j + this.n(-29, 1), y + 47, this.n(9, 35), 0, 18);
      }
      rect(c, x, y, w, h, grad(c, 0, y, 0, y + 125, [0, '#071625ce', .30, '#1022374c', 1, '#0b192998']));
      for (let j = x + this.n(-22,4); j < x + w; j+=this.n(58,107)) {
        const bw=this.n(27,61), top=y+this.n(45,72);
        this.wall(j,top,bw,this.n(2,5)*13,0,13);
        this.moss(j+this.n(-5,6),top,Math.min(29,bw),1,14);
        if(this.rand()>.28) {
          const u=j+this.n(4,15);
          this.block(u,top-10,this.n(13,23),10,0);
          this.moss(u-3,top-10,this.n(7,21),1,12);
        }
      }
      rect(c,x,y+32,w,h-32,grad(c,0,y+32,0,y+140,[0,'#0f223803',.4,'#12243855',1,'#0b162795']));
      rect(c, x, y+8, w, 1, '#091729c0');
      c.restore();
    }
  }
  R.Art = { random, layer, grad, glow, rect, line, arc, rock, greens, Mason };
})();
