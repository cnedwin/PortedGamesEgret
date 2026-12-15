import { Brush, TAU, signs, mix, tint } from './mesh.mjs';
import { createCustomShader3D, createUnlitMaterial3D } from '@egret/engine/world3d';

export function cascade(ch) {
  const b=new Brush();
  const cold=[0x72d9de,0x908bdf,0x39d9fa][ch], warm=[0xfaf7d0,0xffaa84,0xb0fbff][ch];
  for(let i=0;i<11;i++) {
    const offset=Math.cos(i*3.7),drop=16+Math.sin(9*i)*3;
    b.sheet(3,11,(u,v)=>{
      const point=[(i+u*1.12-5.5)*.247+.2*v*Math.sin(i+6*v),-.17-drop*v*v,4.91+3.22*v+offset*.22];
      return [point,tint(mix(cold,warm,.5+.45*offset),.55+.45*u)];
    });
  }
  const material=createUnlitMaterial3D({vertexColors:true,side:'double',alphaMode:'blend',depthWrite:false});
  material.shader=createCustomShader3D({
    key:'millrace',
    glsl:`vec4 customFragment(vec4 c,vec3 p,vec3 n,vec2 uv){
        float f=sin(p.x*13.0+sin(p.z*7.0)+p.y*.85+uCustom[0].x*5.);
        float glint=smoothstep(.53,1.,sin(p.x*22.+p.y*2.1+uCustom[0].x*9.));
        return vec4(c.rgb*(1.14+.23*f+glint*.27),(.68+.12*f)*smoothstep(-18.,-6.,p.y));}`
  });
  return {geometry:b.finish(),material};
}

export function kite(ch) {
  const b=new Brush();
  const hue=[0xc54e31,0xff8e37,0x28aca9][ch],ink=0x244568, paper=0xffe1a1;
  for(const s of signs) {
    const wing=(u,v)=>{
      const y=.46+u*.38-Math.sin(u*Math.PI)*.24;
      const depth=(1-u)**.7*.86+.13;
      return [s*(u*1.95+.12*v),y-v*depth,.3*Math.sin(Math.PI*u)+.18*v];
    };
    b.sheet(15,7,(u,v,i,j)=>[wing(u,v),j===0 || i===12 || j===7?ink:i>11 || j<3 ? hue:paper]);
    b.rod(wing(.02,.12),wing(1,0),.027,ink,.014,4);
    b.oval(s*.57,.1,.315,.16,.146,.07,ink,8,5);
    b.oval(s*.57,.14,.367,.084,.07,.04,paper,7,5);
    b.sheet(2,18,(u,v,i,j)=>[[s*(.08+v*.83+.2*Math.sin(6*v)+u*.156),-.36-v*(s>0?2.5:1.91),.12+.38*Math.sin(9*v)],j%5===1?paper:hue]);
  }
  b.oval(0,.12,0,.18,.66,.17,ink);
  b.oval(0,.63,0,.13,.17,.135,hue);
  return b.finish();
}

export function flock() {
  const b=new Brush(), ink=0x172c42, down=0xe1d5bb;
  for(let i=0;i<5;i++) {
    const x=i*3.58,y=Math.sin(i*.77)*1.24,z=1.28*Math.abs(i-2)-.49*Math.cos(i);
    // Long legs folded behind the bird and a short arched neck. The
    // underside of each wing remains visible even at the top of its beat.
    b.rod([x,y,z-.92],[x,y,z+.29],.028,ink,.16,5);
    b.rod([x,y,z+.29],[x,y+.19,z+.52],.16,down,.079,5);
    b.rod([x,y+.19,z+.52],[x,y+.13,z+.95],.085,ink,.01,4);
    for(const s of signs) {
      b.sheet(6,2,(u,v,j,k)=>{
        const curve=.42*Math.sin(u*3.5)+.27*u;
        return [[x+s*u*1.45,y+curve-v*.31*(1-u*u),z-u*.47+.39-v*.77*(1-u*u)],
          j>=4 || k===2 ? ink : k===0 ? down : 0x809198];
      });
    }
  }
  return b.finish();
}

export function lanterns() {
  const b=new Brush();
  for(let i=0;i<8;i++) {
    const a=i*TAU/8;
    b.sheet(1,3,(u,v)=>{
      const r=(.33+.08*Math.sin(v*3.14)),t=a+u*TAU/8;
      return [[r*Math.cos(t),v*1.03,r*Math.sin(t)],mix([4.5,1.45,.36],[1.04,.139,.055],v)];
    });
  }
  b.rod([0,-.04,0],[0,.01,0],.34,0xe39a52,.34,8);
  return b.finish();
}

// The paper tails deform from the bridle outward. For the flock each local
// span is folded around its own root, in phase-shifted pairs.
export function wind(flock) {
  const mat=createUnlitMaterial3D({vertexColors:true,side:'double'});
  mat.shader=createCustomShader3D({
    key:flock?'egret-wings':'swallow-tails',
    glslVertex:flock?`
      vec3 customVertex(vec3 worldPosition,vec3 p,vec3 n,vec2 uv,vec4 color){
        float bird=floor(p.x/3.58+.5);
        float lift=max(0.,abs(p.x-bird*3.58)-.16);
        worldPosition.y+=sin(uCustom[0].x*3.14+bird*1.71-lift*.66)*lift*.66;
        return worldPosition;
      }`:`
      vec3 customVertex(vec3 worldPosition,vec3 p,vec3 n,vec2 uv,vec4 color){
        float tail=max(0.,-p.y-.36);
        float phase=uCustom[0].x*3.71+tail*3.1+p.x*.7;
        worldPosition.x+=tail*.15*sin(phase);
        worldPosition.z+=tail*.19*cos(phase);
        return worldPosition;
      }`
  });
  return mat;
}
