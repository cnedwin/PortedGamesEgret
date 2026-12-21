// Small, deterministic painted marks packed into the shared character atlas.
// No live canvas, random particles or simulation state is required at runtime.
const TAU = Math.PI * 2;
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const p = clamp(value); return p * p * (3 - 2 * p); };

function stroke(g, points, color, width) {
  g.beginPath();
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke();
}
function polygon(g, points, fill) {
  g.beginPath();
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
function ribbon(g, index) {
  // A broken, tapered brushstroke. Its leading point travels along the outer
  // arc while the broad gold wash lags behind and fractures into dry strands.
  const begin=[.02,.03,.13,.41][index],end=[.52,.77,.95,1][index];
  const along=(t,inset=0)=>[-77+154*t,34-278*t*(1-t)-12*t+inset];
  const wash = g.createLinearGradient(-75,0,76,0);
  wash.addColorStop(0,'#b6601300');
  wash.addColorStop(.33,'#e984207f');
  wash.addColorStop(.72,'#ffd980ed');
  wash.addColorStop(1,'#fff7cba0');
  const outer=[],inner=[];
  const span=end-begin;
  for(let i=0;i<=32;i++){
    const q=i/32,t=begin+span*q;
    outer.push(along(t));
    inner.unshift(along(t,(index===3?7:18)*Math.sin(q*Math.PI)**.82*(.48+q)));
  }
  g.save();
  g.shadowBlur=9;
  g.shadowColor='#ffa13cf5';
  polygon(g,outer.concat(inner),wash);
  stroke(g,outer.slice(5),'#fffce0',index===3?1:2.4);
  g.restore();
  for(let i=0;i<9;i++){
    const offset=i%3===1?-3:5+i;
    const from=begin+span*(.02+i*.067), to=from+span*(.23-.01*i);
    const points=Array.from({length:7},(_,k)=>along(from+(to-from)*k/6,offset-k*.24));
    stroke(g,points,i%2?'#ffebacbd':'#d4752dba',1+i%3*.45);
  }
}

function thunder(g) {
  const spine=[[8,-84],[-4,-56],[2,-46],[-17,-19],[4,-28],[-7,1],[1,13],[-14,43],[1,37],[-4,65],[0,82]];
  const branches=[[[2,-46],[18,-36],[13,-28],[27,-19]], [[-7,1],[-29,13],[-25,21],[-38,38]],
    [[1,37],[14,26],[23,30],[36,11]]];
  g.save();
  g.shadowBlur=12;g.shadowColor='#91ebff';
  stroke(g,spine,'#65d7f5a1',8);
  for(const branch of branches)stroke(g,branch,'#7fe9ff',1.6);
  stroke(g,spine,'#ffed9d',3.5);
  stroke(g,spine,'#fffef2',1.9);
  g.restore();
}

function arrowWake(g) {
  const wash=g.createLinearGradient(-66,0,45,0);
  wash.addColorStop(0,'#0d666b00');
  wash.addColorStop(.7,'#56e9f484');
  wash.addColorStop(1,'#c6fff4');
  polygon(g,[[-66,-6],[27,-3],[46,0],[28,3],[-65,7],[-28,0]],wash);
  stroke(g,[[-22,0],[42,0]],'#edfff5',1.4);
  for(const s of [-1,1]) {
    stroke(g,[[-49,s*10],[-15,s*5],[22,s*4]],'#73e6e58c',1);
    stroke(g,[[1,s*7],[18,s*3],[30,0]],'#b6ebda',1.2);
  }
}

function impact(g, index) {
  const spread = [20, 32, 42][index];
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + .23;
    const r = spread * (.65 + (i % 3) * .17);
    const side = a + .11;
    polygon(g, [[Math.cos(a) * 5, Math.sin(a) * 5], [Math.cos(a) * r, Math.sin(a) * r],
      [Math.cos(side) * r * .65, Math.sin(side) * r * .65]], i % 3 ? '#e5bb6d' : '#a34831');
    if (i % 2) stroke(g, [[Math.cos(a) * 11, Math.sin(a) * 11], [Math.cos(a) * (r + 5), Math.sin(a) * (r + 5)]], '#ffedbb', 1.2);
  }
  if (index < 2) {
    polygon(g, [[-18, -2], [-4, -5], [-1, -19], [4, -4], [19, 1], [4, 5], [1, 18], [-4, 4]], '#fff5d2');
  }
  stroke(g, [[-12, 9], [7, -10]], '#fff8dc', 2);
}
function brush(g) {
  const color = ['rgba(181,145,83,.1)', 'rgba(184,150,96,.19)', 'rgba(214,182,119,.17)'];
  for (let i = 0; i < 12; i++) {
    const x = Math.sin(i * 2.1) * 28, y = Math.cos(i * 2.7) * 10;
    g.beginPath();
    g.ellipse(x, y, 9 + i % 7, 2 + i % 4, -.15, 0, TAU);
    g.fillStyle = color[i % 3];
    g.fill();
  }
}
function ringTrail(g, returning) {
  const bright = returning ? '#e5edb7' : '#ffd884';
  g.save();
  g.scale(1, .65);
  const wash = g.createLinearGradient(-45, 0, 32, 0);
  wash.addColorStop(0, 'rgba(221,151,47,0)');
  wash.addColorStop(.72, returning ? 'rgba(201,234,164,.24)' : 'rgba(250,192,80,.3)');
  wash.addColorStop(1, 'rgba(255,241,190,.72)');
  polygon(g, [[-45,-11],[14,-18],[31,0],[14,18],[-45,11],[-12,0]], wash);
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc(-7 + i * 5, 0, 24 - i * 3, -.95, 1.13);
    g.strokeStyle = bright;
    g.globalAlpha = .88 - i * .17;
    g.lineWidth = 4 - i * .7;
    g.stroke();
  }
  g.globalAlpha = .8;
  stroke(g, [[-39, -7], [-20, -11], [-6, -10]], bright, 1);
  stroke(g, [[-34, 12], [-15, 15], [2, 13]], bright, 1.3);
  if (returning) {
    polygon(g, [[17, -6], [30, 0], [17, 6], [21, 0]], '#e8ead2');
    stroke(g, [[-30, 0], [-12, 0]], '#95b9ad', 1);
  }
  g.restore();
}
function glow(g, size, flare = false) {
  const radius = size * .48;
  const wash = g.createRadialGradient(0, 0, 0, 0, 0, radius);
  wash.addColorStop(0, flare ? 'rgba(255,252,223,1)' : 'rgba(255,230,153,.85)');
  wash.addColorStop(.15, 'rgba(255,225,137,.75)');
  wash.addColorStop(.4, 'rgba(245,173,56,.25)');
  wash.addColorStop(1, 'rgba(220,125,25,0)');
  g.fillStyle = wash;
  g.fillRect(-size / 2, -size / 2, size, size);
  if (flare) {
    polygon(g, [[-42,0],[-5,-4],[0,-35],[4,-4],[42,0],[4,4],[0,35],[-4,4]], 'rgba(255,242,188,.8)');
    stroke(g, [[-21,13],[22,-14]], 'rgba(255,239,189,.7)', 1.2);
  }
}
function streak(g) {
  const wash = g.createLinearGradient(-60, 0, 58, 0);
  wash.addColorStop(0, 'rgba(220,134,30,0)');
  wash.addColorStop(.5, 'rgba(246,192,85,.4)');
  wash.addColorStop(.82, 'rgba(255,238,174,.95)');
  wash.addColorStop(1, 'rgba(255,246,210,0)');
  polygon(g, [[-62,-1],[-13,-9],[47,-4],[62,0],[44,4],[-12,9]], wash);
  stroke(g, [[-42,0],[43,0]], '#fff0bd', 1.4);
  stroke(g, [[-21,-8],[23,-5]], 'rgba(247,197,105,.65)', 1);
  stroke(g, [[-31,8],[11,6]], 'rgba(247,197,105,.45)', 1);
}
function shock(g) {
  g.save();
  g.scale(1, .68);
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc(0, 0, 43 + i * 3, 0, TAU);
    g.strokeStyle = ['rgba(255,243,188,.95)', 'rgba(249,203,108,.6)', 'rgba(195,131,49,.24)'][i];
    g.lineWidth = [2.8, 3, 5][i];
    g.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8;
    stroke(g, [[Math.cos(a)*32,Math.sin(a)*32],[Math.cos(a)*52,Math.sin(a)*52]], '#ffe7a8', 1.6);
  }
  g.restore();
}
function sigil(g) {
  g.lineCap = 'square';
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate(i * TAU / 8);
    stroke(g, [[-8, -37], [8, -37]], '#d8b373', 2.1);
    if (i % 2) {
      stroke(g, [[-8, -42], [-2, -42]], '#c49151', 1.4);
      stroke(g, [[2, -42], [8, -42]], '#c49151', 1.4);
    } else stroke(g, [[-8, -42], [8, -42]], '#c49151', 1.4);
    g.restore();
  }
  stroke(g, [[0, -27], [27, 0], [0, 27], [-27, 0], [0, -27]], '#efd49c', 1.3);
  stroke(g, [[-10, -13], [10, -13], [-3, -4], [11, 3], [-10, 3], [0, 9], [0, 20]], '#edcf88', 2);
}
function talisman(g) {
  polygon(g, [[-8, -25], [8, -26], [7, 17], [3, 25], [-2, 20], [-8, 24]], '#d8b778');
  stroke(g, [[-4, -16], [4, -16], [-2, -10], [5, -5], [-5, -5], [1, 1], [-3, 9], [4, 9]], '#9d4935', 1.7);
  stroke(g, [[-3, 14], [3, 14]], '#a64e36', 1);
}

function entry(key, w, h, draw) { return { key, w, h, pivotY: h / 2, draw }; }
export const FX_FRAMES = [
  ...Array.from({ length: 4 }, (_, i) => entry(`fx-cut:${i}`, 160, 96, g => ribbon(g, i))),
  ...Array.from({ length: 3 }, (_, i) => entry(`fx-impact:${i}`, 96, 96, g => impact(g, i))),
  entry('fx-thunder',90,178,thunder),
  entry('fx-wake',136,26,arrowWake),
  entry('fx-spark', 32, 32, g => {
    polygon(g, [[-13, 0], [-2, -2], [11, 0], [-2, 2]], '#ffecc0');
    stroke(g, [[-7, 0], [7, 0]], '#fff5d8', 1);
  }),
  entry('fx-splinter', 32, 32, g => polygon(g, [[-6, -3], [8, -1], [2, 4], [-5, 2]], '#ac7f4f')),
  entry('fx-brush', 96, 48, brush),
  entry('fx-ringtrail', 92, 64, g => ringTrail(g, false)),
  entry('fx-ringreturn', 92, 64, g => ringTrail(g, true)),
  entry('fx-dust', 96, 48, brush),
  entry('fx-sigil', 104, 104, sigil),
  entry('fx-talisman', 32, 64, talisman),
  entry('fx-glow', 64, 64, g => glow(g,64)),
  entry('fx-flare', 96, 96, g => glow(g,96,true)),
  entry('fx-streak', 128, 40, streak),
  entry('fx-shock', 112, 80, shock),
  entry('fx-arrow',96,22,g=>{
    stroke(g,[[-40,0],[35,0]],'#d4bd84',2);stroke(g,[[-30,-5],[-21,0],[-30,5]],'#6ca798',2);
    polygon(g,[[43,0],[30,-5],[33,0],[30,5]],'#eff1ca');stroke(g,[[27,0],[40,0]],'#b6d8d0',1);
  })
];

export function fallPose(deathAge,reducedMotion=false,boss=false) {
  const age=Number.isFinite(deathAge) ? Math.max(0,deathAge) : 2.5;
  const collapse=smooth((age-.08)/.32);
  return { action:age<.3?'hurt':'fallen', x:-collapse*(boss?10:6)*(reducedMotion?.35:1),
    y:collapse*(reducedMotion?1.5:5), alpha:1-smooth((age-1.1)/1.5)*.82 };
}
