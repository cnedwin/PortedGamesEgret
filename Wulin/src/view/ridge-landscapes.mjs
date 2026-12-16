// Beyond the north wall. Three-dimensional spurs have a different profile
// from the sides, and share one opaque, non-interactive mesh with any bridges,
// torrents or buildings. Nothing here requires a frame callback or an image.
import { Mesh3D, createGeometry3D, mergeGeometries3D } from '@egret/engine/world3d';
import { BOX, ROD, SPIKE, beam, build, mix, rgb, scatter, shade, toon } from './shapes.mjs';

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
const stone=toon({side:'double',normalScale:.28,roughness:.97});
const tau=Math.PI*2;
const clamp=x=>Math.min(1,Math.max(0,x));

export function addRange(node,id,low,groups) {
  const colours=ranges[id]??ranges.shaolin;
  if(!Object.hasOwn(ranges,id))return colours;
  const [rock,crest,green]=colours;
  const positions=[],colors=[],indices=[],uvs=[],parts=[];
  const rand=scatter(rock),plant=scatter(green);
  const triangles=(a,b,c,d)=>indices.push(a,b,c,c,d,a);
  function point(x,y,z,tone) {
    const index=positions.length/3;
    positions.push(x,y,z);
    uvs.push((x+z*.7)*.34,y*.17);
    colors.push(...rgb(tone));
    return index;
  }

  // Correlated folds run from foot to summit. Taper controls the height
  // of the shoulders: cliffs keep a broad shelf; glaciers split into teeth.
  function spur(x,z,h,w,taper=.3,snow=2,tone=crest) {
    const distant=z<-68, n=distant?15:25,steps=distant?7:11,phase=tau*rand();
    const lean=(rand()-.5)*w*(snow<1?1.36:.37);
    const jagged=snow<1 || id==='huashan' || id==='quanzhen';
    const canPlant=!distant && snow>1 && id!=='mingjiao';
    const folds=Array.from({length:n},()=>.68+rand()*.55);
    for(let j=0;j<=steps;j++){
      const u=j/steps;
      const breadth=(1-u*(jagged ? .87:.989))**taper;
      const r=w*breadth*(1+Math.sin(phase+j*1.8)*.08);
      const base=positions.length/3;
      for(let i=0;i<n;i++){
        const a=i*tau/n+phase;
        const radius=r*folds[i]*(.81+rand()*.37);
        const t=u+(.48-rand())*.7/steps;
        const crag=.13+.8*Math.abs(Math.sin(a*2+phase))+.17*Math.cos(j+a*3);
        const y=t*(h+3)-3-u*(jagged ? .195:.091)*h*crag;
        const sediment=id==='mingjiao'?(.85+.22*Math.sin(j*2.28)):1;
        const grain=(.46+.58*rand()+.91*(folds[i]-.88))*sediment;
        const color=shade(mix(rock,tone,clamp(t*.85+(j===steps ? .33:0))),grain);
        const cap=clamp((t-snow+(folds[i]-.92)*1.61)*10);
        const px=x+Math.cos(a)*radius+lean*u+Math.sin(j*.86+phase)*w*.044,pz=z+Math.sin(a)*radius*.73;
        const face=mix(color,mix(0x406396,0xfffdf5,clamp(grain-.2)),cap);
        const haze=clamp(.67-y*.061+.143*Math.sin(px*.31));
        point(px,y,pz,mix(face,id==='tangmen'?0xb5a5be:0xb3ced4,haze));
        // Plant on actual shelf vertices. Separate random streams keep the
        // low and high geometry identical when thinning the tree line.
        if(canPlant && j>=steps-3 && i%4===j%4 && Math.sin(a)>.23 && (!low || j%2===1)){
          const size=.82+plant()*1.27;
          groups[0].push({point:[px-Math.cos(a)*.28,y-.15,pz-Math.sin(a)*.37],scale:[size*.68,size,size*.74],
            color:rgb(shade(green,1.16*plant()+.57)),yaw:a});
        }
        if(j) {
          const p=base+i, q=base+(i+1)%n;
          triangles(p-n,p,q,q-n);
        }
      }
    }
    const top=point(x+lean,h*1.009,z,snow<1?0xfefefe:tone);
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

  function junk(x,z,r) {
    const hull=0x4c2e22;
    column(x,z,.85,8*r,.95*r,2*r,hull);
    column(x-1.5*r,z,1.67*r,2.9*r,1.1*r,1.61*r,0x966039);
    for(const side of [-1,1]){
      const h=(side>0?8.1:6.3)*r, bx=x+side*r*1.97;
      column(bx,z+r,1.7+h*.5,.18,h+1,.18,hull);
      parts.push(beam([bx,1.7+h,z+r],[x+side*r*4,1.28,z+r],.062,hull,BOX));
      for(let j=0;j<8;j++){
        const t=j/7,y=1.75*r+(h-.93)*t;
        const u=bx-1.45*r+t*.72*r,v=z+Math.sin(t*3.14)*.88*r;
        const w=(3.26-.61*t)*r;
        const a=point(u,y,v,side>0?0xb45024:0xe6bc78);
        point(u+w,y,v+.14,0xffebae);
        if(j)triangles(a-2,a-1,a+1,a);
        column(u+w*.5,v+.18,y,w,.084,.09,hull);
      }
    }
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
      tower(-29,-61,11.35,1.45,2,0xd7a739);
      tower(12,-61,13.3,1.6);
      span(-38,-29,-58.9,9.8,1.8);
      break;
    case 'emei':
      for(const [x,h] of [[-45,19],[-31,14.5],[-17,10],[8,14],[20,17],[35,13]]){
        spur(x,-60,h,12,.16,2,green);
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
      column(0,-62,.26,128,.13,33,0x518c92);
      for(let i=0;i<104;i++)column(rand()*108-54,-48-rand()*26,.34,rand()*6+.5,.018,.12,0x97c9bf);
      for(const [x,r] of [[-38,.84],[-27,1.12],[9,1.03],[23,.7]])junk(x,-55+rand()*6,r);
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
  return colours;
}
