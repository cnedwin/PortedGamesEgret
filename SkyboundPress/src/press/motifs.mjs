// Independent, vertex-coloured meshes. The pendant points up and faces +Z.
// The inkstone's origin is the bottom centre, ready for a collision-box scale.
import { Joinery, sides } from './die.mjs';

const tau=Math.PI*2;
function gem(b,x,y,z,w,h,rim,core,n=8) {
  const first=b.point(x,y,z+.011,core,[.5,.5]);
  for(let i=0;i<n;i++){
    const a=tau*i/n;
    b.point(x+w*Math.cos(a),y+h*Math.sin(a),z,rim,[0,0]);
    b.indices.push(first,first+1+i,first+1+(i+1)%n);
  }
}

export function beadMesh() {
  const b=new Joinery(), segments=18;
  // Narrow neck, swelling ink belly, twin gold lips and a dark undercut.
  const rings=[
    [.02,.096,0x7dfff0],[.47,.086,0x36e6d0],[.72,.065,0x00a99f],[.78,.039,0x006e72],
    [.82,.061,0xfee293],[.94,.057,0xffc13f],[1,.026,0xf4942c],
    [1,-.026,0xbb621b],[.94,-.057,0xffdc61],[.78,-.049,0xf7a43d],
    [.63,-.079,0x0c9e98],[.02,-.092,0x57d6c9]
  ];
  for(let k=0;k<rings.length;k++){
    const [r,z,color]=rings[k];
    for(let i=0;i<segments;i++){
      const a=tau*i/segments,t=Math.cos(a);
      const x=.171*r*Math.sin(a)*(1-.43*t);
      const y=-.045+r*(.24*t+.045-.062*(1-t*t));
      const tint=k<4&&i>10&&i<15&&k===1?0xbafff6:color;
      const j=b.point(x,y,z,tint,[.5+x,.5+y]);
      if(k){
        const next=i+1===segments?j+1-segments:j+1;
        b.indices.push(j-segments,next-segments,j,j,next-segments,next);
      }
    }
  }
  // A seed of gold and a pale reflection above it.
  gem(b,0,-.045,.096,.057,.095,0xffc442,0xfffcc4,4);
  gem(b,-.048,.026,.091,.011,.025,0xbef9f5,0xffffff);
  const last=(rings.length-1)*segments;
  for(let i=1;i+1<segments;i++)b.indices.push(0,i+1,i,last,last+i,last+i+1);
  // Include the front setting in the centre of rotation.
  for(let i=2;i<b.positions.length;i+=3)b.positions[i]-=.0075;
  return b.make();
}

export function wellMesh() {
  const b=new Joinery();
  const bronze=0xe8a44f, edge=0xffdc86;
  // A broad slate well remains almost flush with its vermilion retaining
  // band. The centre reflects the sky instead of reading as a black hole.
  b.piece(0,0,.666,.644,.087,.875,[
    [-.067,.016,0x385864],[-.106,.043,0x344453],[-.125,.057,0x687780],
    [-.125,.084,0x24323d],[-.087,.12,0x495969],[-.041,.136,edge],
    [.072,.158,0xbf3121],[.216,.158,0x861b18],[.249,.154,bronze],
    [.299,.14,0x181c29],[.565,.133,0x303847,'plain',0x161e2a],
    [.605,.149,bronze],[.692,.149,0x562529],[.875,.128,0x202330]
  ],'plain',0x344652,3);
  for(const s of sides)for(const t of sides){
    b.piece(s*.39,t*.39,.125,.124,.02,.994,[
      [.092,.012,edge],[.193,.023,bronze],[.378,.02,0xab5728]
    ],'plain',bronze,1);
  }
  for(const x of [-.225,0,.225]){
    const z=.483;
    b.face([x-.073,.686,z],[x,.755,z],[x,.821,z],[x-.073,.748,z],edge);
    b.face([x,.755,z],[x+.073,.686,z],[x+.073,.748,z],[x,.821,z],edge);
  }
  for(let i=0;i<b.positions.length;i+=3) {
    b.positions[i]/=.982;
    b.positions[i+2]=(b.positions[i+2]-.0015)/.963;
  }
  return b.make();
}
