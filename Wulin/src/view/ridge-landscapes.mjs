// Beyond the north wall. Three-dimensional spurs have a different profile
// from the sides, and share one opaque, non-interactive mesh with any bridges,
// torrents or buildings. A separate batched air layer animates over the rock.
import { Mesh3D, InstancedMesh3D, quatFromEuler, createGeometry3D, mergeGeometries3D, createStandardMaterial3D } from '@egret/engine/world3d';
import { strata } from './seat-natural.mjs';
import { BOX, ROD, SPIKE, beam, build, mix, rgb, scatter, shade } from './shapes.mjs';

// Bedrock, weathered top, forest, deciduous foliage, conifer fraction and
// tree height. Both camera presets draw the same silhouettes at the skyline.
const ranges = {
  shaolin:    [0x645442,0xb3946f,0x365843,0xcc6d37,.38,.86],
  wudang:     [0x1f3949,0x4d7c78,0x1a4b44,0x538775,.84,.79],
  emei:       [0x274843,0x75944d,0x226045,0x71ac61,.19,.98],
  huashan:    [0x454d60,0xbec3bc,0x184840,0xad784b,.83,.7],
  gaibang:    [0x655539,0xa89047,0x706334,0xd6942c,.08,.83],
  mingjiao:   [0x70302c,0xe88945,0x5a4d3f,0xd8802c,.29,.54],
  kunlun:     [0x263d5e,0x82adc5,0x4b6f82,0xb8d3df,.93,.62],
  caobang:    [0x355053,0x64977b,0x476f4b,0x83a045,.03,.83],
  yaowang:    [0x334330,0x708743,0x486933,0xa0ba42,.29,.86],
  chongsheng: [0x425660,0x989887,0x38806a,0xe79089,.46,.75],
  quanzhen:   [0x414454,0x838593,0x294243,0x999269,.76,.84],
  tangmen:    [0x242337,0x514960,0x203539,0x5b4267,.53,.87]
};
let fleetGeometry;
const stone=createStandardMaterial3D({vertexColors:true,side:'double',map:strata(),roughness:.98});
const tau=Math.PI*2;
const clamp=x=>Math.min(1,Math.max(0,x));

export function addRange(node,id,low,groups,motion=[]) {
  const colours=ranges[id]??ranges.shaolin;
  if(!Object.hasOwn(ranges,id))return colours;
  const [rock,crest,green]=colours;
  const positions=[],colors=[],indices=[],uvs=[],parts=[];
  const rand=scatter(rock),plant=scatter(green);
  const triangles=(a,b,c,d)=>indices.push(a,b,c,c,d,a);
  function point(x,y,z,tone) {
    const index=positions.length/3;
    positions.push(x,y,z);
    uvs.push((x+z*.54)*.105,y*.072+z*.036);
    colors.push(...rgb(tone));
    return index;
  }

  // Erosion scars follow the fall line. Nearby crags carry forested
  // shelves; distant peaks converge to a blue, low-contrast silhouette.
  function spur(x,z,h,w,taper=.3,snow=2,tone=crest) {
    const distant=z<-68,n=distant?16:26,steps=distant?6:11,phase=tau*rand();
    const alpine=snow<1,cliff=taper<=.26;
    const canPlant=!distant && !alpine && id!=='mingjiao';
    const lean=(rand()-.5)*w*(alpine?1.24:.59);
    const ridges=Array.from({length:n},(_,i)=>{
      const a=i*tau/n+phase;
      const shoulder=.21*Math.sin(a*3)+.16*Math.sin(a*5+phase);
      const split=Math.pow(rand(),2);
      return {a,fold:1+shoulder*.57-split*.23,split,tilt:.05*rand()+.07*Math.cos(a*2)};
    });
    const skirt=mix(rock,green,.31);
    for(let j=0;j<=steps;j++){
      const u=j/steps;
      const breadth=cliff ? (1-.26*u-.33*Math.pow(u,9)) : (1-u*.975)**taper;
      const shelf=.09*Math.sin(phase+u*4.6)+.04*Math.cos(phase*2+j*1.75);
      const base=positions.length/3;
      for(let i=0;i<n;i++){
        const {a,fold,split,tilt}=ridges[i],ca=Math.cos(a),sa=Math.sin(a);
        const bench=.033*Math.sin(phase+j*2.7+ca)+.027*(rand()-.5);
        const step=.06*Math.sin(i*.51+j*2.4)+.033*Math.sin(i*5.2-j*.78);
        const radius=w*breadth*(fold+bench+shelf+step+.22*Math.pow(1-u,3));
        const edge=u*(1-u);
        const y=u*(h+3)-3+h*(tilt*edge*3-.23*split*u*u+.046*(rand()-.5));
        const px=x+ca*radius+lean*u,pz=z+sa*radius*.705;
        // Keep the front lip behind the cascade, even on a wide spur.
        const lip=id==='emei'&&((px>-33&&px<-27.1)||(px>8.5&&px<11.8));
        const ridge=.5+.5*Math.sin(a*3+phase*2);
        const sediment=id==='mingjiao' ? .82+.25*(j%3)*.52 : 1;
        const sun=clamp(.53-.27*ca+.19*ridge-.55*split);
        let colour=shade(mix(skirt,tone,clamp(.16+u*.69)),(.63+sun*.78)*sediment);
        if(alpine){
          const field=clamp((u-snow+.31*ridge-.43*split+step)*8.1);
          const ice=mix(0x5280aa,0xfffdf5,clamp(sun*.89+.32*u));
          colour=mix(colour,ice,field);
        }else if(canPlant){
          const moss=clamp((u-.77)*4+ridge*.54-split);
          colour=mix(colour,shade(green,.79+sun*.77),moss);
        }
        const haze=clamp(.55-y*.067+.08*Math.sin(px*.28)+(distant ? .25:0));
        point(px,y,lip?Math.min(-51.98,pz):pz,mix(colour,id==='tangmen'?0x9684ab:0x92b2c0,haze));
        if(canPlant && !lip && j>=steps-2 && j%2 && i%3===j%3 && sa>.12 && (!low || j===steps)){
          const size=.82+plant()*1.21;
          groups[0].push({point:[px-ca*.16,y-.16,pz-sa*.22],scale:[size*.73,size,size*.83],
            color:rgb(shade(green,.65+.86*plant())),yaw:a});
        }
        if(j) {
          const p=base+i, q=base+(i+1)%n;
          triangles(p-n,p,q,q-n);
        }
      }
    }
    const top=point(x+lean,h,z,alpine?0xfefefe:canPlant?green:tone);
    for(let i=0;i<n;i++)indices.push(top-n+i,top,top-n+(i+1)%n);
  }
  function column(x,z,y,wide,high,deep,c,rot=0){
    parts.push([BOX,[x,y,z],[wide,high,deep],c,[0,rot,0]]);
  }

  // A roof on a distant high point, with a separate lit edge and finial.
  function tower(x,z,y,r,levels=1,roof=0x263940) {
    column(x,z,y-1,r*1.25,2.32,r*1.25,0x686053);
    for(let j=0;j<levels;j++){
      const size=r*(1-j*.06);
      column(x,z,y+size*.32,size*1.03,size*1.13,size*1.03,j%2?0xbca082:0x824b32);
      parts.push([SPIKE,[x,y+size*.94,z],[size,size*.54,size],roof,[0,.24,0]]);
      parts.push([ROD,[x,y+size*.672,z],[size*.99,size*.061,size*.99],0xbc9568]);
      y+=size*.89;
    }
    parts.push([SPIKE,[x,y+r*.45,z],[r*.092,r*.91,r*.092],0xc8a663]);
  }

  // Drooping cables, bridge deck and posts between two actual ridge peaks.
  function span(x1,x2,z,y,drop){
    for(const x of [x1,x2])column(x,z,y-1.25,.48,3.52,.98,0x664537);
    const count=22, step=(x2-x1)/count;
    for(let i=0;i<count;i++){
      const at=k=>[x1+step*k, y-drop*Math.sin(Math.PI*k/count), z];
      const a=at(i),b=at(i+1);
      parts.push(beam(a,b,.21,0x704530,BOX));
      for(const sign of [-1,1]){
        const high=k=>{
          const [x,h]=at(k);
          return [x,h+.92+drop*.76*(k/count-.5)**2,z+sign*.48];
        };
        parts.push(beam(high(i),high(i+1),.092,0x382a27,BOX));
        if(i%2===0)column(a[0],z+sign*.48,a[1]+.53,.091,1.31,.091,0x76523b);
      }
    }
  }

  // A broken veil of water, following the exposed ledges below the lip.
  function falls(x,z,h,width) {
    const n=17;
    const runnels=Array.from({length:n},()=>rand());
    for(let i=0;i<=19;i++){
      const t=i/19;
      for(let j=0;j<n;j++){
        const k=j/(n-1)-.5;
        const y=h*(1-t)+.17*Math.sin(j*3.7);
        const u=x+k*width*(.83+t*t*.7)+Math.sin(t*9)*.14;
        const v=z-Math.exp(-t*18)*4+t*t*1.4+.085*rand()+runnels[j]*.19;
        const foam=clamp(.44-.64*Math.abs(k)+.34*rand()+.42*runnels[j]-.24*Math.sin(t*7));
        const a=point(u,y,v,mix(0x2b666e,0xe6ffff,foam));
        if(i&&j)triangles(a-n-1,a-1,a,a-n);
      }
    }
  }

  function terraces(x,z,levels) {
    const n=39;
    // Vertical stone revetments and flat, alternating herb beds.
    for(let j=0;j<=levels*2;j++){
      const reach=17-Math.floor((j+1)/2)*1.98;
      for(let i=0;i<n;i++){
        const a=tau*i/n;
        const r=reach*(1+.095*Math.sin(4*a)+.06*Math.cos(7*a));
        const y=Math.floor(j/2)*1.63+.14*Math.sin(a*3);
        const color=j%2?0x24301b:(j%4?0x4f9934:0xb39e1a);
        const start=point(x+r*Math.cos(a)+y*.31*Math.sin(x),y,z+r*Math.sin(a)*.74,color)-i;
        if(j) {
          const p=start+i,q=start+(i+1)%n;
          triangles(p-n,p,q,q-n);
        }
      }
    }
    const top=point(x+levels*1.63*.31*Math.sin(x),levels*1.63,z,green);
    for(let i=0;i<n;i++)indices.push(top-n+i,top,top-n+(i+1)%n);
  }

  // Shoreline depth and crossed wakes break up the river. Give the flat
  // surface its own along-stream UVs instead of stretching a box texture.
  function river(){
    const cols=44,rows=20;
    const tide=scatter(99);
    for(let j=0;j<=rows;j++){
      const depth=j/rows;
      for(let i=0;i<=cols;i++){
        const x=(i/cols-.5)*128,z=-45.5-depth*33;
        const tint=mix(0x468681,0x315367,Math.min(1,depth*1.55));
        const streak=.85+tide()*.15+.16*Math.sin(.37*x+.78*z);
        const v=point(x,.31,z,shade(tint,streak));
        uvs[2*v]=x*.055+z*.013;
        uvs[2*v+1]=z*.82+.11*Math.sin(1.33*x)+.26*tide();
        if(i&&j)triangles(v-cols-2,v-cols-1,v,v-1);
      }
    }
  }

  function fleet(){
    const pieces=[],hull=0x4c2e22;
    const box=(x,y,z,w,h,d,c,turn=0)=>pieces.push([BOX,[x,y,z],[w,h,d],c,[0,0,turn]]);
    box(0,.63,0,6.4,.78,1.78,hull);
    box(-.85,1.31,0,2.8,.72,1.23,0x844732);
    box(-.85,1.72,0,3.25,.13,1.71,0x30292b);
    for(const side of [-1,1]){
      box(side*3.67,.92,0,1.66,.87,1.72,hull,.34*side);
      box(side*3.67,1.39,0,1.74,.12,1.79,0xb1814e,.34*side);
      box(0,1.07,side*.91,6.46,.126,.089,0xbf845e);
      const h=side>0?8.1:6.3,bx=side*1.97;
      box(bx,1.32+h*.5,0,.137,h+1,.137,hull);
      pieces.push(beam([bx,1.76+h,0],[side*4,1.28,0],.047,hull,BOX));
      for(let j=0;j<7;j++){
        const t=j/6,run=(h-1.08)/6,y=2.11+run*j;
        const x=bx-.28+t*.36,z=-.17+.47*Math.sin(t*2.5);
        const w=3.42-.84*t;
        box(x,y,z,w,run+.044,.12,side>0?0xeacfa0:0xb99b6b);
        box(x,y-.5*run,z+.097,w+.26,.068,.082,hull);
      }
    }
    const ships=new InstancedMesh3D(fleetGeometry??=build(pieces),stone,4);
    ships.castShadow=ships.receiveShadow=ships.pickable=false;
    const fleet=[[-38,-61,.84],[-27,-53,1.12],[9,-58,1.03],[23,-52,.7]];
    const q=new Float32Array(4),point=[0,0,0];
    const drift=time=>{
      for(let i=0;i<fleet.length;i++){
        const [x,z,r]=fleet[i],t=time*.063+i*.592;
        point[0]=x+4.76*Math.sin(t);point[1]=.045*Math.sin(t*17);point[2]=z+.92*Math.sin(t*1.4);
        ships.setTransformAt(i,point,quatFromEuler(q,0,.25*Math.sin(t*1.27),.016*Math.sin(t*14)),r);
      }
    };
    drift(0);
    motion.push(drift);
    return ships;
  }
  // Long, low secondary ridges in the haze. The outer two wrap towards
  // the camera so the silhouette still works when the player turns it.
  const flat=id==='caobang'||id==='gaibang';
  for(let i=0;i<10;i++){
    const x=(i-4.5)*20+6*rand(),z=-85+12*rand()+Math.max(0,Math.abs(x)-63)*.81;
    const snow=id==='kunlun'||id==='chongsheng';
    spur(x,z,flat?8+rand()*4:9+rand()*12,15+rand()*13,snow ? .83:.49,snow ? .64:2);
  }
  switch(id){
    case 'wudang':
      for(const [x,h,w] of [[-47,16,8],[-38,17,6],[-29,12,6.4],[-10,8,6],[12,14,7],[24,20,4],[29,17,6]]){
        spur(x,-61,h,w,.26,2,green);
      }
      for(const [x,h,w] of [[-25,10,2.2],[-19,6,3.9],[-33,7.4,2.5],[18,13,2.1],[22.4,12.8,1.7],[14.6,8.8,3.2]]){
        spur(x,-54,h,w,.22,2,green);
      }
      tower(-29,-61,11.35,1.45,2,0xd7a739);
      tower(12,-61,13.3,1.6);
      span(-38,-29,-58.9,9.8,1.8);
      break;
    case 'emei':
      for(const [x,h] of [[-45,19],[-31,14.5],[-17,10],[8,14],[20,17],[35,13]]){
        spur(x,-60,h,12,.16,2,green);
      }
      // Lower outcrops break up the continuous rim below the falls.
      for(const [x,h,w] of [[-39,11,6],[-35.6,7.8,3.8],[-24.5,8.2,3.7],[-18,5.2,3.5],[6,9.2,3.2],[14.9,11,3.6],[20,7.6,3]]){
        spur(x,-52.5,h,w,.23,2,green);
      }
      falls(-31,-51,13.8,2.9);
      falls(-28.6,-51.4,13.6,.82);
      falls(10,-51.6,13.5,1.65);
      break;
    case 'kunlun':
      for(const [x,h,w] of [[-47,19,14],[-32,16,11],[-25,9,12],[-11,15,15],[2,10,10],[13,16,9],[23,21,14],[37,13,11]]){
        spur(x,-59+5*rand(),h,w,.72,.62);
      }
      break;
    case 'tangmen':
      for(const x of [-49,-40,-19,4,18,31])spur(x,-57,13+rand()*6,6.8,.17);
      span(-42,-18,-55,12.5,3.1);
      span(3,18,-55,12.4,4.7);
      break;
    case 'huashan':
      for(let j=0;j<12;j++)spur(j*7-47,-58+rand()*7,9+rand()*13,4.6,.37);
      break;
    case 'mingjiao':
      for(const [x,h,w] of [[-42,21,10],[-26,13,9],[-17,8,7],[1,15,10],[12,10,6],[28,18,11]]){
        spur(x,-58,h,w,.119);
        spur(x+w*.61,-52,h*.74,w*.42,.14);
      }
      break;
    case 'caobang':
      river();

      break;
    case 'gaibang':
      for(let i=0;i<12;i++){
        const x=i*6-43,z=-53-rand()*8,y=1+rand()*2;
        column(x,z,y,5,y*2,4.6,0xdbb97d);
        parts.push([SPIKE,[x,y*2+1.1,z],[4.8,2.7,4.8],0x917745,[0,Math.PI/4,0]]);
      }
      break;
    case 'yaowang':
      terraces(-39,-61,7);
      terraces(-16,-64,5);
      terraces(11,-59,6);
      terraces(34,-65,7);
      break;
    case 'shaolin':
      for(const x of [-42,-23,-4,15,34])spur(x,-65,10+rand()*5,14,.21);
      tower(-30,-53,1.2,2.25,6);
      tower(11,-54,1.2,1.88,5);
      break;
    case 'chongsheng':
      for(const x of [-36,-30,-25])tower(x,-54,1.1,x===-30?1.85:1.42,7,0xab9259);
      spur(14,-57,10,12,.4,2,green);
      break;
    case 'quanzhen':
      for(let i=0;i<8;i++)spur(i*12-50,-60+rand()*8,9+rand()*9,8.1,.51);
      tower(-30,-52,1,1.55,6);
      break;
  }
  const mountains=createGeometry3D({positions,colors,uvs,indices}).computeNormals();
  const mesh=new Mesh3D(parts.length?mergeGeometries3D([mountains,build(parts)]):mountains,stone);
  mesh.castShadow=mesh.receiveShadow=mesh.pickable=false;
  node.addChild(mesh);
  if(id==='caobang')node.addChild(fleet());
  return colours;
}
