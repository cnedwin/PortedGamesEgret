// First-party generated mineral-pigment environment art. Raster composition is
// performed only while the Egret map textures are prepared, never per frame.
import {AMBIENT_FRAMES,ambientActors,paintAmbientFrame} from './ambient.mjs';
import {yieldArtPreparation} from './prepare.mjs';
import {decodeArt as image, readMedia} from '../media.mjs';
const TAU=Math.PI*2;
const BOX={
  hall:[0,0,605,500],workshop:[606,0,520,500],well:[1160,0,376,500],
  elm:[0,512,610,512],brazier:[620,570,330,410],wall:[958,640,578,330],
  spur:[0,0,420,520],shelf:[430,130,690,390],pillar:[1160,0,376,520],
  boulders:[0,590,490,434],ferns:[495,525,615,499],altar:[1115,525,421,499],
  shop:[0,0,515,500],inn:[518,0,515,500],shrine:[1040,0,496,500],
  watchpost:[0,505,445,519],barracks:[450,570,550,440],grove:[1008,515,528,509]
  ,'ford-bridge':[0,55,500,450],'ford-post':[520,0,515,515],'ford-cliff':[1040,0,496,515],
  'ford-rock':[0,610,505,400],'ford-willow':[505,510,530,514],'ford-shrine':[1035,515,501,509],
  'siege-wall':[0,130,640,340],'siege-gate':[650,0,560,495],'siege-tower':[1230,0,306,510],
  'siege-shrine':[0,510,580,514],'siege-barracks':[575,565,570,420],'siege-ruin':[1150,550,386,450]
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function random(seed){let s=seed;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296);}
function path(g,points){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));}
function ellipse(g,x,y,rx,ry,fill){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=fill;g.fill();}
function glow(g,x,y,r,inner){const k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,inner);k.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=k;g.fillRect(x-r,y-r,r*2,r*2);}
const surface = () => typeof document === 'undefined' ? new OffscreenCanvas(1,1) : document.createElement('canvas');
async function sheet(name) {
  const url = new URL('../../assets/world/' + name + '.webp', import.meta.url);
  const source = typeof document === 'undefined'
    ? await readMedia(async () => createImageBitmap(await (await fetch(url)).blob()))
    : await image(url);
  if (name.includes('terrain')) return source;
  const c=surface();c.width=source.naturalWidth ?? source.width;c.height=source.naturalHeight ?? source.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(source,0,0);
  source.close?.();
  const data=g.getImageData(0,0,c.width,c.height);for(let i=3;i<data.data.length;i+=4)data.data[i]=Math.max(0,Math.round((data.data[i]-8)*255/247));g.putImageData(data,0,0);return c;
}

// The bronze sun is a paving motif. Its broken outer band keeps it visually
// distinct from the luminous, animated travel circles at actual gates.
function court(g, x, y) {
  g.save();g.translate(x,y);g.scale(1,.67);
  const stone=random(108);
  function ring(radius, ink, width) {
    g.beginPath();g.arc(0,0,radius,0,TAU);g.lineWidth=width;g.strokeStyle=ink;g.stroke();
  }
  ring(120,'#51361d88',13);ring(119,'#9d7848',11);ring(125,'#efc681a3',1.7);
  ring(111,'#62472ecc',4);ring(108,'#f4d699aa',2);
  const jade=g.createLinearGradient(-20,-124,18,125);
  jade.addColorStop(0,'#6c624aa8');jade.addColorStop(.45,'#8465488f');jade.addColorStop(1,'#ba824a7d');
  ellipse(g,0,0,107,107,jade);
  ring(86,'#5b4e37b0',17);ring(77,'#ebc181a1',2);
  for (let j=0;j<32;j++) {
    g.rotate(TAU/32);
    g.fillStyle='#45271c80';g.fillRect(-1,113,2,13);g.fillStyle='#ffe09f88';g.fillRect(1,113,1,12);
    path(g,[[-7,81],[-7,90],[6,90],[6,84],[-1,84],[-1,87]]);
    g.strokeStyle=stone()>.22?'#edd090b8':'#d1a76482';g.lineWidth=2;g.stroke();
    if(j%2)continue;
    g.beginPath();g.moveTo(2,36);g.quadraticCurveTo(27,50,12,74);g.quadraticCurveTo(12,61,-2,56);
    g.quadraticCurveTo(-13,49,2,36);g.closePath();g.fillStyle='#73573980';g.fill();
    g.strokeStyle='#efce8a99';g.stroke();
  }
  ring(34,'#482e2288',6);ring(34,'#e4bb70ac',2);
  ring(21,'#4e51418c',18);ring(13,'#dab667bd',2);
  g.restore();
}
function street(g) {
  const r=random(229);
  g.save();g.beginPath();
  for(const dims of [[61,750,1480,160],[720,95,160,932],[365,433,863,106]])g.rect(...dims);
  g.clip();
  g.fillStyle='#72624630';g.fillRect(0,0,1600,1090);
  for(let row=0;row<26;row++) {
    const y=35+row*42;
    for(let x=(row%2)*-46;x<1550;x+=96) {
      if(y<700 && (y<386||y>540) && (x<620||x>885))continue;
      const k=r()*3;
      path(g,[[x+2,y+k],[x+89,y],[x+95,y+6],[x+94,y+40],[x+5,y+41],[x,y+38]]);
      g.closePath();g.fillStyle=['#6654432d','#f2ddae29','#ffe3ab10','#66503835'][Math.floor(r()*4)];
      g.fill();g.strokeStyle='#4a291d47';g.lineWidth=1.4;g.stroke();
      path(g,[[x+2,y+32],[x+3,y+2+k],[x+86,y+2]]);
      g.lineWidth=1.6;g.strokeStyle='#ffe6b753';g.stroke();
      if(r()>.79) {
        path(g,[[x+62,y+40],[x+50,y+28],[x+55,y+25],[x+42,y+17]]);
        g.lineWidth=1;g.strokeStyle='#5a443756';g.stroke();
      }
    }
  }
  g.restore();
  for(const y of [748,911]) {
    for (let x=62;x<1525;x+=60) {
      if(x+60>720 && x<880)continue;
      g.fillStyle='#714e3094';g.fillRect(x,y,60,8);g.fillStyle='#e7c0888a';g.fillRect(x+2,y+1,57,4);
      g.fillStyle='#65412d6a';g.fillRect(x+3,y+1,54,1);
    }
  }
  court(g,800,826);
}
function fallenGold(g,map) {
  const r=random(583);
  g.save();
  for(const o of map.obstacles) {
    if(o.kind==='water')continue;
    const tree=o.kind==='tree',x=o.x+o.width/2,y=o.y+o.height;
    g.save();g.translate(x,y);g.transform(1,0,-.85,.34,0,0);
    glow(g,-o.width*.15,16,o.width*.88,'rgba(15,23,30,.32)');
    if(tree) {
      for(let i=0;i<24;i++) {
        ellipse(g,-r()*115,r()*104,r()*36+8,9+r()*25,'#14292c14');
      }
    }
    g.restore();
    for(let i=0;i<(tree?106:10);i++) {
      const u=x+(r()-.67)*(tree?300:o.width*1.6),v=y+(r()-.7)*(tree?177:77);
      g.save();g.translate(u,v);g.rotate(r()*TAU);g.scale(.55+r()*.75,.55+r()*.7);
      ellipse(g,1,1.5,4,1.6,'#4e30255d');
      path(g,[[-4,0],[2,-2],[5,-.6],[1,1.8]]);g.fillStyle=r()>.4?'#f3b137bf':'#99451faf';g.fill();
      g.fillStyle='#ffdb728a';g.fillRect(-2,0,6,.8);g.restore();
    }
  }
  g.restore();
}

async function terrain(tiles, source, parts) {
  // Overlap and blend opposite source halves into a periodic texture. This
  // matches its edges without mirrored rocks or kaleidoscopic earth patterns.
  for(const [id,qx,qy,size] of parts) {
    const c=surface();c.width=c.height=size;const p=c.getContext('2d'),sw=(source.naturalWidth ?? source.width)/2,sh=(source.naturalHeight ?? source.height)/2;
    const sample=surface();sample.width=sample.height=size*2;const sg=sample.getContext('2d',{willReadFrequently:true});
    sg.drawImage(source,qx*sw+4,qy*sh+4,sw-8,sh-8,0,0,size*2,size*2);const src=sg.getImageData(0,0,size*2,size*2).data,dst=p.createImageData(size,size),weight=Float32Array.from({length:size},(_,i)=>Math.sin(i/size*Math.PI/2)**2);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const wx=weight[x],wy=weight[y],a=(y*size*2+x)*4,b=a+size*4,d=a+size*size*8,e=d+size*4,k=(y*size+x)*4;
      for(let channel=0;channel<3;channel++)dst.data[k+channel]=src[a+channel]*wx*wy+src[b+channel]*(1-wx)*wy+src[d+channel]*wx*(1-wy)+src[e+channel]*(1-wx)*(1-wy);dst.data[k+3]=255;
    }
    p.putImageData(dst,0,0);tiles[id]=c;await yieldArtPreparation();
  }
  source.close?.();
}

export async function loadRegion(sources, id) {
  if ((id !== 'ford' && id !== 'siege') || sources[id]) return;
  const tiles = sources.tiles;
  const prop = await sheet(id + '-props');
  if (!tiles.river) await terrain(tiles, await sheet('campaign-terrain'),
    [['river',0,0,240],['danxia',1,0,195],['imperial',0,1,170],['basalt',1,1,210]]);
  sources[id] = prop;
}

export async function loadLandscape(banner = '武'){
  const [materials,city,trail,buildings,animals,forgeSheet] = await Promise.all(
    ['terrain-materials','city-props','trail-props','rpg-buildings','village-animals','rpg-forge'].map(sheet));
  const tiles = {};
  await terrain(tiles, materials, [['earth',0,0,190],['sandstone',1,0,112],['mountain',0,1,256],['slate',1,1,150]]);
  const sources = {tiles,city,trail,buildings,forgeSheet};
  return { ...landscapePainters(sources, banner), sources, ambientFrames:AMBIENT_FRAMES,
    paintAmbient:(g,kind,frame)=>paintAmbientFrame(g,animals,kind,frame),ambientActors };
}

// The fixed map and the background painter share the exact same illustration commands.
export function landscapePainters({tiles,city,trail,buildings,forgeSheet,ford,siege}, banner){
  const sprite=(g,key,x,y,w,h,{alpha=1,mirror=false,contain=true}={})=>{
    const b=key==='forge'?[0,0,forgeSheet.width,forgeSheet.height]:BOX[key],source=key.startsWith('ford-')?ford:key.startsWith('siege-')?siege:key==='forge'?forgeSheet:['shop','inn','shrine','watchpost','barracks','grove'].includes(key)?buildings:['hall','workshop','well','elm','brazier','wall'].includes(key)?city:trail;
    if(contain){const s=Math.min(w/b[2],h/b[3]);w=b[2]*s;h=b[3]*s;}
    g.save();g.globalAlpha*=alpha;g.translate(x,y);if(mirror)g.scale(-1,1);g.drawImage(source,...b,-w/2,-h,w,h);g.restore();
  };
  function material(g,key){g.fillStyle=g.createPattern(tiles[key],'repeat');}
  function road(g,points,width,key,edge){
    g.save();g.lineCap='round';g.lineJoin='round';path(g,points);g.lineWidth=width+17;g.strokeStyle=edge;g.globalAlpha*=.3;g.filter='blur(8px)';g.stroke();
    g.globalAlpha=1;g.filter='blur(2.5px)';path(g,points);g.lineWidth=width;g.strokeStyle=g.createPattern(tiles[key],'repeat');g.stroke();
    // Keep slab detail sharp inside the feathered, worn shoulder.
    g.filter='none';g.lineWidth=width-7;g.stroke();g.restore();
  }
  function distanceToRoute(x,y,route){let best=Infinity;for(let i=1;i<route.length;i++){const [ax,ay]=route[i-1],[bx,by]=route[i],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);best=Math.min(best,Math.hypot(x-ax-dx*t,y-ay-dy*t));}return best;}
  const cityRoutes=[[[55,830],[1540,830]],[[800,100],[800,1020]],[[370,488],[1230,488]],[[370,488],[370,570],[600,570]],[[1120,488],[1120,555],[1320,620],[1450,560]],[[1450,840],[1400,1020]]];
  const trailRoute=[[140,1280],[268,1115],[280,920],[300,700],[340,480],[700,400],[740,600],[775,945],[1320,1060],[1490,820],[1480,450],[1480,220]];
  const passRoute=[[140,1280],[200,1180],[560,1050],[850,1050],[900,780],[1110,650],[1150,450],[1150,170],[1450,170]];
  const trialRoute=[[100,890],[180,800],[600,800],[600,250]];
  const fordRoute=[[140,1280],[200,1190],[650,1100],[840,850],[840,710],[840,570],[1070,580],[1130,490],[1510,500],[1510,190],[1450,190]];
  const siegeRoute=[[140,1390],[200,1300],[800,1250],[800,950],[800,750],[800,500],[800,300],[1450,240]];
  function paintGround(g,id,map){
    const w=map.width,h=map.height,r=random(id==='city'?2387:id==='pass'?9143:50491),warm=['city','pass','ford'].includes(id),route=id==='ford'?fordRoute:id==='siege'?siegeRoute:id==='pass'?passRoute:id==='trial'?trialRoute:trailRoute;
    g.save();material(g,id==='ford'?'danxia':id==='siege'?'basalt':warm||id==='trial'?'earth':'mountain');g.fillRect(0,0,w,h);
    if(id==='city'){
      // The three streets follow the original map, including its real NPC and
      // portal positions. Only low, passable paving is painted in corridors.
      cityRoutes.forEach((p,i)=>road(g,p,i<2?164:i===2?126:96,'sandstone','rgba(89,66,40,.45)'));
      g.globalAlpha=.12;g.fillStyle='#e0ad59';g.fillRect(0,0,w,h);g.globalAlpha=1;
      street(g);
      // Worn thresholds lead precisely to each actual house footprint.
      for(const o of map.obstacles.filter(o=>['house','shop','inn','shrine','barracks','watchpost','forge'].includes(o.kind)))road(g,[[o.x+o.width/2,o.y+o.height-8],[o.x+o.width/2,o.y+o.height+42]],o.width*.35,'sandstone','rgba(98,70,37,.25)');
      for(const [x,y]of [[548,394],[960,382],[540,844]])glow(g,x,y,135,'rgba(255,162,54,.19)');
      // Wheel grooves follow the open approach around the southern ginkgo.
      g.save();
      const light=g.createLinearGradient(900,475,1130,860);
      light.addColorStop(0,'rgba(255,190,92,0)');
      light.addColorStop(.45,'rgba(255,200,98,.32)');
      light.addColorStop(.8,'rgba(255,171,73,.14)');
      light.addColorStop(1,'rgba(255,170,75,0)');
      g.fillStyle=light;g.fillRect(0,0,w,h);
      g.globalAlpha=.35;
      for (const y of [0,42]) {
        for(const [ink,width,dy] of [['#54332455',7,0],['#ffe19777',2,4],['#4b31247a',2,0]]) {
          g.save(); g.translate(0,y+dy); const groove=g.createLinearGradient(540,0,1450,0);
          groove.addColorStop(0,'transparent');groove.addColorStop(.2,ink);groove.addColorStop(.91,ink);groove.addColorStop(1,'transparent');
          g.strokeStyle=groove;g.lineWidth=width;
          g.beginPath();g.moveTo(570,809);g.bezierCurveTo(945,817,900,693,1125,701);
          g.bezierCurveTo(1325,690,1260,820,1450,820);g.stroke();g.restore();
        }
      }
      g.globalAlpha=1;
      fallenGold(g,map);
      // A pair of lacquered spear racks flank the smith's entry.
      for (const x of [991,1175]) {
        g.save(); g.translate(x,600);
        g.save();g.transform(1,0,-1.28,.52,0,0);glow(g,0,0,65,'rgba(30,22,17,.46)');g.restore();
        g.fillStyle='#40231570';g.beginPath();g.ellipse(8,5,48,10,0,0,TAU);g.fill();
        for(let i=-2;i<=2;i++) {
          g.save();g.translate(13*i,0);g.rotate(i*.07);
          g.fillStyle='#461e13';g.fillRect(-2,-68,4,65);g.fillStyle='#cb9a56';g.fillRect(0,-65,1,58);
          g.fillStyle='#b14023';g.fillRect(-4,-60,8,8);
          g.beginPath();g.moveTo(-5,-66);g.lineTo(0,-87);g.lineTo(5,-66);g.lineTo(0,-58);g.closePath();
          g.fillStyle='#bcbaa7';g.fill();g.strokeStyle='#4c3528';g.stroke();
          g.beginPath();g.moveTo(0,-85);g.lineTo(0,-60);g.lineTo(-4,-66);g.closePath();g.fillStyle='#fff2c6';g.fill();g.restore();
        }
        for (const i of [-1,1]) { g.fillStyle='#532b1c';g.fillRect(32*i-3,-43,6,46); }
        for (const y of [-38,-13]) {g.fillStyle='#683322';g.fillRect(-42,y,84,9);g.fillStyle='#d4a25d';g.fillRect(-42,y,84,2);
          for(const pin of [-31,31]) {g.fillStyle='#dda956';g.fillRect(pin-2,y+3,4,4);g.fillStyle='#362015';g.fillRect(pin-1,y+4,2,2);}
          g.fillStyle='#371912';g.fillRect(-42,y+7,84,2);}
        g.restore();
      }
      for(const [x,y,r,color] of [[1058,579,19,'#42332c'],[1052,577,18,'#b4a18b'],[1052,577,13,'#847464'],[1052,577,4,'#4b3528']]) {
        g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
      }
      for(let t=0;t<24;t++) {
        const a=t*TAU/24;
        g.fillStyle='#39291cb0';g.fillRect(1052+Math.cos(a)*15,577+Math.sin(a)*15,1.5,1.5);
      }
      g.fillStyle='#663419';g.fillRect(1250,420,5,121);
      g.beginPath();g.moveTo(1254,422);g.quadraticCurveTo(1306,435,1328,417);g.lineTo(1314,446);
      g.lineTo(1330,467);g.quadraticCurveTo(1299,485,1254,470);g.closePath();
      g.fillStyle='#932d24';g.fill();g.strokeStyle='#f6c36a';g.lineWidth=2;g.stroke();
      g.font='bold 26px serif';g.fillStyle='#ffe2a2';g.fillText(banner,1272,459);
      g.restore();
      // Small edge vegetation and lamps never block the playable streets.
      for(const [i,[x,y,s]]of [[38,450,1],[1550,270,.85],[42,1038,.9],[1567,1080,1]].entries())sprite(g,i%2?'grove':'elm',x,y,170*s,195*s,{alpha:.96});
      for(const [x,y]of [[1362,780],[1542,780]]){glow(g,x,y-29,96,'rgba(249,155,42,.24)');sprite(g,'brazier',x,y,43,64);}
      // The old checkpoint is marked by bronze inlays rather than painted
      // walls across its usable portal. The view supplies the active rune.
      for(const p of map.portals??[map.portal]){g.save();g.translate(p.x,p.y);g.strokeStyle='rgba(201,155,70,.75)';g.lineWidth=2;g.beginPath();g.ellipse(0,0,74,35,0,0,TAU);g.stroke();
        for(let i=0;i<12;i++){const a=i*TAU/12;g.fillStyle='rgba(114,82,39,.7)';g.fillRect(Math.cos(a)*67-2,Math.sin(a)*31-1,4,2);}g.restore();}
      // Sunset is directional but kept out of the character's value range.
      const sun=g.createLinearGradient(0,0,w,h);sun.addColorStop(0,'rgba(247,192,100,.14)');sun.addColorStop(.55,'rgba(177,115,57,0)');sun.addColorStop(1,'rgba(46,46,38,.19)');g.fillStyle=sun;g.fillRect(0,0,w,h);
    }else if(id==='ford'){
      road(g,route,126,'sandstone','rgba(76,47,28,.45)');
      // Both water colliders are exactly the authored river band; the bridge
      // deck is composed across their 280px gap, with railings OUTSIDE it.
      material(g,'river');g.fillRect(0,640,w,140);
      g.strokeStyle='rgba(210,220,178,.36)';g.lineWidth=2;for(const y of[641,778]){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
      const b=BOX['ford-bridge'];for(const [x,width]of [[640,60],[980,60]]){g.save();g.beginPath();g.rect(x,600,width,222);g.clip();sprite(g,'ford-bridge',840,822,400,230,{contain:false});g.restore();}
      // Real painted bridge paving, uninterrupted throughout the playable gap.
      g.drawImage(ford,140,175,230,245,700,620,280,180);
      for(const[x,y]of[[80,620],[1720,650],[90,1300],[1690,1120]])sprite(g,'ford-willow',x,y,180,220,{alpha:.9});
      for(let i=0;i<50;i++){const x=r()*w,y=640+r()*140;if(x>695&&x<985)continue;g.strokeStyle='rgba(239,211,151,.25)';g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+9+r()*13,y-2);g.stroke();}
      glow(g,1360,1050,160,'rgba(236,155,56,.12)');
    }else if(id==='siege'){
      g.fillStyle='rgba(3,13,25,.23)';g.fillRect(0,0,w,h);road(g,route,132,'imperial','rgba(0,9,18,.6)');
      road(g,[[800,1130],[1110,1130]],105,'imperial','rgba(0,9,18,.5)');road(g,[[800,1250],[1370,1300]],108,'imperial','rgba(0,9,18,.5)');
      road(g,[[800,750],[1110,750],[1230,340]],108,'imperial','rgba(0,9,18,.5)');
      for(const[x,y]of[[635,1030],[965,1030],[625,565],[990,565],[1520,400]])glow(g,x,y,100,'rgba(198,96,41,.12)');
      // Embers are flat, sparse pigment marks; the entire centre gate stays open.
      for(let i=0;i<65;i++){const x=r()*w,y=r()*h;g.fillStyle='rgba(230,150,75,.3)';g.fillRect(x,y,1.1,1.1);}
    }else{
      g.fillStyle=id==='pass'?'rgba(25,38,46,.38)':id==='trial'?'rgba(48,39,43,.35)':'rgba(5,25,37,.18)';g.fillRect(0,0,w,h);
      road(g,route,id==='trial'?158:118,id==='pass'||id==='trial'?'sandstone':'slate','rgba(5,30,40,.52)');
      if(id==='trial'){
        road(g,[[240,650],[980,650]],95,'sandstone','rgba(27,28,31,.4)');
        // Engraved drill rings are flat, passable paving in the open arena.
        g.strokeStyle='rgba(207,163,92,.35)';g.lineWidth=3;for(const rr of [128,143]){g.beginPath();g.ellipse(600,250,rr,rr*.58,0,0,TAU);g.stroke();}
      }
      if(id==='pass'){
        for(const o of map.obstacles.filter(o=>['barracks','watchpost','shrine'].includes(o.kind)))road(g,[[o.x+o.width/2,o.y+o.height-5],[o.x+o.width/2,o.y+o.height+40]],o.width*.45,'sandstone','rgba(30,30,26,.3)');
        for(const [x,y]of [[750,970],[1350,1080],[1210,450]])glow(g,x,y,115,'rgba(236,142,43,.13)');
      }
      // The botanicals stay at the perimeter or clear of the actual route;
      // ground-level grass may be traversed and does not suggest a new wall.
      for(let i=0;i<46;i++){
        const x=i<30?(i%2?r()*100:w-r()*110):r()*w,y=r()*h;
        if(distanceToRoute(x,y,route)<112)continue;
        if(map.obstacles.some(o=>x>o.x-35&&x<o.x+o.width+35&&y>o.y-35&&y<o.y+o.height+35))continue;
        const s=.45+r()*.55;sprite(g,id==='pass'&&i%3===0?'grove':'ferns',x,y,160*s,145*s,{mirror:r()>.5,alpha:.66+r()*.25});
      }
      // Moonlight pools are baked, not extra translucent runtime layers.
      for(const [x,y,rr]of [[330,230,340],[1650,150,360],[1550,1220,310]])glow(g,x,y,rr,'rgba(160,210,213,.095)');
      const night=g.createLinearGradient(0,0,w,h);night.addColorStop(0,id==='pass'?'rgba(239,158,76,.08)':'rgba(6,35,48,.02)');night.addColorStop(1,'rgba(2,15,31,.25)');g.fillStyle=night;g.fillRect(0,0,w,h);
    }
    // Tiny chips are flat marks, never fake obstacle silhouettes.
    g.globalAlpha=warm?.35:.22;for(let i=0;i<150;i++){const x=r()*w,y=r()*h;g.fillStyle=warm?'#e5c68d':'#acc8c5';g.fillRect(x,y,1+r()*2,1);}g.globalAlpha=1;
    const edge=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.max(w,h)*.68);edge.addColorStop(0,'rgba(0,0,0,0)');edge.addColorStop(1,warm?'rgba(47,32,20,.23)':'rgba(1,14,26,.35)');g.fillStyle=edge;g.fillRect(0,0,w,h);g.restore();
  }
  function paintStructure(g,kind,w,h,index=0,mapId=''){
    if(kind==='water')return;
    g.save();g.save();g.filter='blur(8px)';ellipse(g,9,-5,w*.48,Math.max(8,h*.1),'rgba(4,17,20,.16)');g.restore();
    if(mapId==='ford'&&['rock','cliff','watchpost','shrine','tree'].includes(kind)){
      const key=kind==='rock'?'ford-rock':kind==='cliff'?'ford-cliff':kind==='watchpost'?'ford-post':kind==='shrine'?'ford-shrine':'ford-willow';sprite(g,key,0,13,w+72,h+100,{contain:false});
    }else if(mapId==='siege'&&['wall','tower','shrine','barracks','ruin'].includes(kind)){
      if(kind==='wall'){const count=Math.ceil(w/330),tile=w/count;for(let i=0;i<count;i++)sprite(g,'siege-wall',-w/2+tile*(i+.5),8,tile+3,h+75,{contain:false});}
      else sprite(g,kind==='tower'?'siege-tower':'siege-'+kind,0,13,w+72,h+105,{contain:false});
    }else if(kind==='house'){
      sprite(g,index===1?'workshop':index===2?'inn':'shop',0,13,w+68,h+91,{contain:false});
      // Attached lantern light is clipped to the building texture's own
      // allocated area, keeping its original foot-pivot and occlusion.
      glow(g,-w*.24,-h*.27,44,'rgba(255,177,65,.12)');glow(g,w*.24,-h*.27,44,'rgba(255,177,65,.1)');
    }else if(['shop','inn','shrine','watchpost','barracks'].includes(kind))sprite(g,kind,0,13,w+72,h+106);
    else if(kind==='forge'){sprite(g,'forge',0,9,w+22,h+47);glow(g,0,-h*.45,52,'rgba(255,150,42,.17)');}
    else if(kind==='well')sprite(g,'well',0,12,w+42,h+92);
    else if(kind==='tree')sprite(g,index%2?'elm':'grove',0,12,w+88,h+115);
    else if(kind==='wall'){
      const count=Math.ceil(w/294),tile=w/count;for(let i=0;i<count;i++)sprite(g,'wall',-w/2+tile*(i+.5),8,tile+5,h+70,{contain:false});
    }else if(kind==='cliff'){
      if(h>w*1.25){
        // Long footprint: overlapping hand-painted outcrops form a ridge,
        // rather than stretching one boulder into a flat 650-pixel rectangle.
        const count=Math.ceil(h/185),stride=h/count;
        for(let i=count-1;i>=0;i--)sprite(g,'spur',i%2?-6:5,-i*stride+12,w+76,Math.min(285,stride+126),{contain:false,mirror:i%2===1});
      }else sprite(g,'shelf',0,12,w+78,h+109,{contain:false});
    }else if(kind==='ruin'){
      sprite(g,'pillar',0,10,w+74,h+82,{contain:false});
      glow(g,0,-h*.52,49,'rgba(67,170,160,.08)');
    }else if(kind==='rock'){
      sprite(g,'boulders',0,14,w+70,h+80);
      // The sacrificial vessel stands on an existing solid rock footprint.
      sprite(g,'altar',w*.1,-h*.48,w*.55,h*.66);
    }
    g.restore();
  }
  return {paintGround,paintStructure,paintGatherable:(g)=>sprite(g,'brazier',0,8,60,70)};
}
