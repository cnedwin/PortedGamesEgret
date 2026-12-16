// The path and the garden share one static mesh. The tiny strips below have
// no underside: they sit over a real stone, a mortar bed or level garden soil.
import { createGeometry3D } from '@egret/engine/world3d';
import { BOX, mix, scatter, shade } from './shapes.mjs';

const tau = Math.PI * 2;
function surface(points,indices,strip=false) {
  const normals=[],uvs=[];
  for(const [x,,z] of points) {
    normals.push(0,1,0);
    uvs.push(.5+x*.36,strip ? (.15+.7*(Math.floor(uvs.length/6)%2)) : .5+z*.44);
  }
  // All strips face up, including the returns on a broken edge.
  for(let i=0;i<indices.length;i+=3){
    const [a,,b]=points[indices[i]], [c,,d]=points[indices[i+1]], [e,,f]=points[indices[i+2]];
    if((d-b)*(e-a)<(c-a)*(f-b)) [indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
  }
  return createGeometry3D({positions:points.flat(),normals,indices,uvs});
}

// A crack starts at the mortar and dwindles to a hairline inside the slab.
const faults=[1,-1].map(direction=>surface([
  [-.074,0,0],[.082,0,0],[.27,0,.29],[.36,0,.3],[.11,.2,.47],[.17,.2,.48],
  [.46,.6,.73],[.51,.6,.72],[.59,1,1],[.31,.25,.25],[-.36,1,.51],
].map(([x,y,z])=>[direction*x,y,z]),[0,1,2,1,2,3,2,3,4,3,4,5,4,5,6,5,6,7,6,7,8,2,9,10]));
const leaf = surface([[-.58,.2,0],[-.24,.41,-.45],[.17,.48,-.37],[.54,1,.07],
  [.1,.68,.47],[-.26,.38,.31],[-.04,0,0]],[0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);
const offset = scatter(417);
const lichen = Array.from({length:3},()=>{
  const outline=[[0,1,0]],faces=[];
  for(let i=0;i<7;i++){
    const a=tau*i/7,r=.42+offset()*.58;
    outline.push([Math.cos(a)*r,0,Math.sin(a)*r]);
    faces.push(0,i+1,(i+1)%7+1);
  }
  return surface(outline,faces);
});
// Asymmetrical verge, dark at the curb, broken into tufts at the grass.
// Opposite sides use the same strip turned end for end.
function verge(count) {
  const outline=[],faces=[];
  for(let i=0;i<=count;i++) {
    const u=2*i/count-1,k=outline.length;
    const s=.27+.21*Math.sin(i*.65)+.25*offset();
    outline.push([0,0,u],[s,.64,u],[s+.03+offset()*.49,1,u]);
    if(i>0) for(const j of [k,k+1]) faces.push(j-3,j-2,j,j-2,j,j+1);
  }
  return surface(outline,faces,true);
}
const longEdge=verge(55),shortEdge=verge(24);
const fringe = surface([
  [-.38,0,-.08],[-.95,.66,.04],[-.14,0,.19],
  [-.19,0,.11],[.08,1,.51],[.22,0,.1],
  [.18,0,.06],[.83,.63,-.26],[.48,0,.26],
  [.06,0,.19],[.34,.7,-.88],[.22,0,-.01],
],[0,1,2,3,4,5,6,7,8,9,10,11]);

// All distances use the paving coordinates. Texture variants and geometry
// are deterministic, without disturbing the scatter sequence of the stones.
export function weatherPaving(parts,region,start=0) {
  const random=scatter(2101);
  const ice=region.id==='kunlun', dry=region.id==='mingjiao';
  const petals=region.id==='emei'||region.id==='tangmen';
  const moss=ice ? 0xf6fdff : dry ? 0xb36b31 : mix(region.field,0x89963a,.51);
  const field=mix(region.field,region.earth,.41);
  const fleck=ice ? 0xeaf9ff : petals ? 0xf5aec2 : region.id==='wudang' ? 0x98aa61 : 0xe4a247;
  const add=(shape,x,y,z,w,h,d,tint,turn=0)=>parts.push([shape,[x,y,z],[w,h,d],tint,[0,turn,0]]);
  const count=parts.length;
  for(let i=start;i<count;i++) {
    const [slab,[x,y,z],[w,,d],color]=parts[i];
    if(slab===BOX || Math.hypot(x,z+7.7)<3)continue;
    const court=z<-11&&Math.abs(x)<9;
    const face=y+.015;
    const side=random()<.5?-1:1;
    if(random()<(court ? .22 : .108)&&w>.64) {
      add(faults[i%2],x+(random()-.5)*w*.54,face+.0025,z-side*d*.48,
        .19+random()*.12,.001,d*(.22+random()*.37),
        {foot:shade(color.top,.38),top:shade(color.top,.84)},side>0?0:Math.PI);
    }
    if(random() < (court ? .34 : .145)){
      const k=x+side*w*.477, v=z+(random()-.5)*d*.67;
      const mark=mix(moss,color.top,random()*.47);
      for(let j=0;j<2;j++){
        add(lichen[(i+j)%3], k-side*.043*j,face+.003+j*.0015,v+j*.107,
          .045+random()*.044,.001,.219-j*.124,{foot:mix(mark,color.top,.33),top:mark},-side*.18);
      }
    }
  }
  const edge={foot:shade(region.earth,.56),top:shade(field,1.065)};
  for(const side of [-1,1]){
    add(longEdge,side*2.87,.007,12.5,.63,.009,23.5,edge,side>0?0:Math.PI);
    for(const end of [-1,1]) {
      for(const row of [-11.5,-.5,10.5,21.5]){
        const start=row<-10?9:3;
        add(shortEdge,side*(start+34)/2,.005,row+end*.875,.39,.006,(34-start)/2,edge,-end*Math.PI/2);
      }
    }
    // A few narrow blades break up the bare strip between lanterns.
    if (!ice) for(let i=0;i<26;i++) {
      const z=-10+random()*44;
      if ([-.5,10.5,21.5].some(row=>Math.abs(z-row)<1.12)) continue;
      const blades={foot:shade(region.earth,.52),top:shade(moss,1.41)};
      for(let j=0;j<3;j++) {
        add(fringe,side*(2.94+random()*.28),.016,z+j*.128,
          .12+random()*.08,.091+random()*.113,.148,blades,random()*tau);
      }
    }
    for(let i=0;i<18;i++) {
      // Wind traps in the steps, beside the lamps and along the low walls.
      const apron=i<5, lane=i>=5&&i<11;
      const x=side*(apron ? .8+random()*7.37 : lane ? 3.73+random()*16 : 1.66+random()*.44);
      const z=apron?-16+random()*4.29:lane?[-.5,10.5,21.5][i%3]+.35*(i%2?1:-1):-4.5+random()*38;
      const base=apron ? .09 : lane ? .055 : .084;
      const amount=ice?2:4;
      for(let j=0;j<amount;j++){
        const size=(petals ? .094 : .105)+random()*.122;
        const dx=(random()-.5)*(lane||apron?1.42:.52),dz=(random()-.5)*(lane ? .48 : 1.19);
        const tone=mix(fleck,ice||petals?0xfffcdf:0x98511c,random()*.79);
        add(leaf,x+dx,base+.004+j*.0006,z+dz,size,.009,size*(petals ? .69 : .48),
          {foot:shade(tone,.59),top:tone},random()*tau);
      }
    }
  }
}
