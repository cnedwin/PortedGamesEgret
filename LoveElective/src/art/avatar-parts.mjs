// The painted master stays immutable. A part is cut in the same 340×680
// bind space as the rig, then packed once for all four animation clips.
import { CLOTHES } from '../data/items.mjs';
import { figureMask, clothPath } from './avatar-dyes.mjs';

// Close-up paintings which have details below the ordinary dye-mask scale.
const touchups = {
  'wanqing-date': {beret:'M84 87L102 20L148 14L193 51L181 63Q135 18 102 95Z'},
  'linxia-casual': {cap:'M115 54L124 32L142 30L166 28L217 16L209 57L182 52L170 50L122 83Z'},
  tangmi:{bow:'M95 89L147 97L134 124L135 144L111 170L102 150Z'},
  'tangmi-casual':{bow:'M65 57L120 49L116 78L125 112L80 103L65 99Z',bag:'M138 141Q155 194 143 245L143 321L80 329L106 271L129 257Q144 193 134 144Z'},
  'tangmi-date':{bow:'M74 59L127 42L132 78L132 108L106 133L72 90Z'},
  zhiwei: { glasses: 'M142 133Q151 125 158 132L162 131Q169 123 176 129Q179 139 166 139L161 134L158 135Q152 147 144 141Z M145 134Q153 128 157 134Q151 142 146 139Z M164 132Q166 126 174 130Q174 137 167 137Z' },
  'qingge-festival': { necklace: 'M159 168L177 166L181 177L160 178Z' },
  bailu: {
    hairpin: 'M145 14L167 15L166 36L148 32Z',
    necklace: 'M175 110L193 128L201 105L196 131L190 138L187 128Z',
  },
};

// Individual locks outside the shoulders and billowing lower hems are free
// to move. Their roots stay skinned to the original seam on the torso.
const locks = {
  qingge: [[0, 'M115 171Q103 248 79 279L76 343L97 343L123 249Z']],
  'qingge-festival': [[0, 'M115 169Q102 216 83 252L64 279L83 345L122 267Z']],
  'qingge-casual': [[0, 'M126 111L125 198L134 263L119 341L53 346L49 224Z']],
  wanqing: [[0, 'M103 172L91 202L93 253L69 306L24 252Z']],
  'wanqing-casual': [[0, 'M101 129L76 198L69 230L36 222L20 166Z']],
  'wanqing-date': [[0, 'M100 147L87 201L77 254L21 244L34 138Z']],
  'linxia-casual': [[0, 'M111 74L107 116L82 169L70 241L18 172L20 69Z']],
  'linxia-date': [[0, 'M146 63L129 121L105 162L83 232L19 180L20 87Z']],
  linxia: [[0, 'M148 163L123 191L98 230L61 207L80 145Z']],
  zhiwei: [[1, 'M189 148L201 167L212 204L196 220L192 194Z']],
  'zhiwei-casual': [[0, 'M104 118L80 194L72 278L13 256L23 142Z'], [1,'M232 117L249 210L267 251L304 218L272 118Z']],
  'zhiwei-date': [[0, 'M144 125L134 193L116 235L60 254L48 158Z']],
  bailu: [[0, 'M114 125L96 215L88 278L93 366L8 343L14 154Z']],
  'bailu-casual': [[0, 'M99 121L77 210L56 320L13 336L8 198Z'],[1,'M207 138L231 239L257 288L294 258L244 141Z']],
  'bailu-date': [[0, 'M105 126L88 210L62 286L14 309L13 183Z']],
  'bailu-lounge': [[0, 'M95 134L68 225L48 326L2 312L14 192Z']],
};

// Blend across the shortest cut first, then relax the interior without
// sampling transparent texels. This keeps lining, collar and strand colours
// from streaking across the hole when a different accessory is selected.
function repair(g, path, padding) {
  const k = g.getTransform().a;
  const width = g.canvas.width, height = Math.min(g.canvas.height, Math.round(k*364));
  const paper = document.createElement('canvas');
  paper.width = width;
  paper.height = height;
  const mask = paper.getContext('2d', { willReadFrequently: true });
  mask.scale(k,k);
  mask.fill(path,'evenodd');
  mask.lineWidth = padding;
  if (padding) mask.stroke(path);
  const flags = mask.getImageData(0,0,width,height).data;
  const image = g.getImageData(0,0,width,height), p = image.data;
  const marked = j => flags[j+3] > 60;
  const valid = i => !marked(i) && p[i+3] > 80;
  const line = width*4;
  const targets=[];
  for (let j=line; j<flags.length-line; j+=4) {
    if (!marked(j) || !p[j+3]) continue;
    const x = (j >> 2) % width;
    let a = j, b = j, c = j, d = j;
    while (a>j-x*4 && marked(a)) a-=4;
    while (b<j+(width-x-1)*4 && marked(b)) b+=4;
    while (c>0 && marked(c)) c-=line;
    while (d<p.length && marked(d)) d+=line;
    const horizontal = valid(a) && valid(b), vertical = valid(c) && valid(d);
    if (!horizontal && !vertical) {
      const t=[a,b,c,d].find(valid);
      if (t==null) continue;
      for (let z=0;z<3;z++) p[j+z]=p[t+z];
    } else {
      const [lo,hi]=horizontal && (!vertical || b-a<(d-c)/width) ? [a,b] : [c,d];
      for (let z=0;z<3;z++) p[j+z]=p[lo+z]+(p[hi+z]-p[lo+z])*(j-lo)/(hi-lo);
    }
    targets.push(j);
  }
  for (const d of [7,5,3,2,1,1,1,1]) {
    for (const j of targets) {
      const a=j-d*4,b=j+d*4,c=j-d*line,e=j+d*line;
      const u=p[a+3] ? a : j,v=p[b+3] ? b : j,l=p[c+3]? c : j,r=p[e+3]? e : j;
      for (let i=0;i<3;i++) p[j+i]=(p[j+i]*2+p[u+i]+p[v+i]+p[l+i]+p[r+i])/6;
    }
  }
  g.putImageData(image,0,0);
}

// Clip the edge of hats back to a natural hairline. Fine swept strands
// carry the reflected light over the part of the crown hidden by the brim.
const crowns={
  wanqing:[164,120,40,31,-.29,'#51342a','#ad7454'],
  'wanqing-date':[137,69,43,37,-.46,'#563627','#b68762'],
  'linxia-casual':[157,65,39,35,-.31,'#8c3520','#fb9b58'],
  'xinglan-casual':[187,57,39,37,-.42,'#583752','#b491ae'],
};
function fringe(g,name,path) {
  const crown=crowns[name];
  if (!crown) return;
  g.save();
  g.clip(path,'evenodd');
  const [x,y,rx,ry,turn,dark,light] = crown;
  g.translate(x,y);
  g.rotate(turn);
  if (name === 'linxia-casual') {
    g.fillStyle=dark;
    g.fillRect(-51,-43,36,56);
    g.clearRect(-7,-89,130,45);
    g.clearRect(22,-55,79,45);
  } else g.clearRect(-105,-90,210,190);
  const tint=g.createRadialGradient(-12,-25,1,0,0,ry+18);
  tint.addColorStop(0,light);
  tint.addColorStop(.4,dark);
  tint.addColorStop(1,light);
  g.fillStyle=tint;g.beginPath();
  g.ellipse(0,0,rx,ry,0,0,2*Math.PI);g.fill();
  for(const side of [-1,1]) {
    for(let j=0;j<24;j++) {
      const f=j/23,tip=side*(rx-4+4*Math.sin(j*.55)),top=-ry+f*ry*.6;
      const ox=side*(j%4)-5,ey=-ry*.48+f*ry*1.2;
      g.strokeStyle=j%3===0?'#fbd4b28c':j%3===1?'#270f264d':'#f5c3a54f';
      g.lineWidth=j%4===0?1.1:.43;
      g.beginPath();g.moveTo(ox,top);
      g.bezierCurveTo(ox+side*12,top-5,tip,top+1,tip,ey);g.stroke();
    }
  }
  g.restore();
}

export function cutPath(name, slot) {
  const fine = touchups[name]?.[slot];
  return fine ? new Path2D(fine) : figureMask(name,slot);
}

// Uncovering a flattened bag or scarf reveals areas wider than a seam.
// Continue the nearby sleeve knit and dress folds from the original colour
// plate, so the restored fabric follows the current dye instead of a swatch.
function uncover(g,name,id) {
  const k = g.getTransform().a;
  const fold = (d,x,y,w,h,dx,dy,dw,dh) => {
    g.save();
    g.clip(new Path2D(d));
    g.drawImage(g.canvas,x*k,y*k,w*k,h*k,dx,dy,dw,dh);
    g.restore();
  };
  if (name==='tangmi-casual' && id==='bag') {
    fold('M130 260L149 246L145 312L92 336Q99 315 130 260Z',146,240,36,84,95,246,58,92);
    return;
  }
  if (id==='bow' && name.startsWith('tangmi')) {
    const [x,y,r] = name==='tangmi'? [125,119,17] :
      name==='tangmi-casual' ? [113,42,23] : [116,37,23];
    g.save();
    g.translate(x,y);
    g.rotate(-.8);
    g.scale(r,r);
    const tint=g.createRadialGradient(-.25,-.3,.1,0,0,1);
    tint.addColorStop(0,'#efadb0');tint.addColorStop(.4,'#ca787a');tint.addColorStop(1,'#7e3944');
    g.fillStyle=tint;
    g.beginPath();g.ellipse(0,0,1.13,1,0,0,Math.PI*2);g.fill();
    for(let i=-10;i<=10;i++) {
      const f=i/10,a=Math.sqrt(1-f*f);
      g.strokeStyle=i%2?'#511b325a':'#ffd0b578';
      g.lineWidth=i%3===0?.047:.025;
      g.beginPath();g.moveTo(f-.13*Math.cos(i),-a);
      g.bezierCurveTo(f-.38-.17*Math.sin(i),-.4,f-.18,.37,f+.23,a-.27*Math.sin(i)*a);g.stroke();
    }
    g.restore();
    return;
  }
  const knit = name==='bailu-casual' && id==='scarf';
  const rock = name==='xinglan' && id==='headphones';
  const varsity = name==='zhiwei-casual' && id==='headphones';
  if (!knit && !rock && !varsity) return;
  if (knit) {
    fold('M123 139L157 154L162 267L119 267Z',164,142,25,122,119,139,43,128);
    fold('M151 143Q178 133 196 151L199 162Q185 165 157 161Z',164,163,33,16,151,137,48,29);
  }
  const [x,y,w,h,base,light] = knit ? [104,109,90,50,'#625d78','#b5afc3'] :
    rock ? [146,165,56,36,'#28212e','#554254'] : [132,113,69,36,'#342d40','#564456'];
  g.save();g.translate(x,y);g.scale(w/80,h/48);
  const tone=g.createLinearGradient(0,0,79,0);
  tone.addColorStop(0,base);tone.addColorStop(.55,light);tone.addColorStop(1,base);
  const edge=new Path2D('M2 2Q36 24 78 4L81 35Q43 57 0 39Z');
  g.fillStyle=tone;g.fill(edge);g.clip(edge);
  for (let x=0;x<82;x+=3) {
    g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x-3,16,x-1,49);
    g.strokeStyle='#280d302d';g.lineWidth=1.7;g.stroke();
    g.strokeStyle='#ffece12d';g.lineWidth=.67;g.stroke();
  }
  g.restore();
}

export function takeOff(g, name, source, outfit) {
  for (const { id } of source.acc ?? []) {
    if (outfit.acc?.some(piece => piece.id === id)) continue;
    const path = cutPath(name,id);
    if (!path) continue;
    if (crowns[name] && ['beret','cap','shades'].includes(id)) fringe(g,name,path);
    else {
      repair(g,path,id==='glasses' ? .35 : id==='bow'?3:1.65);
      const cut = name==='tangmi-casual'&&id==='bag' ? 'M140 197L148 199L148 241Q129 280 98 327L80 333Q86 296 113 257L131 255Z'
        : name==='tangmi-casual'&&id==='bow' ? 'M88 49Q101 66 121 69L117 117L75 134L57 110L62 48Z'
        : name==='tangmi-date'&&id==='bow' ? 'M99 54Q117 77 126 86L131 121H68V54Z'
        : name==='tangmi'&&id==='bow' ? 'M113 116Q114 147 143 148L109 179L78 109Z'
        : null;
      if (cut) {
        g.save(); g.clip(new Path2D(cut)); g.clearRect(0,0,348,350); g.restore();
      }
      uncover(g,name,id);
    }
  }
}

function bounds(x0, y0, x1, y1) {
  const x = Math.max(0,Math.floor(x0/12)*12);
  const y = Math.max(0,Math.floor(y0/12)*12);
  return { x,y,w:Math.min(348,Math.ceil(x1/12)*12)-x,h:Math.min(684,Math.ceil(y1/12)*12)-y };
}

// Compute a tight box from the authored absolute path, including Bézier
// controls. Do not allocate a head-sized texture for a tiny pair of glasses.
function cutBounds(path, column) {
  const scale = column == null ? 1 : 680/887;
  const offset = column == null ? 0 : -340*column;
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,axis=0;
  for (const token of path.match(/[A-Za-z]|-?\d+(?:\.\d+)?/g)) {
    if (/^[A-Z]$/.test(token)) { axis=token==='V'?1:0; continue; }
    const v=Number(token)*scale;
    if (axis) { minY=Math.min(minY,v); maxY=Math.max(maxY,v); }
    else { minX=Math.min(minX,v+offset); maxX=Math.max(maxX,v+offset); }
    axis=1-axis;
  }
  return bounds(minX-4,minY-4,maxX+4,maxY+4);
}

function clothBounds(name,id,fallback) {
  if (touchups[name]?.[id]) return cutBounds(touchups[name][id]);
  const {d,column}=clothPath(name,id);
  return d && !/[a-zA-BD-GI-KN-PR-UW-Y]/.test(d) ? cutBounds(d,column) : fallback;
}

// The pieces cut from the master are independent atlas regions. Leave a
// one-pixel underlap at each seam to avoid sampling transparent neighbours.
export function localParts(name, rig, outfit, source, details) {
  const all=[];
  const push = (label, item, rect, binding, path, paint) => {
    all.push({ name: label, skin: item ? 'item/'+item.id : 'default', ...rect, binding, path, paint });
  };
  const [nx,ny]=rig.neck, [wx,wy]=rig.waist;
  const [ex,ey]=rig.eyes;
  for (const [side,d] of locks[name] ?? []) {
    push('locks'+side, null, cutBounds(d), 'hair'+side, () => new Path2D(d));
  }
  if (outfit.top && source.top && source.outer && outfit.outer && !CLOTHES[outfit.outer.id]?.cut) {
    push('blouse',outfit.top,clothBounds(name,'top',bounds(nx-90,ny-20,wx+80,wy+110)),'torso',()=>cutPath(name,'top'));
  }
  for (const piece of source.acc ?? []) {
    if (!outfit.acc?.some(p=>p.id===piece.id)) continue;
    const zone=CLOTHES[piece.id].zone;
    const head=['face','head','hair'].includes(zone);
    const rect=head?bounds(ex-98,rig.top-12,ex+100,ny+91):
      bounds(nx-110,ny-23,wx+96,zone==='bag'?wy+143:wy+70);
    push('original_'+zone,piece,clothBounds(name,piece.id,rect),zone==='face'?'head':'original',()=>cutPath(name,piece.id));
  }
  const seen=new Set();
  for (const part of details) {
    const {piece,box,binding,paint}=part;
    const slot=CLOTHES[piece.id].slot;
    const zone=CLOTHES[piece.id].zone ?? slot;
    const label=slot==='acc'&&!seen.has('accessories') ? 'accessories' : 'piece_'+zone;
    seen.add(label);
    push(label,piece,bounds(...box),binding,null,paint);
  }
  return all;
}

export function packParts(stage, page, parts) {
  if (!parts.length) return [];
  const pages = [];
  // A simple shelf per page, limited to the engine's one megapixel budget.
  let shelf = null;
  for (const part of [...parts].sort((a,b)=>b.h-a.h)) {
    if (shelf && shelf.x+part.w+4>420) { shelf.x=0; shelf.y=shelf.end; }
    if (!shelf || shelf.y+part.h+4>576) {
      shelf={ x:0,y:0,end:0,width:0,parts:[] };
      pages.push(shelf);
    }
    const u=shelf.x+2,v=shelf.y+2;
    part.region=[u*2,v*2,part.w*2,part.h*2];
    part.page=pages.length+1;
    shelf.parts.push(part);
    shelf.x+=part.w+4;
    shelf.width=Math.max(shelf.width,shelf.x);
    shelf.end=Math.max(shelf.end,shelf.y+part.h+4);
  }
  return pages.map(({width,end,parts})=>stage.canvas(width,end,2,g=>{
    for (const part of parts) {
      const {x,y,w,h,region:[u,v]}=part;
      g.save();
      g.translate(u/2-x,v/2-y);
      g.beginPath(); g.rect(x,y,w,h); g.clip();
      if (part.path) {
        const cut=part.path();
        if (cut) {
          const shape=cut.shape??cut;
          if (cut.clip) g.clip(cut.clip,'evenodd');
          g.clip(shape,'evenodd');
          g.drawImage(page,0,0,page.width/2,page.height/2);
        }
      } else part.paint(g);
      g.restore();
    }
  }));
}

export function underlay(stage, page, parts) {
  return stage.canvas(348,684,2,g=>{
    g.drawImage(page,0,0,348,684);
    const edge = document.createElement('canvas');
    edge.width=page.width;edge.height=page.height;
    const hole = edge.getContext('2d');
    hole.scale(2,2);
    for (const {x,y,w,h,path} of parts) {
      const cut=path?.();
      if (!cut) continue;
      const shape=cut.shape??cut;
      // Erode the cut before compositing. A clip reused while painting
      // the overlap would apply partial pixel coverage twice at the seam.
      hole.clearRect(x,y,w,h);
      hole.save();
      hole.beginPath();hole.rect(x,y,w,h);hole.clip();
      if (cut.clip) hole.clip(cut.clip,'evenodd');
      hole.fill(shape,'evenodd');
      hole.globalCompositeOperation='destination-out';
      hole.lineWidth=7;
      hole.stroke(shape);
      if (cut.clip) hole.stroke(cut.clip);
      hole.restore();
      g.globalCompositeOperation='destination-out';
      g.drawImage(edge,x*2,y*2,w*2,h*2,x,y,w,h);
    }
    g.globalCompositeOperation='source-over';
  });
}
