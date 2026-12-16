// A single opaque sky behind the islands. Only uncovered samples run the sky
// shader. Cloud detail is anchored to height slices, so looking down produces
// parallax as the runner moves between the banks of mist.
import {
  Mesh3D, createSphereGeometry3D, createUnlitMaterial3D, createCustomShader3D
} from '@egret/engine/world3d';
import { rgb } from './mesh.mjs';
import { ridgelines } from './ranges.mjs';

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
    // As the cover camera tilts up the disc clears the title block.
    float cover=uCustom[2].w;
    vec3 light=normalize(vec3(-.326+.272*cover,.041+.124*cover,-1));
    float dist=length(d-light);
    vec3 c=haze;
    if(d.y>-.10) {
        // The upper bank curls while narrow wisps cross the lower limb.
        vec2 p=vec2(d.x+t*.0014,d.y);
        float n=mist(p*vec2(7.,23.)+.7);
        float high=mist(p*vec2(11.,65.)+vec2(t*.007,n));
        float openness=exp(-dist*5.);
        float sunset=smoothstep(-.031,.162,d.y+.068*n);
        vec3 sky=mix(haze,blue,sunset);
        float cloud=smoothstep(.48,.67,n+.07*high-.13*openness);
        vec3 silver=mix(haze,gold,openness*.55);
        sky=mix(sky,silver*.76,cloud*(.78-.46*openness));
        sky+=gold*.28*cloud*(1.-smoothstep(.49,.69,n));
        float radius=ch<.5 ? .041 : .047;
        float disk=1.-smoothstep(radius-.001,radius+.001,dist);
        if(ch>.5) {
            vec2 grid=d.xy*104.;
            float star=smoothstep(.946,1.,hashAir(floor(grid)));
            sky+=gold*star*(1.-smoothstep(.018,.28,length(fract(grid)-.5)))*2.6*(1.-cloud);
            if(ch<1.5) {
                // The lantern river rises under a waxing moon.
                disk*=smoothstep(.044,.046,length(d.xy-light.xy-vec2(.019,.012)));
            } else {
                // Echo the armillary sphere below with two narrow arcs in
                // the vault. The band follows the curve of the sphere.
                float arc=d.y-.046+.19*d.x*d.x-.106*d.x;
                float aurora=exp(-abs(arc)*34.)*(.16+.84*high);
                sky+=vec3(.016,.29,.26)*aurora;
                sky+=gold*.37*(1.-smoothstep(0.,.002,abs(abs(arc+.015)-.006)));
                disk*=.76+.33*n+.3*high;
            }
        }
        sky+=gold*(.52*openness+.49*exp(-dist*18.));
        sky+=gold*(.29*(1.-smoothstep(0.,.002,abs(dist-radius*1.43))));
        sky+=gold*disk*(ch>.5?3.2:6.3);
        float streak=smoothstep(.57,.696,high)*.73;
        sky=mix(sky,silver*(.91+openness*.7),streak);
        c=sky;
    }
    if(d.y<-.005) {
        vec2 cell=(d.xz*(-21./min(d.y,-.005))+uCustom[0].xz+vec2(.47*t,0.))*.056;
        float n=mist(cell);
        float m=mist(cell*2.55+vec2(.01*t,1.4));
        float billow=smoothstep(.26,.72,n*.78+m*.22);
        vec3 overcast=mix(blue*.42,gold,.06+.23*billow);
        vec3 flecks=gold*pow(billow,3.)*.18;
        vec3 sea=mix(haze,overcast+flecks,smoothstep(-.03,.28,-d.y));
        if(d.y<-.1) c=sea;
        else c=mix(c,sea,smoothstep(.005,.10,-d.y));
    }
    return vec4(c,1.);
}`;

export const weather = [
  { haze:0xffb778, blue:0x18668a, glow:[1.82,.74,.23], far:0x214d57, mist:0x739d99 },
  { haze:0xd46771, blue:0x22295c, glow:[1.14,.49,.27], far:0x382856, mist:0x745687 },
  { haze:0x5496b5, blue:0x141f52, glow:[.37,.81,1.34], far:0x164163, mist:0x598fb1 }
];

export function vault(root,chapter) {
  const {haze,blue,glow}=weather[chapter];
  const material=createUnlitMaterial3D({side:'back',fog:false,color:haze});
  material.shader=createCustomShader3D({
    key:'skybound-vault', glsl:air, uniforms:[0,4,7,0,...rgb(haze),chapter,...glow,0,...rgb(blue),0]
  });
  const sky=new Mesh3D(createSphereGeometry3D({radius:267,widthSegments:32,heightSegments:18}),material);
  sky.name='Cloud sea';
  sky.castShadow=sky.receiveShadow=false;
  sky.renderOrder=50;
  root.addChild(sky);
  const peaks=new Mesh3D(ridgelines(chapter,weather[chapter]),createUnlitMaterial3D({vertexColors:true,side:'double',fog:false}));
  peaks.name='Receding ridgelines';
  peaks.castShadow=peaks.receiveShadow=false;
  peaks.renderOrder=40;
  root.addChild(peaks);
  return (x,y,z,time,cover)=>{
    sky.setPosition(x,4+y,z+7);
    peaks.setPosition(0,0,z);
    const u=material.shader.uniforms;
    u[0]=x; u[1]=4+y; u[2]=z+7; u[3]=time; u[11]=cover;
  };
}
