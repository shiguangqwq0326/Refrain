/* Ordinary key edges for both the browser replay and simulation tests.
   Only optional startRoom is a direct load. All paths through the title
   leave it unset. No control flow here sets game or field properties. */
'use strict';
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/field.js');
require('../src/game.js');
const {route,input}=require('./routes.cjs');
const {Game}=globalThis.Refrain;

function driver({room,phase=0,onTick,verbose=false}={}) {
  const events=[],steps=[];
  const g=new Game({onEvent(type,data,state) {
    if(!['step','beat'].includes(type)) {
      const evt={tick:g.tick,at:g.roomTick,room:g.room,type,x:state.x,y:state.y,...data};
      events.push(evt);
      if(verbose) console.log(g.room,g.roomTick,type,state.x.toFixed(2),state.y.toFixed(2),data);
    }
  }});
  if(room) g.enter(room);
  function brief() {
    const {room,roomTick:t,player:p,flower:f,lift:l,root:r,gate,circuit:c}=g;
    return [room,t,'p',p.x.toFixed(3),p.y.toFixed(2),p.grounded?'#':'~',
      f?(f.carry?'held':f.life||'soil')+' '+f.x.toFixed(3)+','+f.y.toFixed(2):'',
      l?[l.state,l.y.toFixed(2),t-l.last].join(' '):'',
      r?'dir '+r.dir+' '+(t-r.last):'',gate.phase,c?[c.a,c.b,c.low,c.due].join(','):''].join(' ');
  }
  function doSteps(label,duration,dir=0,jump=false,interact=false,listen=false) {
    const segment={label,start:g.tick,right:dir===1,left:dir===-1,jump,interact,listen};
    const limit=typeof duration==='number'?duration:4000;
    let i=0;
    while(i<limit) {
      if(typeof duration==='function' && duration(g)) break;
      const keys=input(segment,i);
      g.step(keys); i++;
      if(onTick)onTick(g,keys,label);
    }
    if(typeof duration==='function' && !duration(g))throw Error('Timeout '+label+' '+brief());
    if(i) {
      steps.push({...segment,steps:i,end:g.tick});
      if(verbose) console.log(label,i,brief());
    }
    return i;
  }
  const walk=(label,x,jump=false,listen=false)=>{
    const dx=x-g.player.x;
    return doSteps(label,Math.round(Math.abs(dx)*16),Math.sign(dx),jump,false,listen);
  };
  const idle=(label,n,listen=false)=>doSteps(label,n,0,false,false,listen);
  const wait=(label,test,listen=false)=>idle(label,test,listen);
  const interact=(label,n=4)=>doSteps(label,n,0,false,true);
  const land=(label)=>wait(label,s=>s.player.grounded);
  const cross=(id,dir=1)=>doSteps('前往 '+id,s=>s.room===id,dir);
  function replay(parts) {
    for(const s of parts) doSteps(s.label,s.steps,+s.right - +s.left,s.jump,s.interact,s.listen);
  }
  function prologue(kind='carry') {
    const parts=route(kind);
    replay(parts);
    assert(g.finale && g.opened);
    cross('1-1');
  }
  function first() {
    if(!g.flower.carry) {
      walk('接近井前的花',8); interact('抱起井前的花');
    }
    walk('井左的石座',14.5); interact('让铃兰留在平地');
    walk('登上第一架升降台',19);
    wait('随台升至崖顶',s=>s.lift.state==='top',true);
    walk('跨过断口',25,true); land('上崖');
    cross('1-2');
  }
  function second() {
    walk('入口高台',4.5);
    if(!g.flower.carry)interact('带上高台的花');
    walk('让底站接住',13); interact('留花在底站右边');
    walk('回到台边',11.9375);
    wait('借高',s=>s.lift.state==='top');
    doSteps('从台顶全速跃向纹石',138,1,true,false,true);
    wait('听门回应',s=>s.opened,true);
    cross('1-3');
  }
  function third() {
    idle('听左上石纹',216,true);
    walk('跃上矮石',7,true); land('立稳');
    walk('更高一阶',11,true); land('来到薄台');
    walk('在铃兰右边落地',16.25,true); land('唤醒根植花');
    wait('听右下石纹合拢',s=>s.opened,true);
    walk('走近门槛',18);
    walk('跨上门槛',23,true); land('门后');
    cross('1-4');land('落到井底');
  }
  function boardD({x=16.5,delay=0,align}={}) {
    if(!g.flower.carry) {
      walk('取花',g.flower.x); interact('携花');
    }
    walk('中央吊台',align==null?x:17.5);
    wait('到达顶站',s=>s.lift.state==='top',true);
    idle('顶站驻足',delay);
    if(align!=null) {
      const approach=Math.round(Math.abs(17.5-x)*16);
      idle('顶站听雨',(align-g.tick%720-approach+1440)%720,true);
      walk('靠近台面左侧',x);
    }
  }
  function plantD({x=16.5,flower=11.25,pause=22,leave=false}={}) {
    walk('左跃上层',flower+.81,true); land('上层站稳');
    interact('将花留给根植铃兰');
    idle('花间回声',pause,true);
    if(!leave) {
      walk('空手跳回吊台',x,true); land('返回吊台');
    }
  }
  function dropD({type='pass',height=3.6,target=13}={}) {
    if(type==='top'||type==='slam') {
      wait('等上方收拢',s=>s.circuit.q||s.lift.rest<38,true);
    } else if(type==='floor') {
      wait('坐到底站',s=>s.lift.state==='base');
    } else {
      wait('下降到磨痕',s=>s.lift.state==='down'&&s.lift.y<=height+1e-7,true);
    }
    if(type==='slam') {
      // Stay just right of the one-way ledge until the sole is below it.
      walk('顶端跃出',13.625,true);
      idle('错开上层石台',49);
      walk('重落',target);
    } else {
      walk(({top:'从顶端走下',weak:'半高走下',pass:'向左轻推后松手',floor:'平地起跳'})[type],
        target,type==='pass'||type==='floor',true);
    }
    land('落在下方纹石');
    idle('等待声波抵达上方',218,true);
  }
  function fourth(opt={}) {
    boardD(opt);plantD(opt);dropD(opt);
  }
  function retry(n=1) {
    for(let i=0;i<n;i++) {
      fourth({type:'top',align:0});
      wait('等枯萎与再生',s=>s.flower.y===0&&!s.flower.life);
      assert(!g.opened);
    }
    fourth();
  }
  function leave() {
    wait('门升起',s=>s.opened);
    cross('end',-1);
    walk('向左走入下层石廊',11.75);
    idle('第一章 · 完',420);
    assert(g.finished);
  }
  if(phase)idle('相位偏移',phase);
  return {g,events,steps,brief,doSteps,walk,land,idle,interact,wait,cross,replay,prologue,
    first,second,third,boardD,plantD,dropD,fourth,retry,leave};
}
module.exports={driver};
if(require.main===module) {
  const d=driver({room:process.argv[2],phase:Number(process.argv[3]||0),verbose:true});
  if(!process.argv[2])d.prologue();
  if(d.g.room==='1-1')d.first();
  if(d.g.room==='1-2')d.second();
  if(d.g.room==='1-3')d.third();
  if(d.g.room==='1-4')d.retry(1);
  d.leave();
}
