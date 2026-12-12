// The open north side of the court looks across a tidal gorge. Its three
// depth planes live behind the stonework and share the title sky material.
import {Batch,random} from './batch.mjs';

export function stormBank(parent,sky,z,low){
  const back=new Batch(1024),rng=random(374115);
  const edge=(x,y,d)=>[x,y,z-d+Math.max(0,Math.abs(x)-26)*.45];
  for(const [x,u] of [[-68,-26],[-26,26],[26,68]])
    back.face([0,0,2],[edge(x,-1,31),edge(u,-1,31),edge(u,33,31),edge(x,33,31)]);
  // Overlapping crests, finer points along the waterline. Leave a notch
  // between them to frame the solar drum from the causeway.
  for(const tier of [0,1]){
    const depth=tier?21:26;
    let a,b;
    const peaks=low?227:344;
    for(let i=0;i<=peaks;i++){
      const x=116*(i/peaks-.5)+.16*rng();
      const f=Math.min(1,Math.max(0,(Math.abs(x)-(tier?7:5))*.074));
      const tooth=Math.abs(Math.sin(x*.32+tier*2.41+.65*Math.sin(x*.43)));
      const height=(tier?.73:2.7)+2.5*tooth+1.18*Math.sin(x*.68)+.56*Math.cos(x*1.43)+
        .35*Math.sin(x*3.73+Math.cos(x*12.43))+.52*rng();
      const d=depth+1.65*Math.sin(x*.29+tier*4.1);
      const c=edge(x,.49+height*f,d),e=edge(x,-1,d);
      if(i)back.face([tier,0,3],[b,e,c,a]);
      a=c;b=e;
    }
  }
  const mesh=back.mesh(parent,sky,'Moon pass');
  mesh.renderOrder=8;
}

// Two curved falls occupy the gap beyond the rail, not the walkable court.
// A smaller channel follows each side of the stair to join the same tide.
export function spill(b,fx,x,z,h,w){
  const height=h+.72;
  for(let i=0;i<5;i++){
    const p=(k,side)=>{
      const t=k/5;
      return [x+side*w*(.57-.17*t+.12*t*t),h-height*t*t,z+.45+w*.54*t];
    };
    b.face([0,0,4],[p(i+1,-1),p(i+1,1),p(i,1),p(i,-1)],
      [[0,1-(i+1)/5],[1,1-(i+1)/5],[1,1-i/5],[0,1-i/5]]);
  }
  seaFog(fx,x,z+w*.69,w*2.32,2.78);
}

export function seaFog(fx,x,z,w,h){
  fx.face([0,0,4],[[x-w,-.36,z+1.22],[x+w,-.36,z+1.22],[x+w,h,z-.64],[x-w,h,z-.64]]);
}

export const tempest=`
vec4 moonPass(vec3 p,vec2 uv){
  float t=uCustom[3].w;
  float dawn=uCustom[1].z;
  float flash=uCustom[0].y;
  vec2 q=p.xy;
  vec2 current=vec2(-t*.078,t*.019);
  float wind=grain(q*vec2(.137,.39)+current);
  float veil=grain(q*vec2(.18,.96)+vec2(1.7*wind,wind)+current*1.61);
  float foam=smoothstep(.24,.79,veil*.41+wind*.59);
  float lowMist=1.-smoothstep(.14,4.6,p.y-2.1*foam);
  vec3 vapor=mix(vec3(.076,.186,.247),vec3(.26,.184,.13),dawn);
  if(vColor.b>2.5){
    // At this distance only the high rock faces catch moonlight. Two
    // wind speeds keep the cloud line separate from the actual crags.
    vec2 bed=vec2(q.x+p.z*.72,q.y*.37);
    float cuts=grain(bed*vec2(3.4,6.31)+q.y*.17);
    float ridge=grain(bed*vec2(1.23,.87)+cuts*.56);
    float striae=grain(bed*vec2(7.64,5.12)+ridge*1.74);
    float stone=ridge*.46+.31*striae+.23*cuts;
    float crest=smoothstep(.71,1.,uv.y+.15*(striae-.5));
    vec3 cliff=mix(vec3(.006,.023,.039),vec3(.003,.013,.026),vColor.r);
    cliff*=.57+stone*.72;
    cliff+=vec3(.049,.077,.104)*smoothstep(.43,.76,stone)*(.15+flash+.37*crest);
    cliff+=vec3(.014,.024,.041)*crest*striae*striae;
    float spray=grain(q*vec2(.73,2.71)+vec2(-.41*t,wind));
    float mist=1.-smoothstep(.03,2.1,abs(q.y-.47-1.45*wind-1.3*veil-.42*spray));
    cliff+=vapor*(.11+.54*foam)*(.39*mist+.27*lowMist)*(.47+.53*spray);
    cliff+=vapor*(1.-vColor.r)*(.116+.19*lowMist);
    cliff=mix(vec3(.013,.042,.079),cliff,smoothstep(-.42,1.54,q.y+ridge*.47));
    return vec4(cliff,1.);
  }
  // A large moon partly eclipsed by the ritual wheel. Clouds flow over
  // the disc and flash from behind, independently of the attack telegraph.
  vec2 sky=q*vec2(.105,.27)+current*.62;
  float cloud=field(sky+vec2(0.,wind*1.49));
  float curl=grain(sky*4.83+vec2(cloud,wind)*1.68);
  float dirt=grain(sky*12.+curl*1.13);
  float weight=.47*cloud+.24*wind+.19*curl+.1*dirt;
  float r=length(q-vec2(0.,5.26));
  float disk=1.-smoothstep(5.21,5.32,r);
  float edge=smoothstep(.24,.51,weight)*(1.-smoothstep(.51,.71,weight));
  float path=exp(-.059*r);
  vec3 light=mix(vec3(.28,.56,.88),vec3(1.,.44,.14),dawn);
  vec3 skyColor=mix(vec3(.002,.006,.021),light, .047+.22*path+.073*edge);
  skyColor+=light*(.23+flash)*path*(.41+.97*edge);
  skyColor*=1.-.88*smoothstep(.27,.69,weight);
  if(disk>0.){
    float face=field(q*vec2(.56,.73))+.16*grain(q*4.61);
    vec3 moon=mix(vec3(.82,1.24,1.55),vec3(1.52,1.21,.59),dawn);
    skyColor=mix(skyColor,moon*(.56+.42*face+.21*smoothstep(4.6,5.31,r)),disk);
  }
  // A low, distant cordillera catches the cold edge of the storm.
  float gap=smoothstep(3.1,13.8,abs(q.x));
  float fold=field(vec2(q.x*.28,2.1));
  float crest=gap*(.57+8.61*fold+1.58*grain(vec2(q.x*1.54,.156)))+.26;
  float bank=1.-smoothstep(-.07,.18,q.y-crest);
  vec3 farRock=vec3(.012,.039,.073)+vapor*(.032+.21*wind+.27*veil);
  skyColor=mix(skyColor,farRock,bank*(.83-.24*foam));
  float shroud=smoothstep(.37,.68,weight);
  skyColor*=1.-disk*(.71*shroud+.23*foam);
  skyColor+=light*(.076+.17*path)*edge*(.22+.41*curl);
  skyColor*=mix(.57,1.,smoothstep(.13,.82,path));
  skyColor*=1.-.46*disk*smoothstep(4.27,5.39,r);
  skyColor+=vapor*(.27+.46*foam)*lowMist;
  return vec4(skyColor,1.);
}
`;
