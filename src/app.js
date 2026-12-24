/* Small browser shell. The full game runs offline, including from a file URL. */
(() => {
  'use strict';
  const R = globalThis.Refrain;
  const byId = id => document.getElementById(id);
  const canvas = byId('view'), stage = byId('stage'), pause = byId('pause');
  const notice = byId('notice'), touch = byId('touch');
  const ending=byId('ending'),action=touch.querySelector('[data-control="interact"]');
  const keys = new Set(), held = new Map(), edges = new Set();
  const query = new URLSearchParams(location.search);
  const test = query.get('test') === '1';
  const score = new R.Score();
  const game = new R.Game({onEvent:(type,data,state)=>score.event(type,data,state)});
  let last = null, bank = 0, renderer, noticeTimer;
  let paused = false, hidden = false, listening = -1, chordButton = false, debug = query.get('debug')==='1';
  let touchscreen = matchMedia('(pointer: coarse)').matches;
  let muted = query.get('mute')==='1';
  const isDown = action => {
    for (const control of held.values()) if(control===action) return true;
    return false;
  };
  function readInput() {
    const input = {
      left:keys.has('KeyA')||keys.has('ArrowLeft')||isDown('left'),
      right:keys.has('KeyD')||keys.has('ArrowRight')||isDown('right'),
      listen:keys.has('ShiftLeft')||keys.has('ShiftRight')||listening>=0||chordButton||isDown('listen'),
      jump:edges.has('jump'), interact:edges.has('interact')
    };
    edges.clear();
    return input;
  }
  function clear() {
    keys.clear(); edges.clear(); held.clear(); listening=-1; chordButton=false;
    game.player.buffer=0; game.listen=0;
    bank=0; last=null;
  }
  function render(options={}) {
    renderer?.draw(game,{debug,touch:touchscreen,...options});
    const end=game.finished && game.endingAge>=1.35 && !game.stay && !paused;
    if(ending.hidden===end) ending.hidden=!end;
    if(touchscreen) {
      touch.classList.toggle('inRoom',game.room!=='P');
      const put=!!game.placement();
      if(put!==action.classList.contains('canPut')) {
        action.classList.toggle('canPut',put);
        action.textContent=put?'↓':'✦';
        action.setAttribute('aria-label',put?'放下':'拾取或放下');
      }
    }
  }
  function advanceClock(elapsed, paint=true) {
    if (paused||hidden) { last=null; bank=0; return; }
    // The fixed clock cannot race through missed notes after a tab switch.
    bank += Math.min(.10,Math.max(0,elapsed))*120;
    if(bank<.999999) return;
    do {
      game.step(readInput());
      bank -= 1;
    } while(bank>=.999999);
    score.update(game.state());
    if(paint) render();
  }
  function animate(ts) {
    requestAnimationFrame(animate);
    const elapsed = last == null ? 0 : (ts-last)*.001;
    last = ts;
    advanceClock(elapsed);
  }
  function resize() {
    const dpr = Math.min(2.5,window.devicePixelRatio || 1);
    const width = Math.max(480, Math.min(2880,Math.round(stage.clientWidth*dpr/16)*16));
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = width*9/16;
    }
    render();
  }
  function toast(message) {
    clearTimeout(noticeTimer);
    notice.textContent=message;
    notice.classList.add('show');
    noticeTimer=setTimeout(()=>notice.classList.remove('show'),1350);
  }
  function setMute(m, message=true) {
    muted=m; score.mute(muted);
    byId('sound').textContent=muted ? '声音已关' : '声音已开';
    if(message && !paused) toast(muted ? '静音' : '声音已开');
  }
  function setPaused(value) {
    clear();
    paused=value;
    pause.hidden=!paused;
    touch.hidden=paused||!touchscreen;
    score.pause(paused||hidden);
    if(paused) byId('resume').focus({preventScroll:true});
    else canvas.focus({preventScroll:true});
    render();
  }
  function background(value) {
    if(hidden===value) return;
    clear(); hidden=value;
    score.pause(paused||hidden);
    if(!hidden) render();
  }
  function reset(all) {
    clear();
    if(all) game.restart();
    else game.recover();
    score.reset();
    notice.classList.remove('show');
    if(paused) setPaused(false);
    score.update(game.state());
    render();
  }
  async function full() {
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else if(document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else toast('浏览器不支持全屏');
    } catch { toast('可用浏览器全屏模式'); }
  }
  const allowed=['KeyA','KeyD','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyE',
    'KeyM','KeyR','KeyF','F3','Escape'];
  window.addEventListener('keydown', e => {
    if(!ending.hidden && (e.code==='Enter'||e.code==='Space') &&
       ending.contains(document.activeElement)) return;
    if(e.ctrlKey || e.metaKey || e.altKey || !allowed.includes(e.code)) return;
    if(paused && e.code==='Space') return;
    e.preventDefault();
    if(e.repeat || keys.has(e.code)) return;
    if(e.code==='Escape') { setPaused(!paused); return; }
    if(e.code==='KeyM') { setMute(!muted); return; }
    if(e.code==='KeyF') { full(); return; }
    if(e.code==='KeyR') { reset(e.shiftKey); return; }
    if(paused || hidden) return;
    if(e.code==='F3') { debug=!debug; render(); return; }
    keys.add(e.code);
    if (e.code==='Space') edges.add('jump');
    if (e.code==='KeyE') edges.add('interact');
    if (['KeyA','KeyD','ArrowLeft','ArrowRight','Space'].includes(e.code)) score.unlock();
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  canvas.addEventListener('contextmenu', e=>e.preventDefault());
  canvas.addEventListener('pointerdown', e=>{
    if(paused||hidden) return;
    if(e.pointerType==='touch' && !touchscreen) {
      touchscreen=true; touch.hidden=false; render();
    }
    if(e.button===2) {
      e.preventDefault(); listening=e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    }
  });
  function release(e) {
    if(e.pointerId===listening) listening=-1;
    if(e.pointerType==='mouse' || e.type==='pointercancel') chordButton=false;
    held.delete(e.pointerId);
  }
  // Pointer events only fire a second pointerdown after all mouse buttons
  // have been released. Handle the chord when the left button was down first.
  canvas.addEventListener('mousedown',e=>{
    if(!paused && !hidden && e.button===2 && listening<0)chordButton=true;
  });
  window.addEventListener('mouseup',e=>{if(e.button===2){chordButton=false;listening=-1;}});
  for (const type of ['pointerup','pointercancel','lostpointercapture']) window.addEventListener(type,release);
  window.addEventListener('pointermove',e=>{
    if(!(e.buttons&2)) {
      if(e.pointerId===listening) listening=-1;
      if(e.pointerType==='mouse')chordButton=false;
    }
  });
  for (const button of touch.querySelectorAll('button')) {
    button.addEventListener('pointerdown',e=>{
      e.preventDefault();
      const command=button.dataset.control;
      if(command==='menu') { setPaused(true); return; }
      button.setPointerCapture(e.pointerId);
      held.set(e.pointerId,command);
      if(command==='jump'||command==='interact') edges.add(command);
      if(['left','right','jump'].includes(command)) score.unlock();
    });
  }
  window.addEventListener('blur',()=>background(true));
  window.addEventListener('focus',()=>background(document.hidden));
  document.addEventListener('visibilitychange',()=>background(document.hidden||!document.hasFocus()));
  window.addEventListener('pagehide',()=>background(true));
  window.addEventListener('pageshow',()=>background(document.hidden));
  window.addEventListener('resize',resize);
  document.addEventListener('fullscreenchange',()=>{
    byId('full').textContent=document.fullscreenElement?'退出全屏':'全屏';
    resize();
  });
  byId('resume').onclick=()=>setPaused(false);
  byId('sound').onclick=()=>setMute(!muted);
  byId('return').onclick=()=>reset(false);
  byId('restart').onclick=()=>reset(true);
  byId('stay').onclick=()=>{
    game.stay=true; render(); canvas.focus({preventScroll:true});
  };
  byId('playAgain').onclick=()=>{reset(true);canvas.focus({preventScroll:true});};
  byId('full').onclick=full;
  setMute(muted,false); touch.hidden=!touchscreen;
  resize();
  function load(path) {
    const img=new Image();
    return new Promise(resolve=>{
      img.onload=()=>resolve(img);
      img.onerror=()=>resolve(null);
      img.src=path;
    });
  }
  const scenery=Promise.all([load('assets/rain-hills.png'),load('assets/sun-vale.png'),
    load('assets/canopy.png'),load('assets/rooted-tree.png')]);
  score.prepare();
  scenery.then(([rain,sun,canopy,tree])=>{
    renderer=new R.Renderer(canvas,{rain,sun,canopy,tree});
    render();
    if(test) {
      // Opt-in deterministic harness. Same keyboard, simulation, sound and draw
      // functions as the game. No bypass of collision or pressure thresholds.
      window.replay={
        game,score,render,reset,advanceClock,
        advance(steps=1, options={}) {
          if(!hidden && !paused) {
            for(let k=0;k<steps;k++) game.step(readInput());
            score.update(game.state());
          }
          render(options);
          return game.state();
        },
        get camera(){return renderer.camera;},
        get hidden(){return hidden;},
        get paused(){return paused;},
        get muted(){return muted;}
      };
    } else requestAnimationFrame(animate);
    stage.dataset.ready='true';
  });
})();
