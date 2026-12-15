import { ellipse, star } from '../art/draw.mjs';

// Only free exploration owns the outdoor pass. The same sky is used for
// invitations; weather never advances the story RNG or touches a replay.
const outside = new Set(['campus-map','gate','field','street','rooftop']);
export function skyFor(scene,weather,light) {
  if (!outside.has(scene) || !weather) return null;
  if (weather === 'rain') return 'rain';
  if (light !== 'day') return 'glow';
  return weather === 'clear' ? 'flight' : 'cloud';
}

const assets = {
  light:[36,36,g=>{
    const bloom=g.createRadialGradient(18,18,0,18,18,18);
    bloom.addColorStop(0,'#fffcbd');bloom.addColorStop(.14,'#ffdf7ceb');
    bloom.addColorStop(.49,'#ffdd7039');bloom.addColorStop(1,'#edff5d00');
    g.fillStyle=bloom;g.fillRect(0,0,36,36);
    g.fillStyle='#fffde0';g.fill(ellipse(18,18,2.1,2.1));
  }],
  drops:[82,94,g=>{
    // A small, irregular packet moves as one bitmap instead of submitting
    // every streak by itself. Outer drops taper to soften its silhouette.
    for(const [x,y,h] of [[8,39,15],[35,10,29],[57,60,19],[79,30,17],[24,72,13]]) {
      const stream=g.createLinearGradient(x,y,x-h*.27,y+h);
      stream.addColorStop(0,'#9dd9ff00');stream.addColorStop(.92,'#e3faffd9');
      stream.addColorStop(1,'#ffffffff');
      g.strokeStyle=stream;g.lineWidth=1.25;
      g.beginPath();g.moveTo(x,y);g.lineTo(x-h*.27,y+h);g.stroke();
    }
  }],
  pool:[58,20,g=>{
    g.lineWidth=1.55;g.strokeStyle='#fffedbdd';g.stroke(ellipse(29,10,27,8.5));
    g.strokeStyle='#c2f8ffcf';
    g.beginPath();g.ellipse(30,10,21,6,0,.24,2.48);g.stroke();
  }],
  sparkle:[19,19,g=>{
    g.fillStyle='#ffffef';g.fill(star(9.5,9.5,9,2.3,4));
  }],
  // A shared ink outline keeps the flock legible over clouds and dark trees.
  body:[29,10,g=>{
    g.fillStyle='#253650';
    g.fill(new Path2D('M1 1L11 3Q15 2 19 4Q22 2 24 4L29 5L24 6Q17 11 11 7L1 9L7 5Z'));
    g.fillStyle='#fff8dc';
    g.fill(new Path2D('M6 4Q13 2 20 4L24 5Q17 9 13 6Z'));
  }],
  wing:[21,21,g=>{
    g.fillStyle='#24304a';
    g.fill(new Path2D('M12 20C10 9 13 9 1 1Q15 3 20 14L19 20Z'));
    g.fillStyle='#fff1cb';
    g.fill(new Path2D('M13 20Q14 11 8 7Q16 9 19 19Z'));
  }],
};

const frac=n=>n-Math.floor(n);
const poolX=[0,-31,33,24,-24], poolY=[6,0,-2,11,-7];
const splashX=[-45,-179,183,84,-121], splashY=[0,38,-32,35,-54];

// The map moves independently of its click targets. Water belongs to the
// painted fountain and follows only the map transform; weather is in front.
export function createAmbient(stage,parent,mapNode=null) {
  const layer=stage.group(parent);
  layer.touchEnabled=false;
  const veil=stage.rect(layer,0x193456,1,1);
  veil.touchEnabled=false;
  const pools=new Map();
  let kind,sky,elapsed=0,previous=0,shown=false,pavement=false;
  function pool(name,count) {
    if(pools.has(name))return pools.get(name);
    const [width,height,draw]=assets[name];
    const texture=stage.canvas(width,height,2,draw);
    const items=Array.from({length:count},()=>{
      const pic=stage.pic(layer);
      pic.show(texture,texture.res,'campus-weather:'+name);
      const n=pic.node;
      n.anchorOffsetX=width/2;n.anchorOffsetY=height/2;
      n.touchEnabled=false;n.visible=false;
      return pic;
    });
    pools.set(name,items);
    return items;
  }
  function show(scene,weather,light) {
    const next=skyFor(scene,weather,light);
    const wet=scene==='gate' && light!=='night';
    if(next===kind && wet===pavement)return kind;
    pavement=wet;
    kind=next;
    sky=null;
    layer.visible=false;
    shown=false;
    for(const items of pools.values())for(const {node} of items)node.visible=false;
    return kind;
  }

  function prepare(){
    sky={};
    if(kind==='flight'){
      sky.bodies=pool('body',3);
      sky.wings=pool('wing',6);
    }
    if(kind==='glow')sky.lights=pool('light',12);
    if(kind==='rain')sky.drops=pool('drops',26);
    // Only the daytime arcade painting exposes wet paving. The night
    // camera looks into the treetops, so a ground splash would float.
    if(mapNode||(kind==='rain'&&pavement))sky.rings=pool('pool',5);
    if(mapNode)sky.glints=pool('sparkle',4);
    veil.alpha=kind==='rain' ? .28 : kind==='cloud' ? .071 : 0;
    veil.visible=veil.alpha>0;
    for(const group of Object.values(sky))for(const {node} of group)node.visible=true;
  }
  function flight(t,w,h,tall) {
    const span=tall?60:135;
    const cx=frac(.68+t/(tall?11:15))*(w+span*2)-span;
    for(let j=0;j<3;j++) {
      const z=(tall ? .74:1.1)*(1-j*.17);
      const n=sky.bodies[j].node;
      const wave=t*4.9+j*.73;
      n.x=cx-span*.42*j;
      n.y=h*(mapNode?(tall ? .117:.16):.23)+Math.sin(t*.94-j*.47)*h*.036+Math.cos(wave)*2.1*z+
        (j===0?0:j===1?1:-1)*span*.19;
      n.scaleX=n.scaleY=z;
      n.rotation=Math.cos(t*.94-j*.47)*6;
      for(let k=0;k<2;k++){
        const wing=sky.wings[j*2+k].node;
        wing.anchorOffsetX=16;wing.anchorOffsetY=19;
        wing.x=n.x+z*(k?1:-1);wing.y=n.y;
        wing.scaleX=z*(k?1:-.61);
        wing.scaleY=z*(.29+.75*Math.sin(wave+k*.26));
        wing.alpha=k?1:.73;
      }
    }
  }
  function rain(t,w,h,tall) {
    for(let j=0;j<sky.drops.length;j++){
      const drop=sky.drops[j].node;
      const z=(.7+.48*frac(j*.62))*(tall ? .7:1);
      const fall=frac(j*.381966+t*(.66+frac(j*.51)*.25));
      drop.y=(h+66)*fall-33;
      drop.x=w*frac(j*.4142-fall*h*.27/w+Math.sin(j*3)*.11);
      drop.scaleX=drop.scaleY=z;
      drop.alpha=.85*Math.min(1,fall*8,(1-fall)*8);
    }
  }
  function fireflies(t,w,h,tall) {
    for(let j=0;j<sky.lights.length;j++) {
      const n=sky.lights[j].node, phase=j*5.9+t*.71;
      n.x=w*(.06+.86*frac(j*.38196)) + Math.sin(phase*.64)*w*.038;
      n.y=h*((tall ? .18:.33)+.41*frac(j*.5296)+Math.cos(phase)*.058);
      n.alpha=.23+.72*Math.pow((Math.sin(j*9.6+t*2)+1)*.5,2);
      n.scaleX=n.scaleY=(tall ? .63:.89)*(.69+frac(j*.618)*.77);
    }
  }

  function water(t,w,h,tall) {
    const size=tall ? .54:1;
    const cx=mapNode?mapNode.x+mapNode.scaleX*w*(tall ? .497:.502):w*.69;
    const cy=mapNode?mapNode.y+mapNode.scaleY*h*(tall ? .474:.551):h*(tall ? .612:.84);
    for(let j=0;j<sky.rings.length;j++) {
      const a=frac(t*(mapNode ? .76:1.27)+j*.38), n=sky.rings[j].node;
      n.x=cx+size*(mapNode?poolX:splashX)[j];
      n.y=cy+size*(mapNode?poolY:splashY)[j];
      n.scaleX=n.scaleY=(.05+a*.64)*size;
      n.alpha=(1-a)*(mapNode ? .94:.66);
    }
    if(!mapNode)return;
    for(let j=0;j<sky.glints.length;j++){
      const n=sky.glints[j].node;
      n.x=cx+size*(j%2?1:-1)*(j>1?17:36);
      n.y=cy-size*(4+Math.abs(Math.sin(t*.84+j))*(j>1?36:17));
      n.scaleX=n.scaleY=size*(.27+.51*Math.pow(Math.sin(t*2.32+j*7.7),4));
      n.alpha=.92;
    }
  }
  function tick(dt,paused=false){
    const active=!!kind && !paused && !stage.native.reducedMotion;
    if(active!==shown)layer.visible=shown=active;
    if(!active)return;
    if(!sky)prepare();
    const {w,h,portrait}=stage.layout;
    elapsed+=dt;
    if(elapsed-previous<1/32 && !mapNode && previous)return;
    previous=elapsed;
    if(veil.visible){veil.scaleX=w;veil.scaleY=h;}
    if(sky.bodies)flight(elapsed,w,h,portrait);
    if(sky.drops)rain(elapsed,w,h,portrait);
    if(sky.lights)fireflies(elapsed,w,h,portrait);
    if(sky.rings)water(elapsed,w,h,portrait);
  }
  function destroy(){
    for(const items of pools.values())for(const pic of items)pic.destroy();
    pools.clear();
    layer.parent.removeChild(layer);
    layer.dispose();
  }
  layer.visible=false;
  return { show,tick,destroy };
}
