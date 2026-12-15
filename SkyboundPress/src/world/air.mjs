// A single opaque sky behind the islands. Only uncovered samples run the sky
// shader. Cloud detail is anchored to height slices, so looking down produces
// parallax as the runner moves between the banks of mist.
import {
  Mesh3D, createSphereGeometry3D, createUnlitMaterial3D, createCustomShader3D
} from '@egret/engine/world3d';
import { rgb, tint, mix, randomSource, Brush } from './mesh.mjs';

const air = `
float hashAir(vec2 p) {
    vec3 q = fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    q += dot(q,q.yzx + 19.19);
    return fract((q.x+q.y)*q.z);
}
float mistNoise(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hashAir(i),hashAir(i+vec2(1,0)),f.x),
               mix(hashAir(i+vec2(0,1)),hashAir(i+vec2(1)),f.x),f.y);
}
float mist(vec2 p) {
    mat2 turn=mat2(1.58,1.34,-1.34,1.58);
    float x=mistNoise(p)*.51;
    p=turn*p; x+=mistNoise(p)*.265;
    p=turn*p; x+=mistNoise(p)*.14;
    p=turn*p; x+=mistNoise(p)*.085;
    return x;
}
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
    vec3 d=normalize(worldPosition-uCustom[0].xyz);
    float t=uCustom[0].w, ch=uCustom[1].w;
    vec3 haze=uCustom[1].rgb;
    vec3 gold=uCustom[2].rgb;
    vec3 blue=uCustom[3].rgb;
    vec3 light=normalize(vec3(-.326,.056,-1));
    float dist=length(d-light);
    vec3 glow=gold*exp(-3.4*dist);
    vec3 c;
    if(d.y>-.10) {
        vec2 p=d.xz/(max(0.,d.y)+.15)+vec2(t*.006,0.);
        float n=mist(p*1.72);
        float high=mist(vec2(d.x,d.y*4.)*13.+vec2(t*.012,2.6));
        vec3 sky=mix(haze,blue,smoothstep(-.065,.10,d.y));
        sky=mix(sky,mix(haze,blue,.19),smoothstep(.45,.7,n)*.62);
        if(ch>.5) {
            vec2 grid=d.xy*237.;
            float star=smoothstep(.977,1.,hashAir(floor(grid)));
            sky+=gold*star*(1.-smoothstep(.013,.36,length(fract(grid)-.5)))*3.;
        }
        sky+=glow*(.71+.23*n);
        sky+=.37*gold*smoothstep(.51,.77,high)*(.27+exp(-dist*3.6));
        float radius=ch>.5 ? .044 : .032;
        sky+=gold*.17/(dist*23.+.15);
        sky+=gold*(1.-smoothstep(radius-.0015,radius+.0015,dist))*(ch>.5?3.5:8.);
        c=sky;
    }
    if(d.y<-.005) {
        vec2 cell=(d.xz*(-21./min(d.y,-.005))+uCustom[0].xz+vec2(.47*t,0.))*.056;
        float n=mist(cell);
        float m=mist(cell*2.55+vec2(.01*t,1.4));
        float billow=smoothstep(.26,.72,n*.78+m*.22);
        vec3 overcast=mix(blue*.32,haze,.05+.35*billow);
        vec3 flecks=gold*pow(billow,3.)*.24;
        vec3 sea=mix(haze,overcast+flecks,smoothstep(-.03,.28,-d.y));
        if(d.y<-.1) c=sea;
        else c=mix(c,sea,smoothstep(.005,.10,-d.y));
    }
    return vec4(c,1.);
}`;

export const weather = [
  { haze:0xe7ac68, blue:0x166780, glow:[1.42,.64,.2], far:0x235267, mist:0x58888f },
  { haze:0x905783, blue:0x1a2d62, glow:[.74,.67,.42], far:0x493e70, mist:0x655480 },
  { haze:0x5d93ba, blue:0x112952, glow:[.55,.95,1.18], far:0x295679, mist:0x5c89ac }
];

export function vault(root,chapter) {
  const {haze,blue,glow,far}=weather[chapter];
  const material=createUnlitMaterial3D({side:'back',fog:false,color:haze});
  material.shader=createCustomShader3D({
    key:'skybound-vault', glsl:air, uniforms:[0,4,7,0,...rgb(haze),chapter,...glow,0,...rgb(blue),0]
  });
  const sky=new Mesh3D(createSphereGeometry3D({radius:267,widthSegments:32,heightSegments:18}),material);
  sky.name='Cloud sea';
  sky.receiveShadow=false;
  sky.renderOrder=50;
  root.addChild(sky);
  const cliffs=new Brush(), roll=randomSource(23943+chapter);
  // Draw each range as a continuous corrugated escarpment, progressively
  // further into the warm haze. Their crown, gullies and foothills share
  // vertices so no cracks open as the sun passes behind them.
  for(let layer=0;layer<3;layer++) {
    const depth=151+layer*39;
    const offset=layer*1.892, count=640;
    const wave=(x,n)=>Math.sin(x*n+offset);
    const profile=a=>{
      const peak=.48*wave(a,13.27)+.32*wave(a,24.66)+.21*wave(a,48.3)+.09*wave(a,87.62);
      const gap=Math.exp(-((a+.28)**2)*18);
      const height=1+layer*6+peak*13+Math.sin(9*a+offset)*3-19*gap;
      return height;
    };
    const line=mix(far,haze,.014+layer*layer*.066);
    const base=mix(weather[chapter].mist,haze,.035+layer*.074);
    const ink=Array.from({length:count+1},()=>roll());
    cliffs.sheet(count,5,(u,v,i)=>{
      const a=(u-.5)*3.5;
      const cliff=profile(a)+1.35*ink[i];
      const x=a+.054*v*Math.sin(a*12+offset);
      const d=depth+2.8*wave(a,35)+wave(a,88)-11*v;
      const steep=profile(a+.016)-profile(a-.016);
      const light=.94+.04*ink[i]+.091*Math.tanh(steep*.26);
      const col=tint(line,light);
      const point=[Math.sin(x)*d,cliff*(1-v)-72*v, -Math.cos(x)*d];
      return [point,mix(col,base,Math.min(1,1.9*v))];
    });
  }
  const peaks=new Mesh3D(cliffs.finish(),createUnlitMaterial3D({vertexColors:true,side:'double',fog:false}));
  peaks.name='Receding ridgelines';
  peaks.receiveShadow=false;
  peaks.renderOrder=40;
  root.addChild(peaks);
  return (x,y,z,time)=>{
    sky.setPosition(x,4+y,z+7);
    peaks.setPosition(0,0,z);
    const u=material.shader.uniforms;
    u[0]=x; u[1]=4+y; u[2]=z+7; u[3]=time;
  };
}
