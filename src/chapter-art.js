/* Chapter I | The flooded galleries
   Static ashlar, forest, canopy, shafts of light and reflections are painted
   in the original 16 px/U plane. The movable surfaces and their inlays are
   drawn after the common pressure texture. No physics or RNG is advanced. */
(() => {
  'use strict';
  const R=globalThis.Refrain;
  const {Mason,layer,random,rect,line,arc,glow,grad}=R.Art;
  const {clamp,lerp,smooth}=R;
  const {round,floor,sqrt,abs,PI,min,max,sin,cos}=Math;
  const Y=274, WIDTH=480, HEIGHT=358;
  const gold='#ffd78a', pearl='#fff4ba', jade='#96efcc', mint='#d8ffd5';
  const ember='#ffbc70', lilac='#b6d6ff', ink='#0b1c23';
  const art={
    '1-1':{seed:62139,water:-55,light:[177,-224,128,-3],bays:[-45,64,184,294,403,516],spring:-146},
    '1-2':{seed:81349,water:-60,light:[91,-226,69,-128],bays:[-34,84,183,335,450,560],spring:-145},
    '1-3':{seed:15921,water:-49,light:[255,-214,224,0],bays:[-51,53,153,294,401,502],spring:-134},
    '1-4':{seed:36781,water:-56,light:[177,-211,159,-128],bays:[-35,72,203,325,461,575],spring:-145},
    end:{seed:73525,water:-42,light:[361,-159,319,-7],bays:[-35,72,173,274,370,481],spring:-87}
  };
  function sheet(alpha=true) {
    const c=layer(WIDTH,HEIGHT,alpha);
    c.translate(0,Y);
    return c;
  }
  function crop(c,x,y,w,h) { c.beginPath(); c.rect(x,y,w,h); c.clip(); }
  function spot(c,x,y,w,h,col,opacity) {
    if(opacity<.004)return;
    c.save();c.globalCompositeOperation='lighter';glow(c,x,y,w,h,col,opacity);c.restore();
  }
  function gem(c,x,y,n,col) {
    n=round(n);
    for(let i=-n;i<=n;i++) rect(c,x-n+abs(i),y+i,(n-abs(i))*2+1,1,col);
  }
  function stars(c,x,y,n,col) {
    rect(c,x-n,y,2*n+1,1,col);rect(c,x,y-n,1,2*n+1,col);
  }
  function stamp(c,img,x,y,w,h,reverse=false) {
    if(!img?.naturalWidth)return;
    c.save(); c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high';
    if(reverse) { c.translate(x+w,y);c.scale(-1,1);x=y=0; }
    c.drawImage(img,x,y,w,h);
    c.restore();
  }

  // Front-lit bark ridges are laid in lengthwise strokes on twisting trunks.
  const woods=[
    ['#214246','#254b4e','#2c5050','#395d56','#52745e'],
    ['#102d32','#153438','#1a3c3d','#244643','#425649'],
    ['#0b242a','#102c30','#193537','#294341','#4f5541'],
    ['#06151d','#081d23','#10282b','#233537','#59503a']
  ];
  const leafColors=[
    ['#102629','#273733','#444b34','#795b32','#aa723a'],
    ['#0b1c23','#10272a','#203d38','#2e4941','#4b5c42'],
    ['#07161c','#0a2024','#132a2b','#26372e','#38422f'],
    ['#2a2a22','#64432a','#976132','#bc7938','#e1a74c']
  ];
  function leaves(m,x,y,rx,ry,palette,n=24,sun=.3) {
    const r=m.rand;
    for(let j=0;j<n;j++) {
      const t=r()*6.28,rad=sqrt(r()),dx=round(x+cos(t)*rad*rx),dy=round(y+sin(t)*rad*ry);
      const facing=dx>x?1:-1,k=clamp(floor(r()*2+sun*1.7+(dy<y?1:0)),0,4);
      const d=m.n(1,3),a=palette[k],b=palette[max(0,k-1)];
      m.pixel(dx,dy,b,d,m.n(1,2));
      if(r()>.2) m.pixel(dx+facing,dy+1,b,d);
      m.pixel(dx+facing,dy,a,d);
      if(r()>.4) m.pixel(dx+facing*2,dy+2,a);
      if(r()>.85) m.pixel(dx,dy-1,palette[min(4,k+1)]);
    }
  }
  function bough(m,x,y,dx,dy,width,depth,p,bright=false) {
    const c=m.c,r=m.rand;
    for(let i=1;i<=5;i++) {
      const u=x+dx*.20+m.n(-2,2),v=y+dy*.20+m.n(-2,2);
      const w=max(1,round(width*(1-i*.13)));
      for(let k=0;k<w;k++)line(c,x,y+k,u,v+k,p[k===0?2:0]);
      if(depth>0 && (i===2||i===5)){
        const scale=.5+r()*.28;
        bough(m,u,v,dx*scale,dy*scale+m.n(-18,12),width*.55,depth-1,p,bright);
      } else if(depth===0 && i%2) {
        leaves(m,u,v,m.n(3,8),m.n(2,5),leafColors[bright?0:1],m.n(4,11),bright?.5:.02);
      }
      x=u;y=v;
    }
  }
  function* trunk(m,x,base,h,rad,p,sign,near=false) {
    const c=m.c,r=m.rand;
    const swing=.13*h, ox=r()*2;
    const axis=t=>x+sign*(sin(t*4.7+ox)-sin(ox))*swing+t*h*.12*sign;
    const width=t=>rad*(.97-.65*t+.91*Math.pow(max(0,1-6*t),1.8)+.1*sin(t*7));
    for(let j=0;j<h;j++) {
      const t=j/h,w=width(t),u=axis(t);
      rect(c,u-w,base-j,2*w+1,1,p[1]);
      rect(c,u-w,base-j,w*.61,1,p[0]);
    }
    for(let i=0;i<rad*1.8;i++) {
      if(i && i%7===0)yield;
      const phase=r()*6.28, offset=r()*1.8-.9;
      let last;
      for(let j=0;j<h;j++) {
        const t=j/h, off=clamp(offset+.16*sin(phase+t*12)+.07*sin(t*31-phase),-.99,.99);
        const u=axis(t)+width(t)*off,v=base-j,k=clamp(round((off+.8)*1.25+.72*cos(phase+j/20)),0,3);
        if(last!=null)line(c,last,v+1,u,v,p[k]);
        if(r()>.93)m.pixel(u+1,v,p[min(4,k+1)],1,2);
        last=u;
      }
    }
    for(let j=0;j<6;j++) {
      if(near && j%2===0)yield;
      const t=.26+j*.12+r()*.11, side=j%2?-1:1, a=axis(t),b=base-t*h;
      bough(m,a,b,side*h*(.13+r()*.27),-h*(.06+r()*.24),max(1,width(t)*.61),near?2:1,p,near&&j%3===0);
      if(near&&r()>.48){
        const v=a+side*m.n(10,33);
        for(let i=0;i<3;i++)m.vine(v+i*2,b-9,m.n(5,31),0);
      }
    }
    // Broad buttress roots spreading into the lake.
    for(let j=0;j<7;j++) {
      const dir=j%2 ? 1 : -1,len=rad*(1.3+r()*2.9),rise=rad*(1.15+2.3*r());
      let lastX=x,lastY=base-rise;
      for(let i=1;i<=25;i++) {
        const t=i/25, u=x+dir*len*t**1.6,v=base-rise*(1-t)**1.85+sin(t*7+j)*1.3;
        const w=max(1,round((1-t)*rad*.69));
        for(let k=0;k<w;k++)
          line(c,lastX,lastY+k,u,v+k,p[k===0?(r()<.9?3:4):k<w*.25?2:0]);
        if(r()>.5) m.pixel(u,v-1,p[3]);
        lastX=u;lastY=v;
      }
    }
  }
  function* forest(assets,id,cfg) {
    const {water,seed}=cfg,c=sheet(false),m=new Mason(c,seed+21),r=m.rand;
    rect(c,0,-Y,WIDTH,HEIGHT,grad(c,0,-Y,0,0,[0,'#081923',.46,'#1c3840',.7,'#4e7064',1,'#153136']));
    c.globalAlpha=.28; stamp(c,assets.rain,-m.n(55,135),-271,664,332,id==='1-2');c.globalAlpha=1;
    rect(c,0,-Y,WIDTH,HEIGHT,'#072a2f6b');
    for(let i=0;i<45;i++) {
      const x=m.n(-8,485),a=m.n(1,7),h=m.n(124,218);
      rect(c,x,water-h,a,h,'#16343973');
      rect(c,x+1,water-h+2,1,h-3,'#62807155');
      for(let j=0;j<3;j++){
        const y=water-m.n(27,157);
        line(c,x,y,x+m.n(-20,20),y-m.n(10,23),'#193a3dcc');
      }
    }
    yield;
    for(let j=0;j<11;j++) {
      yield* trunk(m,j*52+m.n(-25,20),water+m.n(-15,0),m.n(115,199),m.n(4,9),woods[0],j%2?1:-1);
      yield;
    }
    rect(c,0,water-168,480,168,grad(c,0,water-168,0,water,[0,'#0c2b3494',.54,'#20484a62',.88,'#56726487',1,'#bb976343']));
    for(let j=0;j<7;j++) glow(c,45+j*73,water-m.n(4,47),65,40,'#8fc698',.12);
    for(let j=0;j<8;j++) {
      yield* trunk(m,j*74+m.n(-26,14),water+m.n(-8,9),m.n(158,219),m.n(6,13),woods[1],j%2?-1:1);
      yield;
    }
    rect(c,0,-Y,WIDTH,HEIGHT,grad(c,0,-200,0,water,[0,'#061e27ae',.46,'#1a3c4338',.84,'#284e513b',1,'#7b715745']));
    const islands=id==='1-4'?[77,246,440]:id==='1-2'?[55,182,352,472]:id==='1-3'?[20,155,325,456]:[22,210,358,487];
    for(let i=0;i<islands.length;i++) {
      yield* trunk(m,islands[i],water+m.n(1,16),m.n(164,202),m.n(14,23),woods[2],i%2?-1:1,true);
      yield;
    }
    // Warm leaflets and thin hanging vines break the silhouettes of the
    // trunks. Do not put strong highlights behind the traveller's head.
    for(let i=0;i<19;i++) {
      const x=m.n(0,480),y=m.n(-159,-85);
      if(abs(x-cfg.light[2])<24)continue;
      const dir=i%2===0?1:-1;
      bough(m,x,y,dir*m.n(8,28),m.n(-9,4),2,1,woods[2],false);
      leaves(m,x+dir*11,y-2,m.n(8,20),m.n(3,8),leafColors[i%3===0?0:1],m.n(9,19),.48);
      if(r()>.46)m.vine(x,y,m.n(6,19),0);
    }
    const lit=[];
    for(let j=0;j<10;j++) {
      const x=m.n(0,480), y=water+m.n(-4,4);
      lit.push([x,y]);
      glow(c,x,y,m.n(22,57),m.n(7,20),'#fdad58',.30);
      rect(c,x-10,y,24,1,'#f3b0577b');
      rect(c,x-3,y,7,1,'#ffca7199');
    }
    // Distorted single-pixel scan lines carry the reflections into the water.
    for(let i=0;i<90;i++) {
      const u=round(sin(i*.4)*2+r()*3),s=water+9-round(i*.9),v=water+10+i;
      c.drawImage(c.canvas,0,Y+s,480,1,u,v,480,1);
    }
    rect(c,0,water+10,480,112,grad(c,0,water+10,0,10,[0,'#1736345f',.52,'#0b2429b3',1,'#0c222bde']));
    for(let j=0;j<264;j++) {
      const x=m.n(0,480),y=m.n(water+9,2);
      m.pixel(x,y,r()>.42?'#6677533d':'#253d344f',m.n(3,24));
      if(r()>.74)m.pixel(x+4,y-2,'#7989593a',m.n(4,16));
    }
    for(const [x] of lit)for(let j=0;j<13;j++){
      const y=m.n(water+10,-4);
      rect(c,x+m.n(-7,6),y,m.n(1,6),1,r()>.6?'#ed9e4636':'#edb65f1f');
    }
    rect(c,0,-Y,480,HEIGHT,grad(c,0,-226,0,0,[0,'#07161c99',.66,'#091d250d',1,'#081d2596']));
    return {image:c.canvas,lit};
  }
  function vault(m,x,y,r) {
    const c=m.c;
    for(let u=-r-14;u<=r+14;u++){
      const low=y-round(sqrt(max(0,r*r-u*u)));
      rect(c,x+u,-Y,1,Y+low+1,'#0c1e24');
      for(let j=0;j<6;j++)m.pixel(x+u,m.n(-Y,low),'#41513d42',m.n(1,2),m.n(1,3));
    }
    for(let i=0;i<15;i++) {
      const a=PI+PI*i/15,b=a+PI/15;
      const stone=['#1d3237','#1a2d33','#172a30','#192f32'][m.n(0,3)];
      for(let k=0;k<=12;k++){
        const tone=k===0?'#23363a':k===1?'#294045':k===7||k===12?'#0b1c24':k===8?'#233439':stone;
        arc(c,x,y,r+k,a,b,tone);
      }
      line(c,x+cos(a)*r,y+sin(a)*r,x+cos(a)*(r+12),y+sin(a)*(r+12),'#081923');
      for(let j=0;j<17;j++){
        const t=lerp(a,b,m.rand()),s=r+m.n(0,11);
        m.pixel(x+cos(t)*s,y+sin(t)*s,m.rand()>.61?'#67745537':'#0719206e',m.n(1,2));
      }
    }
  }
  function* arcade(c,cfg) {
    const {bays,spring:y}=cfg,plane=sheet(),m=new Mason(plane,cfg.seed+735);
    for(let i=1;i<bays.length;i++){
      const x=round((bays[i-1]+bays[i])/2);
      vault(m,x,y,x-bays[i-1]-10);
      yield;
    }
    for(const x of bays) {
      if(x<-22||x>501)continue;
      m.wall(x-10,y+6,20,-y,1,26);
      rect(plane,x-10,y+9,5,-y,'#0619228c');
      rect(plane,x+7,y+7,2,-y,'#53676159');
      rect(plane,x+10,y+9,1,-y,'#71816552');
      rect(plane,x-10,y+7,20,27,grad(plane,0,y+6,0,y+32,[0,'#08141fce',1,'#08152000']));
      for(const [top,w,h,k] of [[y-3,34,6,2],[y+3,30,3,2],[y+6,24,5,1],[-24,24,5,1],[-19,29,9,1],[-10,35,11,1]]) {
        m.block(x-floor(w/2),top,w,h,k);
      }
      rect(plane,x-17,y-3,34,1,'#aa8d5d7a');
      m.moss(x+m.n(-21,-9),y-3,m.n(16,28),1,17);
      if(m.rand()>.28)m.vine(x-7,y-1,m.n(19,42),1);
      for(let j=0;j<5;j++){
        const v=m.n(-262,-220);
        m.vine(x+m.n(-10,12),v,m.n(12,63),m.n(0,1));
      }
      yield;
    }
    plane.globalCompositeOperation='source-atop';
    rect(plane,0,-Y,480,HEIGHT,grad(plane,0,-Y,0,0,[0,'#07192061',.59,'#10262a8a',1,'#0d2831a8']));
    rect(plane,0,-Y,480,HEIGHT,'#07191a23');
    c.drawImage(plane.canvas,0,-Y);
    rect(c,0,-125,480,130,grad(c,0,-125,0,0,[0,'#203c3d00',.62,'#2c53532d',1,'#1f414335']));
    glow(c,148,-40,240,58,'#4d8a80',.08);
  }

  function sunbeam(c,x,y,u,v,w,opacity,col) {
    c.save();
    const h=v-y;
    c.transform(1,0,(u-x)/h,1,x,y);
    c.globalAlpha=opacity;c.globalCompositeOperation='lighter';
    const g=grad(c,0,0,0,h,[0,col,.33,col+'b4',.74,col+'4c',1,col+'00']);
    // Multiple tapered veils give the shaft a soft edge with narrow inner rays.
    c.fillStyle=g;
    for(const f of [1,.84,.65,.33]) {
      c.beginPath(); c.moveTo(-w*.16*f,0); c.lineTo(w*.16*f,0);
      c.lineTo(w*.58*f,h);c.lineTo(-w*.52*f,h);c.closePath();c.fill();
    }
    c.restore();
  }
  function* shadeRoof(c,assets,cfg,id) {
    const {light:[x,y,u,v]}=cfg,m=new Mason(c,cfg.seed+770);
    const drops=id==='1-4';
    const mid=round((v-y)*.53);
    spot(c,x,y,85,84,'#ff9d46',.17);
    spot(c,x,y,56,36,'#ffb756',.32);
    spot(c,x,y,22,13,'#ffd982',.37);
    sunbeam(c,x,y-5,u-16,v+25,124,.033,'#ffae5c');
    sunbeam(c,x+5,y-9,u+5,v+16,57,.033,'#ffd081');
    for(let j=0;j<12;j++){
      const d=m.n(-24,19);
      sunbeam(c,x+d,y-9,u+d*2+m.n(-14,12),m.n(v-mid,v+62),m.n(3,13),m.rand()*.025+.009,'#ffbf62');
    }
    spot(c,u,v,51,24,'#fcb451',.14);
    const top=sheet();
    const tree=new Mason(top,cfg.seed+822);
    stamp(top,assets.canopy,-20,y-49,260,145);
    stamp(top,assets.canopy,211,y-46,305,154,true);
    top.globalCompositeOperation='source-atop';
    rect(top,0,-Y,480,HEIGHT,'#06141991');
    top.globalCompositeOperation='source-over';
    yield;
    // A broken canopy with a small, irregular aperture around the skylight.
    for(let j=-8;j<493;j+=tree.n(6,12)){
      const d=abs(j-x),k=y-7+8*sin(j/44)+tree.n(-9,8)-max(0,27-d)*.6;
      if(d<12)continue;
      rect(top,j,-Y,14,Y+k,'#071921');
      leaves(tree,j,k,tree.n(8,19),tree.n(7,14),leafColors[2],tree.n(26,55),.33);
      const lit=d<54;
      if(tree.rand()>.72||lit)leaves(tree,j+2,k+6,tree.n(6,13),tree.n(6,15),
        leafColors[lit?3:0],tree.n(9,26),lit?.79:.15);
      if(tree.rand()>.8)tree.vine(j,k,tree.n(12,45),lit?2:0);
      if(j%5===0)yield;
    }
    bough(tree,x-164,y+2,135,-11,8,2,woods[3],false);
    bough(tree,489,y-7,-92,16,7,2,woods[3],true);
    for(let i=0;i<25;i++){
      const u=i%2?tree.n(-9,98):tree.n(344,482),v=y+tree.n(-6,17);
      leaves(tree,u,v,tree.n(8,22),tree.n(6,10),leafColors[i%4===1?0:2],tree.n(18,34),.26);
    }
    leaves(tree,x-17,y-5,17,9,leafColors[0],23,.59);
    leaves(tree,x+13,y-4,14,9,leafColors[2],24,.67);
    c.drawImage(top.canvas,0,-Y);
    if(drops){
      // Continuation of the well glimpsed to the right of the previous door.
      glow(c,417,-199,48,83,'#498787',.25);
      for(const side of [-1,1]) {
        const x=side<0?379:448;
        m.wall(x,-Y,22,92,1,21);
        m.block(x-4,-183,30,6,2);
        m.block(x,-177,22,6,1);
        m.moss(x-5,-180,32,1,22);
        m.vine(x+3,-176,m.n(19,61),1);
      }
      rect(c,400,-Y,48,104,grad(c,0,-240,0,-171,[0,'#061721fb',1,'#0b233300']));
      spot(c,424,-197,26,58,'#92bda4',.14);
    }
  }

  function shelf(m,s) {
    const {c}=m,x=round(s.a*16),y=round(-s.y*16),w=round((s.b-s.a)*16),long=w>60;
    glow(c,x+w/2,y+5,w,32,'#09191f',.56);
    m.wall(x+3,y+3,w-6,long?11:8,1,long?11:8);
    rect(c,x+3,y+5,w-6,3,'#0d1c23ab');
    if(long)for(const u of [x+11,x+w-31]){
      m.block(u,y+13,21,4,2);m.block(u+4,y+17,13,4,1);m.block(u+7,y+21,7,3,1);
    }
    m.course(x,y,w,2);
    for(let j=0;j<(long?2:1);j++) {
      const u=long?(j?x+w-16:x+11):x+w*(s.y===4?.24:.67);
      m.moss(u-7,y,14,2,long?23:11);m.vine(u,y+1,long?31:18,1);
      m.vine(u+3,y+1,long?24:13,2);
    }
    for(const [u,wid] of [[x,6],[x+w-5,5]])rect(c,u,y,wid,1,pearl);
  }
  function seam(m,x,y,w) {
    const c=m.c;
    m.course(x,y,w,1);
    for(let j=0;j<w;j++) {
      if(m.rand()<.14)continue;
      const a=m.rand();
      rect(c,x+j,y,1,1,a>.8?'#ffdfa4':a<.45?'#b7905a':'#e5b371');
      if(a>.81)m.pixel(x+j,y+1,'#c0894f');
    }
    rect(c,x,y+4,w,2,'#08181d4d');
  }
  function solid(m,slab,id) {
    const c=m.c,[a,b,h]=slab,x=a*16,w=b*16-x,top=-h*16,right=id==='1-1';
    const throat=id==='1-3'?16:0;
    const width=w-throat;
    m.footing(x,top,width,100-top);
    if(h>3){
      m.wall(x+2,top+6,width-4,7-top,1,18);
      const pillar=right?x+17:x+width-17;
      m.wall(pillar-13,top+6,26,-top+13,2,21);
      m.block(pillar-16,top+6,32,8,2);
      m.block(pillar-14,top+14,28,5,1);
      m.block(pillar-14,-14,28,5,2);
      m.block(pillar-17,-9,34,10,2);
      const boss=right?x+81:x+28,alt=right?-75:-61;
      m.seal(boss,alt,26,1);
      c.save();crop(c,x+3,top+6,width-7,-top+4);
      for(let i=-1;i<=1;i++) {
        const xx=boss+9*i;
        line(c,xx,top+7,xx,alt-29,'#0a1724');line(c,xx+1,top+7,xx+1,alt-29,'#475662');
        line(c,xx,alt+29,xx,0,'#0a1724');
      }
      rect(c,x,top+6,width,18-top,grad(c,0,top+6,0,-4,[0,'#07151ecc',.24,'#0d22255e',1,'#071b2388']));
      for(let j=0;j<7;j++)m.vine(m.n(x+6,x+width-6),top+m.n(4,17),m.n(21,88),m.n(0,1));
      c.restore();
      m.vine(pillar+12,top+24,m.n(31,83),1);
      for(let j=0;j<2;j++)m.moss(boss-12+j*18,alt-27+j*49,19,1,25);
      const edge=right?x:x+width-1;
      for(let j=top+7;j<6;j++) {
        if(m.rand()>.15)m.pixel(edge,j,'#6b7772',1,1);
        if(m.rand()>.8)m.pixel(edge+(right?1:-1),j,'#a4a583');
      }
      m.moss(pillar-19,-1,32,2,15);
    } else {
      m.wall(x,top+6,16,-top-1,2,14,-1);
      rect(c,x,top+6,1,-top-6,'#8b9d85');
    }
    seam(m,x,top,width);
    m.moss(right?x+9:x+width-23,top,19,3,19);
    m.vine(right?x+17:x+width-7,top+1,36,2);
    if(throat){
      rect(c,x+width,-32,throat,128,grad(c,x+width,0,480,0,[0,'#04171f95',1,'#03131d']));
      rect(c,x+width,-30,throat,123,grad(c,0,-30,0,18,[0,'#04141c00',1,'#041218']));
      for(let j=-29;j<45;j++)m.pixel(x+width-1,j,m.rand()>.51?'#263e4d':'#385453');
      m.vine(x+width-4,-32,46,1);
    }
  }
  function gatehouse(m,door) {
    const c=m.c,base=door.x*16+12,y=-door.y*16;
    c.save(); c.translate(base,y);
    // The doorway is a real opening. The sliding section has its own sheet.
    m.wall(-20,-292,40,218,1,17);
    for(const d of [-1,1]) {
      m.wall(d<0?-29:19,-289,10,201,1,25,d);
      m.wall(d<0?-23:12,-73,11,74,2,16,d);
      const u=d<0?-24:12;
      m.block(u,-73,12,6,3,d);m.block(u,-16,12,6,3,d);
      m.block(u-1,-10,14,10,2,d);
      line(c,d*14,-67,d*14,-16,'#101e27');
      line(c,d*15,-67,d*15,-16,'#807866');
      line(c,d*20,-67,d*20,-16,'#34484b');
      line(c,d*12,-67,d*12,0,'#0b1b24');
      m.block(d<0?-32:18,-134,14,8,2,d);
    }
    for(const x of [-8,0,8]) {
      rect(c,x-1,-276,2,177,'#0b1c27');rect(c,x+1,-274,1,176,'#566166');
    }
    for(const r of [7,12,17]) {
      arc(c,0,-114,r,PI,PI*2,'#0c1926');
      arc(c,0,-115,r,PI,PI*2,'#777a64');
    }
    for(const [top,w,h,k] of [[-104,54,8,2],[-96,61,7,3],[-89,56,6,2],[-83,48,6,2],[-77,44,5,3]]) {
      m.block(-floor(w/2),top,w,h,k);
      rect(c,-floor(w/2)+1,top+1,w-2,1,k===3?'#a28a61':'#686e65');
    }
    rect(c,-12,-72,24,72,grad(c,0,-72,0,0,[0,'#051720',.68,'#071c28c9',1,'#0b2e3276']));
    rect(c,-12,-72,24,4,'#08151b');
    m.moss(-32,-101,22,2,39);m.moss(12,-95,25,2,33);
    m.vine(-23,-100,61,1);m.vine(25,-96,48,2);
    m.moss(1,-146,27,1,26);m.moss(-30,-161,18,1,31);
    m.vine(11,-159,47,1);
    m.sprig(21,0,7,2);m.sprig(-23,0,8,2,1);
    c.restore();
  }
  function panel(seed) {
    const c=layer(24,72),m=new Mason(c,seed);
    rect(c,0,0,24,72,'#0a1721');rect(c,1,1,22,70,'#55615e');
    rect(c,2,2,20,68,'#131f2b');rect(c,3,3,18,66,'#33484a');
    rect(c,4,4,16,63,grad(c,0,0,0,68,[0,'#1b323c',.75,'#304346',1,'#182f38']));
    for(let i=0;i<131;i++)m.pixel(m.n(4,19),m.n(5,66),m.rand()<.43?'#49605c55':'#0e1f297c',m.n(1,2));
    for(const x of [5,18])for(const y of [6,65])gem(c,x,y,1,'#887e5b');
    for(const y of [11,60]) {
      for(const d of [-1,1])line(c,12,y+3*d,12+4*d,y,'#1b2c34');
      gem(c,12,y,1,'#ae9060');
    }
    for(let x=7;x<19;x+=5) rect(c,x,16,1,40,'#17292e71');
    rect(c,0,0,24,9,grad(c,0,0,0,9,[0,'#061521bd',1,'#06152100']));
    return c.canvas;
  }
  function railwork(m,w) {
    const c=m.c,l=w.lift,x=l.a*16,b=l.b*16,top=round(-16*l.top),wide=w.id==='1-4';
    const mid=round((x+b)/2);
    for(const side of [-1,1]) {
      const u=side<0?x+6:b-6;
      if(wide && side<0){
        m.wall(u-4,top-9,16,10-top,1,21);
        m.vine(u+8,top,37,1);m.vine(u+9,-61,54,0);
      }
      rect(c,u-3,top-7,7,17-top,'#0a1822');
      rect(c,u-2,top-6,5,15-top,'#354745');
      rect(c,u,top-4,2,13-top,'#13242c');
      rect(c,u+side*2,top+1,1,-top,'#786f50');
      for(let i=-9;i>top;i-=13) {
        m.pixel(u-2,i,'#101e21',5,2);
        m.pixel(u+side*2,i,'#a98e5a',1,2);
        m.pixel(u-2,i+2,'#64715a',4);
      }
      m.block(u-6,top-10,13,10,2);
      m.block(u-6,-7,13,10,2);
      for(let j=0;j<2;j++){
        const v=top-5;
        arc(c,u,v,5-j*2,0,2*PI,j===0?'#101d21':'#887b55');
        gem(c,u,v,1,'#dfb16a');
      }
      if(wide) {
        const wear=-round(3.6*16);
        m.block(u-6,wear-3,13,7,2);
        rect(c,u-6,wear,13,1,'#b3a077');
        rect(c,u-7,wear+1,15,1,'#74694f');
      }
    }
    // Counterweight chains behind the grate.
    const spread=wide?13:round((b-x)*.22);
    for(const u of [mid-spread,mid+spread]){
      rect(c,u,-Y,1,Y+6,'#142227');
      for(let j=-254;j<=0;j+=6) {
        rect(c,u-1,j,3,3,'#101f22'); rect(c,u,j,1,2,'#505643');
      }
    }
    m.wall(x+7,4,b-x-14,30,0,14);
    m.block(x-2,4,b-x+4,5,1);
    m.block(x+4,9,b-x-8,6,2);
    rect(c,x+1,7,b-x-2,1,'#837351');
    for(let u=x+7;u<b-5;u+=7) rect(c,u,17,2,10,'#071924');
  }
  function niche(m,w) {
    const {c}=m,x=w.root.x*16,y=-w.root.y*16;
    // The vertically ribbed backing behind the two ears of the fixed bell.
    m.wall(x-8,-Y,16,Y+y-11,1,23);
    for(const d of [-1,1]) {
      rect(c,x+d*3,-Y,1,Y+y-15,'#586452');
      rect(c,x+d*4,-Y,1,Y+y-15,'#0b2028');
      m.block(x+(d<0?-11:0),y-21,11,6,2);
    }
    rect(c,x-9,-195,18,60,grad(c,0,-195,0,y-12,[0,'#0b21284b',1,'#0b2128de']));
    m.moss(x-10,y-56,17,1,17);m.vine(x-8,y-50,27,1);
    glow(c,x,y-10,40,32,'#0a1a23',.68);
    glow(c,x+43,y-7,45,21,'#edaa52',.18);
  }
  function underpass(m,assets) {
    const {c}=m;
    // Overhead profile of the prologue steps. Heavy stone on the right
    // gives way to small glimpses of the old gallery and its twin slits.
    m.wall(0,-Y,84,Y,0,21);
    m.wall(0,-Y,46,Y,1,23);
    for(let i=0;i<3;i++){
      const x=315+32*i,y=-115-i*16;
      m.wall(x,y,32,-73-y,1,15);
      seam(m,x,y,32); m.moss(x+7,y+1,18,2,11);
    }
    m.wall(411,-164,69,98,1,17);
    seam(m,411,-163,69);
    m.moss(406,-163,38,2,19);
    for(const [x,y,w] of [[315,-82,165],[322,-76,158],[332,-70,148]]) {
      m.wall(x,y,w,7,1,7);rect(c,x,y+6,w,1,'#071824');
    }
    m.vine(325,-81,30,1);m.vine(337,-81,25,1);
    // The unused arch is sealed high in the rear wall. It has the old
    // circular emblem and two narrow slits, with no operative mechanism.
    m.wall(23,-179,104,178,1,17);
    for(const u of [24,116]) {
      m.wall(u,-184,19,184,2,19);
      for(const y of [-140,-97,-30,-13])m.block(u-3,y,25,8,2);
    }
    for(const rad of [37,41,45]){
      arc(c,79,-89,rad,PI,PI*2,'#0a1b26');
      arc(c,79,-90,rad,PI,PI*2,'#566361');
    }
    m.seal(79,-85,27,2);
    m.wall(47,-58,65,58,1,14);
    for(const y of [-83,-54]) {
      rect(c,48,y-2,62,6,'#0c1724');
      rect(c,48,y-1,62,3,'#465655');
      rect(c,49,y,60,1,'#adc59e');
      glow(c,78,y,45,8,'#9cb775',.25);
    }
    m.moss(20,-141,21,1,37);m.moss(97,-135,30,2,42);
    for(let j=0;j<5;j++)m.vine(m.n(107,133),m.n(-128,-97),m.n(21,68),1);
    m.moss(68,-23,25,1,12);
    m.sprig(118,0,8,1,2);
    // The coming inscription gets a broad area of undisturbed blue shadow.
    glow(c,231,-164,171,116,'#07151e',.86);
    stamp(c,assets.canopy,-83,-259,319,157);
    stamp(c,assets.canopy,301,-257,243,139,true);
    rect(c,0,-Y,480,120,grad(c,0,-Y,0,-154,[0,'#03121cce',1,'#04132000']));
    spot(c,292,-136,85,96,'#f0c770',.07);
  }

  function* masonry(w,assets,cfg) {
    const c=sheet(),m=new Mason(c,cfg.seed+678);
    const id=w.id;
    m.footing(0,0,480,86);
    yield;
    seam(m,0,0,480);
    for(let i=0;i<12;i++){
      const x=m.n(4,469);
      if(w.solids.some(([a,b])=>x>16*a-6&&x<16*b+6))continue;
      if(w.lift && x>=w.lift.a*16-16 && x<=w.lift.b*16+16)continue;
      if(Object.values(w.probes).some(p=>abs(x-p.x*16)<20))continue;
      if(w.bulb&&abs(x-w.bulb.x*16)<17||w.root&&abs(x-w.root.x*16)<17)continue;
      m.moss(x-5,1,m.n(8,19),m.n(1,2),m.n(5,16));
      if(m.rand()>.48) m.sprig(x,0,6,2,1);
    }
    if(id==='1-1'){
      stamp(c,assets.tree,-86,-209,177,217,true);
      m.moss(-3,0,51,2,16);
    }
    yield;
    if(id==='end'){underpass(m,assets);yield;}
    for(const slab of w.solids){solid(m,slab,id);yield;}
    if(w.door){gatehouse(m,w.door);yield;}
    if(w.lift)railwork(m,w);
    if(id==='1-4')niche(m,w);
    for(const s of w.platforms)shelf(m,s);
    c.globalCompositeOperation='source-atop';
    rect(c,0,-Y,480,HEIGHT,grad(c,0,-220,0,47,[0,'#091a2160',.7,'#101b2235',.85,'#1021251f',1,'#06151e8a']));
    rect(c,0,-Y,480,HEIGHT,'#0a201c14');
    c.globalCompositeOperation='source-over';
    // Fresh abrasions catch the warmest light just at the collision line.
    const trim=(a,b,level,amount)=>{
      const y=round(-16*level);
      for(let x=round(16*a);x<round(16*b)-1;x+=m.n(2,6)) {
        if(m.rand()>amount)continue;
        m.pixel(x,y,m.rand()>.53?'#f4ce83':'#fca956',m.n(1,3));
        if(m.rand()>.66)m.pixel(x,y+1,'#bb833a',2);
        if(m.rand()>.8)m.pixel(x+1,y-2,'#cf9c46');
      }
    };
    for(const [a,b,h] of w.solids)trim(a,b-(id==='1-3'?1:0),h,.64);
    for(const s of w.platforms)trim(s.a,s.b,s.y,.69);
    trim(id==='1-1'?5:id==='1-2'?12.5:0,id==='1-1'?16.75:id==='1-3'?19.5:30,0,.38);
    if(id==='1-1'){
      const u=452;
      spot(c,u,-176,65,42,'#ffa44f',.22);
      for(let j=0;j<13;j++)m.sprig(m.n(416,481),-168,m.n(2,5),m.rand()>.5?3:2);
      m.vine(443,-169,34,2);m.vine(447,-168,21,3);
    }
    if(id==='1-4') {
      spot(c,368,-5,46,34,'#f69941',.12);
      spot(c,178,-131,42,10,'#ffb74c',.26);
      for(const side of [-1,1]){
        const u=179+side*11;
        rect(c,u-4,-128,8,1,pearl);
        line(c,u,-129,u+side*3,-132,'#e5ac5b');
        rect(c,u+side*4,-132,1,1,gold);
      }
    }
    if(id==='end'){
      spot(c,79,-68,60,53,'#9da369',.10);
      spot(c,374,-147,63,42,'#ffac50',.17);
    }
    return c.canvas;
  }
  function* bake(id,assets) {
    const cfg=art[id],w=R.ROOMS[id],back=sheet(false);
    const {image,lit}=yield* forest(assets,id,cfg);
    back.drawImage(image,0,-Y);
    yield;
    yield* arcade(back,cfg);
    yield* shadeRoof(back,assets,cfg,id);
    yield;
    const wall=yield* masonry(w,assets,cfg);
    const rng=random(cfg.seed+9908);
    const drops=Array.from({length:226},()=>({
      x:rng()*490,y:rng()*316,s:72+rng()*132,alpha:.07+rng()*.14,n:3+floor(rng()*18)
    }));
    const wet=[];
    for(let x=12;x<479;x+=round(5+13*rng())){
      const y=w.ground(x/16);
      if(w.lift && x>=16*w.lift.a && x<=16*w.lift.b)continue;
      if(id==='1-3'&&x>=461)continue;
      wet.push({x,y:-y*16,phase:rng()*7,span:rng()*4+1});
    }
    for(const s of w.platforms)for(let x=16*s.a+2;x<16*s.b-4;x+=8)
      wet.push({x,y:-s.y*16,phase:rng()*7,span:1+3*rng()});
    return {cfg,back:back.canvas,wall,slider:w.door?panel(cfg.seed):null,drops,lit,wet,wires:ports(w)};
  }
  class ChapterArt {
    constructor(assets) {
      this.maps={};
      // Paint a few strokes between prologue frames. A replay jumping to a
      // room immediately finishes exactly the same iterator synchronously.
      this.jobs=new Map(Object.keys(art).map(id=>[id,bake(id,assets)]));
      const schedule=callback=>typeof requestIdleCallback==='function'
        ? requestIdleCallback(callback,{timeout:38}) : setTimeout(callback,32);
      const spare=deadline=>{
        const start=performance.now();
        if(!this.jobs.size)return;
        // Always advance one small piece. High-refresh devices can supply
        // very little reported idle time for several seconds in a row.
        do {
          this.paint(this.jobs.keys().next().value);
        } while(this.jobs.size && performance.now()-start<3 && (deadline?.timeRemaining()??3)>1);
        if(this.jobs.size)schedule(spare);
      };
      schedule(spare);
    }
    paint(id) {
      const part=this.jobs.get(id).next();
      if(part.done) {
        this.maps[id]=part.value;
        this.jobs.delete(id);
      }
    }
    map(id) {
      while(this.jobs.has(id))this.paint(id);
      return this.maps[id];
    }
    background(c,g,cam) {
      const scene=this.map(g.room),{cfg}=scene;
      c.save();
      c.drawImage(scene.back,0,-Y);
      rain(c,g,scene);
      c.drawImage(scene.wall,0,-Y);
      details(c,g,scene);
      c.restore();
    }
    devices(c,g,cam) {
      const scene=this.map(g.room);
      c.save();
      const state=circuitState(g);
      for(const id in scene.wires)wire(c,g,scene.wires[id],id,state[id]);
      for(const id in g.field.ports)receiver(c,g,id,state[id]);
      if(g.lift)carriage(c,g);
      if(g.world.door)portal(c,g,state,scene);
      c.restore();
    }
  }
  R.ChapterArt=ChapterArt;
  // Each piece of amber glass is mounted in a bronze V. Light on the guide
  // rails follows the charge at L, independent of the actual car position.
  function carriage(c,g) {
    const l=g.lift,x=round(16*l.a),b=round(16*l.b),w=b-x,mid=(x+b)/2;
    const y=-round(l.y*16),top=-round(l.top*16),t=g.roomTick,age=t-l.last;
    const store=l.powered?clamp(1-age/(l.reserve||198)):0;
    const light=clamp(max(l.glow,l.powered?.28+.64*store:0));
    const high=l.state==='top',down=l.state==='down',deep=!!l.timedTop;
    const hold=high ? clamp(l.rest/l.grace) : 0;
    const travel=clamp(age/39);
    const lines=round(-top/10);
    c.save();
    for(const side of [-1,1]) {
      const u=side<0?x+6:b-6;
      for(let i=0;i<lines;i++) {
        const v=round(top*(i+.45)/lines);
        const amount=down?0:clamp(store*lines-i)*.73;
        const crest=clamp(1-abs(i/lines-travel)*5)*(1-smooth(31,64,age));
        const loaded=high?hold:0;
        c.globalAlpha=clamp(max(amount,crest,loaded));
        if(c.globalAlpha>.02) {
          rect(c,u,v-3,1,6,gold);
          rect(c,u+side,v-1,1,2,pearl);
          if(crest>.50)glow(c,u,v,7,12,'#ffb63e',.66);
        }
      }
      c.globalAlpha=1;
      if(high) {
        const fill=deep?hold:1;
        glow(c,u,top-5,14,12,'#ffad3e',.4*fill);
        arc(c,u,top-5,4,-PI*.5,-PI*.5+PI*2*fill,gold);
        gem(c,u,top-5,1,pearl);
      }
      // A climbing chain highlight, locked to physical displacement.
      const k=mid+side*(deep?13:round(w*.22));
      c.globalAlpha=.42;
      for(let gy=y;gy>-235;gy-=12) rect(c,k,gy,1,2,'#ad9567');
      c.globalAlpha=1;
    }
    if(deep){
      const mark=-round(3.6*16),approach=down?1-smooth(0,24,abs(y-mark)):0;
      // Non-solid wear marks. The repeating three diagonal cuts match the
      // target band at H and brighten as the descending floor passes them.
      c.globalAlpha=.32+approach*.46;
      for(let i=0;i<7;i++)rect(c,mid-18+i*6,mark,4,1,gold);
      c.globalAlpha=.55+approach*.45;
      for(const u of [x+6,b-6]) {
        rect(c,u-6,mark,13,1,gold);
        rect(c,u-7,mark+1,15,1,'#e9ad60');
        for(let k=-1;k<=1;k++)line(c,u+3*k+1,mark-1,u+3*k-1,mark+2,pearl);
        glow(c,u,mark,18,7,'#ffb553',.22+approach*.42);
      }
      c.globalAlpha=1;
      const dx=x-7;
      for(let i=0;i<3;i++)line(c,dx-4*i,mark+1,dx-4*i+2,mark-2,approach>.3?pearl:'#d6b175');
      if(approach>.05)glow(c,mid,mark,51,13,'#ffcc72',.5*approach);
      if(high){
        // The top-station inlay gradually loses its segments. It sits
        // below the traveller's feet, just below the edge of the grille.
        for(let j=0;j<8;j++){
          const u=mid-21+6*j, v=top+16;
          gem(c,u,v,2,ink);
          gem(c,u,v,1,'#546153');
          c.globalAlpha=clamp(hold*8-j);
          stars(c,u,v,1,pearl);
          glow(c,u,v,6,6,'#ffb73d',.45);
        }
        c.globalAlpha=1;
      }
    }
    if(y<-3){
      rect(c,x,0,w,4,'#0c1f2a');rect(c,x+2,2,w-4,1,'#6c674d');
      rect(c,x+1,0,7,1,gold);rect(c,b-8,0,7,1,gold);
      for(let k=0;k<5;k++) rect(c,mid-14+k*6,2,3,1,'#9c8258');
      glow(c,mid,0,w*.62,10,'#ffbf66',.19*light);
    }
    const shine=down?.27:max(light,hold*.71);
    glow(c,mid,y+5,w*.79,17,'#061524',.66);
    // Open grille, scalloped underside, double brass footings and rivets.
    rect(c,x+3,y+2,w-6,9,'#0a1821');
    rect(c,x+4,y+3,w-8,6,'#273537');
    for(let u=x+8;u<b-6;u+=5) {
      rect(c,u,y+4,3,5,'#0a1b23'); rect(c,u-1,y+4,1,4,'#92805d');
      rect(c,u-1,y+8,5,1,'#575744');
    }
    for(const u of [x+6,b-6]) {
      rect(c,u-4,y+7,9,6,'#11222b');
      rect(c,u-3,y+10,7,2,'#8f7147');
      rect(c,u-1,y+10,2,1,gold);
      gem(c,u,y+6,3,'#3b4339'); gem(c,u,y+6,1,light>.44?pearl:'#c08a48');
    }
    rect(c,x,y,w,4,'#172128');
    rect(c,x,y,w,1,'#f7ca73');rect(c,x+1,y+1,w-2,1,'#be803e');
    rect(c,x+2,y+2,w-4,1,'#67452e');
    for(let u=x+1;u<b-1;u+=8) {
      rect(c,u,y,4,1,pearl);rect(c,u+5,y,1,2,'#563f2d');
      rect(c,u+2,y+2,1,1,'#dcad5b');
    }
    for(const side of [-1,1]){
      const a=mid+side*5;
      line(c,a,y+5,a+side*12,y+5,'#b48948');
      rect(c,a+side*10,y+5,1,1,pearl);
      line(c,mid,y+11,a,y+6,'#cb9853');
    }
    gem(c,mid,y+7,6,'#131f21');gem(c,mid,y+7,4,'#937346');gem(c,mid,y+7,3,'#3c4538');
    gem(c,mid,y+7,2,'#d99747');c.globalAlpha=.42+.58*shine;
    gem(c,mid,y+7,2,pearl);
    glow(c,mid,y+7,13,13,'#ffb343',.54);c.globalAlpha=1;
    glow(c,mid,y,w*.70,8,'#ffbe4e',.15+.26*shine);
    if(light>.35 && !down){
      const k=(g.time*.72)%1;
      c.globalAlpha=light*sin(k*PI);
      rect(c,x+w*k-2,y,5,1,'#fffede');c.globalAlpha=1;
    }
    if(deep){
      // Repeat a small part of the fixed contact's signal below the
      // travelling grille so L is readable even as the car crosses it.
      const sx=round(g.field.ports.L.x*16),r=round(min(sx-x,b-sx)*.74);
      rect(c,sx-r-1,14,r*2+3,3,'#0a1822');
      for(const side of [-1,1]){
        line(c,sx+side*3,15,sx+side*r,15,'#795e41');
        c.globalAlpha=.29+.71*light;
        line(c,sx+side*3,15,sx+side*r,15,gold);
        gem(c,sx+side*r,15,1,gold);
        c.globalAlpha=1;
      }
      gem(c,sx,15,3,'#132429');gem(c,sx,15,2,'#906c43');
      gem(c,sx,15,1,light>.35?pearl:'#d5a558');
      glow(c,sx,15,17,6,'#ffae45',.34*light);
    }
    c.restore();
  }

  function ports(w) {
    const paths={};
    const route=(key,points)=>{
      const {x,y}=w.probes[key];
      let a=round(16*x),b=round(-16*y);
      const coords=[];
      for(const [u,v] of points) {
        const n=max(abs(u-a),abs(v-b));
        for(let j=0;j<n;j++)coords.push([round(lerp(a,u,j/n)),round(lerp(b,v,j/n))]);
        a=u;b=v;
      }
      coords.push([a,b]);paths[key]=coords;
    };
    const door=w.door,front=door?.x*16+(w.id==='1-4'?24:0),base=-(door?.y||0)*16;
    if(w.probes.L){
      const cx=round(w.probes.L.x*16),u=w.lift;
      const middle=round((u.a+u.b)*8);
      route('L',[[cx,3],[cx+(cx>middle?-5:5),8],[middle,8]]);
    }
    if(w.probes.A){
      const arch=[];
      for(let j=0;j<=48;j++) {
        const angle=PI+PI*j/48;
        arch.push([round(224+65*cos(angle)),round(-134+65*sin(angle))]);
      }
      route('A',[[106,-122],[147,-122],...arch,[302,-121],[334,-121],[349,-106],
        [front-17,-106],[front-17,base-48],[front,base-48]]);
      route('B',[[304,-6],[311,1],[front-26,1],[front-17,-8],[front-17,base-24],[front,base-24]]);
    }
    if(w.probes.Q){
      route('Q',[[93,-112],[front+18,-85],[front+18,-49],[front,-49]]);
      route('H',[[208,2],[202,8],[front+26,8],[front+17,-1],[front+17,-24],[front,-24]]);
    } else if(w.probes.H) {
      route('H',[[328,2],[334,8],[front-25,8],[front-17,0],[front-17,-29],[front,-29]]);
    }
    return paths;
  }

  function circuitState(g) {
    const {circuit:k,field,roomTick:t}=g,ps=field.ports;
    const level=id=>ps[id]?clamp(ps[id].rms/ps[id].threshold):0;
    const unlocked=!!g.world.door && g.gate.phase!=='closed';
    const wait=k.due>=0,progress=wait?clamp((t-k.received)/R.Timing.TRAVEL):0;
    const hitAge=k.received<0 ? 999:t-k.received;
    const qAge=k.lastQ<0?999:t-k.lastQ;
    const breakQ=!unlocked && qAge<54 && k.low<54;
    const rejected=!unlocked && k.lastH>=0 && t-k.lastH<58;
    const a=k.a/R.Timing.HOLD_A,b=k.b/R.Timing.HOLD_B,q=clamp(k.low/R.Timing.QUIET);
    return {
      A:{color:jade,lit:unlocked||a>0,fill:unlocked?1:a,level:level('A')},
      B:{color:jade,lit:unlocked||b>0,fill:unlocked?1:b,level:level('B')},
      L:{color:gold,lit:g.lift?.powered,fill:g.lift?.powered?1:0,level:g.lift?.glow||0},
      Q:{color:lilac,lit:unlocked||k.q,fill:unlocked?1:q,level:level('Q'),broken:breakQ?1-qAge/54:0},
      H:{color:ember,lit:unlocked||wait,fill:unlocked?1:wait?progress:.63*level('H'),
        level:level('H'),hit:1-smooth(18,80,hitAge),waiting:wait,failed:rejected?1-(t-k.lastH)/58:0}
    };
  }

  function wire(c,g,path,key,s) {
    const n=path.length,clr=s.color;
    c.save();
    const time=g.roomTick,still=g.gate.phase==='open';
    const active=s.lit&&(!still||key==='L'),moving=key==='H'&&s.waiting;
    let crest=moving ? s.fill : (time*.0085)%1;
    if(key==='L')crest=clamp((time-g.lift.last)/21);
    if(key==='A')crest=clamp((R.Timing.HOLD_A-g.circuit.a)/56);
    if(key==='B')crest=clamp((R.Timing.HOLD_B-g.circuit.b)/31);
    const amount=still&&key!=='L'?.37:active?(key==='A'?.52:.76):.14;
    const reach=moving?s.fill:1;
    // The engraved channel is beveled even while it is silent.
    for(let i=0;i<n;i++) {
      const [x,y]=path[i];
      if(i%2===0)rect(c,x-1,y,3,2,'#06151d76');
    }
    c.fillStyle=clr;
    for(let i=0;i<n;i++) {
      const [x,y]=path[i];
      const u=i/n;
      const dash=i%11>8,alive=u<=reach;
      c.globalAlpha=(dash?.38:1)*(alive?amount:.17);
      c.fillRect(x,y,1,1);
    }
    if(n>42){
      for(let i=13;i<n-1;i+=24) {
        const [x,y]=path[i];
        c.globalAlpha=.83;gem(c,x,y,2,'#192b30');
        const timer=key==='A'||key==='B';
        c.globalAlpha=i/n<=reach && (!timer||i/n<=s.fill)?min(1,amount+.22):.18;
        gem(c,x,y,1,clr);
      }
    }
    if(active && crest>0 && crest<1){
      const i=floor(n*crest), [x,y]=path[i];
      c.globalAlpha=.96;
      glow(c,x,y,16,14,clr,.45);
      for(let j=max(0,i-16);j<i;j++) {
        const [u,v]=path[j];c.globalAlpha=1-(i-j)/17;rect(c,u,v,2,1,pearl);
      }
      c.globalAlpha=.95;stars(c,x,y,2,'#fff7cc');
    }
    if(s.failed>0) {
      const i=floor((n-1)*s.failed),[x,y]=path[i];
      glow(c,x,y,16,12,'#fa8144',.44);gem(c,x,y,1,'#ffa25b');
    }
    c.restore();
  }
  function targetBand(c,x,y,s) {
    // Three worn notches repeat on the fourth room's middle-height rail.
    for(const side of [-1,1]) {
      rect(c,x+side*13-6,y,13,2,'#ad7942');
      rect(c,x+side*13-6,y,13,1,'#efd58b');
      for(let i=0;i<3;i++){
        const u=x+side*(10+i*4);
        line(c,u+1,y+2,u-1,y+5,'#412e28');
        line(c,u+2,y+2,u,y+5,s.lit?pearl:'#e29650');
      }
      rect(c,x+side*20-1,y,3,1,'#ffe1a2');
    }
    glow(c,x,y+1,34,8,ember,.12+.31*max(s.level,s.hit));
  }
  function receiver(c,g,key,s) {
    const p=g.field.ports[key],x=round(16*p.x),y=round(-16*p.y);
    const bright=s.color,quiet=key==='Q',well=key==='L',heavy=key==='H';
    const t=g.time,strength=max(s.level,s.lit?.68:0,s.hit||0);
    const valid=s.lit&&(key!=='H'||!s.waiting),formed=valid||s.waiting;
    const progress=quiet?s.fill:strength;
    const almost=quiet&&!s.lit?min(.77,s.fill):strength;
    c.save();c.translate(x,y);
    if(!quiet){
      // A narrow mount lets the bulb silhouette remain visible on top.
      const foot=key==='A'?16:-y;
      if(heavy)targetBand(c,0,foot,s);
      if(!(well&&g.lift?.timedTop)){
        rect(c,-8,foot-2,17,4,'#142529');
        rect(c,-7,foot-2,15,1,well?'#b78950':'#829383');
        rect(c,-7,foot,15,1,bright);
      }
      for(const d of [-1,1]){
        line(c,2*d,foot-2,d*8,foot-5,'#5d6355');
        line(c,2*d,foot-1,d*8,foot-4,'#11252c');
        rect(c,d*8,foot-5,1,1,bright);
      }
    }else{
      // Q listens just below the left lip of the upper shelf.
      line(c,8,-15,3,-10,'#152932');line(c,9,-15,4,-10,'#849485');
      rect(c,1,-11,6,2,'#4d6062');rect(c,1,-11,6,1,'#b3ba99');
    }
    glow(c,0,0,17,17,'#081a22',.65);
    glow(c,0,0,13+10*progress,12+8*progress,bright,.10+.25*almost);
    const filled=quiet?s.lit:formed;
    // Inward folding brackets mark the hush pickup. All other pickups open
    // outwards. The outermost cut is never complete before confirmation.
    if(quiet) {
      for(let j=0;j<3;j++) {
        const r=round(11-5*progress)+j*2;
        const gap=filled?.02:.22+.1*j;
        for(const a of [0,PI]) {
          arc(c,0,0,r,a+gap,a+PI-gap,ink);
          c.globalAlpha=(filled?.95:.43+.46*progress)*(1-j*.21);
          arc(c,0,0,r-1,a+gap,a+PI-gap,bright);
          c.globalAlpha=1;
        }
      }
      gem(c,0,0,3,ink);gem(c,0,0,2,filled?mint:'#819fb7');
      if(filled)stars(c,0,0,2,'#ffffff');
      if(s.broken>0) {
        c.globalAlpha=s.broken;
        const r=9+(1-s.broken)*13;
        for(let j=0;j<9;j++){
          const a=j*(2*PI/9);
          line(c,r*cos(a),r*sin(a),(r+2)*cos(a),(r+2)*sin(a),'#ffa569');
        }
        glow(c,0,0,17,17,'#ef7f48',.56);
        c.globalAlpha=1;
      }
    } else {
      const count=heavy?3:2,radius=well?8:5;
      for(let j=0;j<count;j++){
        const r=radius+3*j,hem=PI*(.21+j*.025);
        const lit=filled||strength>(j+1)/count*.92;
        const cut=!formed&&j===count-1?.13:0;
        const theta=well?.5*PI:0;
        for(const k of [0,1]){
          const a=(.5+k)*PI+theta;
          arc(c,0,0,r+1,a-hem,a+hem,ink);
          c.globalAlpha=lit?.79+.21*strength:.38+.36*strength;
          arc(c,0,0,r,a-hem+cut,a+hem-cut,bright);
          c.globalAlpha=1;
        }
      }
      if(heavy && (s.hit>.02||s.level>.15)){
        const a=max(s.hit,clamp(s.level*.61));
        c.globalAlpha=a;
        const r=12+round((1-a)*9);
        arc(c,0,0,r,PI*1.15,PI*1.85,pearl);
        for(const side of [-1,1]){
          const theta=side>0?0:PI;
          arc(c,0,0,r+2,theta-.57,theta+.57,gold);
          gem(c,(r+4)*side,0,1,pearl);
          glow(c,(r+3)*side,0,9,10,ember,.35);
        }
        c.globalAlpha=1;
      }
      if(well){
        const deep=!!g.lift?.timedTop;
        const bulb=g.flower,covered=bulb && !bulb.carry &&
          abs(bulb.x-p.x)<1 && abs(bulb.y+.5-p.y)<.68;
        if(!covered) {
          rect(c,-1,-2,3,5,'#2c3a33');
          for(const side of [-1,1])line(c,0,-3,side*3,0,filled?pearl:'#dba65c');
          gem(c,0,2,1,filled?gold:'#d3aa7d');
        }
        if(deep||covered) {
          c.globalAlpha=.32+.55*strength;
          for(const side of [-1,1]) {
            const theta=side>0?0:PI;
            arc(c,0,0,14,theta-.52,theta+.52,bright);
            gem(c,17*side,0,1,bright);
            if(deep){
              line(c,side*17,4,side*17,10,bright);
              line(c,side*17,10,side*21,14,bright);
            }
          }
          c.globalAlpha=1;
        }
      }else {
        gem(c,0,0,3,ink);gem(c,0,0,2,bright);gem(c,0,0,1,formed?pearl:'#264047');
      }
      if(filled) {
        c.globalAlpha=.68;
        for(let j=0;j<5;j++){
          const phase=(j*.627+t*.57)%1;
          rect(c,10*sin(j*4.7+phase),6-phase*21,1,1,bright);
        }
        c.globalAlpha=1;
      }
    }
    c.restore();
  }

  function ring(c,a,signal,portion,r=9) {
    const s=signal,extent=s.waiting?.88:s.lit?1:clamp(portion)*.82;
    const space=s.lit?0:.08;
    for(const k of [r,r-3]){
      arc(c,0,0,k+1,a,a+PI,'#0f2530');
      arc(c,0,1,k,a,a+PI,'#495657');
      arc(c,0,0,k,a,a+PI,'#738171');
      if(extent>.06) {
        c.globalAlpha=s.lit?.96:.56;
        const angle=a+PI*.5,half=PI*.5*extent;
        arc(c,0,0,k,angle-half+space,angle+half-space,s.color);
        c.globalAlpha=1;
      }
    }
    const up=a===PI,y=up?-15:15;
    gem(c,0,y,3,'#0e202a');gem(c,0,y,2,s.lit?s.color:'#687263');
    if(s.lit){
      stars(c,0,y,1,pearl);
      glow(c,0,up?-7:7,14,15,s.color,.31);
      glow(c,0,y,7,7,s.color,.34);
    }
    // Age the short vertical inlays independently; their glow does not
    // prolong either logical contact.
    if(s.lit||s.fill>0){
      for(let i=0;i<6;i++) {
        const x=i*3-8;
        const on=(i+.5)/6<=s.fill;
        rect(c,x,up?-21:21,2,1,on?s.color:'#121f29');
      }
    }
  }

  function portal(c,g,s,scene) {
    const {gate:door,world}=g,d=world.door,x=round(d.x*16),y=-d.y*16;
    const slide=round(door.fraction*72),rising=door.phase==='rising';
    const upper=world.probes.Q ? s.Q : world.probes.A?s.A:s.H;
    const lower=world.probes.B ? s.B : s.H;
    const shared=upper===lower,ready=door.phase!=='closed';
    c.save();c.translate(x+12,y);
    if(slide<72){
      c.save();crop(c,-12,-72,24,72);c.translate(0,-slide);
      c.drawImage(scene.slider,-12,-72);
      c.save();c.translate(0,-36);
      if(shared) {
        const k=s.H.lit?1:s.H.fill;
        for(let i=0;i<3;i++){
          const r=4+i*3,glint=clamp(3*k-i);
          arc(c,0,0,r+1,0,2*PI,'#122630');
          arc(c,0,0,r,0,2*PI,'#717963');
          if(glint>0)arc(c,0,0,r,PI*.5-PI*glint,PI*.5+PI*glint,s.H.color);
        }
        glow(c,0,0,15,19,ember,k*.47);
      }else{
        ring(c,PI,upper,upper.fill);
        ring(c,0,lower,lower.fill);
      }
      gem(c,0,0,4,'#10252c');gem(c,0,0,3,ready?pearl:'#495a50');
      gem(c,0,0,2,ready?mint:'#17313b');
      if(ready) {
        stars(c,0,0,2,pearl);
        glow(c,0,0,16,29,'#ffe897',.49);
      }
      if(upper.broken>0){
        c.globalAlpha=upper.broken;
        glow(c,0,-9,18,14,'#ff7248',.68);
        line(c,-7,-14,-2,-6,'#ff9866');
        line(c,-2,-6,1,-8,'#ec8750');
        line(c,1,-8,6,-3,'#fb9566');
      }
      if(lower.waiting) {
        // A separate glint travels from the immediate lower response to
        // the upper ring. The centre remains dark until both are valid.
        const v=round(15-30*lower.fill);
        gem(c,9,v,1,pearl);glow(c,9,v,6,7,ember,.58);
      }
      c.restore();
      if(rising)rect(c,-11,-1,22,1,pearl);
      c.restore();
    }
    if(slide>0) {
      glow(c,0,3-slide,41,13,'#fcdb88',rising?.49:.05);
      rect(c,-12,-72,24,3,ink);
      rect(c,-12,-70,24,1,'#607062');
      glow(c,0,-26,24,33,'#83ccac',.14);
      glow(c,0,-2,32,7,'#fae9ae',.29);
      rect(c,-12,-1,24,1,'#f8daa1');
    }
    for(const side of [-1,1]){
      const x=side*16;
      for(const sig of (shared?[upper]:[upper,lower])){
        const yy=shared?-29:sig===upper?-49:-24;
        gem(c,x,yy,3,'#0b2029');
        gem(c,x,yy,2,sig.lit?sig.color:'#74816a');
        if(sig.lit) glow(c,x,yy,8,8,sig.color,.41);
      }
      if(ready){
        rect(c,x,-66,1,49,'#88b08a');
        glow(c,x,-42,7,38,mint,.15);
      }
    }
    if(ready) {
      gem(c,0,-89,4,'#17292a');gem(c,0,-89,2,'#d6efac');
      glow(c,0,-89,13,12,'#c9e4ac',.53);
    }
    c.restore();
  }
  function rain(c,g,scene) {
    c.save();
    const {cfg}=scene,{time:t,room}=g,[x0,y0,x1,y1]=cfg.light;
    for(const d of scene.drops){
      const x=round(d.x)-4,y=(d.y+t*d.s)%316-299;
      const lit=abs(x-lerp(x0,x1,(y-y0)/(y1-y0)))<46;
      c.globalAlpha=d.alpha*(room==='end'?.28:lit?1.53:1);
      rect(c,x,y,1,d.n,lit?'#ffc079':'#b3c9ac');
    }
    for(let i=0;i<scene.lit.length;i++){
      const [x,y]=scene.lit[i],s=.5+.5*sin(t*.86+i*11);
      if(cfg.bays.some(u=>abs(x-u)<15))continue;
      c.globalAlpha=.44+.39*s;
      rect(c,x-2+s*5,y,3+6*s,1,'#e59f54');
      glow(c,x+3,y,21,6,'#ff9d41',.26);
      for(let j=0;j<3;j++){
        c.globalAlpha=.26*max(0,cos(1.6*t+j*2+i));
        rect(c,x+3*cos(2*t+i+j),y+11+j*5,4+2*s,1,'#ffb457');
      }
    }
    c.globalAlpha=.85;
    spot(c,x0+3,y0,41,35,'#ffb861',.12+.04*cos(t*.83));
    for(let i=0;i<24;i++){
      const a=(t*.095+i*.329)%1,x=lerp(x0,x1,a)+19*sin(i*5.6+a*3.5)+7*cos(1.12*t+i);
      c.globalAlpha=sin(a*PI)*(.59+.23*sin(t*1.5+i));
      rect(c,x,lerp(y0,y1,a),1,1,'#ffe694');
    }
    if(room==='1-4'){
      for(let j=0;j<16;j++){
        const a=(j*.472+t*(.4+(j%5)*.15))%1;
        c.globalAlpha=.22*sin(PI*a);
        rect(c,406+(j*7%37),-230+143*a,1,4+(j%5)*2,'#c3f1c9');
      }
    }
    c.restore();
  }
  function details(c,g,scene) {
    const t=g.time;
    c.save();
    for(const q of scene.wet){
      const e=clamp(g.field.energy(q.x/16,-q.y/16+.38)*.83);
      const glint=max(0,sin(q.phase+2.76*t))**24;
      const alpha=clamp(.75*glint+e);
      if(alpha<.065)continue;
      c.globalAlpha=alpha;
      rect(c,q.x,q.y,q.span,1,'#ffeda8');
      if(glint>.44)rect(c,q.x+1,q.y-1,1,1,'#f8db8d');
      if(e>.14)glow(c,q.x,q.y,10,4,'#ffd060',.31);
    }
    c.globalAlpha=1;
    if(g.room==='1-3'){
      for(let j=0;j<13;j++){
        const a=(j*.743+t*(.96+(j%4)*.19))%1;
        c.globalAlpha=sin(a*PI)*(g.opened?.82:.44);
        rect(c,464+(j*5)%13,-37+73*a,1,2+j%8,'#7db5b2');
      }
      if(g.opened)glow(c,470,-28,25,33,'#e1a961',.32);
    }
    if(g.room==='end') {
      const a=smooth(0,3.5,g.endingAge);
      c.globalAlpha=(.12+a*.3)*(.89+.11*sin(t*.89));
      for(const y of [-83,-54]){
        rect(c,51,y,56,1,mint);glow(c,77,y,37,8,'#b4dc8a',.34);
      }
    }
    if(g.room==='1-1'||g.room==='1-2'){
      const left=g.room==='1-2', x=left?94:354, y=left?-128:-168;
      for(let j=0;j<6;j++){
        const a=(j*.784+t*(.38+j*.047))%1;
        c.globalAlpha=.47*sin(a*PI);
        rect(c,x+(left?-1:1)*(j%4),y+5-y*a,1,2+j%7,'#acbfaa');
      }
    }
    c.restore();
  }
})();
