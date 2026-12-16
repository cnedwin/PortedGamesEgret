// Only the landscape outside the playable footprint changes. Author one
// bank clockwise from the entrance to the spine of the hall, then reflect it.
// The third coordinate marks a watch pavilion, not another building slot.
import { createGeometry3D } from '@egret/engine/world3d';
import { BOX, PYRAMID, scatter, beam, grad, mix, shade } from './shapes.mjs';

// Buttresses splay out at their feet. A shared offset at each rib preserves
// the fracture from crest to base instead of making cylindrical columns.
function outcrop(seed){
  const positions=[],indices=[],n=8,rnd=scatter(145+seed);
  const ribs=Array.from({length:n},()=>.64+.53*rnd());
  for(let j=0;j<=4;j++){
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n,r=(1.33-.13*j)*ribs[i]+.12*rnd();
      const h=[-.99,-.48,-.21,-.09,0][j];
      positions.push(Math.cos(a)*r+.077*j,h+.038*Math.cos(2*a)+.046*rnd(),Math.sin(a)*r);
      const k=j*n+i,l=j*n+(i+1)%n;
      if(j)indices.push(k-n,k,l,l,l-n,k-n);
      if(j===4)indices.push(k,5*n,l);
    }
  }
  positions.push(.23,.065,0);
  return createGeometry3D({positions,indices}).computeNormals();
}
const crags=[0,1,2].map(outcrop);

const plans={
  shaolin:   [3.4,2.58,'clay', [[28,36],[37,29,1],[37,-24],[41,-28,1],[35,-38],[12,-38],[8,-42],[0,-42]]],
  wudang:    [12,1.18,'jade', [[18,36],[26,40],[37,34],[42,21],[42,-21],[36,-36],[19,-41],[10,-46],[0,-47]]],
  emei:      [6,1.32,'jade', [[26,38],[36,34],[39,25],[36,12],[36,-12],[40,-24],[36,-35],[28,-39],[15,-38],[0,-43]]],
  huashan:   [14,1.1,'wood', [[29,36],[36,31],[36,8],[40,-3],[36,-17],[36,-37,1],[12,-37],[0,-47]]],
  gaibang:   [2.1,1.42,'wood', [[24,39],[38,33],[37,15],[43,6],[38,-15],[40,-31],[28,-36],[16,-40],[0,-37]]],
  mingjiao:  [7,2.27,'clay', [[18,36],[27,42,1],[36,34],[36,14],[44,0,1],[36,-14],[36,-35],[27,-43,1],[14,-38],[0,-44]]],
  kunlun:    [11,1.5,'ice', [[29,36],[39,30],[39,8],[36,-4],[41,-18],[37,-34],[20,-43],[0,-43]]],
  caobang:   [1.6,1.03,'wood', [[31,36],[36,30],[36,13],[40,9],[40,-36],[31,-40],[12,-40],[7,-36],[0,-36]]],
  yaowang:   [4.2,1.12,'hedge', [[24,39],[33,36],[38,29],[41,17],[41,7],[37,-9],[38,-29],[32,-37],[22,-40],[0,-39]]],
  chongsheng:[3.6,1.64,'jade', [[24,36],[35,35],[40,24,1],[37,14],[37,-24],[33,-36],[26,-40,1],[0,-40]]],
  quanzhen:  [8,2.1,'clay', [[16,36],[26,40],[37,33],[40,19],[40,-17],[37,-34],[23,-41],[14,-41],[0,-45]]],
  tangmen:   [13,1.46,'wood', [[19,36],[28,42],[36,34,1],[36,11],[43,4],[43,-8],[36,-15],[36,-35,1],[17,-37],[10,-44],[0,-44]]]
};
const gate=[7.2,36];
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

// Chamfered terraces end in broken shelves instead of a square hillside.
// The polar sectors avoid scanning for the nearest point on every face.
function perimeter(id){
  const [,,,path]=plans[id];
  let last=[0,36];
  const facets=[gate,...path].map(([x,z])=>{
    const [a,b]=last;
    last=[x,z];
    const cross=b*x-a*z;
    return {x,z,nx:(b-z)/cross,nz:(x-a)/cross};
  });
  return (x,z)=>{
    x=Math.abs(x);
    if(x===0&&z===0)return -36;
    const edge=facets.find(p=>p.x*z>=x*p.z)??facets.at(-1);
    return Math.max(x,Math.abs(z))*(1-1/(edge.nx*x+edge.nz*z));
  };
}

export function courtRelief(id){
  const [depth]=plans[id],dist=perimeter(id);
  return (x,z,h)=>{
    x=Math.abs(x);
    const size=Math.max(x,Math.abs(z));
    if(size<=38.82 || size>=68)return h;
    if(z>0&&x<5.3)return 0;
    const d=dist(x,z);
    if(d<=2.5)return 0;
    const ledge=smooth((d-2.5)/5)*smooth((size-38.82)/2);
    const split=.77+.15*Math.sin(.43*x+.18*z)+.08*Math.cos(.96*z-.5*x);
    const ravine=3+6*smooth((d-9)/3.1);
    const drop=id==='yaowang'||id==='mingjiao'?depth*ravine/9:depth*split;
    const approach=z>0?smooth((x-5.3)/4):1;
    return (h-drop*ledge*(1-smooth((size-53)/15)))*approach;
  };
}

export const outerClearance=id=>perimeter(plans[id]?id:'shaolin');

// Mitre the ends of a deck slab at the adjacent runs. Reuse the six
// normals of a box, since the cut faces meet inside the gallery.
function gallerySlab(length,left,right,sign){
  const p=BOX.getAttribute('position').data.slice();
  for(let i=0;i<p.length;i+=3){
    const offset=2.27+sign*3.45*p[i+2];
    p[i]=p[i]*length+offset*(p[i]<0?-left:right);
  }
  return createGeometry3D({positions:p,normals:BOX.getAttribute('normal').data,indices:BOX.index.data});
}

// No extra scene nodes, animation or materials. Foundations, caps and
// timberwork go into the existing single static model of the grounds.
export function courtBoundary(parts,region,low){
  const {id,wall,rock,border,slate,accent}=region;
  const [depth,h,kind,path]=plans[id];
  const wood=kind==='wood',solid=kind==='clay'||kind==='ice';
  const trim=wood?mix(border,0x803c1c,.43):border;
  const cap=kind==='ice'?0xf7fcff:kind==='jade'?wall:trim;
  const base=shade(slate,.73);
  for(const sign of [-1,1]){
    let [a,b]=gate;
    let previous=0;
    for(const [index,[x,z,tower]] of path.entries()){
      const len=Math.hypot(x-a,z-b),dx=(x-a)/len,dz=(z-b)/len;
      const angle=Math.atan2(-dz,sign*dx);
      const box=(y,w,t,d,color,u=.5,out=0)=>parts.push([BOX,
        [sign*(a+(x-a)*u-dz*out),y,b+(z-b)*u+dx*out],[w,t,d],color,[0,angle,0]]);
      const pier=id==='tangmen'||id==='huashan'||id==='wudang';
      const [nx,nz]=path[index+1]??[-a,b];
      const heading=Math.atan2(-dz,dx);
      const start=Math.tan((heading-previous)/2);
      const end=Math.tan((Math.atan2(z-nz,nx-x)-heading)/2);
      previous=heading;
      box(-.21,len+.44,.55,1.9,grad(base));
      if(solid){
        box(h*.5,len+.13,h,.66,grad(wall,.67,1.09));
        box(.25,len+.16,.45,.85,slate);
        box(h-.05,len+.2,.17,.99,trim);
      }else{
        box(.18,len+.11,.32,.63,grad(kind==='hedge'?region.field:slate));
        if(!low&&kind!=='wood')box(h*.62,len+.1,.12,.18,trim);
      }
      box(h+.12,len+.23,.17,solid?1.3:.34,cap);
      if(solid)box(h+.27,len+.13,.15,.52,shade(cap,1.15));
      const spans=Math.ceil(len/(solid?7:low?6.7:5.3));
      for(let i=0;i<spans;i++){
        const u=i/spans;
        box(h*.52,.42,h+.28,.49,grad(wood?trim:slate),u);
        box(h+.33,.53,.17,.58,accent,u);
      }
      if(tower){
        box(1.22,2.57,2.7,2.57,grad(wall),1);
        box(2.91,1.92,.82,1.92,trim,1);
        for(let i=0;i<2;i++)parts.push([PYRAMID,[sign*x,2.96+i*.91,z],[2.57-i*.61,1.02,2.57-i*.61],grad(border),[0,angle+Math.PI/4,0]]);
        box(4.4,.16,.62,.16,accent,1);
      }
      if(pier&&index>0){
        // Projecting galleries with brackets above the ravine.
        // Mount the outer balustrade along the same mitre as the deck.
        const left=index===1?0:start;
        const rim=(offset,y,thick,width,c)=>{
          const shift=.5+offset*(end-left)*.5/len;
          box(y,len+.21+offset*(left+end),thick,width,c,shift,offset);
        };
        parts.push([gallerySlab(len,left,end,sign),[sign*((a+x)/2-dz*2.27),-.06,(b+z)/2+dx*2.27],
          [1,.21,3.45],grad(wood?trim:slate),[0,angle,0]]);
        if(!low)rim(3.76,-.28,.24,.33,base);
        const count=Math.ceil(len/(low?9:7.5));
        for(let i=0;i<count;i++){
          const u=(i/count*(len+3.56*(left+end))-3.56*left)/len;
          box(-3.8,.37,7.6,.39,grad(trim),u,3.56);
          box(.42,.24,.9,.24,trim,u,3.56);
        }
        rim(3.56,.85,.12,.16,cap);
      }
      a=x;b=z;
    }
    // Stacked outcrops anchor the opening on either side of the avenue.
    for(let i=0;i<(low?4:6);i++){
      const n=(i*7+1)%3,at=12+i*(low?7.1:4.7);
      const y=.22+Math.cos(3.1*i)*.32;
      parts.push([crags[n],[sign*at,y,(depth>=12?50:46)+Math.sin(i*2)*1.8],
        [4.56,depth*1.24,3.45],grad(mix(rock,region.summit,n*.11),.39,1.06),[0,i*.93,0]]);
    }
  }
  if(id==='caobang'){
    for(const s of [-1,1]){
      for(let i=0;i<15;i++)parts.push([BOX,[s*25,.42,-40.35-i*.71],[3.86,.19,.69],shade(0x905637,i%2?.95:1.1)]);
      for(const j of [-1,1])for(let i=0;i<4;i++)
        parts.push([BOX,[s*25+j*1.76,.04,-41-i*3],[.28,2.4,.28],trim]);
    }
  }
  if(depth<8)return;
  // The central path stays flat, turning into a causeway in the high passes.
  for(let i=0;i<23;i++)
    parts.push([BOX,[0,.023,38+i*1.13],[5.93,.113,1.11],shade(wood?trim:slate,1+.06*Math.cos(i*2))]);
  for(const s of [-1,1]){
    const x=s*2.88;
    for(let i=0;i<=6;i++){
      const z=37.5+i*4.32;
      parts.push([BOX,[x,.56,z],[.26,1.34,.26],trim],[BOX,[x,1.26,z],[.33,.16,.33],accent]);
      if(i)parts.push(beam([x,1.04,z],[x,1.04,z-4.32],.13,cap,BOX));
    }
  }
}
