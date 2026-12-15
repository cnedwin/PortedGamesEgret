// Seasonal details are batched once when the field is built. They never add
// collision posts or change the scene's cached models and textures.
import {
  Geometry3D, Mesh3D, Texture3D, createGeometry3D, createUnlitMaterial3D
} from '@egret/engine/world3d';

const tau = Math.PI * 2;
const random = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const clamp = x => Math.max(0, Math.min(1, x));

// Four different flowering twigs. Keep the opaque cores and individual
// petal contours through mipmapping. Generation needs no canvas or worker.
let blossoms;
export function bloomMap() {
  if (blossoms) return blossoms;
  const width = 256, data = new Uint8Array(width * width * 4);
  const rnd = random(40103);
  for (let tile = 0; tile < 4; tile++) {
    const origin = 128 * (tile % 2 + width * (tile >> 1));
    function disk(x, y, r, color) {
      const limit = Math.min(125, y+r);
      for (let j = Math.max(2, Math.ceil(y-r)); j <= limit; j++) {
        const extent = Math.sqrt(Math.max(0, r*r-(j-y)**2));
        const high = Math.min(125, x+extent);
        for (let i = Math.max(2, Math.ceil(x-extent)); i <= high; i++) {
          const at = (origin + width*j + i) * 4;
          data[at] = color >> 16;
          data[at+1] = (color >> 8) & 255;
          data[at+2] = color & 255;
          data[at+3] = 255;
        }
      }
    }
    const nodes = [];
    for (let k = 0; k < 17; k++) {
      const a = k * 2.4;
      const dx = Math.sin(a) * (32 + 23*rnd()), dy = Math.cos(a) * (30 + 21*rnd());
      for (let q = 0; q < 44; q++) {
        const t = q / 43;
        const x = 64 + dx*t + 2*Math.sin(7*t+a), y = 65 + dy*t + 3*Math.cos(8*t+a);
        disk(x,y,1.55-t*.88,0x623834);
        if (q > 8 && q%6===1) nodes.push([x,y]);
      }
    }
    for (const [x,y] of nodes) {
      for (let i=0; i<7; i++) {
        const u=x+rnd()*20-10, v=y+rnd()*20-10;
        disk(u,v,2+4*rnd(),i<2 ? 0x627337 : rnd()<.5 ? 0xad445b : 0xd16a84);
      }
    }
    for (const [x,y] of nodes) {
      for (let i=0; i<4; i++) {
        const u=x+rnd()*22-11, v=y+rnd()*22-11, r=.84+rnd()*2.3;
        const color=[0xfff2ea,0xffc8cf,0xf899b2,0xfbb8bf,0xef87a0][Math.floor(rnd()*5)];
        for (let j=0; j<5; j++) disk(u+r*Math.sin(j*tau/5),v+r*Math.cos(j*tau/5),.85*r,color);
        disk(u,v,r*.63,0xe87c61);
      }
    }
  }
  return blossoms = {width,height:width,data};
}

// garden.mjs uses the wood, linen and rock atlas tiles for the stems,
// scattered petals and flower hulls respectively. Read each hull's two
// poles from its UV seam so this follows all three authored LODs.
export function splitCrown(source) {
  const uv = source.getAttribute('uv').data, pos = source.getAttribute('position').data;
  const wood = [], tips = [];
  let bottom;
  for (let i = 0; i < source.vertexCount; i++) {
    if (Math.abs(uv[2*i]-.512) > .0001) continue;
    const v = uv[2*i+1];
    if (v>.975) bottom = 3*i;
    if (v>.525 || v<.523 || bottom===undefined) continue;
    const h = pos[3*i+1] - pos[bottom+1];
    tips.push([(pos[bottom]+pos[3*i])*.5, pos[bottom+1]+h*.5, (pos[bottom+2]+pos[3*i+2])*.5, h]);
    bottom = undefined;
  }
  if (!tips.length) return;
  const ids = source.index.data;
  for (let i=0; i<ids.length; i+=3) {
    if (uv[ids[i]*2+1] < .5) wood.push(ids[i],ids[i+1],ids[i+2]);
  }
  const trunk = new Geometry3D();
  for (const [key, attr] of source.attributes) trunk.setAttribute(key,attr);
  trunk.setIndex(wood);
  return {trunk,tips};
}

export function orchard(root, quality, owned) {
  const map = new Map(), positions=[], uvs=[], colors=[], indices=[];
  const rnd = random(1249);
  function plant(model, holder, young) {
    holder.updateWorldMatrices(true);
    model.traverse(mesh => {
      if (!(mesh instanceof Mesh3D)) return;
      const source=mesh.geometry;
      if (!map.has(source)) {
        const split = splitCrown(source);
        map.set(source,split);
        if (split) owned.push(split.trunk);
      }
      const split=map.get(source);
      if (!split) return;
      mesh.geometry=split.trunk;
      const m=mesh.matrixWorld;
      const size=Math.hypot(m[0],m[1],m[2]);
      for (const [cx,cy,cz,h] of split.tips) {
        const x=m[0]*cx+m[4]*cy+m[8]*cz+m[12];
        const y=m[1]*cx+m[5]*cy+m[9]*cz+m[13];
        const z=m[2]*cx+m[6]*cy+m[10]*cz+m[14];
        const turn=rnd()*tau;
        const layers=quality==='high' ? 3 : 2;
        for (let k=0; k<layers; k++) {
          const angle=turn+k*Math.PI/layers, slope=.72*rnd()-.36;
          const width=h*size*(.93+rnd()*.24), height=h*size*(.62+rnd()*.21);
          const u= Math.floor(rnd()*2)*.5, v=Math.floor(rnd()*2)*.5;
          const sun = .52 + .27 * (cx*.52-cz*.59+cy*.35) + .32*rnd();
          const base=positions.length/3;
          for (const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
            positions.push(x+width*s*Math.cos(angle)+slope*height*t*Math.sin(angle),
              y+t*height+s*height*slope, z+width*s*Math.sin(angle)-slope*height*t*Math.cos(angle));
            const l=Math.max(.16,sun+.38*t);
            colors.push(l,l*(young ? 1.11 : .85),l*(young ? 1.04 : .89));
            uvs.push(u+.25+s*.245,v+.25+t*.245);
          }
          indices.push(base,base+1,base+2,base+2,base+3,base);
        }
      }
    });
  }
  function finish() {
    if(!indices.length) return;
    const geo=createGeometry3D({positions,colors,uvs,indices});
    const texture=new Texture3D(bloomMap(),{colorSpace:'srgb',flipY:false,mipmaps:true});
    const material=createUnlitMaterial3D({map:texture,side:'double',vertexColors:true,alphaMode:'mask',alphaCutoff:.38});
    const flowers=new Mesh3D(geo,material);
    flowers.name='peach-blossoms';
    flowers.castShadow=quality!=='low';
    root.addChild(flowers);
    owned.push(geo,material,texture);
  }
  return {plant,finish};
}

// Ground details share one opaque draw. Low grass and fallen
// petals are placed in world space and stay still when the camera turns.
export function groundCover(data, name, layout, quality) {
  const {positions,indices,colors}=data;
  const rnd=random(378), low=quality==='low', high=quality==='high';
  const vertex=(x,y,z,rgb,lum=1)=>{
    positions.push(x,y,z);
    for (const shift of [16,8,0]) colors.push(clamp(( ((rgb>>shift)&255) / 255 )**2.2*lum));
    return positions.length/3-1;
  };
  const stem=(x,y,z,width,height,dx,dz,color,light)=>{
    const a=vertex(x-width,y,z,color,.35);
    vertex(x+width,y,z-.012,color,.61);
    vertex(x+dx,y+height,z+dz,color,light);
    indices.push(a,a+1,a+2);
  };
  const peach=name==='peach', bamboo=name==='bamboo', snow=name==='snow';
  if (bamboo) {
    // Successively cooler bamboo stands behind the physical line of trees.
    for (let i=0; i<(low?200:480); i++) {
      const a=tau*rnd(), distance=31+15*rnd(), width=.05+.15*rnd();
      const x=distance*Math.cos(a), z=distance*Math.sin(a), lean=2.6*rnd()-1.3;
      const h=9+18*rnd(), color=distance<37 ? 0x526f63 : 0x69857f, tint=.74+.52*rnd();
      const j=vertex(x-width,-.2,z-width*.65,color,1.25*tint);
      vertex(x+width,-.2,z+width*.65,color,1.25*tint);
      vertex(x+lean+width*.6,h,z+lean*.5,color,.58*tint);
      vertex(x+lean-width*.6,h,z+lean*.5,color,.52*tint);
      indices.push(j,j+1,j+2,j,j+2,j+3);
    }
  }
  if (peach) {
    // Narrow banks follow a bend outside the playable radius. The arch at
    // (2,26) crosses the last straight reach, with the deck left clear.
    const stream = (t, side) => {
      const x = 2-33*Math.pow(Math.max(0,-t),2.35)+4*Math.max(0,t)**2;
      const z = 26+17*t+12*Math.min(0,t)**2;
      const yaw = Math.atan2(17+24*Math.min(0,t),77.55*Math.pow(Math.max(0,-t),1.35)+8*Math.max(0,t));
      const width=2.24+.24*Math.sin(22*t)+.113*Math.cos(49*t);
      return [ x+side*width*Math.sin(yaw), z-side*width*Math.cos(yaw) ];
    };
    const n=low?48:90;
    for (let i=0;i<=n;i++) {
      const t=2*i/n-1;
      for (let j=0; j<7; j++) {
        const side=(j-3)/3, [x,z]=stream(t,side);
        const under=Math.abs(t)<.07;
        const tint = j===0||j===6 ? 0x788359 : under ? 0x416462 : j%2===0 ? 0x739c96 : 0x99b3a3;
        const k=vertex(x,.019,z,tint,.82+.27*rnd());
        if(i&&j) indices.push(k-8,k-7,k-1,k-1,k-7,k);
      }
    }
    for(let i=0; i<(low?65:186); i++) {
      const t=2*rnd()-1;
      const [x,z]=stream(t,(rnd()*2-1)*.76);
      if(Math.abs(t)<.07)continue;
      const k=vertex(x,.024,z,0xb0cacc);
      vertex(x+.09+.57*rnd(),.025,z+.038*rnd(),0xe8e9d0);
      vertex(x-.12,.026,z+.04,0xa9ceb2);
      indices.push(k,k+1,k+2);
      const [px,pz]=stream(t,rnd()<.5 ? -.98 : .98);
      for(let j=0;j<5;j++) stem(px+rnd()*.3,.025,pz,.036,.14+.52*rnd(),rnd()*.39-.19,rnd()*.23,0x80954b,.61+.75*rnd());
    }
  }
  if (peach || bamboo) {
    for (const item of layout) {
      if (!['peach','peach2','bamboo','boulder','hut','fence'].includes(item.prop)) continue;
      for (let i=0; i<(item.post?16:6); i++) {
        const angle=rnd()*tau, r=.42+rnd()*2.1;
        const x=item.x+r*Math.sin(angle), z=item.z+r*Math.cos(angle);
        const h=(.11+.45*rnd())*(item.post?.62:1);
        const color=peach ? 0x9daa4e : 0x65843c;
        for (let j=0;j<(high?11:low?4:7);j++) {
          const a=j*2.4+rnd();
          stem(x+rnd()*.33-.16,.009,z+rnd()*.34-.17,.016+.03*rnd(),
            h*(.36+.87*rnd()),h*Math.sin(a),h*Math.cos(a),color,.52+.99*rnd());
        }
      }
    }
  }
  // Break the hard contact between the exposed road and the adjoining
  // scanned soil with stones, torn rushes and leaf litter at the edges.
  const edge={pass:3.2,depot:3.3,citadel:3.8,bamboo:2.1}[name];
  if(edge)for(const side of [-1,1]){
    const field=(x,z)=>bamboo?[x*.9394+z*.3429,-x*.3429+z*.9394]:[x,z];
    const count=low?42:bamboo?64:108;
    const court=name==='citadel',depot=name==='depot';
    for(let i=0;i<count;i++){
      const z0=-19+34*rnd(),x0=edge+(rnd()-.5)*.59;
      for(let j=0;j<(bamboo?3:low?4:7);j++){
        const x=x0+rnd()*.54-.24,z=z0+1.47*rnd()-.74;
        const [px,pz]=field(side*x,z);
        const a=rnd()*tau,len=.016+rnd()*(depot?.146:.073);
        const u=Math.sin(a)*len,v=Math.cos(a)*len,w=depot?.113:.46;
        const tone=court?(rnd()<.58?0x9d5321:0xa57033):depot?0x957045:bamboo?0x768046:0x626044;
        const y=x<edge+.07?.023:.009;
        const k=vertex(px-u,y,pz-v,tone,.63);
        vertex(px-v*w,y+.009,pz+u*w,tone,1.06);
        vertex(px+u,y+.003,pz+v,tone,.7);
        vertex(px+v*w,y,pz-u*w,tone,.92);
        indices.push(k,k+1,k+2,k+2,k+3,k);
      }
      if(!court&&i%2===0)for(let k=0;k<(low?3:7);k++){
        const a=rnd()*tau,h=.036+rnd()**2*(depot?.16:.25);
        const [x,z]=field(side*(edge+.21+rnd()*.61),z0+rnd()*.5-.25);
        stem(x,.012,z,.018,h,.11*Math.cos(a),.13*Math.sin(a),depot?0x906d45:bamboo?0x607941:0x637c4b,1.12);
      }
    }
  }
  if (peach || bamboo || name==='pass' || snow) {
    const count=low?48:peach?99:bamboo?112:212;
    for(let i=0;i<count;i++){
      const a=i*2.4,r=(name==='pass'?18:14)+rnd()*6;
      const px=r*Math.cos(a),pz=r*Math.sin(a);
      if(edge&&Math.abs(bamboo?px*.9394-pz*.3429:px)<edge+1)continue;
      if (peach&&pz>17)continue;
      for(let j=0;j<(low?4:13);j++){
        const x=px+rnd()*1.65-.82,z=pz+rnd()*.73-.36;
        const h=(.11+rnd()*.32)*(snow?.53:1),t=rnd()*tau;
        const color=snow?0xc3cbd6:peach?0x788b43:bamboo?0x466c45:0x687641;
        const dx=h*Math.sin(t),dz=h*Math.cos(t);
        stem(x,.012,z,.011+rnd()*.014,h,dx,dz,color,.65+rnd()*.49);
        if(peach&&j%3===0) {
          const k=vertex(x+dx-.047,h,z+dz,0xffcd4e,.9);
          vertex(x+dx+.042,h+.046,z+dz+.04,0xffe9b0);
          vertex(x+dx+.026,h-.013,z+dz-.039,0xffd777);
          indices.push(k,k+1,k+2);
        }
      }
    }
  }
  if (name==='county') {
    // Wind-blown straw gathering where the cart track meets each store.
    for (const item of layout) {
      if(!['tent','stable','rack','drum','haycart','supplies','banner'].includes(item.prop)) continue;
      for (let i=0;i<(low?3:8);i++) {
        const x=item.x*.85+3*rnd()-1.5, z=item.z*.85+3*rnd()-1.5;
        for (let k=0;k<8;k++) {
          const ox=x+rnd()*.54-.27, oz=z+rnd()*.36-.18;
          const h=.06+rnd()*.26;
          stem(ox,.012,oz,.018,h,-.08+rnd()*.22,h*.84,0xa38257,.69+.55*rnd());
        }
      }
    }
  }
  if (peach || bamboo || name==='palace') {
    const tint=peach ? [0xffdee1,0xffb2c1,0xcf7a88] : bamboo ? [0x9c9b53,0xb6a962,0x625d32] : [0xc7672b,0x9e2c18,0xc99040];
    for(let i=0; i<(peach?74:42); i++) {
      const angle=rnd()*tau, distance=1.4+17*rnd(), x=distance*Math.cos(angle), z=distance*Math.sin(angle);
      for (let j=0;j<(low?6:high?18:12);j++) {
        const a=rnd()*tau, ox=x+6*rnd()-3, oz=z+1.8*rnd()-.9, l=(.03+.052*rnd())*(bamboo?1.85:1);
        const ux=l*Math.cos(a), uz=l*Math.sin(a), w=bamboo?.18:.47;
        const y=bamboo ? .026 : .014, color=tint[Math.floor(rnd()*3)], light=.62+.51*rnd();
        const b=vertex(ox-ux,y,oz-uz,color,light);
        vertex(ox+w*uz,y+.013,oz-w*ux,color,light);
        vertex(ox+ux,y+.008,oz+uz,color,light*.74);
        vertex(ox-w*uz,y,oz+w*ux,color,light*.86);
        indices.push(b,b+1,b+2,b,b+2,b+3);
      }
    }
  }
  if (name==='palace'||name==='citadel'||name==='snow') {
    for (const [x,y,z] of gateLanterns(name)) {
      // Fluted silk, lacquer rings and tassels. The gabled entrance keeps
      // an unobstructed centre lane, with lights only on its flanks.
      const rings=[[-.64,.042,0xbd3322],[-.36,.036,0xad321b],[-.35,.163,0x4f291b],[-.27,.178,0xc88940],
        [-.19,.257,0xfc5422],[.025,.314,0xffd77f],[.19,.268,0xff6325],[.27,.169,0xffac49],[.343,.169,0x48251a],[.357,.024,0x421b12],[1.68,.024,0x51221b]];
      const j=positions.length/3;
      for (const [row,[dy,r,color]] of rings.entries()) for(let k=0;k<10;k++) {
        const a=k*tau/10;
        const id=vertex(x+r*Math.sin(a),y+dy,z+r*Math.cos(a),color,k%2?.83:1);
        if(row){
          const next=j+row*10+(k+1)%10;
          indices.push(id,next,next-10,id,next-10,id-10);
        }
      }
    }
  }
}

function gateLanterns(name) {
  const lanterns=[];
  if(name==='snow')return [[-1.65,3.46,-25.54],[1.65,3.46,-25.54]];
  if(name==='citadel')return [-4.12,-2.7,2.7,4.12].map(x=>[x,3.76,-23.12]);
  for (const sign of [-1,1]) for (const x of [3.8,7.4,10.8,13.36]) lanterns.push([sign*x,6.39,-29.95]);
  return lanterns;
}

// Merge the shafts and fire spill with the existing fog draw. Vertex alpha
// tapers both across and along each volume, keeping the duel lane clear.
export function fieldLight(data, name, look, layout) {
  const {positions,indices,colors}=data;
  const rnd=random(55237);
  function light(x,y,z,rgb,alpha) {
    positions.push(x,y,z);
    for (const shift of [16,8,0]) colors.push((((rgb>>shift)&255)/255)**2.2);
    colors.push(alpha);
    return positions.length/3-1;
  }
  function wash(x,y,z,width,height,a,rgb,alpha,flat=false) {
    const p=light(x,y,z,rgb,alpha);
    for (let j=0;j<14;j++) {
      const u=width*Math.cos(tau*j/14), v=height*Math.sin(tau*j/14);
      light(x+u*Math.cos(a),y+(flat?0:v),z+u*Math.sin(a)+(flat?v:0),rgb,0);
      indices.push(p,p+j+1,p+(j+1)%14+1);
    }
  }
  if(name==='depot'||name==='citadel'||name==='pass'){
    const depot=name==='depot',court=name==='citadel';
    const tone=depot?0x2f2016:court?0xe49842:0x312b17;
    const n=depot?44:28;
    for(const side of [-1,1]){
      // Cart-wheel channels sweep left approaching the depot. At the
      // citadel gates these taper instead into the brass sill inlays.
      const x0=depot?.962:court?3.31:3.12;
      const start=positions.length/3;
      for(let i=0;i<=n;i++){
        const z=-17.9+i/n*34.5;
        const x=side*x0+(depot?.59*Math.sin(z*.27)+.09*Math.sin(z*.89):0);
        const width=court?.054:(.105+.087*rnd());
        const fade=Math.min(1,i/4,(n-i)/4);
        const density=fade*(court?.4:depot?.28:.47)*(.72+.42*rnd());
        const k=light(x-width,.025,z,tone,0);
        light(x,.025,z,tone,density);
        light(x+width,.025,z,tone,0);
        if(k>start)indices.push(k-3,k,k-2,k-2,k,k+1,k-2,k+1,k-1,k-1,k+1,k+2);
      }
    }
  }
  if (name==='county') {
    for (const item of layout) if(item.fire) {
      wash(item.x,.034,item.z,2.81,2.21,0,0xf57125,.19,true);
      for (const a of [0,Math.PI*.5]) wash(item.x,item.fire,item.z,1.17,.88,a,0xff8c36,.36);
    }
  }
  if (name==='palace'||name==='citadel'||name==='snow') {
    for (const [x,y,z] of gateLanterns(name)) wash(x,y,z+.14,1.34,1.43,0,0xff7b23,.39);
    for (const item of layout) if(item.fire) {
      wash(item.x,.034,item.z,4.21,3.81,0,0xfd5c1c,.22,true);
      for (const a of [0,Math.PI*.5]) wash(item.x,item.fire,item.z,1.33,1.75,a,0xff7820,.24);
    }
  }
  if (name==='bamboo'||name==='peach'||name==='county') {
    const [sx,sy,sz]=look.sun.dir, bamboo=name==='bamboo';
    const count = bamboo ? 16 : 7;
    const heading=Math.atan2(sz,sx);
    for (let i=0; i<count; i++) {
      const a = heading + (i%2 ? 1 : -1)*(.67+rnd()*1.24);
      const radius=12+rnd()*9, x=radius*Math.cos(a), z=radius*Math.sin(a);
      const h=bamboo?11:5, w=(bamboo?1.6:2.9)*(.64+.92*rnd());
      const tint=bamboo?0xf6ffd9:0xffd698, opacity=bamboo?.135:.075;
      const start=positions.length/3;
      for (const [k,power] of [[0,0],[.24,.58],[.62,1],[1,0]]) {
        for(const side of [-1,0,1]) {
          const halfWidth=w*(1-k*.75)*side;
          const j=light(x+sx*h*k/sy-halfWidth*Math.sin(heading),h*k,z+sz*h*k/sy+halfWidth*Math.cos(heading),tint,side?0:power*opacity);
          if (j>=start+3 && side!==-1) indices.push(j-4,j-1,j,j-4,j,j-3);
        }
      }
      wash(x,.018,z,w*1.33,w,0,tint,opacity*.86,true);
    }
  }
  if (name==='snow') {
    for (let i=0;i<24;i++) {
      const a=rnd()*tau, r=12+13*rnd();
      wash(r*Math.sin(a),.33+rnd()*.79,r*Math.cos(a),3+5*rnd(),.39+.78*rnd(),-a,0xe8f8ff,.29);
    }
  }
}

// A spray of hanging needles, with snow only on the upper twigs. The three
// tiers share the same little mask. A bough pivots about its left edge.
function pineSpray(snow){
  const width=128,height=96,data=new Uint8Array(width*height*4),rnd=random(4201);
  const dab=(x,y,r,color)=>{
    for(let i=Math.max(1,Math.floor(x-r));i<=Math.min(width-2,x+r);i++)
      for(let j=Math.max(1,Math.floor(y-r));j<=Math.min(height-2,y+r);j++){
        if((x-i)**2+(y-j)**2>r*r)continue;
        const at=4*(i+j*width);
        data[at]=color>>16;data[at+1]=color>>8&255;data[at+2]=color&255;data[at+3]=255;
      }
  };
  const stem=x=>51-14*Math.sin(x*.022);
  for(let x=0;x<124;x++)dab(x,stem(x),3.5-.018*x,0x453e36);
  for(let j=0;j<97;j++){
    const x=rnd()*119,len=(12+24*rnd())*(1-x*.005);
    const side=j<61?-1:1;
    const color=side<0?(rnd()>.54?0x2b443e:0x243735):rnd()>.5?0x557464:0x385853;
    for(let i=0;i<len;i++){
      const u=i/len,dx=x+len*(u*.81-u*u*.28),dy=stem(x)+i*side;
      dab(dx,dy,3.85-2.5*u,color);
      dab(dx+rnd()*6-3,dy+2*side,1.32,color);
    }
  }
  const top=snow?[0xd5e0e3,0x93a8b9,0xfcfaff]:[0x4f6b51,0x374e3e,0x789269];
  for(let x=0;x<120;x++){
    const y=stem(x)+8+6*Math.sin(x*.12)+rnd()*8;
    dab(x,y-6,4+6*rnd(),top[1]);
    dab(x,y,4+6*rnd(),top[0]);
    dab(x,y+4,2+2*rnd(),top[2]);
  }
  return {width,height,data};
}

export function pineGrove(root,name,quality,owned){
  const positions=[],indices=[],colors=[],uvs=[],map=new Map(),rnd=random(617);
  const count=quality==='low'?48:quality==='high'?113:81;
  function plant(model,holder){
    holder.updateWorldMatrices(true);
    model.traverse(mesh=>{
      if(!(mesh instanceof Mesh3D))return;
      const source=mesh.geometry;
      if(!map.has(source)){
        // garden.pine() emits one tube with end caps from y=0 to y=9.94
        // before the old opaque cone shells. Keep just the contiguous stem.
        const p=source.getAttribute('position').data;
        let limit=0;
        while(limit<source.vertexCount&&(p[limit*3+1]<.1||p[limit*3+1]>9.8))limit++;
        const end=source.index.data.findIndex(i=>i>=limit);
        if(end<=0)return;
        const trunk=new Geometry3D();
        for(const [key,attr] of source.attributes)trunk.setAttribute(key,attr);
        trunk.setIndex(source.index.data.slice(0,end-end%3));
        map.set(source,trunk);
        owned.push(trunk);
      }
      mesh.geometry=map.get(source);
      const m=mesh.matrixWorld;
      const start=rnd()*tau;
      for(let j=0;j<count;j++){
        const t=j/count,a=start+j*2.4+.31*rnd(),dx=Math.sin(a),dz=Math.cos(a);
        const length=(1.8+.92*rnd())*(1-t*.79);
        const y=2.41+7.61*t+.24*rnd();
        const dy=-.77+.65*rnd()+1.34*t;
        const w=(.52+.25*rnd())*(1-.34*t);
        const shade=.71+.24*rnd()+.29*t-.15*dz;
        const base=positions.length/3;
        for(const [u,v] of [[0,-1],[1,-1],[1,1],[0,1]]){
          const x=.017*y+length*u*dx+w*.46*v*dz,z=length*u*dz-w*.46*v*dx,h=y+dy*u+w*v;
          positions.push(m[0]*x+m[4]*h+m[8]*z+m[12],m[1]*x+m[5]*h+m[9]*z+m[13],m[2]*x+m[6]*h+m[10]*z+m[14]);
          const k=shade*(.72+.28*u+.28*v);
          colors.push(k,k,k);
          uvs.push(u,.5+.5*v);
        }
        indices.push(base,base+1,base+2,base,base+2,base+3);
      }
    });
  }
  function finish(){
    if(!indices.length)return;
    const texture=new Texture3D(pineSpray(name==='snow'),{colorSpace:'srgb',flipY:false,mipmaps:true});
    const material=createUnlitMaterial3D({map:texture,alphaMode:'mask',alphaCutoff:.34,side:'double',vertexColors:true});
    const mesh=new Mesh3D(createGeometry3D({positions,indices,colors,uvs}),material);
    mesh.castShadow=mesh.receiveShadow=false;
    mesh.name='pine-boughs';
    root.addChild(mesh);
    owned.push(texture,material,mesh.geometry);
  }
  return {plant,finish};
}
