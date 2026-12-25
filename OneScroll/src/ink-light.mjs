import {
  Mesh3D, PlanarReflection3D, createPlaneGeometry3D, createStandardMaterial3D,
  createUnlitMaterial3D, createCustomShader3D, linearColor3D
} from '@egret/engine/world3d';

// Keep the wash in the scene's linear light pass. Egret still handles coverage,
// z ordering, material variants, shadow comparisons and presentation.
const grain = `
float hashPaper(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float wash(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hashPaper(i),hashPaper(i+vec2(1,0)),f.x),
             mix(hashPaper(i+vec2(0,1)),hashPaper(i+vec2(1,1)),f.x),f.y);
}
`;
export const inkFinish = grain + `
// This pass only sees World3D. The Play lettering and interaction layer are
// composited later, so neither contours nor atmospheric colour reach the UI.
float density(vec3 c){ return dot(c,vec3(.24,.65,.11)); }
vec3 customPost(vec3 c, vec2 uv) {
  vec2 texel=uFlags.zw, paper=uv/texel;
  float grain=hashPaper(paper)-.5;
  float sizing=wash(paper*vec2(.104,.23))-.5;
  vec2 d=texel*(1.03+.40*sizing);
  vec3 east=sceneColor(uv+vec2(d.x,.22*d.y));
  vec3 west=sceneColor(uv-vec2(d.x,.22*d.y));
  vec3 north=sceneColor(uv+vec2(-.26*d.x,d.y));
  vec3 south=sceneColor(uv-vec2(-.26*d.x,d.y));
  vec3 average=(east+west+north+south)*.25;
  float mid=density(c);
  // Leave the light side of the boundary clear. Let pigment pool only
  // on the darker side, with a broken edge where the paper is coarse.
  float contour=smoothstep(.012,.12,density(average)-mid);
  float edge=smoothstep(.04,.54,abs(density(east-west))+abs(density(north-south)));
  // Reuse the wash samples for local contrast on stone, fabric and roof tiles.
  // Limit the correction on silhouettes and preserve the portrait defocus.
  if(uPostCustom[0].w<.5) c+=clamp(c-average,vec3(-.06),vec3(.06))*.36*(1.-edge);
  else c=mix(c,average,.074*(1.-edge));
  c*=1.-(.29+.24*sizing)*contour-.092*edge;
  vec3 eye=unprojectDepth(uv,rawDepth(uv));
  vec4 view=vec4(eye,1.);
  // In the journal, dab in the distant quay at a larger brush size.
  // The focus boundary follows depth, leaving the brush, sash and silk crisp.
  float behind=-eye.z-uPostCustom[0].w;
  if(uPostCustom[0].w>.5 && behind>.7) {
    vec2 radius=texel*clamp((behind-.7)*.57,.0,3.25);
    vec2 skew=radius*vec2(1.,-1.);
    vec3 soft=sceneColor(uv+radius)+sceneColor(uv-radius)+sceneColor(uv+skew)+sceneColor(uv-skew);
    soft=(soft*.25+average)*.5;
    c=mix(c,soft*.91+vec3(.040,.036,.031),.91*smoothstep(.7,3.9,behind));
  }
  float across=dot(uPostCustom[1],view);
  float height=dot(uPostCustom[2],view);
  float z=dot(uPostCustom[3],view);
  float time=uPostCustom[0].x, evening=uPostCustom[0].y;
  float distanceToScene=max(0.,-eye.z-uPostCustom[0].z);
  float ridge=smoothstep(1.,10.,distanceToScene);
  // Cool ink in reflected shadows, stone and milk-white paper in light.
  float dark=1.-smoothstep(.016,.225,mid);
  c=mix(c,vec3(density(c)),.08+dark*.08);
  c=c*mix(vec3(1.055,1.01,.94),vec3(.94,1.02,1.085),dark)
      +vec3(.010,.014,.018)*dark;
  // Unproject into the game instead of painting mist over the lens. The
  // mist disappears in front of the hero and moves behind nearby objects.
  float drift=wash(vec2(across*.23+z*.08-time*.061,z*.29+height*1.57));
  float bank=1.-smoothstep(.06,1.56,abs(height-.47+.93*(drift-.5)));
  float mist=ridge*bank*(.029+.101*drift)*(1.-smoothstep(29.,42.,-eye.z));
  vec3 air=mix(vec3(.76,.80,.72),vec3(.32,.35,.49),evening);
  c=mix(c,air,mist);
  // The setting sun catches the tops and right edges of distant trees.
  float glow=1.-smoothstep(.03,.56,length((uv-vec2(.76,.91))*vec2(.71,1.)));
  c+=vec3(1.,.60,.26)*glow*glow*(.067-.038*evening)*smoothstep(.75,8.,distanceToScene);
  c*=1.+.068*grain+.088*sizing;
  return c;
}
`;

export const stoneGrain = createCustomShader3D({ key:'scroll-stone', glsl:grain + `
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv) {
  vec2 q=vec2(p.x+.57*p.z,p.y+.83*p.z);
  float tide=wash(q*1.73);
  float bleed=wash(q*5.9+.53*tide)*.53 + wash(q*19.)*.32 + wash(q*63.)*.15;
  float patina=smoothstep(.39,.81,tide+.19*bleed) * (1.-smoothstep(-.05,1.34,p.y));
  vec3 c=lit.rgb*(.52+.65*bleed+.28*tide);
  // Broken mineral edges on stepped stone, and moss in the splash zone.
  float upward=smoothstep(.21,.89,n.y);
  float sunward=max(0.,dot(n,vec3(.71,.66,-.23)));
  c*=1.+.17*upward+.13*sunward*bleed;
  c=mix(c,c*vec3(.50,.76,.51),patina*.77);
  float scratch=smoothstep(.68,.86,bleed);
  c+=vec3(.087,.070,.046)*scratch*(.34+.66*upward);
  c*=mix(vec3(1.),vec3(.71,.78,.80),1.-smoothstep(.01,.32,p.y+.11*tide));
  return vec4(c,lit.a);
}` });

// Long saw marks, pooled stain at the nails, and separate planks. Use the
// world position so the bridge can grow with no texture stretching.
export const cedarGrain = createCustomShader3D({ key:'scroll-cedar', glsl:grain + `
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  vec2 q=p.xz;
  float board=floor((1.62-q.y)*2.158);
  float tint=hashPaper(vec2(board,.7));
  float knot=length((q-vec2(tint*1.5-.8,1.42-board*.464))*vec2(1.7,5.5));
  float line=q.y*32.+tint*8.+wash(q*vec2(1.8,5.))*.61+exp(-knot*knot)*1.43;
  float streak=wash(vec2(q.x*1.9,line));
  float fibres=wash(vec2(q.x*3.6,line*3.1));
  float stain=mix(.62,.98,smoothstep(.24,1.06,knot));
  vec3 wood=lit.rgb*(.63+.38*streak+.24*fibres+.30*tint)*stain;
  return vec4(mix(lit.rgb,wood,smoothstep(.74,.97,n.y)),lit.a);
}` });

function materialForSurface(water, texture, reflection) {
  const material = createStandardMaterial3D({
    color:water ? 0x397979 : 0xffffff, map:texture, roughness:water ? .52 : .86,
  });
  material.reflectionMap = reflection.texture;
  // The textured river and flagstones share a single reflected view per district.
  // Apply the reflection inside the material so each brushstroke breaks it differently.
  material.reflectionStrength = 0;
  material.shader = createCustomShader3D({ key:water?'scroll-river':'scroll-puddles',
    glsl:grain+`
    vec4 customFragment(vec4 lit, vec3 p, vec3 normal, vec2 uv) {
      vec2 q=p.xz;
      float t=uCustom[0].x;
      vec3 mirrorPoint=p;
      float height=max(.01,uCameraPosition.y-p.y);
      mirrorPoint.y+=2.*(uCustom[1].y-p.y)*height/(height+2.1);
      vec4 h=uViewProjection*vec4(mirrorPoint,1.);
      vec2 coord=vec2(-.5,.5)*h.xy/h.w+.5;
      vec3 c=lit.rgb;
      `+(water ? `
      // Three scales of broken horizontal brushwork. The same wind drives
      // reflected eaves, long emerald troughs and the wake of the scull.
      float channel=uCustom[1].x;
      vec2 flow=q*vec2(.77,3.5)+vec2(-.097,.16)*t;
      float swell=wash(flow);
      float longWave=wash(q*vec2(1.45,9.)+vec2(-.26,.34)*t+swell*.82);
      float small=wash(q*vec2(3.7,34.)+vec2(.37,-.66)*t+longWave*1.45);
      vec2 fromBoat=q-vec2(1.99+.11*sin(t*.34),-3.15);
      float reach=length(vec2(fromBoat.x-.31*fromBoat.y,fromBoat.y*.46));
      float wake=sin(reach*26.-t*3.4)*exp(-abs(reach-.72)*4.5)*channel;
      float wave=.38*longWave+.36*small+.26*swell+wake*.085;
      float chop=wave-.5;
      vec2 shift=vec2(chop+(small-.5)*.23,small-.5)*vec2(.088,.034);
      // The lane and quay each use a single mirror. Reproject from each
      // surface onto that mirror plane before disturbing its coordinates.
      vec3 sky=texture(uReflectionMap,clamp(coord+shift,.003,.997)).rgb;
      float shore=mix(min(abs(q.y+6.84),abs(q.y+10.1)),min(abs(q.y-1.43),abs(q.y+9.)),channel);
      float skyPath=exp(-pow(abs(q.x-.82+.36*q.y+chop*1.65),2.)*.83);
      float fleck=smoothstep(.637,.81,wave+.046*small);
      float sheen=smoothstep(.55,.73,small+.15*(swell-.5));
      float fresnel=1.-clamp(normalize(uCameraPosition.xyz-p).y,0.,1.);
      vec3 bed=mix(vec3(.006,.063,.091),vec3(.060,.347,.346),.14+wave*.81);
      c=mix(bed,sky*vec3(.923,.978,.949),clamp(.303+.27*fresnel-.20*chop,.29,.81));
      // Narrow broken lamp tracks continue out from the vaulted quay.
      float trail=abs(abs(q.x+3.75+chop*.94+.138*(q.y+4.4))-1.16);
      float lantern=exp(-trail*6.1)*channel*(1.-smoothstep(.6,4.45,abs(q.y+3.86)));
      c+=vec3(1.,.421,.095)*lantern*(.058+.34*sheen+.8*fleck);
      c+=vec3(1.,.667,.321)*skyPath*(.023+.062*sheen+.267*fleck)
         +vec3(.115,.171,.157)*fleck+max(0.,wake)*vec3(.052,.126,.13);
      c+=vec3(.105,.132,.116)*(1.-smoothstep(.01,.23,shore+small*.12))*(.4+.6*sheen);
      if(uCustom[0].y>0.){
        float h=(uCustom[0].z-q.y)/uCustom[0].w;
        float brush=uCustom[0].y;
        float body=abs(q.x+.085*sin(16.*h)+.06*longWave);
        float ramp=smoothstep(-.02,.12,brush-h);
        float spread=ramp*(.48+.45*sqrt(max(.0,brush-h)));
        float streak=wash(vec2(41.*q.x,1.7*q.y));
        float edge=body-spread*(.64+streak*.56);
        float core=1.-smoothstep(-.06,.07,edge);
        float nib=exp(-abs(edge)*31.)*smoothstep(.1,.34,streak);
        float wetInk=step(0.,h)*step(h,brush)*(.74+.24*small);
        c=mix(c,vec3(.013,.083,.107)+vec3(.022,.129,.15)*streak,core*wetInk);
        c+=vec3(1.9,1.19,.44)*nib*wetInk;
      }
      ` : `
      float dusk=uCustom[0].x, clock=uCustom[0].y;
      float broad=wash(q*vec2(.52,.88));
      float grain=wash(q*vec2(2.63,4.71)+broad);
      float wet=broad*.61+grain*.28+wash(q*11.8)*.11;
      float gloss=smoothstep(.405,.63,wet);
      vec2 offset=(vec2(wash(q*14.),wash(q*26.))-.5)*(.009+.018*(1.-gloss));
      vec3 reflected=texture(uReflectionMap,clamp(coord+offset,.002,.998)).rgb;
      // Leave the stone joints in ink. Branches split the sun into moving
      // pools with both a cold penumbra and small amber flecks in the gaps.
      float stone=smoothstep(.018,.22,dot(c,vec3(.28,.60,.12)));
      vec2 sun=vec2(q.x+.61*q.y,q.y*.57-q.x*.51);
      float canopy=wash(sun*.54+vec2(.028*sin(clock*.68),.03*cos(clock*.38)));
      float gaps=smoothstep(.38,.70,canopy*.72+grain*.17+.11*broad);
      vec3 penumbra=mix(vec3(.58,.71,.85),vec3(1.07,1.01,.96),gaps);
      c=c*penumbra*(1.-.46*gloss)+reflected*(.028+.305*gloss)*(.28+.72*stone);
      c+=vec3(.146,.092,.037)*stone*gloss*gaps*(1.-dusk);
      vec2 pool=vec2(abs(q.x)-2.17,q.y+6.84);
      float lamplight=exp(-.91*dot(pool,pool*vec2(1.5,.31)));
      float hallLight=exp(-.74*abs(q.y+7.73))*exp(-.093*q.x*q.x);
      c+=dusk*vec3(1.,.38,.073)*(.33*lamplight+.175*hallLight)*(.31+.69*wet)*(.6+gloss);
      `)+`
      return vec4(c,1.);
    }`
  });
  return material;
}

export function createLandscape(scene, textures = {}) {
  let evening=0, noon=0;
  const mirror=new PlanarReflection3D({width:320,height:448});
  mirror.shadows=false;
  const floor=materialForSurface(false,textures.road,mirror);
  const water=materialForSurface(true,undefined,mirror);
  const surfaces=[];
  const plane=createPlaneGeometry3D();
  const sky=scene.addChild(new Mesh3D(plane,createUnlitMaterial3D({
    map:textures.dawn, fog:false, color:textures.dawn?0xffffff:0xf2ddbb
  })));
  sky.castShadow=false;
  sky.name='Xinan mountains at daybreak';
  sky.setScale(79,32,1);
  sky.setPosition(-14.1,4,-40);
  sky.material.shader = createCustomShader3D({ key:'scroll-morning', glsl:`
    vec4 customFragment(vec4 c,vec3 p,vec3 n,vec2 uv){
      float dusk=uCustom[0].x;
      float cloud=smoothstep(.45,.74,uv.y);
      vec3 silk=mix(vec3(.64,.79,.80),vec3(1.,.89,.75),cloud);
      vec3 daylight=mix(c.rgb,silk,.19);
      daylight=mix(daylight,vec3(.77,.86,.91),uCustom[0].y*.21);
      float height=smoothstep(.50,.73,uv.y);
      vec3 twilight=mix(vec3(.42,.42,.58),vec3(.32,.33,.56),height);
      vec3 blue=c.rgb*twilight+vec3(.026,.047,.12);
      blue+=vec3(.30,.084,.018)*exp(-abs(uv.y-.567)*16.);
      return vec4(mix(daylight,blue,dusk),1.);
    }` });

  // The three places retain the same mineral pigments. The value and
  // temperature of the light change as the chapter moves toward evening.
  function setLight(name) {
    evening=Number(name==='temple');
    noon=Number(name==='huizhou');
    scene.background=linearColor3D(evening ? 0x958daa : 0xf6dfbb);
    scene.fog={kind:'linear',near:noon ? 17.5 : 16,far:evening ? 40 : 43,
      color:linearColor3D(evening ? 0x998da8 : noon ? 0xc7d4d3 : 0xd1d5c9)};
    sky.material.shader.uniforms.set([evening,noon]);
  }

  function surface(parent, x, z, width, depth, wet=false) {
    const m=parent.addChild(new Mesh3D(plane,wet ? water : floor));
    m.castShadow=false;
    m.name=wet ? 'Shimmering jade water' : 'Wet bluestone';
    m.setPosition(x,wet ? -.36 : .014,z);
    m.setRotation(-Math.PI/2,0,0);
    m.setScale(width,depth,1);
    if(!wet) {
      // World-space texel density is independent of street width and patch length.
      const geometry=createPlaneGeometry3D();
      const uv=geometry.getAttribute('uv').data;
      for(let i=0;i<uv.length;i+=2){
        uv[i]=((uv[i]-.5)*width+x)/5.6;
        uv[i+1]=((uv[i+1]-.5)*depth-z)/5.6;
      }
      m.geometry=geometry;
    }
    surfaces.push(m);
  }
  const previousEye=new Float32Array(3);
  let lastDistrict, lastAngle, lastProgress, lastAspect, lastFov, age=0;
  function reflect(renderer,camera,state,time,stroke=0) {
    const channel = state.district === 'river';
    const progress=channel ? state.bridgeProgress : state.printProgress;
    const brush=progress > 0 && progress < 1 ? Math.min(1,progress*1.45+.13) : stroke;
    // Prioritise the river plane at the quay and the paving plane inland.
    // Use an approximate 2.1 m subject height for the secondary surface.
    const planeY=channel ? -.36 : .014;
    water.shader.uniforms.set([time,brush,channel ? 1.45 : -6.97,channel ? 10.44 : 3.02,+channel,planeY]);
    floor.shader.uniforms.set([evening,time,0,0,0,planeY]);
    const eye=camera.position;
    const moved=Math.abs(eye[0]-previousEye[0])+Math.abs(eye[1]-previousEye[1])+Math.abs(eye[2]-previousEye[2]);
    if(state.district!==lastDistrict || lastProgress!==progress || camera.fov!==lastFov ||
        camera.aspect!==lastAspect || moved>.006 || state.angle!==lastAngle || time-age>=.12) {
      age=time;
      previousEye.set(eye);
      lastDistrict=state.district;
      lastProgress=progress;
      lastAngle=state.angle;
      lastAspect=camera.aspect;
      lastFov=camera.fov;
      mirror.render(renderer,scene,camera,[0,1,0,-planeY],surfaces);
    }
    // The view basis lets the depth pass anchor each bank of mist in world
    // space, including during a pinch or the portrait camera cut.
    const m=camera.matrixWorld;
    const u=renderer.postProcess.custom.uniforms;
    u[0]=time;
    u[1]=evening;
    u[2]=eye[1]*Math.SQRT2*.88;
    u[3]=state.portrait ? Math.hypot(eye[0]-state.x,eye[2]-state.z) : 0;
    for(let i=0;i<3;i++) {
      const offset=4+i*4;
      u[offset]=m[i];
      u[offset+1]=m[4+i];
      u[offset+2]=m[8+i];
      u[offset+3]=m[12+i];
    }
  }
  setLight('river');
  return {surface,reflect,setLight,dispose:()=>mirror.dispose()};
}

// A paper pane transmits a pool of lamp light that fades toward its frame.
// One material covers all five bays, two lanterns and the desk lamps.
export function windowLight(){
  return createCustomShader3D({key:'scroll-oiled-window',glsl:grain+`
    vec4 customFragment(vec4 c,vec3 p,vec3 n,vec2 uv){
      float t=uCustom[0].x;
      float candle=.987+.023*sin(4.6*t+p.x*1.1)+.012*sin(8.1*t-p.x*2.);
      float pulp=wash(p.xy*vec2(54.,14.));
      float bay=fract(p.x/1.444+.5)-.5;
      vec2 centre=vec2(bay*2.3,(p.y-1.67)*2.36);
      float pool=exp(-dot(centre,centre));
      float lamp=step(-8.25,p.z);
      float light=mix(.57+1.08*pool,1.43-.36*abs(uv.y-.5),lamp);
      vec3 gold=c.rgb*vec3(1.12,.92,.81)*light*(.88+.26*pulp)*candle;
      return vec4(gold,c.a);
    }`});
}
