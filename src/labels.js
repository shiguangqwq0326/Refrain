/* Screen-space lettering; all in-world prompts use the pixel camera transform. */
(() => {
  'use strict';
  const R = globalThis.Refrain, { layer, grad, glow } = R.Art;
  const ivory='#fff4d9', pale='#c5ddc1';
  function segment(c,x,y,u,v,w,color) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(u,v);
    c.strokeStyle=color; c.lineWidth=w; c.stroke();
  }
  function gem(c,x,y,w,h,color) {
    c.fillStyle=color; c.beginPath();
    c.moveTo(x-w,y); c.lineTo(x,y-h); c.lineTo(x+w,y); c.lineTo(x,y+h);
    c.closePath(); c.fill();
  }
  function rounded(c,x,y,w,h,r) {
    c.beginPath();
    c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r);
    c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r);
    c.arcTo(x,y,x+w,y,r);
    c.closePath();
  }
  function key(c,x,y,k,w=14) {
    const h=13;
    c.save(); c.translate(x,y);
    c.shadowBlur=4; c.shadowColor='#061726';
    rounded(c,-w/2,-h/2,w,h,2.1);
    c.fillStyle='#132636db'; c.fill();
    c.lineWidth=.56; c.strokeStyle='#f2efcdde'; c.stroke();
    c.shadowBlur=0;
    c.font=(k.length>1?'6.2px':'7.45px')+' Georgia,"Times New Roman",serif';
    c.fillStyle=ivory; c.textAlign='center'; c.textBaseline='middle';
    c.fillText(k,0,.68);
    c.restore();
  }
  function mouse(c,x,y,t,hold) {
    c.save(); c.translate(x,y);
    c.shadowBlur=5; c.shadowColor='#102235';
    rounded(c,-5.5,-8.5,11,17,5);
    c.fillStyle='#14273ceb'; c.fill();
    c.strokeStyle=ivory; c.lineWidth=.62; c.stroke();
    c.shadowBlur=0;
    c.globalAlpha*=.78 + .22*Math.sin(t*3.8);
    c.shadowColor='#ffdd87'; c.shadowBlur=2+hold*9;
    c.fillStyle='#ffe2a1'; c.beginPath();
    c.moveTo(.52,-7.4); c.quadraticCurveTo(4.55,-7.4,4.55,-3.3);
    c.lineTo(4.55,-1.65); c.lineTo(.52,-1.65); c.closePath(); c.fill();
    c.shadowBlur=0;
    segment(c,0,-8,0,-1,.48,ivory);
    segment(c,-5.3,-1,5.3,-1,.48,ivory);
    c.restore();
  }
  // Seven drawn letterforms. The leg of the R curls below the e, and the
  // little diamond over the i has the same shape as the bell's clapper.
  const letters = [
    [0, 'M0 0H12C19 0 22 3.2 22 7.3C22 11.6 18.7 14.1 14.3 14.9C18.7 19.2 20.8 29.9 32 29.6Q35 29.5 37 28.6L37.2 29C33.8 31 30.7 31.4 28.9 31.4C16.9 31.4 14.6 15.7 10.6 15.6H7.8V23.8C7.8 26.7 8.9 26.9 11.6 27.1V27.8H0V27.1C2.7 26.9 3.8 26.4 3.8 23.8V4C3.8 1.4 3.3 1.1 0 .7ZM7.8 14.5H10.9C15.4 14.5 17.7 12.3 17.7 7.5C17.7 2.8 15 1 10.7 1H9.4Q7.8 1 7.8 2.5Z'],
    [29, 'M15.6 22.7C14.5 26.5 11.6 28.3 8.2 28.3C3.1 28.3 0 24.2 0 19.1C0 13.7 3.3 9.4 8.5 9.4C12.7 9.4 15.5 12.2 15.5 16.5H3.5C3.1 21.5 5.2 26 9.6 26C11.7 26 13.5 25 15.1 22.4ZM3.6 15.5H11.9C11.9 13.1 11.2 10.4 8.1 10.4Q4.6 10.4 3.6 15.5Z'],
    [49, 'M0 10H3.5V8.5C3.5 1.9 6.8 -2.7 12.9 -2.7C15.9 -2.7 18.1 -1.2 18.1 .6C18.1 1.9 17.3 2.6 16.2 2.6C13.5 2.6 15.3 -1.7 11.6 -1.7C8.6 -1.7 6.9 1.2 6.9 6.1V10H12.5L12.1 11.4H6.9V24.7C6.9 26.8 7.5 26.8 10.5 27.2V27.8H.4V27.2C3.1 26.8 3.5 26.4 3.5 24.6V11.4H0Z'],
    [67.4, 'M0 11.3L5.9 9.3V14.1C7.6 10.9 9.5 9.4 11.8 9.4C13.4 9.4 14.4 10.4 14.4 11.6C14.4 12.8 13.5 13.6 12.5 13.6C10.9 13.6 10.6 12.2 9.4 12.2C7.9 12.2 6 15 6 16.7V24.3C6 26.5 6.4 27 9.6 27.2V27.8H0V27.2C2.1 26.9 2.7 26.4 2.7 24.3V14C2.7 12.1 2 11.9 0 12Z'],
    [86.6, 'M1.1 14.3C1.1 11.5 4.9 9.4 8.6 9.4C12.8 9.4 14.1 11.4 14.1 15V24.2C14.1 26.2 15 26.7 16.7 25.4L17 25.9C15.9 27.4 14.7 28.2 13.1 28.2Q10.9 28.2 10.7 25.5C8.6 27.3 6.7 28.4 4.5 28.4C1.8 28.4 0 26.6 0 24C0 20.1 3.7 18.4 10.7 15.9V14.8C10.7 11.7 9.8 10.3 7.7 10.3Q4.7 10.3 4.7 13.1C4.7 14.9 4.5 16 2.8 16Q1.1 16 1.1 14.3ZM10.7 17C6.1 18.6 3.6 20.1 3.6 23.1C3.6 25.2 4.8 26.1 6.6 26.1Q8.6 26.1 10.7 24.3Z'],
    [108, 'M0 11.3L6.2 9.3V24.7C6.2 26.7 6.9 26.9 9 27.2V27.8H0V27.2C2 26.9 2.8 26.5 2.8 24.7V14.2Q2.8 11.9 0 12ZM4.6 .3Q5.1 3.6 7.6 4.1Q5.1 4.5 4.6 7.7Q4 4.5 1.6 4.1Q4 3.6 4.6 .3Z'],
    [122.3, 'M0 11.2L5.9 9.3V12.7C7.9 10.6 9.9 9.4 12.1 9.4C15.7 9.4 17.2 11.6 17.2 16.2V24.8C17.2 26.3 17.6 26.9 19.8 27.2V27.8H11V27.2C13.1 26.9 13.8 26.4 13.8 24.7V16.1C13.8 12.9 12.7 11.6 10.4 11.6Q8.2 11.6 6 14V24.7C6 26.4 6.6 26.9 8.7 27.2V27.8H0V27.2C2.2 26.8 2.6 26.4 2.6 24.7V14.2Q2.6 11.9 0 12Z']
  ];
  function wordmark() {
    const c = layer(1350,492);
    c.scale(5,5); c.translate(135,43);
    glow(c,0,0,133,49,'#0a2136',.70);
    c.shadowBlur=13; c.shadowColor='#071626bc'; c.shadowOffsetY=5;
    c.save(); c.scale(1.12,1.12);c.translate(-71,-19.7);
    c.fillStyle=grad(c,0,-2,0,32,[0,'#ffffef',.57,'#fff2d4',1,'#ffd191']);
    for(const [x,path] of letters) {
      c.save();c.translate(x,0);c.fill(new Path2D(path),'evenodd');c.restore();
    }
    c.restore();
    c.shadowBlur=0; c.shadowOffsetY=0;
    c.translate(0,24.5);
    for(const dir of [-1,1]) {
      c.save(); c.scale(dir,1);
      const gradient = grad(c,8,0,62,0,[0,'#e8c889ef',1,'#ffedba2b']);
      segment(c,9,0,63,0,.42,gradient);
      gem(c,12,0,1.9,1.05,'#ffdc97'); gem(c,64,0,1.1,.78,'#efcf888e');
      c.restore();
    }
    c.strokeStyle='#ffe8b7'; c.lineWidth=.48;
    for(let k=0;k<2;k++) {
      c.beginPath(); c.arc(0,0,5.5+k*2.2,Math.PI*1.13,Math.PI*1.87); c.stroke();
    }
    c.fillStyle=ivory;
    c.fill(new Path2D('M-3.9 2.2 C-1.5 0 -3.6 -3.1 0 -3.6 C3.6 -3.1 1.5 0 3.9 2.2 Q2.2 1.9 1.5 2.9 Q0 2.1 -1.5 2.9 Q-2.2 1.9 -3.9 2.2 Z'));
    gem(c,0,4.5,.86,1.35,'#ffda90');
    return c.canvas;
  }

  // Resolve the CJK face and bake its shadow with the other artwork. The
  // first font lookup can interrupt the music's closing phrase on Windows.
  function signOff() {
    const c=layer(1056,304);
    c.scale(4,4);c.translate(132,38);
    glow(c,0,4,127,38,'#051623',.87);
    c.font='15px "Songti SC",SimSun,"Noto Serif CJK SC",serif';
    c.fillStyle=ivory;c.textAlign='center';c.textBaseline='middle';
    c.shadowBlur=8;c.shadowColor='#102237';
    c.fillText('第',-34,.5); c.fillText('一',-15,.5); c.fillText('章',4,.5); c.fillText('完',34,.5);
    gem(c,19,0,1.4,1.85,'#f6ce86');
    for(const dir of [-1,1]){
      segment(c,dir*51,0,dir*94,0,.45,grad(c,dir*51,0,dir*94,0,[0,'#f6ce86e0',1,'#f6ce8615']));
      gem(c,dir*51,0,2,1,'#ffeab3');
      gem(c,dir*87,0,1.1,.68,'#f7ca7d');
      segment(c,dir*5,-19,dir*21,-19,.38,'#d2b575aa');
    }
    gem(c,0,-19,1.65,2.2,'#ffda91');
    return c.canvas;
  }
  class Labels {
    constructor() { this.logo = wordmark(); this.end = signOff(); }
    draw(c,g,cam,options) {
      const k=c.canvas.width/480;
      c.save(); c.scale(k,k);
      if(g.title>.001) {
        c.globalAlpha=g.title;
        c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high';
        c.drawImage(this.logo,105,25-(1-g.title)*4,270,98.4);
        c.imageSmoothingEnabled=false; c.globalAlpha=1;
      }
      if(g.finished && !g.stay) {
        c.save();
        c.globalAlpha=R.smooth(.1,1.75,g.endingAge);
        c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high';
        c.drawImage(this.end,108,36+(1-c.globalAlpha)*4,264,76);
        c.restore();
      }
      const h=g.prompt, z=cam.zoom;
      if(h.alpha>.005 && h.id) {
        let x=(h.x*16-cam.left)*z,y=(-h.y*16-cam.top)*z;
        if(h.id!=='move') y+=.8*Math.sin(g.time*3.0);
        if(h.id==='take' && Math.abs(h.x-g.player.x)<1.1) y-=17;
        if(h.id==='put') {
          x=R.clamp(x+g.player.dir*8,15,465);
          y-=4;
        }
        c.globalAlpha=h.alpha;
        if(options.touch) {
          const icon={move:'‹   ›',jump:'↑',listen:'◎',take:'✦',put:'↓'}[h.id];
          key(c,x,y,icon,h.id==='move'?27:15);
        } else if(h.id==='move') {
          key(c,x-11,y,'A'); key(c,x+11,y,'D');
          segment(c,x-1.4,y+1.8,x+1.4,y-1.8,.45,pale);
        } else if(h.id==='listen') mouse(c,x,y,g.time,g.listen);
        else if(h.id==='take') key(c,x,y,'E');
        else if(h.id==='put') {
          key(c,x,y,'E');
          segment(c,x,y+8,x,y+14,.72,ivory);
          for(const d of [-1,1])segment(c,x+d*2.4,y+11.6,x,y+14,.75,ivory);
        }
        else if(h.id==='jump') key(c,x,y,'Space',25);
      }
      if(options.debug) this.debug(c,g,cam);
      c.restore();
    }
    debug(c,g,cam) {
      const p=g.player, f=g.flower, d=g.world.door;
      c.globalAlpha=1;
      c.save(); c.scale(cam.zoom,cam.zoom); c.translate(-cam.left,-cam.top);
      c.strokeStyle='#fbf577'; c.lineWidth=.45;
      if(d?.px) c.strokeRect(d.px*16-6,-d.py*16-6,12,12);
      for(const a of Object.values(g.field.ports)) c.strokeRect(a.x*16-6,-a.y*16-6,12,12);
      c.strokeStyle='#89ffcc';
      c.strokeRect(p.x*16-5.6,-p.y*16-36,11.2,36);
      if(f)c.strokeRect(f.x*16-2,-f.y*16-2,4,4);
      for(const s of g.world.platforms) c.strokeRect(s.a*16,-s.y*16,(s.b-s.a)*16,1);
      c.restore();
      if(g.circuit) {
        const {lift,root,circuit:m,roomTick:t}=g;
        const rows=[
          g.room+'  t '+t+' / '+g.tick+'  beat '+g.beat+'  '+g.gate.phase,
          'x '+p.x.toFixed(2)+' y '+p.y.toFixed(2)+' peak '+p.peak.toFixed(2)+' drop '+p.impact.toFixed(2),
          'bulb '+(!f?'—':(f.carry?'held':f.life||'free')+' '+f.x.toFixed(2)+','+f.y.toFixed(2))+
            (root?'  root '+(root.dir>0?'>':'<'):''),
          ...Object.entries(g.field.ports).map(([id,a])=>id+' '+a.rms.toFixed(4)+' / '+a.threshold.toFixed(3)),
          m.condition==='A+B'?'A '+m.a+'  B '+m.b:
            'Q '+(+m.q)+' ('+m.low+')  H '+(+m.h)+'  due '+m.due,
          lift?'lift '+lift.y.toFixed(3)+' '+lift.state+'  grace '+lift.rest+'  wilt '+g.stranded:''
        ].filter(Boolean);
        c.fillStyle='#041721e8'; c.fillRect(5,5,163,8+8.5*rows.length);
        c.font='6.3px Consolas,monospace'; c.fillStyle=ivory; c.textAlign='left';
        rows.forEach((row,i)=>c.fillText(row,10,14+8.5*i));
        return;
      }
      c.fillStyle='#031423d9'; c.fillRect(5,5,143,41);
      c.font='6px Consolas,monospace'; c.fillStyle=ivory; c.textAlign='left';
      c.fillText('t '+g.time.toFixed(3)+'     '+p.x.toFixed(3)+' / '+p.y.toFixed(3),10,14);
      c.fillText('M/T '+g.field.ratio.toFixed(4)+'    '+g.gate.phase,10,23);
      c.fillText('h '+p.impact.toFixed(2)+'     '+(f.carry?'held':'free')+'   '+(g.flowerSound?'on':'off'),10,32);
      c.fillText('tick '+g.tick+'   beat '+g.beat+'   z '+cam.zoom.toFixed(2),10,41);
    }
  }
  R.Labels=Labels;
})();
