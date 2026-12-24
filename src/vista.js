/* Four planes of depth: the ridge, the rain, the gallery and close ivy.
   Motion is driven by the simulation clock, including the reveal down below. */
(() => {
  'use strict';
  const R = globalThis.Refrain;
  const { clamp, lerp, smooth } = R;
  const { layer, rect, grad, glow, line, arc, Mason, random } = R.Art;
  const { sin, cos, PI, round, floor, sqrt, abs } = Math;
  const mod = (v, n) => ((v % n) + n) % n;

  // Individual wedge-shaped stones. The empty space under each arch is real
  // transparency, with the distant mountain and rain planes visible through it.
  function vault(m, x, y, rad, depth) {
    const c = m.c, shade = depth ? '#182d3f' : '#112537';
    for (let j = -rad-13; j <= rad+13; j++) {
      const r = Math.min(rad, abs(j));
      const bot = round(y - sqrt(rad*rad - r*r));
      rect(c, x+j, 0, 1, bot+1, depth ? '#152b3d' : '#172e42');
      if (!depth && r < rad) {
        for (let n=0; n < 6; ++n) {
          const u = m.n(0,bot);
          m.pixel(x+j, u, m.rand() < .5 ? '#2e465438' : '#0c1e313e');
        }
      }
    }
    for (let j = 0; j < 13; j++) {
      const a = PI + PI*j/13, b = PI + PI*(j+1)/13;
      const tone = depth ? '#1c3344' : ['#2c4355','#294054','#2b4254','#304858'][m.n(0,3)];
      for (let r = rad; r <= rad+11; r++) {
        arc(c,x,y,r,a,b, (r === rad || r === rad+6 || r === rad+11) ?
          shade : r === rad+1 ? '#354e59' : tone);
      }
      line(c, x + cos(a)*rad, y + sin(a)*rad, x + cos(a)*(rad+11), y + sin(a)*(rad+11), shade);
      if (depth) continue;
      for (let k = 0; k < 13; k++) {
        const t = lerp(a,b,m.rand()), r = m.n(rad+1,rad+10);
        m.pixel(x+r*cos(t), y+r*sin(t), m.rand() < .8 ? '#142b3c61' : '#81905c60');
      }
      for (let k = 0; k < 4; k++) {
        const t = lerp(a,b,m.rand());
        m.pixel(x+rad*cos(t), y+rad*sin(t), '#86917a76',m.n(1,2));
      }
    }
  }
  function arcade() {
    const c = layer(1000, 500), m = new Mason(c, 563434);
    const start = 276, y = 163, spacing = 112;
    rect(c, 0, 0, start, 500, '#102538');
    for (let i = 0; i < 4; i++) {
      const offset = 18 + i * 7;
      vault(m, 135-i*15, y+offset, 99-13*i, true);
      const x = 226-i*27;
      rect(c,x,y+offset,15-i,190,'#1c3546');
      rect(c,x+3,y+offset,6-i,190,'#152a3c');
      m.block(x-3,y+offset,19-i,7,1);
    }
    rect(c, 0, 0, start, 490, grad(c, 0, y-10, 0, y+90, [0,'#0e223784',1,'#1c3541cd']));
    for (let j=0; j < 4; j++) vault(m,start + spacing*j + spacing/2,y,44,0);
    for (let i=0; i<=4; ++i) {
      const x = start+i*spacing;
      m.wall(x-17,y+111,34,186,1,22);
      m.wall(x-11,y+8,22,250,2,27);
      rect(c,x-9,y+11,3,172,'#22374a');
      rect(c,x+3,y+11,2,172,'#172c3f8d');
      rect(c,x+8,y+11,2,172,'#6880798e');
      rect(c,x+10,y+11,1,172,'#aab6929b');
      rect(c,x-10,y+5,20,29,grad(c,0,y+7,0,y+30,[0,'#0b2131e2',1,'#0b223100']));
      for (const [dy,w,h,l] of [[-3,36,6,2],[3,29,4,2],[7,25,4,2],[98,27,5,2],[103,33,9,2],[112,37,9,1]]) {
        m.block(x - floor(w/2), y+dy, w, h, l);
      }
      rect(c,x-18,y-3,36,1,'#58685f');
      m.wall(x-18,y+117,36,178,1,24);
      rect(c,x-17,y+121,35,120,grad(c,0,y+121,0,y+178,[0,'#162c3fdc',1,'#2e48522f']));
      rect(c,x+16,y+112,2,80,'#78918142');
      if (i %2 === 1) {
        m.moss(x-15,y-3,24,1,24);
        m.vine(x-7,y-2,54,1);
      }
      if (i > 0) m.vine(x+m.n(-10,11),y-109,m.n(30,86),1);
      if(i===4) {
        m.moss(x-29,y-72,42,2,48);
        for(let k=0;k<8;k++) m.vine(x+m.n(-12,13),y-86,m.n(25,108),m.n(1,2));
        m.vine(x+10,y-8,91,2);
        m.moss(x-14,y-3,27,2,46);
      }
    }
    c.save(); c.globalCompositeOperation = 'source-atop';
    rect(c,0,0,1000,500,grad(c,0,0,0,350,[0,'#1023385a',.47,'#15304721',.69,'#33606a38',1,'#567977e5']));
    rect(c,0,0,1000,500,grad(c,225,0,780,0,[0,'#12273756',.8,'#36525814',1,'#82a38954']));
    c.restore();
    return c.canvas;
  }

  function canopy() {
    const c = layer(1540,360);
    const m = new Mason(c,98742);
    for (let i = 0; i<80; i++) {
      const x = m.n(0,1140);
      const py = 105 - 52*smooth(365,700,x);
      const len = m.n(11,60);
      if ((x>184 && x<344) || (x>532 && x<660)) continue;
      for (let n=0; n<m.n(2,6); n++) m.vine(x+m.n(-16,16),py - m.n(0,32),len+m.n(0,17),m.n(0,1));
    }
    for (let j = 0; j<19; j++) m.vine(m.n(58,158), 106, m.n(15,78), m.n(0,2));
    for (let j = 0; j<13; j++) m.vine(m.n(436,519),105,m.n(19,81),m.n(0,1));
    return c.canvas;
  }
  function bough(m, x, y, dx, dy, thick, n) {
    if (thick < 1 || n > 5) return;
    const c = m.c;
    let u=x, v=y;
    for (let i=0; i<8; ++i) {
      let a = u + dx/8+m.n(-2,2), b = v+dy/8+m.n(-2,2);
      for (let q=0; q<thick; ++q) line(c,u,v+q,a,b+q, q===thick-1?'#213c40':'#102737');
      u=a; v=b;
      if (i === 4 || i === 7) {
        const sign = i===4?-1:1;
        bough(m, u, v, dx*.56, dy*.5+sign*m.n(8,25), Math.max(1,thick*.63), n+1);
      }
      if (n === 3 && m.rand()>.75) m.vine(round(u),round(v),m.n(19,91),m.n(0,1));
      if (n >= 4) {
        for(let j=0;j<5;j++) m.leaf(round(u+m.n(-7,7)),round(v+m.n(-5,6)),m.rand()>.5?1:-1,m.n(0,1));
      }
    }
  }
  function trees(painting) {
    const c = layer(720,390), m = new Mason(c,1789);
    if (painting && painting.naturalWidth) {
      c.imageSmoothingEnabled=true;
      c.imageSmoothingQuality='high';
      c.drawImage(painting, -4,-14,267,139);
      c.save(); c.translate(722,-4); c.scale(-1,1);
      c.drawImage(painting, 0,-18,225,172);
      c.restore();
      c.imageSmoothingEnabled=false;
      for(let k=0;k<18;k++) {
        const x = m.n(112,200);
        m.vine(x,9,m.n(9,38),m.n(0,2));
      }
      for(let k=0;k<8;k++) m.vine(m.n(605,639),10,m.n(29,80),m.n(0,1));
    } else {
      bough(m, 0,52,85,-23,12,0);
      bough(m, 718,-9,-81,22,14,0);
    }
    bough(m, 713,300,-39,-29,9,1);
    return c.canvas;
  }
  function mistBanks() {
    const c = layer(1024,388), rng = random(12674);
    for (let j=0; j<3; j++) {
      const base = 188 + j*42;
      const tone = ['#4f8280','#365f68','#244956'][j];
      let z = 0;
      for (let x=0;x<1024;x++) {
        z = z*.88+(rng()-.5)*4.5;
        const v = base + 26*sin(x*.021+j*2.4) + 14*cos(x*.036-j) + 5*sin(x*.091) + z;
        rect(c,x,v,1,388-v,tone);
        if (rng() < .6) {
          const h = floor(3+rng()*8);
          rect(c,x,v-h,1,h+2,tone);
          rect(c,x-2,v-h*.54,5,4,tone);
          rect(c,x-1,v-h*.72,3,3,tone);
        }
      }
    }
    return c.canvas;
  }

  function shaft(c,x,y,w,h,tilt,color,alpha) {
    c.save();
    c.globalAlpha *= alpha;
    c.transform(1,0,tilt,1,x,y);
    rect(c, -w/2, 0, w, h, grad(c,-w/2,0,w/2,0,[0,color+'00',.28,color+'a8',.7,color+'d6',1,color+'00']));
    c.restore();
  }
  function scalePainting(img) {
    const c = layer(680,340);
    if (img && img.naturalWidth) {
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(img,0,0,680,340);
    } else {
      rect(c,0,0,680,340,grad(c,0,0,0,340,[0,'#74a3a4',.5,'#b7dfbe',1,'#426378']));
    }
    return c.canvas;
  }

  class Vista {
    constructor(images) {
      this.arcade = arcade();
      this.bank = mistBanks();
      this.ivy = canopy();
      this.trees = trees(images.canopy);
      this.hills = scalePainting(images.rain);
      this.vale = scalePainting(images.sun);
      const r = random(15371);
      this.rain = Array.from({length:509}, () => ({
        x: r()*643, y: r()*366, rate: 98 + r()*102, l: 4 + floor(r()*26), a: .065 + r()*.25
      }));
    }
    background(c, g, cam) {
      const { left, top, width: w, height: h } = cam;
      const t = g.time, age = g.finaleAge;
      const dx = left+26, dy = -top-193;
      const outdoors = smooth(51,73,g.camera.x);
      const sun = smooth(56,80,g.camera.x);
      const rise = smooth(0,3.2,age);
      const u = -round(30 + dx*.10), v = -25+round(dy*.087);
      rect(c,0,0,w,h,'#477a82');
      c.drawImage(this.hills,u,v);
      rect(c,0,0,w,h,'#41717e42');
      c.globalAlpha = sun;
      if (sun>0) {
        c.drawImage(this.vale,Math.min(-1,round(170-dx*.236)), -19+round(dy*.066));
        rect(c,0,0,w,h,'#496c75'+(round(110 - 83*rise)).toString(16).padStart(2,'0'));
      }
      c.globalAlpha = (1-sun) * .62;
      if (sun<1) c.drawImage(this.bank, -round(51 + dx*.248), round(-54+dy*.18));
      c.globalAlpha = 1;
      const rain = .94 - .57 * outdoors - .28*rise;
      for (const q of this.rain) {
        const x = mod(q.x - round(dx*.31) - t*3.9,643)-16;
        const y = mod(q.y + round(dy*.28) + t*q.rate,366)-22;
        c.globalAlpha = rain * q.a;
        rect(c,x,y,1,q.l,'#d5efe0');
      }
      c.globalAlpha = 1;
      if (sun>0) this._valley(c,g,dx,dy,w,h,sun);
      // The gallery ends at a real, ivy-covered pillar. We pass it in
      // perspective instead of dissolving the stone into the mountains.
      const px= -80-round(dx*.4+Math.max(0,dx-560)*.44);
      if (px > -755) c.drawImage(this.arcade, px, -95+round(dy*.36));
      const cold = 1 - outdoors;
      const sky = 436 + 8*sin(t*.14)-dx*.095;
      shaft(c, sky, -8, 93, h+23, -.94, '#ccf1d2', .166*cold);
      shaft(c, sky-41, -8, 18, h+23, -.94, '#cbefcb', .102*cold);
      shaft(c, sky+105, -8, 147, h+23, -.94, '#d2f6d8', .14*cold);
      // Moist air softens the silhouettes at foot level.
      c.globalAlpha = cold;
      rect(c,0,0,w,h,grad(c,0,22,0,225,[0,'#122c380c',.5,'#132e3c00',1,'#213c4ae0']));
      glow(c, 358+20*sin(t*.12),146,208,119,'#99cab0',.26);
      glow(c, 286+62*sin(t*.08),86,124,162,'#bef2d8',.109);
      glow(c, 144+28*sin(t*.16),177,176,26,'#8bb5ae',.075);
      if (cold) {
        glow(c, 1330-dx*1.18, 133,208,176,'#102337',.33);
        // Make a quiet dark recess behind the tiny portable bell.
        glow(c, 640-left, -145-top,84,52,'#112638',.64);
      }
      c.globalAlpha = 1;
    }
    _valley(c,g,dx,dy,w,h,sun) {
      const age = g.finaleAge, t = g.time;
      const rise = smooth(.0,2.65,age);
      const light = lerp(.08,.32,rise)*sun;
      const offset = Math.min(-1,round(170-dx*.236));
      const sunX = offset+535;
      const sunY = -19+dy*.066+46;
      c.save();
      c.globalAlpha = sun;
      glow(c,sunX,sunY,232,128,'#fff3ad',light);
      shaft(c,sunX+9,sunY,99,400,-.94,'#ffecae',light*.68);
      shaft(c,sunX-38,sunY,15,400,-.94,'#fff4b6',light*.64);
      shaft(c,sunX+38,sunY,26,400,-.94,'#ffe4a4',light*.7);
      // Water slipping through the far arcade, high above the mist basin.
      for(let k=0; k<18; k++) {
        const f = k<9 ? 0 : 1, hh = f ? 20 : 26;
        const off = mod(t*(16 + k%7) + k*7.1,hh);
        c.globalAlpha = sun * (.4-.38*off/hh);
        rect(c,offset + (f ? 141 : 107) + (k%5),
          round(-19+dy*.066) + (f ? 209 : 169) + off,1,2 + k%6,'#e7ffec');
      }
      if (age >= 0) {
        // Each far ruin answers a little later, on the arranger's shared beat.
        for (const [x,y,delay] of [[185,179,.42],[334,115,.94],[524,89,1.57]]) {
          const pulse = smooth(delay,delay+.45,age)*(1-smooth(delay+.5,delay+3,age));
          c.globalAlpha = sun;
          glow(c,offset+x,-19+dy*.066+y,74,58,'#fff9c9',pulse*.57);
        }
        if(age>.72) {
          const flight = age-.72;
          for(let i=0;i<14;i++) {
            const x = 230+flight*(9+i*.42)+sin(i*3.8)*49;
            const y = 136-flight*(6+i*.07)+sin(i*1.2)*13+4*sin(t+i);
            const q = round(sin(flight*8+i*4)*(1+i%2));
            c.globalAlpha = sun * .77 * smooth(.1,1.4,flight) * (1-smooth(9,14,flight));
            line(c,x,y,x-2,y+q,'#234552');
            line(c,x,y,x+2,y+q-1,'#234552');
          }
        }
      }
      c.globalAlpha = .33 * sun;
      glow(c,282,249,295,93,'#bbe8bd',.8);
      c.restore();
    }
    foreground(c, g, cam) {
      const dx = cam.left + 26, dy = -cam.top - 193;
      const woods = smooth(59,81,g.camera.x);
      if (woods < 1) {
        c.globalAlpha = 1 - woods;
        c.drawImage(this.ivy, -round(64+dx*1.02), -129 + round(dy*.76));
        c.globalAlpha = 1;
      }
      if (woods > 0) {
        c.globalAlpha = woods;
        c.drawImage(this.trees, Math.min(-1,-round(61+(dx-1110)*.55)), -14+round((dy+169)*.08));
        c.globalAlpha = 1;
      }
    }
  }
  R.Vista = Vista;
})();
