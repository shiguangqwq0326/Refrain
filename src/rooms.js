/* Chapter I · local coordinates in U. Only solid stone blocks a traveller.
   The chamber lining changes wave propagation equally for all sources. */
(() => {
  'use strict';
  const R = globalThis.Refrain;
  const mic = (x,y,threshold) => ({x,y,threshold});
  // A suspended grille takes up most of the impact in its springs. At the
  // bottom it rests against the stone foundation and transmits the full hit.
  const lift = (a,b,top,speed,descent,grace) => ({a,b,top,speed,descent,grace,impactTransfer:.13});
  const gate = (x,y,condition) => ({x,y,w:1.5,h:4.5,condition});
  const room = (id,spawn,solids,ledges,bulb,probes,config) => ({
    id, end:30, spawn:{x:spawn[0],y:spawn[1]}, solids,
    platforms:ledges.map(([a,b,y])=>({a,b,y})),
    ground:x=>solids.reduce((h,[a,b,y])=>x>=a&&x<=b ? Math.max(h,y) : h,0),
    risers:solids.filter(s=>s[0]>0).map(([x,,y])=>({x,y})),
    cliffs:solids.filter(s=>s[1]<30).map(([,x,y])=>({x,y})),
    bulb:bulb&&{x:bulb[0],y:bulb[1],dir:-1}, probes, ...config
  });
  // Sound-absorbing stone behind the flower and the two cheeks of the recess.
  // Keep the lip on its left open down to Q. No probe-specific filtering.
  function alcove(x,y) {
    // The low, moss-lined landing on the right absorbs the long echo of
    // the entry fall. Leave the car and the route between H and Q clear.
    const landing=.22*R.smooth(20.375,22,x)*R.smooth(5,2,y);
    const edge=Math.max(landing,.08*R.smooth(5.5,3.5,x)+.28*R.smooth(26,29,x));
    if(y<=8 || x<6.75 || x>14.75) return edge;
    const roof=R.smooth(8.75,10,y)*R.smooth(13.75,11.5,y);
    const cheek=R.smooth(11.75,13,x)*R.smooth(14.75,13.75,x);
    const rib=R.smooth(.8,0,Math.abs(x-8.75));
    return .72*Math.max(roof,cheek,rib);
  }
  R.ROOMS = {
    '1-1':room('1-1',[2.5,0],[[22,30,10.5]],[],[8,0],{L:mic(15.25,.75,1.04)},{
      lining:(x,y)=>.12*R.smooth(19.75,22,x)*R.smooth(12,10.5,y),
      lift:{...lift(16.75,21.25,10.5,1.61,2.4,90),ignition:.77},exit:29,next:'1-2'
    }),
    '1-2':room('1-2',[2,8],[[0,6,8]],[],[4.5,8],{
      L:mic(13.5,.75,1.12),H:mic(20.5,.75,3.1)
    },{
      lift:{...lift(6,12.5,8.5,1.28,2.8,90),reserve:242},door:gate(23.5,0,'H'),
      sprout:[13.5,0],exit:29,next:'1-3'
    }),
    '1-3':room('1-3',[2,0],[[19.5,30,2]],[[5,8,2],[8.5,12,4],[5.25,8.25,6]],null,{
      A:mic(6,7,.82),B:mic(19,.75,5.0)
    },{
      root:{x:14,y:0,power:4.8,sense:.48,repeat:false,rear:.78},
      door:gate(24,2,'A+B'),exit:29,next:'1-4'
    }),
    // The short pressure envelopes below are wave packets in the grid,
    // independent of musical note durations, pitch and output level.
    '1-4':room('1-4',[26,0],[],[[7,13,8]],[23,0],{
      L:mic(16.75,1,.11),H:mic(13,.75,.70),Q:mic(6.5,7,.55)
    },{
      root:{x:8.75,y:8,power:16,length:12,sense:.15,repeat:true,rear:0,recoil:.86},
      lining:alcove,thinLink:.001,envelope:24,bloomGain:.55,
      baffle:(x,y)=>x===8.75 && y>8 && y<=12.5,
      lift:{...lift(15,19,8,2.4,1.5,480),ignition:.30,primeGap:74,reserve:252,timedTop:true},door:gate(1.5,0,'Q+H'),
      sprout:[23,0],exit:.6,next:'end'
    }),
    end:room('end',[27.5,0],[],[],null,{}, {exit:18})
  };
})();
