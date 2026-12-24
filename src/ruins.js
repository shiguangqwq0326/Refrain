/* Static level art in world pixels. The panel and receiver are separate so the
   field can illuminate them after drawing the terrain and the listening pass. */
(() => {
  'use strict';
  const R = globalThis.Refrain;
  const { WORLD: W, smooth } = R;
  const { layer, grad, glow, rect, line, arc, Mason } = R.Art;
  const { PI, round, sin } = Math;
  const X0 = 140, Y0 = 374;

  function leftWall(m) {
    const c = m.c;
    m.wall(-140, -342, 140, 342, 1, 18);
    m.wall(-37, -249, 36, 249, 2, 19);
    for (let n = 0; n < 15; n++) {
      const y = -n * 19;
      rect(c, -2, y - 17, 2, 16, '#364d5a');
      rect(c, -1, y - 18, 1, m.n(5, 16), '#82918b');
      rect(c, -3, y - 1, 3, 1, '#122435');
    }
    c.save(); c.beginPath(); c.rect(-80, -225, 80, 225); c.clip();
    m.seal(-4, -119, 17, 2);
    m.seal(-58, -28, 27, 1);
    rect(c, -100, -230, 100, 230, grad(c, -75, 0, 0, 0,
      [0, '#0f1b2beb', 1, '#16243514']));
    c.restore();
    for (const slit of W.wall.slits) {
      const y = round(-slit * 16);
      rect(c, -22, y - 3, 22, 7, '#132436');
      rect(c, -20, y - 1, 20, 2, '#7eac9b');
      rect(c, -18, y, 16, 1, '#deefb8');
      rect(c, -20, y+2, 20, 1, '#516761');
      rect(c, -20, y+3, 19, 1, '#6b807c');
      glow(c, -6, y, 23, 7, '#93e5c2', .28);
    }
    m.moss(-43, -165, 26, 1, 56);
    m.vine(-13, -188, 55, 1);
    m.moss(-44, -42, 25, 1, 23);
    m.moss(-16, -2, 44, 2, 13);
    m.sprig(3, 0, 6, 1, 3);
    m.sprig(8, 0, 8, 2, 2);
    m.sprig(26, 0, 7, 1);
  }

  function bridge(m, a, b, h, brightness) {
    const x = a * 16, y = -h * 16, w = (b - a) * 16;
    m.footing(x, y, w, 365 - y);
    m.course(x, y, w, brightness);
    for (let i = x + 12; i < x + w - 6; i += m.n(52, 96)) {
      if (i > 54 && i < 170) continue;
      if (i >= 826 && i < 919) continue;
      m.moss(i - 6, y + m.n(0, 2), m.n(10, 21), brightness + 1, m.n(6, 16));
    }
  }

  function stairs(m) {
    const c = m.c;
    m.footing(432, 0, 64, 156);
    for (const s of W.risers) {
      const x = s.x * 16, y = -s.y * 16;
      m.wall(x, y, 33, -y + 4, 2, 13, -1);
      rect(c, x, y + 6, 1, 11, '#657372');
      rect(c, x, y + 6, 33, 2, '#101e2ead');
      m.course(x, y, 32, 1);
      m.moss(x + 11, y, 15, 2, 9);
      m.sprig(x - 1, y + 16, 8, 2);
    }
    m.moss(396, 0, 33, 2, 13);
  }

  function floaters(m) {
    const c = m.c;
    for (const s of W.platforms) {
      const x = s.a * 16, y = -s.y * 16, w = (s.b - s.a) * 16, tall = s.y === 9;
      const thickness = tall ? 16 : 10;
      glow(c, x + w/2, y + 8, w*.88, 36, '#0d2133', tall ? .52 : .32);
      m.wall(x + 3, y + 4, w - 6, thickness - 3, 2, thickness - 3);
      rect(c, x + 3, y + 5, w - 6, 4, '#0f1e3094');
      if (tall) {
        for (const dx of [7, w-34]) {
          m.block(x + dx, y + 14, 26, 5, 1);
          m.block(x + dx + 4, y + 18, 18, 6, 2);
          m.block(x + dx + 7, y + 23, 12, 4, 1);
        }
        m.moss(x + 9, y + 1, 19, 2, 41);
        m.vine(x + 20, y + 11, 42, 1);
      }
      m.course(x, y, w, 1);
      rect(c, x + 1, y+1, w - 2, 1, '#bfcc9747');
      const mx = x + (tall ? w - 39 : 8);
      m.moss(mx, y, tall ? 31 : 17, 2, tall ? 30 : 14);
      m.vine(mx + 13, y+1, tall ? 53 : 23, 1);
      m.vine(mx + 9, y+1, tall ? 35 : 16, 2);
      m.sprig(x+w-9, y, 5, 2);
      rect(c, x+1, y, 4, 1, '#e7dfac');
      rect(c, x+w-5, y, 4, 1, '#efdda4');
    }
  }
  function slope(m) {
    const c = m.c;
    // Strip-map the same stone edge onto the ramp at one-pixel intervals.
    const strip = layer(96, 300);
    const s = new Mason(strip, 5235);
    s.footing(0, 0, 96, 297); s.course(0, 0, 96, 1);
    for (let column = 0; column < 96; column++) {
      c.drawImage(strip.canvas, column, 0, 1, 299, 896 + column, round(-48 + column/6), 1, 299);
    }
    m.moss(950, -38, 21, 2, 16);
    m.sprig(980, -34, 9, 2, 2);
  }
  function cliff(m, cliff, large) {
    const c = m.c, x = cliff.x * 16, y = -cliff.y * 16;
    const h = round((cliff.y - W.ground(cliff.x)) * 16);
    if (large) {
      c.save(); c.beginPath(); c.rect(x-160,y+7,160,285); c.clip();
      m.wall(x-160,y+9,158,285,1,17);
      for(let i=0;i<3;i++) {
        const u=x-124+42*i, v=y+14+20*i;
        m.wall(u-24,y+7,35,250,0,22);
        m.block(u-31,v+32,41,7,1);
        m.block(u-25,v+39,35,6,2);
        m.moss(u-31,v+32,41,1,37);
        m.vine(u-10,v+38,55,1);
      }
      for(let i=0;i<5;i++) {
        const u=x-26-i*31, v=y+138-i*9;
        m.wall(u,v,36,138,0,13);
        m.block(u-4,v,39,7,1);
        m.moss(u-4,v,32,1,21);
      }
      rect(c,x-160,y+7,160,285,grad(c,x-134,y+37,x,y+155,[0,'#0919284b',1,'#0c1d3382']));
      c.restore();
    }
    m.wall(x - 38, y + 7, 38, h, 2, 16);
    rect(c, x - 40, y + 7, 40, h, grad(c, x - 40, 0, x, 0,
      [0, '#0c1c30bc', .5, '#0c1c3059', 1, '#22344a00']));
    if (large) {
      c.save(); c.beginPath(); c.rect(x - 66, y + 6, 66, h); c.clip();
      m.seal(x - 7, y + 43, 17, 2);
      c.restore();
      m.moss(x - 41, y + 73, 16, 1, 33);
      m.vine(x-30, y + 73, 33, 0);
      m.moss(x - 44, y + 123, 36, 1, 26);
      rect(c,x-124,y+h+7,124,140,grad(c,x-90,y+h,x,y+h+94,
        [0,'#0d1a2c38',1,'#091725a3']));
    }
    for (let j = 9; j < h; j++) {
      if (j % 16 !== 6) {
        m.pixel(x-2, y+j, '#79827b');
        m.pixel(x-1, y+j, m.rand() < .48 ? '#c7c28d' : '#859387');
      }
    }
    m.moss(x - 36, y, 27, large ? 3 : 2, 9);
    m.sprig(x - 6, y, 7, large ? 3 : 2);
    m.moss(x - 6, y + h, 23, 2, 10);
    m.sprig(x + 7, y + h, 9, 2, 3);
    m.sprig(x + 10, y + h, 8, large ? 3 : 2, 2);
  }
  function ending(m, tree) {
    const x = 98 * 16, y = 13 * 16;
    // An old tree grips the rock at the edge of the gorge. Keep this
    // silhouette organic: a row of horizontal stones reads as another stair.
    m.footing(x, y, 145, 168);
    if (tree && tree.naturalWidth) {
      m.c.save();
      m.c.imageSmoothingEnabled=true;
      m.c.imageSmoothingQuality='high';
      m.c.drawImage(tree,x-34,y-252,199,264);
      m.c.restore();
    } else {
      m.wall(x,y-96,150,110,1,16);
      m.moss(x-8,y-96,152,1,59);
    }
    for (let i = 0; i < 8; i++) m.sprig(x + m.n(-15, 8), y - m.n(0, 8), 4, m.n(1,3), m.n(1,3));
    m.moss(x-31, y, 25, 3, 12);
    m.moss(x+8, y+9, 46, 1, 22);
    m.vine(x+25,y+4,41,1);
    m.vine(x+56,y+4,29,1);
    m.vine(x+94,y+3,52,0);
  }

  function portal(m) {
    const c = m.c;
    const x = W.door.x * 16, y = -W.door.y * 16;
    c.save(); c.translate(x, y);
    m.wall(-6, -326, 49, 254, 1, 15);
    for (let q = -320; q < -90; q += 22) {
      m.block(-8, q, 12, 22, 2, -1);
      m.block(34, q, 12, 22, 1);
    }
    // Short projecting buttresses behind the carved lintel.
    m.wall(-18,-228,12,131,2,16,-1);
    m.wall(43,-228,18,147,1,15);
    m.block(-20,-115,17,12,2,-1);
    m.block(39,-116,26,10,2,1);
    m.wall(47,-112,14,116,1,16);
    m.moss(45,-107,21,1,59);
    m.vine(57,-79,47,1);
    m.moss(-22,-114,21,2,21);
    m.vine(-18,-113,47,1);
    // Three carved lines converge on the same sounding stone below.
    for (const j of [9, 17, 25]) {
      rect(c, j, -261, 1, 170, '#122334');
      rect(c, j+1, -261, 1, 170, '#455866');
      arc(c, 18, -123, j - 3, PI, PI*2, '#5e706c77');
    }
    for (const [t, w, h, shade] of [[-99, 58, 7, 2], [-92, 51, 8, 3],
      [-84, 49, 6, 2], [-78, 42, 6, 3]]) {
      m.block(18 - w/2, t, w, h, shade);
    }
    rect(c, -11, -99, 58, 1, '#889784');
    rect(c, -6, -84, 47, 2, '#101e2e9c');
    rect(c, -3, -76, 41, 2, '#273747');
    for (const u of [-8, 36]) {
      m.wall(u, -73, 8, 73, 3, 14, u < 0 ? -1 : 1);
      rect(c, u + (u < 0 ? 0 : 6), -70, 1, 58, '#758678');
      rect(c, u + (u < 0 ? 7 : 0), -72, 1, 68, '#132437');
      m.block(u-2, -72, 12, 6, 3);
      m.block(u-2, -16, 12, 6, 3);
      m.block(u-2, -10, 12, 10, 2);
    }
    m.moss(-14, -98, 29, 2, 22);
    m.vine(-7, -99, 47, 1);
    m.vine(43, -112, 78, 1);
    m.vine(37, -96, 40, 2);
    m.moss(19, -148, 27, 1, 53);
    m.moss(-15, -166, 27, 1, 34);
    m.moss(-44, 0, 19, 2, 9);
    m.moss(32, 2, 34, 2, 9);
    m.sprig(-11, -1, 6, 1, 2);
    m.sprig(46, 1, 7, 2, 2);
    c.restore();
  }

  function makePanel() {
    const c = layer(36, 72), m = new Mason(c, 1648);
    rect(c, 0, 0, 36, 72, '#111e2c');
    rect(c, 1, 1, 34, 70, '#4a5962');
    rect(c, 2, 2, 32, 68, '#18273a');
    rect(c, 4, 4, 29, 63, '#253748');
    rect(c, 5, 5, 27, 61, grad(c, 0, 5, 0, 68, [0,'#203244',.66,'#344958',1,'#263746']));
    for (let i = 0; i < 254; i++) {
      m.pixel(m.n(5,30), m.n(5,65), m.rand() < .45 ? '#68867b28' : '#162a3b50', m.n(1,2));
    }
    for (const r of [8, 16, 24]) {
      arc(c, 30, 55, r, PI, PI*1.5, '#172838');
      arc(c, 30, 56, r, PI, PI*1.5, '#788474');
      arc(c, 30, 56, r-1, PI, PI*1.5, '#1f3342');
    }
    rect(c, 5, 57, 26, 1, '#738275');
    rect(c, 5, 58, 26, 1, '#152738');
    rect(c, 6, 65, 25, 1, '#4e5f63');
    // The little diamond echoes the receiver, never a keyhole.
    for (let i = 0; i < 4; i++) rect(c, 30-i, 55-i, i+1, 1, '#708779');
    rect(c, 0, 0, 36, 14, grad(c, 0, 0, 0, 14, [0,'#071426ad',1,'#0b172400']));
    return c.canvas;
  }
  class Ruins {
    constructor(tree) {
      const c = layer(1860, 750), m = new Mason(c, 4362735);
      c.translate(X0, Y0);
      bridge(m, -8, 27, 0, 1);
      bridge(m, 31, 56, 3, 1);
      bridge(m, 62, 72, 0, 1);
      bridge(m, 72, 82, -4, 1);
      bridge(m, 82, 98, -13, 2);
      stairs(m); slope(m); leftWall(m); floaters(m); portal(m);
      for (const k of W.cliffs) cliff(m, k, k.x === 82);
      ending(m,tree);
      this.canvas = c.canvas;
      this.panel = makePanel();
    }
    draw(c) { c.drawImage(this.canvas, -X0, -Y0); }
    instrument(c, game) {
      const g = game.gate, t = game.time, door = W.door;
      const x = round(door.x * 16), y = round(-door.y * 16);
      c.save(); c.translate(x, y);
      const lift = round(72 * g.fraction);
      const force = R.clamp(game.field.ratio * 2.25);
      const resonance = Math.max(force, g.arcs[0] * .83);
      if (lift < 72) {
        c.save(); c.beginPath(); c.rect(0, -72, 36, 72); c.clip();
        c.translate(0, -lift);
        c.drawImage(this.panel, 0, -72);
        for (let i = 0; i < 3; i++) {
          const a = g.arcs[i];
          if (a < .01) continue;
            const r = 8 + i * 8, end = PI * (1 + .5 * Math.min(i===2&&g.phase==='closed'?.76:1, a * 1.24));
          c.globalAlpha = a;
          c.shadowBlur = 4; c.shadowColor = '#bcffd0';
          arc(c, 30, -16, r, PI, end, '#eeffd0');
          c.shadowBlur = 0;
          c.globalAlpha *= .45;
          arc(c, 30, -16, r-1, PI, end, '#9af7b4');
        }
        c.globalAlpha = 1;
        glow(c, 29, -17, 16 + resonance*10, 16 + resonance*10, '#baffa4', .09 + resonance*.37);
        for (let i = 0; i < 3; i++) rect(c, 30-i, -17-i, i+1, 1, '#cde8a2');
        if (g.phase === 'rising') rect(c, 0, -1, 36, 1, '#f5f4b0');
        c.restore();
      }
      if (lift) {
        glow(c, 17, -lift+3, 42, 13, '#f5e4a6', .48 * (1-smooth(.3, .9, g.age)));
        rect(c, 0, -72, 36, 3, '#132436');
      }
      // The visible receiver is centred precisely on the air sample (53.5, 3.75).
      const u = round((door.px-door.x)*16), v = round((door.y-door.py)*16);
      const lit = g.phase === 'closed' ? resonance : .82;
      rect(c,u-9,-2,19,4,'#293d4b');
      rect(c,u-8,-2,17,1,'#98a18b');
      rect(c,u-7,0,15,1,'#55655e');
      line(c, u, -1, 0, -1, '#8e977d');
      for (const side of [-1,1]) {
        line(c,u+side*10,-2,u+side*7,-5,'#657465');
        line(c,u+side*9,-2,u+side*6,-5,'#2a4247');
        rect(c,u+side*7,-5,1,1,'#bfcb8f');
      }
      glow(c, u, v, 11 + 10*lit, 11 + 10*lit, '#c3f2ae', .06 + lit*.29);
      // Two partly etched arcs leave the receiver's air pocket free, so
      // even a flower set directly on the inlay has a distinct silhouette.
      arc(c, u, v+2, 5, 1.14*PI,1.86*PI,'#a0af8fa3');
      arc(c, u, v+2, 8, 1.13*PI,1.87*PI,'#889a8277');
      rect(c,u,v,1,1,'#b9cc99');
      c.globalAlpha = lit;
      arc(c, u, v+2, 5, 1.14*PI,1.86*PI,'#defdb2');
      arc(c, u, v+2, 8, 1.13*PI,1.87*PI,'#b1db9e');
      rect(c,u-1,v,3,1,'#feffcc');
      rect(c,u,v-1,1,3,'#feffcc');
      rect(c,u-7,-1,31,1,'#e6faba');
      c.globalAlpha = .58 * lit;
      for (let i = 0; i < 10; ++i) {
        const q = (i * .618 + t * .7) % 1;
        rect(c, u + 11 * sin(i * 4.3 + q), v + 8 - 21*q, 1, 1, '#e8fabb');
      }
      c.restore();
    }
  }
  R.Ruins = Ruins;
})();
