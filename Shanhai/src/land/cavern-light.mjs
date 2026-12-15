// Material passes shared by all of Luwu. Slots 0–3 are time, danger,
// and the player's x/z. Slot 4 restores warm daylight after victory.
import {createLambertMaterial3D,createCustomShader3D,createUnlitMaterial3D} from '@egret/engine/world3d';
import {responseShader,gustShader} from './surface-response.mjs';
import {weather} from './weather.mjs';

const stone=responseShader+`
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  float t=uCustom[0].x, clear=1.-.72*uCustom[0].y;
  vec3 view=normalize(uCameraPosition.xyz-p);
  vec2 q=p.xz+p.y*vec2(.29,.57);
  // Break axis-aligned interpolation up at two different scales. Suppress
  // sub-pixel flecks before they become sparkling dots across the chamber.
  vec2 strata=q*mat2(.83,.56,-.56,.83);
  float grainSize=max(fwidth(q.x),fwidth(q.y));
  float vein=grain(strata*vec2(.94,2.27));
  float grit=mix(grain(q*mat2(9.2,-6.1,6.1,9.2)+vein*.68),.5,smoothstep(.032,.093,grainSize));
  vec3 c=lit.rgb*(.76+.33*vein+.15*grit);
  if(uv.x>1.5){
    bool bridge=uv.x>7.;
    vec2 loc=uv-vec2(bridge?10.:4.,0.);
    float r=bridge?abs(loc.x):length(loc);
    // Mineral beds fold along a broad fault. Use one continuous profile for
    // the shelf and its dark lip so flat basins never wrap to a white band.
    float basin=grain(strata*vec2(.164,.26)+.096*vein);
    float bed=grain(q*mat2(.29,-.59,.36,.74)+.63*basin+.12*vein);
    float bank=.58*basin+.28*bed+.16*r+.042*vein;
    float depth=smoothstep(.27,.81,bank);
    float ridge=bank-.535+.012*(grit-.5);
    float lime=ink(ridge,.0045)*(.18+.82*bed)+.44*ink(ridge+.065,.0025)*vein;
    float ledge=smoothstep(-.027,.006,ridge)-smoothstep(.009,.086,ridge);
    float patina=grain(strata*vec2(3.6,6.9)+vec2(.43*vein,.91*bed));
    c*=mix(vec3(.23,.38,.54),vec3(.77,1.18,1.08),depth)*(.74+.41*patina);
    c+=vec3(.048,.122,.085)*(lime+.57*ledge)+vec3(.003,.021,.031)*(1.-depth);
    // Broken glints on the wet face, including the two amber gate lanterns.
    vec2 cell=q/4.61;
    float seed=dice(floor(cell)),age=fract(t*.36+seed);
    float ring=length(fract(cell)-.5+vec2(.23,.19)*(seed-.5));
    float wave=ink(ring-age*.34,.003)+.47*ink(ring-age*.34+.043,.002);
    float skim=grain(q*mat2(.84,2.13,-.68,3.35)+vec2(.11*t,.19*t)+vein*.29+bed*.91);
    float wet=(.24+.76*(1.-depth))*clear;
    float spread=abs(loc.x-.24*view.x+.096*(skim-.5));
    float amber=1.-smoothstep(.018,.19,abs(spread-.34));
    float reach=1.-smoothstep(.04,.91,loc.y+.87);
    c+=vec3(.042,.38,.47)*wet*(wave*(1.-age)+smoothstep(.55,.93,skim)*bed*patina);
    if(bridge){
      float seam=abs(fract(uv.y*1.27+.028*(vein+grit))-.5);
      c=mix(c,lit.rgb*vec3(1.1,.93,.94)*(.77+.37*patina),.67);
      c*=1.-.56*smoothstep(.439,.5,seam);
      c+=vec3(.139,.071,.023)*ink(r-.85,.013);
    }else{
      // Narrow calcite-filled faults branch where adjacent strata meet.
      // A dark groove and its displaced glint give each vein a raised lip.
      float fault=bed+.127*(vein-.5)+.033*(patina-.5)-.53;
      float trace=basin+.14*bed+.018*grit-.6;
      float cut=ink(fault,.009)*smoothstep(.17,.61,basin);
      float seam=ink(trace,.005)*(1.-smoothstep(.02,.25,abs(fault)));
      float bead=ink(fault-.017,.004)*patina*smoothstep(.24,.69,basin);
      float fleck=grain(q*mat2(39.2,-22.7,18.8,43.2)+2.4*patina);
      float nearDetail=1.-smoothstep(.008,.029,grainSize);
      c*=1.-.43*cut-.38*seam+.26*(fleck-.5)*nearDetail;
      c+=vec3(.132,.165,.136)*(bead+.42*seam*vein);
      c+=vec3(.037,.118,.103)*smoothstep(.71,.95,grit)*vein*patina;
      c+=vec3(.71,.301,.082)*amber*reach*wet*(.11+.79*skim*skim);
    }
    if(uCustom[3].w>0.)c=groundResponse(c,p.xz,uCustom[3],vec3(.24,.95,.92),grit,bridge?0.:1.-depth,clear);
    c*=1.-.52*smoothstep(.82,.99,r+.092*(bed-.5));
  }else{
    // Fade the tips that cross the sight line. Only exterior speleothems
    // use this branch, never the floor or the silhouettes of combatants.
    if(p.y>.29&&p.z>uCustom[0].w+.24){
      vec3 fromHero=p-vec3(uCustom[0].z,1.,uCustom[0].w);
      vec3 gap=fromHero-view*dot(fromHero,view);
      float keep=smoothstep(1.86,3.87,length(gap));
      if(keep<.999&&dice(floor(gl_FragCoord.xy))>keep)discard;
    }
    float rim=pow(max(0.,1.-abs(dot(view,n))),2.);
    float deposit=grain(vec2(q.x+q.y*.74,p.y*3.13)+vein*.52);
    c*=.7+.43*deposit;
    c+=vec3(.031,.16,.14)*rim*(.53+grit);
    c+=vec3(.071,.19,.14)*smoothstep(.76,.9,deposit)*vein;
    if(vColor.g>1.||vColor.r>1.)c=vColor.rgb*(.43+.66*vein+.43*rim);
    if(vColor.r>vColor.b*2.5)c+=vec3(.27,.091,.017)*(rim+.25)*vein;
  }
  return vec4(c,1.);
}`;

const water=`
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  float t=uCustom[0].x;
  vec2 q=p.xz;
  float depth=grain(q*.147);
  float wave=grain(q*vec2(.83,2.87)+vec2(t*.19,.13*t));
  float eddy=grain(q*vec2(1.79,6.1)-vec2(.23*t,wave+.21*t));
  vec3 c=mix(vec3(.002,.009,.029),vec3(.009,.156,.172),depth*depth);
  vec2 warp=q*mat2(.98,1.47,-.48,1.23)+vec2(1.74*wave,.86*eddy);
  float thread=abs(sin(warp.x+t*.49+sin(warp.y))+sin(warp.y*1.2-t*.51+sin(warp.x)));
  c+=vec3(.023,.123,.134)*(1.-smoothstep(.02,.29,thread))*depth*eddy;
  // Droplets fall at independent times from an unseen canopy. Rings die
  // inside their cell, so a single sample suffices even on low settings.
  vec2 cell=q/5.2, center=fract(cell)-.5;
  float seed=dice(floor(cell));
  float age=fract(t*.38+seed);
  float d=length(center+.17*vec2(seed-.5,dice(floor(cell)+7.)-.5))+.012*(wave-.5);
  float ring=ink(d-age*.38,.006)+.51*ink(d-age*.38+.046,.004);
  c+=vec3(.092,.6,.69)*ring*(1.-age)*(.3+.63*seed);
  c+=vec3(.042,.239,.27)*smoothstep(.54,.77,eddy*wave)*(.23+1.27*depth);
  c+=vec3(.25,.14,.05)*uCustom[1].x*depth;
  return vec4(c,1.);
}`;

const airVertex=`
out float vGlow;
vec3 customVertex(vec3 p,vec3 local,vec3 normal,vec2 uv,vec4 color){
  float t=uCustom[0].x;
  vec2 gap=p.xz-uCustom[0].zw;
  vGlow=1.-smoothstep(310.,1210.,dot(gap,gap));
  if(color.b<.5){
${gustShader}
    float age=fract(color.r+t*(.09+color.g*.11));
    p.x+=.55*sin(t*.81+61.*color.r);
    p.y+=age*(2.3+color.g*2.);
    p.z+=.27*cos(t+.32+32.*color.g);
    vGlow*=smoothstep(0.,.24,age)*(1.-smoothstep(.56,1.,age));
  }
  return p;
}`;
const air=`
in float vGlow;
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  vec2 q=uv-.5;
  float t=uCustom[0].x, clear=1.-.86*uCustom[0].y;
  vec3 c;
  if(vColor.b>2.5){
    float radius=length(q*vec2(1.8,1.));
    float lock=ink(radius-.256,.015)+ink(.86*abs(q.x)+abs(q.y)-.156,.014);
    float curtain=grain(vec2(uv.x*42.,uv.y*3.-t*1.68));
    float k=lock+.13+.58*curtain*curtain+.86*exp(-uv.y*13.);
    c=vec3(.72,.28,.062)*k*(1.-smoothstep(.4,1.,uv.y));
  }else if(vColor.b>1.5){
    float x=uv.x+vColor.r+.018*sin(t*.54+uv.y);
    float veil=.6+.21*sin(x*31.+t*.27)+.095*sin(x*78.-t*.4)+.078*cos(x*107.);
    float density=smoothstep(0.,.14,uv.y)*(1.-smoothstep(.64,1.,uv.y));
    float fall=1.-smoothstep(.0,.49,abs(q.x));
    c=mix(vec3(.097,.364,.295),vec3(.49,.28,.089),uCustom[1].x)*density*veil*fall*fall*clear*vColor.g;
  }else{
    float r=dot(q,q);
    float glow=max(0.,1.-4.*r);
    if(vColor.b<.5)c=vec3(.38,1.36,1.67)*glow*glow*clear;
    else{
      float flicker=.89+.11*sin(t*2.79+p.x);
      c=mix(vec3(.022,.39,.62),vec3(1.,.29,.027),vColor.r);
      c*=glow*glow*(.18+1.1/(1.+110.*r))*flicker;
    }
  }
  return vec4(c*vGlow,1.);
}`;

export function cavernLight(){
  function make(key,glsl,lit=false,vertex){
    const mat=(lit?createLambertMaterial3D:createUnlitMaterial3D)({
      vertexColors:true,side:'double',...(vertex?{blending:'additive',fog:false}:{})
    });
    if(lit)mat.environmentIntensity=0;
    mat.shader=createCustomShader3D({key:'luwu-'+key,glsl:weather+glsl,glslVertex:vertex});
    return mat;
  }
  return {stone:make('stone',stone,true),water:make('water',water),air:make('air',air,false,airVertex)};
}
