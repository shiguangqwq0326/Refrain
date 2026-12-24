(() => {
  'use strict';
  const R = globalThis.Refrain;
  const { WORLD:W, Sprites, clamp, smooth, lerp } = R;
  const { layer, grad, rect, glow, line, arc, random } = R.Art;
  const { floor, round, abs, PI, sin, cos, min, max } = Math;
  const U = 16;
  const rooted = W.roots.concat(W.grove);
  const nearby = (cam,x,y,r) => x > cam.left-r && y>cam.top-r &&
    x<cam.left+cam.width+r && y<cam.top+cam.height+r;

  function sceneCamera(g) {
    const {x,y,z} = g.camera;
    // Pixel snap once, then use this transform for scenery, glyphs and field.
    return {left:round(U*x - 240/z), top:round(-U*y - 135/z), zoom:z,
      width:Math.ceil(480/z)+1, height:Math.ceil(270/z)+1};
  }

  function lightBell(c, x, y, bloom, time, listen, focus) {
    const pulse = .5 + .5 * cos(time * 3.8);
    const r = 15 + 9*bloom + 5*listen + 3*pulse;
    glow(c,x,y,r,r,'#efffb0',.1 + .21*bloom + .09*listen);
    glow(c,x,y,7 + 4*bloom,7+4*bloom,'#fff9ba',.17 + .29*bloom);
    const n = focus ? 10 : 5;
    for (let i=0;i<n;i++) {
      const a = (time*.73 + i*.612) % 1;
      c.globalAlpha = (.2 + .8*bloom) * sin(a*PI);
      const px = x + sin(i*3.78+a*3) * (8 + a*6);
      const py = y + 4 - a*(i%2 ? 13 : 24);
      rect(c,px,py,1,1,'#fff8b4');
    }
    c.globalAlpha = 1;
  }
  function flowerPose(g, object, loose, warm) {
    const {x,y,dir,droop} = object;
    const age = g.time-g.lastNote;
    let sway = min(1,g.field.energy(x,y+.5)*2.8) * sin(g.time*17+x*5);
    const phase = (g.tick-1)%W.beatTicks;
    const next = W.notes[(g.beat+1)%8];
    const intake = next ? smooth(70,89,phase) : 0;
    const bloom = loose ? max((1-smooth(.06,.48,age))*g.lastStrength,.37*intake) : 0;
    if(loose && bloom>.14) {
      sway = bloom * dir;
    }
    let facing = dir;
    if (g.room==='P' && !object.carry && bloom < .1) {
      for (const note of g.recent) if(note.type === 'land' && note.height>3.5) {
        const dx = note.x-x;
        const a = g.time-note.t-Math.hypot(dx,note.y-y)/15;
        if (abs(dx)<7 && a>.0 && a<.62 && abs(dx)>.75) {
          facing = dx<0 ? -1 : 1;
          sway = facing*sin(a*PI/.62);
        }
      }
    }
    const answer = loose && !object.carry && g.gate.dwell>=12 && g.lastStrength===1 ?
      1-smooth(.02,.32,age) : 0;
    return {time:g.time+(loose ? 0 : x), dir:facing, droop:!!droop, loose, bloom, sway, warm, answer};
  }

  class Renderer {
    constructor(canvas, assets) {
      this.canvas = canvas;
      this.out = canvas.getContext('2d',{alpha:false});
      this.base = layer(584,332,false);
      this.front = layer(584,332);
      this.pressure = new R.Pressure();
      this.vista = new R.Vista(assets);
      this.ruins = new R.Ruins(assets.tree);
      this.chapter=new R.ChapterArt(assets);
      this.labels = new R.Labels();
      const r = random(6537353);
      this.motes = Array.from({length:363}, () => ({
        x: r()*1580, y:r()*510 - 263, size:r(), rate:r()*1.2+.48, phase:r()*8
      }));
      this.herbs = [];
      this.glints = [];
      for(let x=2;x<1568;x+=2 + floor(r()*6)) {
        const y = round(-W.ground(x/U)*U);
        if(r()<.56) this.glints.push({x,y,n:floor(1+r()*6),p:r()*25});
        if((x>61 && x<178) || (x>836 && x<920)) continue;
        if(r() < (x>1312 ? .68 : .28)) this.herbs.push({x,y,s:r()*4+2,p:r()*7});
      }
    }

    draw(g, options={}) {
      const cam = sceneCamera(g);
      this.camera = cam;
      const { left,top,width:w,height:h,zoom:z } = cam;
      const listen = options.listen ?? smooth(0,1,g.listen);
      const chapter=g.room!=='P';
      const warm = chapter ? .69 : .32*smooth(68,84,g.camera.x)+.68*smooth(-.1,.8,g.finaleAge);
      const out = this.out, c = this.base, f = this.front, scale = this.canvas.width/480*z;
      c.save();
      if(!chapter) this.vista.background(c,g,cam);
      c.translate(-left,-top);
      if(chapter) {
        this.chapter.background(c,g,cam);
      }
      this._motes(c,g,cam,warm);
      if(!chapter) {
        this.ruins.draw(c);
        this._wet(c,g,cam,warm);
        this._grass(c,g,cam,warm);
      }
      c.restore();
      if(!chapter) this.vista.foreground(c,g,cam);
      // Attenuate the environment only. The player's silhouette and the
      // instrument engraving are drawn after pressure interpolation.
      c.save();
      if(listen>0) {
        c.globalAlpha = listen*(chapter?.26:.375);
        rect(c,0,0,w,h,'#04132c');
      }
      c.restore();
      const shade = c.createRadialGradient(w*.52,h*.50,h*.46,w*.52,h*.50,w*.62);
      shade.addColorStop(0,'#06112700'); shade.addColorStop(.69,'#05142824'); shade.addColorStop(1,'#030e2291');
      rect(c,0,0,w,h,shade);
      out.imageSmoothingEnabled = false;
      out.drawImage(c.canvas,0,0,w,h,0,0,w*scale,h*scale);
      this.pressure.draw(out,g,cam,listen,scale);
      f.clearRect(0,0,w,h);
      f.save(); f.translate(-left,-top);
      if(chapter) this.chapter.devices(f,g,cam);
      else if(nearby(cam,W.door.x*U,-3*U,140)) this.ruins.instrument(f,g);
      this._impacts(f,g,cam);
      this._cast(f,g,cam,listen,warm);
      f.restore();
      out.drawImage(f.canvas,0,0,w,h,0,0,w*scale,h*scale);
      if(chapter && g.roomTick<28) {
        out.fillStyle='rgba(3,15,21,'+(.68*(1-smooth(0,28,g.roomTick)))+')';
        out.fillRect(0,0,out.canvas.width,out.canvas.height);
      }
      if (!options.clean) this.labels.draw(out,g,cam,options);
    }

    _motes(c,g,cam,warm) {
      const t = g.time;
      for(const p of this.motes) {
        if(!nearby(cam,p.x,p.y,30)) continue;
        const e = clamp(g.field.energy(p.x/U,-p.y/U)*1.6);
        const x = p.x + 9*sin(.53*t*p.rate + p.phase) + 3*e;
        const y = p.y + 13*cos(.53*t + p.phase) - 5*e;
        c.globalAlpha = (.28 + .29*warm + .4*e)*(.55+.45*cos(t*p.rate*2.6+p.phase));
        rect(c,x,y,1,1,warm>.35 ? '#ffe994' : '#dfeec2');
      }
      c.globalAlpha = 1;
    }
    _wet(c,g,cam,warm) {
      for (const q of this.glints) {
        if (!nearby(cam,q.x,q.y,10)) continue;
        const e = g.field.energy(q.x/16,-q.y/16+.32);
        const flash = max(0,sin(q.p+g.time*2.6)) ** 20;
        const a = clamp(e*1.5+flash*.53);
        if (a<.05) continue;
        c.globalAlpha = a;
        rect(c,q.x,q.y,q.n,1,warm>.3?'#fff7be':'#d4fff0');
        if(e>.08) glow(c,q.x,q.y,11,3,'#deffbc',min(.5,e));
        if(flash>.62 && warm<.2) {
          rect(c,q.x+1,q.y-1,1,1,'#c9edcf');
          if(flash>.83) rect(c,q.x-1,q.y-2,1,1,'#b9dbc5');
        }
      }
      c.globalAlpha = 1;
      // Narrow rivulets on the downwind side of the exposed escarpments.
      for (const s of W.cliffs) {
        const x = s.x*U, y = -s.y*U, h = (s.y-W.ground(s.x))*U;
        if (!nearby(cam,x,y,h)) continue;
        for(let k=0;k<7;k++) {
          const off = (g.time*(30+(k%3)*20)+17.22*k) % h;
          rect(c,x-9+k%3,y+4+off,1,2 + k%4,'#a7d8ca73');
          if (k<3) rect(c,x-9+k, y+1,1,16-k*4,'#afdbcb9a');
        }
      }
    }
    _grass(c,g,cam,warm) {
      c.save();
      for (const q of this.herbs) {
        if(!nearby(cam,q.x,q.y,15)) continue;
        const e = clamp(g.field.energy(q.x/U,-q.y/U+.31)*2.6);
        const tilt = sin(g.time*2.25+q.p)*.68 + e*sin(g.time*14+q.x*.17)*2;
        for(let i=-1;i<=1;i++) {
          const dx = i*2 + tilt;
          const dy = q.s * (i===0?1:.66) * (1-.34*e);
          line(c,q.x,q.y,q.x+dx,q.y-dy,warm>.25?'#9e9c4f':'#84904d');
          rect(c,q.x+dx,q.y-dy,1,1,e>.32?'#fff2b2':warm>.25?'#eeca64':'#b6b365');
        }
        if (e>.4 && q.s>3) glow(c,q.x,q.y,9,7,'#e7e384',e*.33);
      }
      c.restore();
    }
    _cast(c,g,cam,listen,warm) {
      if(g.room==='P') for (const plant of rooted) {
        const x = plant.x*16, y = -plant.y*16;
        if (!nearby(cam,x,y,20)) continue;
        const pose = flowerPose(g,plant,false,warm);
        if (plant.y<0 && g.finale) {
          const e = g.field.energy(plant.x,plant.y+.45);
          pose.bloom = clamp(e);
          glow(c,x,y-6,12,12,'#ffde73',.13+pose.bloom*.28);
        }
        Sprites.lily(c,x,y,pose);
      }
      if(g.root) {
        const r=g.root,px=round(r.x*16),py=round(-r.y*16);
        const a=g.roomTick-r.turn, response=1-smooth(0,34,a);
        const pose=flowerPose(g,r,false,warm);
        pose.rooted=true;
        const recoil=r.recoil && r.dir<0 ? r.recoil*(1-smooth(2,28,a)) : 0;
        pose.bloom=clamp(Math.max(recoil,(1-smooth(.04,.41,g.time-g.lastNote))*g.lastStrength));
        pose.dir=a<7?-r.dir:r.dir;
        pose.fold=.2+.8*smooth(0,9,abs(a-7));
        pose.sway=.6*pose.sway+sin(a*.32)*response*.85;
        const crown=Sprites.crown(pose);
        const force=clamp(pose.bloom+response*.7);
        glow(c,px+crown.x,py+crown.y,23,19,'#5af3b1',.17+.20*force);
        glow(c,px+crown.x,py+crown.y,6,7,'#adffd3',.24+.28*force);
        // Thin mint roots clasp the stone, unlike the portable ball of earth.
        for(const side of [-1,1]) {
          line(c,px,py-1,px+side*4,py+2,'#489880');
          line(c,px+side*2,py+1,px+side*2,py+4,'#37796d');
          rect(c,px+side*3,py+2,1,1,'#91e2ae');
        }
        Sprites.lily(c,px,py,pose);
      }
      const p = g.player, x = round(p.x*U), y = round(-p.y*U);
      const f = g.flower, flower = f ? flowerPose(g,f,true,warm) : {};
      if (f && !f.carry && nearby(cam,f.x*16,-f.y*16,38)) {
        const ox = round(f.x*16), oy = round(-f.y*16);
        const life=f.life==='wilting'?1-f.age/60:f.life==='growing'?f.age/60:1;
        c.save();
        if(f.life) {
          flower.droop=life<.82; flower.bloom=0;
          if(f.life==='growing') {
            for(let i=0;i<15;i++) {
              const s=(life*1.47+i*.383)%1;
              c.globalAlpha=sin(s*PI);
              rect(c,ox+sin(71*i)*(11-6*s),oy-3-14*s,1,1,'#ffda86');
            }
          }
          c.globalAlpha=smooth(.05,.75,life);
          c.translate(0,round(6*(1-life)));
        }
        const crown = Sprites.crown(flower);
        if(!f.life) lightBell(c,ox+crown.x,oy+crown.y,flower.bloom,g.time,listen,g.gate.dwell>12);
        else glow(c,ox+crown.x,oy+crown.y,15,13,'#f8d67e',.65*life);
        if(flower.answer>.01) glow(c,ox,oy-3,28,10,'#fff4ba',flower.answer*.33);
        Sprites.lily(c,ox,oy,flower);
        c.restore();
      }
      const pose = { ...p, time:g.time, carry:!!f?.carry, room:g.handRoom, stepSize:1.5, stepsUntil:g.stepsUntil, flower, warm };
      if (p.grounded) {
        glow(c,x,y+1,14,2.25,'#0c1925',.65);
        rect(c,x-6,y,12,1,'#1626347e');
      }
      if(f?.carry) {
        const hand = Sprites.hand(pose);
        lightBell(c,x+hand.x,y+hand.y,flower.bloom,g.time,listen,false);
      }
      if(listen > .02) glow(c,x,y-19,21,29,'#d2fadc',listen*.06);
      Sprites.traveler(c,x,y,pose);
      if(g.prompt.id==='put'&&g.prompt.alpha>.01) {
        const pos=g.placement();
        if(pos) {
          const u=round(pos.x*16),v=round(-pos.y*16)-1;
          c.save(); c.globalAlpha=g.prompt.alpha;
          glow(c,u,v,11,6,'#ffb751',.3);
          rect(c,u-2,v-3,5,1,'#fff0a7'); rect(c,u-2,v,5,1,'#fff0a7');
          for(const side of [-1,1]) rect(c,u+3*side,v-2,1,2,'#ffd582');
          c.restore();
        }
      }
    }
    _impacts(c,g,cam) {
      const t = g.time;
      for(const event of g.recent) {
        let {type, height:h,final} = event;
        const x = round(event.x*16), y = round(-event.y*16), age=t-event.t;
        if (!nearby(cam,x,y,200) || type==='beat') continue;
        if (type==='gate') {
          if(age>.9) continue;
          for (let i=0;i<33;i++) {
            const a = age-i%9*.064;
            if (a<0 || a>.42) continue;
            const dir = i%2 ? 1 : -1;
            c.globalAlpha = .67*(1-a/.42);
            rect(c,x+18+dir*(17+3*sin(i*12))+6*sin(a*8),y-70+(i*7%33)+a*76,1,2,'#e8cd88');
          }
          c.globalAlpha=1;
          continue;
        }
        const action = type==='take'||type==='put';
        if(type!=='land' && type!=='step' && !action && type!=='jump') continue;
        h = h || (action ? 1.6 : .32);
        const strength = clamp(h/9), size = .21 + .79*strength;
        const life = final ? 1.63 : .21 + .55*strength;
        if(age>life) continue;
        const a = age/life, f = 1-smooth(.0,.95,a);
        const col = final ? '#ffe08a' : action ? '#e9fcba' : '#e8ffca';
        if(type==='land') {
          glow(c,x,y,13+64*size,4+13*size,col,f*(.46+.44*strength));
          glow(c,x,y-1,24+size*84,2+4*size,'#fffcbe',f*(.43+.46*strength));
          if (strength>.5) glow(c,x,y-3,43,39,col,f*.24);
          if(final) {
            for (let j=0; j<16; j++) {
              const theta = PI*(1.04+.92*(j/16))+.037*sin(j*123);
              const ln = (58 + 68*sin(j*42)**2) * (.66+.34*a);
              const u = x+ln*cos(theta), v = y+ln*sin(theta);
              c.globalAlpha = f * .32;
              c.fillStyle = grad(c,x,y,u,v,[0,'#ffffb8',1,'#f8df8300']);
              c.beginPath(); c.moveTo(x,y); c.lineTo(u,v);
              c.lineTo(u+5*sin(theta),v-5*cos(theta)); c.fill();
            }
          }
          c.globalAlpha = 1;
        }
        const count = final ? 103 : action?12:Math.ceil(28*strength)+3;
        for(let i=0;i<count;i++) {
          const k = (i*.618) % 1, v = (i*.351) % 1;
          const r = a*(.56+k*.8);
          const b = r*(1-r);
          if (b<0) continue;
          const u = x + (i%2 ? 1 : -1)*(2+size*(5+91*v)*r);
          const z = y-1-(action ? 18*r : 0)-size*(final?265:128)*k*b;
          c.globalAlpha = (1-smooth(.3,.93,r))*(.48+.52*v);
          rect(c,u,z,i%6===0 ? 2:1,1, i%3 ? col : final ? '#ffad4b':'#a6b375');
          if(final && i%4===0) glow(c,u,z,5,5,'#ffcb54',.56);
        }
        c.globalAlpha = 1;
      }
    }
  }
  R.Renderer = Renderer;
})();
