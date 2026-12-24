// Refrain · hand-drawn sprites. Coordinates are art pixels from the sole / root.
(() => {
  'use strict';
  const R = globalThis.Refrain ||= {};
  const { round, sin, abs, min, max } = Math;
  const sat = n => max(0, min(1, n));

  // Reflected blue light in the gallery, golden edge light in the valley.
  // Each character in the cels below is a palette index. Dots are transparent.
  const colors = {
    K: '10192b 17192c', V: '1b263e 20243c', H: '2d3954 343750',
    S: '43516c 4c4a63', G: '6c7992 8d7571', R: 'b7b0a0 ffd986',
    Q: '603b3b 743e33', w: 'b86c51 d57e48', p: 'f6b683 ffb87a',
    u: 'ffdbad ffe9b4', a: 'ec966d ff9c57', i: '211c2b', o: '4a2b35',
    k: '533037 6e372c', d: '8e4432 a64623', r: 'b65c31 d56021',
    m: 'd67b35 ed8022', c: 'e99a40 f8a330', l: 'f5b550 ffc24e',
    y: 'ffce72 ffe176', z: 'ffe7a1 fff3b3', t: '856153 9e6544',
    n: 'bc966c d1995d', f: 'efd09b ffd797', F: 'fff0c6 fff2bc',
    A: '1f3346 2c3640', B: '335062 474e52', C: '497383 647373',
    D: '7da1a3 a39b80', U: '151e33 151d30', T: '293552 34374c',
    // Lily leaves, loam, stem and a three-tone ivory bell.
    '0': '594034 754c2e', '1': '9b6743 b97732', '2': 'd39a57 f1b14c',
    '3': '577342 718739', '4': 'a4bb5e b7bc3f', '5': 'd5da75 f1da53',
    '6': 'edf6ab fff795', '8': 'f7e4af ffe99f',
    '9': 'fff5d4 fffaca', '*': 'fffff7 fffff0'
  };
  const palettes = Array.from({length: 17}, (_, j) => {
    const table = [];
    for (const [key, hex] of Object.entries(colors)) {
      const [a, b = a] = hex.split(' ').map(s => parseInt(s, 16));
      const channels = [16, 8, 0].map(shift =>
        round(((a >> shift & 255) * (16 - j) + (b >> shift & 255) * j) / 16));
      table[key.charCodeAt(0)] = '#' + channels.map(v => v.toString(16).padStart(2, '0')).join('');
    }
    return table;
  });
  const mint=palettes[0].slice();
  for(const [k,v] of Object.entries({'3':'#237568','4':'#51ad8d','5':'#83ddae',
    '6':'#b5f9d1','8':'#8be4c1','9':'#d8ffdd','*':'#ffffe7'})) mint[k.charCodeAt(0)]=v;

  // Compose one indexed frame, then issue one canvas fill per visible colour run.
  // The same path works on a normal canvas and an offscreen canvas.
  class Cel {
    constructor(width, height) {
      this.w = width;
      this.h = height;
      this.pixels = new Uint8Array(width * height);
    }
    dot(x, y, color) {
      const col = x + this.w / 2;
      if (col >= 0 && col < this.w && y < 0 && y >= -this.h)
        this.pixels[(y + this.h) * this.w + col] = color.charCodeAt(0);
    }
    stamp(x, y, rows) {
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        for (let j = 0; j < row.length; j++)
          if (row[j] !== '.') this.dot(x + j, y + i, row[j]);
      }
    }
    line(x, y, x2, y2, color, r = 0) {
      const dx = x2 - x, dy = y2 - y, steps = max(abs(dx), abs(dy), 1);
      for (let i = 0; i <= steps; i++) {
        const u = x + round(dx * i / steps), v = y + round(dy * i / steps);
        for (let a = -r; a <= r; a++)
          for (let b = abs(a) - r; b <= r - abs(a); b++) this.dot(u + a, v + b, color);
      }
    }
    paint(ctx, x, y, dir, warm, rooted=false) {
      const prev = ctx.fillStyle, ink = rooted?mint:palettes[round(sat(warm || 0) * 16)];
      const w = this.w, h = this.h, pixels = this.pixels;
      x = round(x);
      y = round(y);
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w;) {
          const k = pixels[j * w + i];
          if (!k) { i++; continue; }
          let end = i + 1;
          while (end < w && k === pixels[j * w + end]) end++;
          ctx.fillStyle = ink[k];
          ctx.fillRect(x + (dir < 0 ? w / 2 - end + 1 : i - w / 2), y + j - h, end - i, 1);
          i = end;
        }
      }
      pixels.fill(0);
      ctx.fillStyle = prev;
    }
  }
  const person = new Cel(32, 44), plant = new Cel(16, 16);

  // The act of singing raises both the calyx and the tips of the leaves.
  function flowerShape(f) {
    const dir = f.dir < 0 ? -1 : 1, open = (f.bloom || 0) > 0.48;
    const wind = sin((f.time || 0) * 3.1) * 0.52 + (f.sway || 0) * dir;
    const shift = max(-1, min(1, round(wind * 0.88)));
    return {
      dir, open, leaf: open || wind > 0.38, shift,
      x: f.fold==null ? 4 + min(shift, 0) : max(1,round((4+min(shift,0))*f.fold)),
      y: f.droop ? -5 : -8 - (f.bloom > 0.17 ? 1 : 0)
    };
  }
  function crown(f) {
    const s = flowerShape(f);
    return {x: s.x * s.dir, y: s.y};
  }
  function drawFlower(c, x, y, f) {
    const s = flowerShape(f), h = s.y - (f.droop ? 3 : 2);
    const b = y - (f.loose ? 2 : 1), stalk = x + s.shift;
    c.line(x, b, stalk, y + h + 2, '4');
    c.dot(stalk + 1, y + h + 1, '5');
    c.line(stalk + 2, y + h, x + s.x - 1, y + h, '5');
    c.line(x + s.x, y + h + 1, x + s.x, y + s.y - 1, '6');
    if(f.answer>.12) {
      c.stamp(x - 4, b - 5, ['6.......6','.5.....5.','.45...54.','..34.54..','...343...']);
    } else c.stamp(x - 4, b - 3, s.leaf ? ['65.......', '.45...56.', '..34.54..', '...343...']
                                 : ['.........', '65.......', '.45..456.', '...343...']);
    if (f.loose) c.stamp(x - 2, y - 2, ['12421', '.010.']);
    if (f.droop) {
      c.stamp(x + s.x - 2, y + s.y - 1, ['..9..', '.9*8.', '.9*8.', '98.89']);
    } else if (s.open) {
      c.stamp(x + s.x - 1, y + s.y - 1, ['...*.', '89**9', '9***.', '.8.99']);
    } else if (f.loose) {
      c.stamp(x + s.x - 1, y + s.y - 1, ['89..', '9*9.', '9*89', '8.9.']);
    } else {
      c.stamp(x + s.x - 1, y + s.y - 1, ['...9.', '89*9.', '89***', '..89.']);
    }
  }
  function lily(ctx, x, y, f) {
    drawFlower(plant, 0, 0, f);
    plant.paint(ctx, x, y, f.dir, f.warm, f.rooted);
  }

  // Cels face right. A reflected frame retains its sole and flower anchors.
  const head = [
    '.....RRRRR.....',
    '...RGSSSSHR....',
    '..GSHHHHSSHR...',
    '..SHHHHHHHHSK..',
    '.GHHSSGHHSGSK..',
    '.SHHHVVHHVHVK..',
    '.HVHGSQHVpQwk..',
    'KSHHVwpHVuiuQ..',
    'KHVSQVwHuaouQ..',
    'KHVHVVKHuuppQ..',
    '.KVVVKSHpppQ...',
    '..KKKK.VKQQ....',
    '.......V.......'
  ];
  const collar = [
    '.kdrmmmk.',
    'krmclllck',
    'kmrmmclyz',
    '...kdrmkd'
  ];
  // The trailing edge floats independently from the collar.
  const mantles = [
    {x:-10, rows:[
      '......kmrmmdk',
      '.....kmcmccck',
      '.....rccclllk',
      '....kmcclllyk',
      '....rcccllllk',
      '...kmcmcllclk',
      '...rccmcllclk',
      '..kmccmcllclk',
      '..rcclccllcyk',
      '.kmcclcclllck',
      '.rclclclcyck.',
      'kclcclclckk..',
      'rllclcckk....',
      'kccmkkk......',
      '.krk.........'
    ]},
    {x:-14, rows:[
      '.........krmmmdk',
      '.......rmccmccck',
      '.....mclllccllck',
      '....mllcccclllck',
      '...cllcmccllcyk.',
      '..mlccmcclllck..',
      '.rcccmcllllck...',
      'kclcmcllccck....',
      'rcmccllcclk.....',
      'kclclcccyk......',
      '.rclccclk.......',
      '.kclclck........',
      '..rccmk.........',
      '...kdk..........'
    ]},
    {x:-15, rows:[
      '.....yclc..krrmk',
      '...ylcllclmcccmk',
      '..ylcclccllllck.',
      '.ccmrmclllycck..',
      'lmmclllylccmk...',
      'mclllylccmrk....',
      'clllcccmrdk.....',
      'clcclccrdk......',
      'kccclcmrk.......',
      '.rmclmrk........',
      '..rmcmk.........',
      '...kdk..........'
    ]},
    {x:-17, rows:[
      '...yyllyccm..rmck.',
      '..clllcllllclllck.',
      '.clmrrmcllllycck..',
      'clrmclllllccmrk...',
      'mmcllclccmrdk.....',
      'clllcccmrdk.......',
      'kclccmrdk.........',
      '.rclmrdk..........',
      '..krdk............'
    ]},
    {x:-14, rows:[
      '....ylcc..........',
      '..yyllclcl........',
      '.ylccmcllllc......',
      '.clmrrmclllylc....',
      'klrmcllllccmrmck..',
      'mmcllclccmrllylk..',
      'clllclccllllcck...',
      'kclccmclccmrkk....',
      '.rclmclccmdk......',
      '..krlccmk.........',
      '...kkdk...........'
    ]}
  ];
  const hem = [
    '...AAABBAK.',
    '..KBABCCBK.',
    '.KBABCCBCBK',
    'KBCABCCBCBK',
    'KBCABBCCBDK',
    '.KKKKKKKKK.'
  ];

  // [knee x, knee y, ankle x, ankle y, boot tilt] at 6 phases per footfall.
  const planted = [
    [4,-7, 6,-3,0], [4,-7, 2,-3,0], [2,-7,-2,-3,0],
    [0,-7,-6,-4,1], [-2,-8,-7,-5,1], [-3,-8,-7,-5,1]
  ];
  const lifted = [
    [-3,-8,-7,-5,1], [-2,-7,-7,-7,2], [-1,-7,-6,-8,2],
    [3,-8,-3,-8,2], [5,-9, 2,-6,1], [5,-8, 5,-4,0]
  ];
  const boots = [
    ['KTTK..','KTHSK.', 'KKKKKK'],
    ['KTK..','KTHK.', '.KTHK','..KKK'],
    ['KHK.', 'KTHK', 'KTHK', '.KTK', '.KK.']
  ];
  const resting = [
    'QwwQ.QttQ..',
    'QppQ.QnnQ..',
    'QppQ.QtnQ..',
    'KHHK.KTHK..',
    'KTTK.KTTK..',
    'KTTK.KTTK..',
    'KTHSKKTHHK.',
    'KKKKKKKKKKK'
  ];
  // Air poses use vertical velocity, so a drop and a jump share their descent.
  // The last tuple gives elbow and fingertips relative to the shoulder.
  const flight = [
    [[4,-10,3,-5,1], [-3,-8,-7,-4,1], [3,6,7,5]],
    [[5,-11,3,-7,2], [-2,-8,-6,-6,1], [3,5,6,3]],
    [[4,-10,2,-6,1], [-2,-8,-5,-6,1], [2,6,5,5]],
    [[3, -9,2,-5,1], [-2,-8,-4,-6,1], [2,6,6,6]],
    [[3, -8,3,-3,0], [-2,-8,-4,-5,1], [3,6,7,5]],
    [[4, -8,4,-3,0], [-2,-7,-3,-4,1], [3,5,8,3]],
    [[4, -8,3,-3,0], [ 0,-7,-3,-3,0], [4,5,8,2]]
  ];

  function pose(p) {
    const t = p.time || 0, ground = p.grounded !== false, running = abs(p.vx || 0) > 0.15;
    const stride = p.stride || 0, step = p.stepSize || 1.5;
    // Each contact is a downbeat. stepsUntil also accounts for the first stride
    // being shorter after a landing, without driving the physical sound source.
    const cycle = p.stepsUntil == null ? stride / step :
      Math.floor((stride + p.stepsUntil + 1e-6) / step) + 2 - p.stepsUntil / step;
    const frame = Math.floor(cycle * 6 + 1e-6) % 12, phase = frame % 6;
    const wind = sin(t * 3.9) + 0.42 * sin(t * 6.5);
    const h = p.impact || 0, age = p.land ?? 9;
    const heavy = sat((h - 3.4) / 4.7);
    const stay = 0.035 + heavy * 0.10, rise = 0.11 + heavy * (running ? 0.065 : 0.16);
    const ease = sat((age - stay) / rise);
    const hit = ground ? (1 - ease * ease * (3 - 2 * ease)) * min(1, h / 1.6) : 0;
    const lift = p.carry && ground ? 1 - sat((p.pickup ?? 1) / 0.23) : 0;
    const bend = round(max((2 + heavy * 11) * hit, lift * 6));
    const deep = bend >= 8;
    const walk = ground && running && !deep;
    const bob = walk ? [0,1,0,-1,-1,0][phase] : 0;
    const sx = (running && !deep ? 1 : 0) + round(bend * 0.32);
    const sy = -23 + bob + bend;
    const hx = -round(bend * 0.22), hy = -11 + bob + min(4, round(bend * 0.41));
    const air = ground ? -1 : max(0, min(6, Math.floor((15 - (p.vy || 0)) / 5.6)));
    const flow = deep ? 3 : air >= 5 ? 4 : air >= 3 || bend >= 5 ? 2 : running || !ground ? 1 : 0;
    let far = [2,-7,2,-3,0], near = [-2,-7,-2,-3,0];
    if (!ground) {
      [far, near] = flight[air];
    } else if (deep) {
      far = [-2,-4,-7,-4,1]; near = [3,-7,1,-3,0];
    } else if (walk) {
      far = frame < 6 ? planted[phase] : lifted[phase];
      near = frame < 6 ? lifted[phase] : planted[phase];
    } else if (bend) {
      far = [3,-7,2,-3,0]; near = [0,-6,-3,-3,0];
    }
    const root = {
      x: min(8, sx + 6, max(1,(p.room ?? 32) - 7)),
      y: min(-2, sy + 12 + round(lift * 4))
    };
    const idle = ground && !running && !bend;
    return {t, sx, sy, hx, hy, far, near, flow, deep, idle, air, walk, wind, hit, root, frame};
  }

  function heldFlower(p) {
    const sway = (p.flower?.sway || 0) * (p.dir < 0 ? -1 : 1);
    return {...p.flower, dir: 1, loose: true, sway};
  }
  function hand(p) {
    const { root } = pose(p);
    const s = flowerShape(heldFlower(p));
    return {x: (p.dir < 0 ? -1 : 1) * (root.x + s.x), y: root.y + s.y};
  }

  function leg(c, x, y, coords, rear) {
    const [kx,ky,ax,ay,tilt] = coords;
    c.line(x, y, kx, ky, 'K', 2);
    c.line(kx, ky, ax, ay, 'K', 2);
    c.line(x, y, kx, ky, rear ? 't' : 'w', 1);
    c.line(kx, ky, ax, ay, rear ? 't' : 'w', 1);
    c.line(kx, ky, ax, ay, rear ? 'n' : 'p');
    c.line(ax - 1, ay - 1, ax + 1, ay - 1, 'U', 1);
    c.line(ax - 1, ay - 1, ax + 1, ay - 1, 'T');
    c.stamp(ax - 2, ay, boots[tilt]);
  }
  function arm(c, sx, sy, ex, ey, x, y, rear) {
    c.line(sx, sy, ex, ey, 'Q', 2);
    c.line(ex, ey, x, y, 'Q', 2);
    c.line(sx, sy, ex, ey, rear ? 't' : 'n', 1);
    c.line(ex, ey, x, y, rear ? 'n' : 'f', 1);
    c.line(sx + 1, sy, ex + 1, ey, rear ? 'n' : 'f');
    c.line(ex, ey - 1, x, y - 1, rear ? 'f' : 'F');
    c.stamp(x - 1, y - 1, ['QwwQ', 'QppQ', '.QQ.']);
  }
  function cloak(c, s) {
    const m = mantles[s.flow], start = s.sx + m.x;
    const sway = s.flow === 0 ? (s.wind < -0.3 ? -1 : 0) : 0;
    const flap = s.walk ? round(1.65 * sin(s.frame * Math.PI / 3 - 0.6)) :
          s.air >= 0 ? round(sin(s.t * 13)) : 0;
    const tail = s.flow === 4 ? -4 : s.deep ? -1 : 0;
    const breath = s.idle && sin(s.t * 2.1) > 0.4 ? -1 : 0;
    for (let i = 0; i < m.rows.length; i++) {
      const row = m.rows[i];
      const progress = i / (m.rows.length - 1);
      const dx = round(sway * progress ** 2);
      for (let j = 0; j < row.length; j++) {
        if (row[j] === '.') continue;
        const dy = j < 9 ? round(flap * (9 - j) / 9) : 0;
        c.dot(start + j + dx, s.sy + i + dy + tail, row[j]);
      }
    }
    c.stamp(s.sx - 4, s.sy - 2 + breath, collar);
  }

  function traveler(ctx, x, y, p) {
    const s = pose(p), c = person;
    const { sx, sy, hx, hy, root, deep, flow, t, walk, frame } = s;
    const swing = walk ? round(4 * Math.cos(frame * Math.PI / 6)) : 0;

    // Lining, legs, far arm, shirt and pleats.
    c.line(sx + 2, sy + 1, deep ? -6 : flow ? -4 : 5, hy - 1, 'k', 2);
    c.line(sx + 2, sy + 1, deep ? -6 : flow ? -4 : 5, hy - 1, 'r', 1);
    if (s.idle) c.stamp(-4, -8, resting);
    else {
      leg(c, hx + 1, hy, s.far, true);
      leg(c, hx - 1, hy, s.near, false);
    }
    if (p.carry) arm(c, sx + 2, sy + 2, root.x - 2, root.y, root.x + 1, root.y - 1, true);
    else if (!deep && !s.idle && s.air < 0)
      arm(c, sx + 2, sy + 2, sx + 3 - swing, sy + 7, sx + 4 - swing, min(-3, sy + 9), true);
    for (let j = sy; j <= hy - 2; j++) {
      const mid = sx + round((hx - sx) * (j - sy) / max(hy - 2 - sy, 1));
      c.stamp(mid - 3, j, [j < sy + 3 ? 'QtttnnnQ' : 'QtnnfffFQ']);
    }
    c.stamp(hx - 6, hy - 3, hem);
    if (deep) c.stamp(-3, -8, ['...KBBCK', '.KBCCCDK', 'KBCBBnQ.', 'KBBKQpQ.']);

    // Near arm stays under the cape until a leap or a hand reaches for something.
    if (!p.carry && s.air >= 0) {
      const [ex,ey,ax,ay] = flight[s.air][2];
      arm(c, sx, sy + 1, sx + ex, sy + ey, sx + ax, sy + ay, false);
    } else if (!p.carry && !deep) {
      const ex = sx - 1 + swing, ey = min(hy - 3, sy + 7);
      const ax = sx + 2 + swing, ay = ey + (walk ? 1 : 3);
      arm(c, sx, sy + 1, ex, ey, ax, ay, false);
    }
    cloak(c, s);
    if (p.carry) {
      arm(c, sx + 1, sy + 3, sx + 2, root.y, root.x - 1, root.y, false);
      drawFlower(c, root.x, root.y, heldFlower(p));
      c.stamp(root.x - 2, root.y - 1, ['wpupQ', '.QQQ.']);
    } else if (deep) {
      arm(c, sx + 1, sy + 1, sx + 3, -6, sx + 5, -2, false);
      c.stamp(sx + 4, -2, ['QpapQ.', 'QpppaQ']);
    }

    // Short bob, cheek, eyelids and the edge blowing away from the face.
    const bx = sx - 7 + (deep ? 1 : 0), by = sy - 13;
    c.stamp(bx, by, head);
    if (flow || s.wind < -0.44) c.stamp(bx - 1, by + 6, ['.SV', 'SHH', 'VHV', 'KHV', '.K.']);
    if (flow >= 2) c.stamp(bx - 2, by + 5, ['..SH', '.SHV', 'SHVH', 'KHVV', '.KK.']);
    const blink = (t + 1.65) % 4.7;
    if (blink < 0.115 || (s.hit > 0.93 && !deep))
      c.stamp(bx + 9, by + 7, ['upp', 'aQQ']);
    c.paint(ctx, x, y, p.dir, p.warm);
  }
  R.Sprites = Object.freeze({traveler, lily, hand, crown});
})();
