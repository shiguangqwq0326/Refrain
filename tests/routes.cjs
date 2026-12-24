/* Time-stamped playthroughs, in 120 Hz ticks. Ordinary controls only. No state edits. */
'use strict';
function route(kind='put') {
  const result=[];
  let tick=0;
  function add(label, steps, dir=0, jump=false, interact=false, listen=false) {
    if(!Number.isInteger(steps) || steps<1) throw Error('Invalid duration '+steps);
    result.push({label, steps, start:tick, end:tick+steps, right:dir===1, left:dir===-1,
      jump, interact, listen});
    tick+=steps;
  }
  // A short detour to look back at the old wall.
  add('title',338);
  add('walk left',220,-1);
  add('wall',179);
  add('approach',401,1);
  add('step prompt',52);
  add('two risers',104,1,true);
  add('second takeoff',26);
  add('to threshold',392,1,true);
  add('look back',28,-1);
  add('watch the mark',193);
  add('listen',375,0,false,false,true);
  add('low shelf',70,-1,true,false,true);
  add('balance',42,0,false,false,true);
  add('middle shelf',52,-1,true,false,true);
  add('turn',64,0,false,false,true);
  add('flower shelf',70,-1,true,false,true);
  add('reach',10,0,false,false,true);
  add('beside lily',114,0,false,false,true);
  if (kind==='put' || kind==='carry' || kind==='hybrid') {
    add('lift',60,0,false,true,true);
  }
  if(kind==='put' || kind==='carry') {
    // End the descent between notes. The next phrase is emitted once the
    // player has had time to leave the receiver.
    add('hold',120+((230 - (tick+120+190+9))%360+360)%360);
    add('climb down',190,1);
    add('steady',9);
    if(kind==='put'){
      add('plant',15,0,false,true);
      add('leave lily',82,-1);
    }
    add('answer',344);
  } else {
    add('to lip',49,1);
    add('aim',96);
    add('leap',126,1,true,false,true);
    add('impact',108,0,false,false,true);
    add('answer',160);
  }
  const x = kind==='put'?47.5:kind==='carry'?52.625:51.6875;
  add('exit', Math.round((61.25-x)*16),1);
  add('overlook',45);
  add('small fall',76,1);
  add('pause 1',61);
  add('medium fall',162,1);
  add('pause 2',69);
  add('chasm',83,1);
  add('look down',197);
  add('last step',99,1);
  add('valley',1710);
  return result;
}
function input(segment, i) {
  return {right:segment.right,left:segment.left,jump:!i&&segment.jump,interact:!i&&segment.interact,listen:segment.listen};
}
module.exports={route,input};
