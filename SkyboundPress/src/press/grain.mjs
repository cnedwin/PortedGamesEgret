// The card face occupies 3/4 of each axis. The outer strips are pear wood,
// patinated bronze and ungilded paper. Texture coordinates start at top left.
import { Texture3D } from '@egret/engine/world3d';
import { randomFrom, brush } from './cuts.mjs';

const N=1024;
function paint(width,height) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  return canvas.getContext('2d',{willReadFrequently:true});
}
function read(ctx){
  const {width,height}=ctx.canvas;
  return new Uint8Array(ctx.getImageData(0,0,width,height).data.buffer);
}
function texture(name,data,size,linear=false){
  return new Texture3D({width:size,height:size,data},{
    name, colorSpace:linear?'linear':'srgb', mipmaps:true, anisotropy:8, wrapS:'clamp', wrapT:'clamp'
  });
}
function lining(c,rng) {
  c.fillStyle='#fff8e3';
  c.fillRect(0,0,N,N);
  const wash=c.createRadialGradient(360,347,65,390,390,472);
  wash.addColorStop(0,'#f1dfbc'); wash.addColorStop(.64,'#edd6ad');
  wash.addColorStop(.94,'#e3ba86'); wash.addColorStop(1,'#be9166');
  c.fillStyle=wash;
  c.fillRect(0,0,768,768);
  // Uneven deckle edges and a darker binding line under the top fibres.
  for(const axis of [0,1]){
    const edge=c.createLinearGradient(0,0,axis?768:0,axis?0:768);
    for(const [k,tint] of [[0,'#7637138c'],[.024,'#93431a54'],[.052,'#f8cb7c27'],
      [.1,'#f8cb7c00'],[.916,'#692c0800'],[.976,'#7847166b'],[1,'#48230bbd']])edge.addColorStop(k,tint);
    c.fillStyle=edge;c.fillRect(0,0,768,768);
  }
  for(let i=0;i<18600;i++){
    const x=rng()*768,y=rng()*768;
    c.beginPath();
    c.moveTo(x,y);
    c.quadraticCurveTo(x+3,y+rng()*8-4,x+3+rng()*21,y+rng()*15-7);
    c.strokeStyle=i%4===0?'#77431e5a':'#fffce999';
    c.lineWidth=.35+rng();
    c.stroke();
  }
  // Four corner key-fret flourishes and the edge of the registration rule.
  c.save();
  c.translate(384,384);
  const curl=new Path2D('M-240 -318H-286V-288H-314V-254H-290V-267H-303 M-318 -240V-286H-288V-314H-254V-290H-267V-303');
  const cloud=new Path2D('M-326 -56H-303Q-267 -56 -267 -83C-267 -113 -305 -111 -305 -89C-305 -72 -285 -70 -284 -86M-326 -41H-300C-227 -41 -244 -137 -294 -120M-327 -20H-280C-206 -20 -196 -97 -228 -121C-216 -184 -301 -185 -296 -144');
  for(let i=0;i<4;i++){
    c.strokeStyle='#af722bbc';c.lineWidth=5;c.stroke(curl);
    c.strokeStyle='#a86c2c64';c.lineWidth=3;c.stroke(cloud);
    c.rotate(Math.PI/2);
  }
  c.strokeStyle='#834015ac';c.lineWidth=2;c.strokeRect(-335,-335,670,670);
  c.strokeStyle='#a36a37c4';c.lineWidth=5;c.strokeRect(-328,-328,656,656);
  c.translate(251,196);c.rotate(-.037);c.scale(.57,.57);
  c.fillStyle='#ac3928cd';c.fillRect(0,0,100,100);
  c.strokeStyle='#ffddac';c.strokeRect(7,7,86,86);
  c.translate(12,12);c.scale(.76,.76);brush(c,'印','#ffe5b5',1.12);
  c.restore();
  for(let j=0;j<850;j++){
    const x=rng()*768, y=rng()*768;
    c.fillStyle=j%4?'#ab633828':'#ffcc63b3';
    c.fillRect(x,y,.5+rng()*2.2,.4+rng()*1.35);
  }
}

function pear(c,rng) {
  c.save();
  c.translate(0,768);
  c.beginPath();c.rect(0,0,1024,256);c.clip();
  const tint=c.createLinearGradient(0,0,0,256);
  tint.addColorStop(0,'#87452a');tint.addColorStop(.22,'#ba6b40');
  tint.addColorStop(.62,'#9e482b');tint.addColorStop(1,'#6a3022');
  c.fillStyle=tint;c.fillRect(0,0,1024,256);
  for(let j=-15;j<275;j+=.45){
    c.strokeStyle=rng()<.55?'#390f093f':'#ffe59229';
    c.lineWidth=.2+rng()**3*2.6;
    c.beginPath();
    const phase=rng()*.9;
    for(let x=0;x<=1024;x+=8){
      const y=j+Math.sin(x*.007+j*.021)*7+Math.sin(x*.036+phase+j*.056)*1.6
        +Math.sin(j*.06+phase*.14)*(5400/((x-392)**2*.12+330));
      c.lineTo(x,y+rng()*.81);
    }
    c.stroke();
  }
  for(let i=0;i<4600;i++){
    c.fillStyle=i%4?'#3c0d1329':'#fff2bd39';
    c.fillRect(rng()*1024,rng()*256,.34+rng()**3*14,.34+rng()*1.25);
  }
  c.restore();
  const gold=c.createLinearGradient(768,0,1024,0);
  gold.addColorStop(0,'#af8351');gold.addColorStop(.32,'#ffdf96');gold.addColorStop(.5,'#fff4c2');
  gold.addColorStop(.74,'#ffce68');gold.addColorStop(1,'#b4845a');
  c.fillStyle=gold;c.fillRect(768,0,256,512);
  c.fillStyle='#fffcf9';c.fillRect(768,512,256,256);
  c.save();c.translate(896,640);
  const base=c.createRadialGradient(0,-8,15,0,0,138);
  base.addColorStop(0,'#ffffff');base.addColorStop(.78,'#f0eee4');base.addColorStop(1,'#ab9683');
  c.fillStyle=base;c.fillRect(-118,-118,236,236);
  c.strokeStyle='#85623f';c.lineWidth=1.8;
  c.strokeRect(-99,-99,198,198);
  const cut=new Path2D('M-82 -31V-63Q-82 -81 -63 -81V-96H-95V-62H-80M-75 -69H-62V-54H-58V-66H-48');
  const petals=new Path2D('M-62 -3Q-65 -23 -47 -47Q-25 -63 -3 -62L0 -73L3 -62');
  for(let j=0;j<4;j++){
    c.strokeStyle='#916334';c.lineWidth=3;c.stroke(cut);
    c.strokeStyle='#966b3469';c.lineWidth=1.6;c.stroke(petals);
    c.rotate(Math.PI/2);
  }
  for(let i=0;i<2200;i++){
    c.fillStyle=i%4?'#fffce97d':'#65321e49';
    c.fillRect(-116+rng()*220,-116+rng()*230,.85+rng()**2*13,.52+rng()*.92);
  }
  c.restore();
  for(let i=0;i<1600;i++){
    c.fillStyle=i%5?'#57271424':'#28756650';
    c.fillRect(768+rng()*256,rng()*510,rng()*3,.32+rng()*8);
  }
}

// CPU pixels are reused on a restart. The scene owns the GPU descriptors and
// releases them on a course switch. Nothing here is generated in update().
let platePixels;
export function plates() {
  if(!platePixels){
    const rng=randomFrom(739027), c=paint(N,N);
    lining(c,rng);
    pear(c,rng);
    const color=read(c), relief=new Uint8Array(color.length), alloy=new Uint8Array(color.length);
    for(let i=0;i<color.length;i+=4){
      const x=(i>>2)%N,y=i>>12;
      const wood=y>=768, metal=!wood && x>=768 && y<512;
      const grit=(rng()+rng()+rng()-1.48)*(wood?19:metal?19:21);
      for(let j=0;j<3;j++)color[i+j]=Math.min(255,Math.max(0,color[i+j]+grit));
      alloy[i]=255;
      alloy[i+1]=Math.max(40,Math.min(255,(wood?103:metal?76:223)+grit*2));
      alloy[i+2]=metal?175:0;
      alloy[i+3]=255;
    }
    for(let i=0;i<color.length;i+=4){
      const side=i>=N*768*4?.55:.25;
      const low = Math.max(i-N*4,0), high = Math.min(i+N*4,color.length-4);
      relief[i]=128+((color[i-4]??0)-(color[i+4]??0))*.18;
      relief[i+1]=Math.max(7,Math.min(247,128+(color[low+1]-color[high+1])*side));
      relief[i+2]=relief[i+3]=255;
    }
    platePixels={color,relief,alloy};
  }
  return {
    map:texture('mulberry and pear',platePixels.color,N),
    metallicRoughnessMap:texture('wet varnish and foil',platePixels.alloy,N,true),
    normalMap:texture('cut grain',platePixels.relief,N,true)
  };
}
export function stain(kind) {
  const dim=kind==='shadow'?96:192, mid=dim/2;
  const c=paint(dim,dim); c.translate(mid,mid);
  const grad=c.createRadialGradient(0,0,0,0,0,mid);
  if(kind==='shadow'){
    grad.addColorStop(0,'#130c18ff');grad.addColorStop(.24,'#24151de9');grad.addColorStop(.52,'#20152786');grad.addColorStop(1,'#20132200');
  }else{
    grad.addColorStop(0,'#101d2cee');grad.addColorStop(.65,'#16343ed8');grad.addColorStop(1,'#22474800');
  }
  c.fillStyle=grad;c.fillRect(-mid,-mid,dim,dim);
  if(kind==='shadow'){
    // Soft penumbra, with a smaller pool of occlusion under each boot.
    for(const heel of [-.24,.24]){
      const core=c.createRadialGradient(mid*heel,0,0,mid*heel,0,mid*.43);
      core.addColorStop(0,'#100918ee');core.addColorStop(.58,'#180e1e94');core.addColorStop(1,'#24152100');
      c.fillStyle=core;c.fillRect(-mid,-mid,dim,dim);
    }
  }else if(kind==='ink'){
    const rng=randomFrom(3139);
    for (let i=0;i<140;i++){
      const a=rng()*6.283,d=mid*(.49+rng()*.45);
      c.beginPath(); c.ellipse(Math.cos(a)*d,Math.sin(a)*d,.55+rng()**3*7,.68+rng()*1.96,a,0,Math.PI*2);
      c.fillStyle=i%3?'#1b414cb5':'#102330eb';c.fill();
    }
  }
  return texture(kind,read(c),dim);
}

let inkPixels;
export function dryBrush(){
  if(!inkPixels){
    const size=512,rng=randomFrom(270220);
    const c=paint(size,size);
    c.fillStyle='#f4f3ef';c.fillRect(0,0,size,size);
    for(let i=0;i<18000;i++){
      const x=rng()*size,y=rng()*size;
      c.fillStyle=i%7===0?'#4b403570':'#2923161b';
      const w=.3+rng()**5*15;
      c.fillRect(x,y,w,.18+rng()*.94);
      if(i%14===0) c.fillRect(x,y+1.2,w*1.6,.43);
    }
    // Pinholes, torn edge flecks and brush runs remove the ink entirely
    // in spots. The exposed fibres are actual paper below the relief.
    c.globalCompositeOperation='destination-out';
    c.fillStyle='#000';
    for(let j=0;j<2170;j++){
      const x=rng()*size,y=rng()*size;
      c.globalAlpha=.52+rng()*.48;
      c.save();c.translate(x,y);c.rotate(rng()*.38-.26);
      c.fillRect(0,0,1+rng()**5*18,.68+rng()**3*2.87);
      if(j%8===0) c.fillRect(-2,2,11*rng(),.8+rng());
      c.restore();
    }
    inkPixels=read(c);
    for(let k=0;k<inkPixels.length;k+=4){
      const f=rng()*.11+.89;
      for(let j=0;j<3;j++)inkPixels[k+j]*=f;
    }
  }
  return texture('steel and ink',inkPixels,512);
}
