// Shaders run inside the Egret WebGL2 material pass, in scene-linear light.
// uCustom[0] = time, lightning, hero x, hero z. Other slots hold lamp x, z,
// weather, intensity. The three weather components are dawn, storm and tide.
// A negative final intensity marks a transient local lightning strike.
import {createLambertMaterial3D,createCustomShader3D,createUnlitMaterial3D} from '@egret/engine/world3d';

import {responseShader} from './surface-response.mjs';
import {tempest} from './storm.mjs';

export const weather = `
float dice(vec2 p) {
  vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
float grain(vec2 p) {
  vec2 q=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(dice(q),dice(q+vec2(1,0)),f.x),mix(dice(q+vec2(0,1)),dice(q+vec2(1)),f.x),f.y);
}
float field(vec2 p){
  return .52*grain(p)+.27*grain(p*2.42+.31)+.14*grain(p*5.69)+.07*grain(p*15.31);
}
float ink(float x, float r) {
  float aa=clamp(fwidth(x)*.68,.001,.06);
  return 1.-smoothstep(r-aa,r+aa,abs(x));
}
`;
const sky = tempest+`
vec4 customFragment(vec4 lit, vec3 p, vec3 n, vec2 uv) {
  if(vColor.b>1.5)return moonPass(p,uv);
  vec3 d=normalize(p-uCameraPosition.xyz);
  float t=uCustom[0].x, flash=uCustom[0].y;
  vec2 q=vec2(atan(d.x,-d.z),asin(d.y));
  vec2 moon=q-vec2(-.328,.071);
  float disk=length(moon);
  float haze=exp(-abs(q.y)*13.);
  vec2 wind=vec2(-t*.025,0.);
  vec2 pos=q*vec2(5.,13.)+wind;
  float cloud=field(pos+vec2(0.,field(pos*.56+wind*.2)*1.7));
  float roll=field(pos*vec2(2.,4.)+wind*1.4+cloud);
  cloud=cloud*.76+roll*.24;
  vec3 rim=vec3(.26,.56,.84);
  vec3 c=mix(vec3(.002,.005,.017),vec3(.022,.062,.125),haze*.75+.21);
  c+=rim*(.045+flash*.44)*smoothstep(.14,.71,cloud);
  c+=rim*(.82*exp(-disk*9.)+.04*exp(-disk*3.));
  float circle=1.-smoothstep(.061,.063,disk);
  if(circle>0.){
    float face=field(moon*vec2(57.,68.)+.11)+.23*grain(moon*230.);
    float sea=smoothstep(.48,.80,face);
    c=mix(c,vec3(.72,1.02,1.19)*(.55+.29*sea+.32*face-.14*smoothstep(.043,.062,disk)),circle);
  }
  c*=1.-(.93-.56*circle)*smoothstep(.37,.72,cloud);
  // Thin backlit cloud edges and a veil of light below the moon.
  float slit=smoothstep(.29,.65,roll+.09*cloud);
  c+=vec3(.11,.32,.38)*slit*exp(-disk*6.3)*(1.-circle);
  c+=vec3(.068,.16,.21)*smoothstep(.58,.89,cloud)*roll*haze;
  c+=rim*(.23+flash*.82)*smoothstep(.08,.35,roll)*exp(-disk*10.);
  // Crooked branches of the bolt are projected on the vault, behind every ridge.
  float w=q.y+.029;
  if(w>0.&&abs(q.x+.104-w*.49)<.29){
    float fork=(grain(vec2(w*31.,82.))-.5)*.048+(grain(vec2(w*176.,9.))-.5)*.02;
    float x=q.x+.104+fork-w*.49;
    float b=abs(x), branch=abs(x+.66*(w-.15)+.01*sin(w*109.));
    b=min(b,branch+.004*step(.15,w)+.005*step(w,.043));
    c+=vec3(.47,.76,1.5)*(.066+flash)*(.7*exp(-b*38.)+2.*exp(-b*580.))*smoothstep(.00,.057,w);
  }
  float veil=field(pos*vec2(1.2,3.4)+wind*.7+roll*.24);
  c=mix(c,vec3(.028,.052,.088),smoothstep(.52,.72,veil)*.46);
  float stormBand=smoothstep(.015,.22,abs(q.x+.29));
  c*=mix(1.,.41,stormBand);
  // The narrow horizon band separates the islands from the slate cloud layer.
  float edge=exp(-abs(q.y-.036+.021*roll)*32.);
  c+=vec3(.044,.082,.119)*edge*(.42+.58*cloud);
  // The far side of the strait sits behind the modelled cliffs. Let only
  // fragments of its ridgeline show through the low sea mist.
  if(q.y<.24){
    float shore=field(vec2(q.x*14.1,67.));
    float ridge=.017+(.022+.18*stormBand)*shore*shore+.016*grain(vec2(q.x*152.,9.3));
    float mist=exp(-abs(q.y-ridge+.036)*34.);
    vec3 farCoast=vec3(.011,.031,.063)+vec3(.057,.108,.134)*mist*cloud;
    c=mix(c,farCoast,(1.-smoothstep(ridge-.002,ridge+.001,q.y))*(1.-circle)*.87);
  }
  // A small flock flies across the break in the clouds, occluded by the
  // actual peaks and roofs. Only the strip close to the moon evaluates it.
  if(disk<.186){
    float flight=uCustom[3].w;
    float lead=mod(.212+.029*flight,.58)-.29;
    float flock=0.;
    for(int i=0;i<5;i++){
      float j=float(i),side=mod(j,2.)*2.-1.;
      vec2 k=moon-vec2(lead-.022*j,.029+side*.012*j+.005*sin(flight*1.7+j));
      float reach=.0105+.0012*side;
      float wing=abs(k.x)/reach;
      float bend=wing*(.25+.41*sin(flight*5.1-1.4*j))+.21*sin(wing*3.14);
      float shape=1.-smoothstep(.00029,.00173,abs(k.y-reach*bend));
      flock=max(flock,shape*(1.-smoothstep(.47,1.,wing)));
    }
    c=mix(c,vec3(.002,.009,.015),flock*(1.-smoothstep(.127,.186,disk)));
  }
  c*=.98+.04*dice(gl_FragCoord.xy);
  return vec4(c,1.);
}`;

const sea = `
vec4 customFragment(vec4 lit, vec3 p, vec3 n, vec2 uv) {
  vec3 ray=normalize(p-uCameraPosition.xyz);
  float t=uCustom[0].x, flash=uCustom[0].y;
  float dawn=uCustom[1].z,storm=uCustom[2].z;
  vec2 q=p.xz;
  float a=grain(q*vec2(.21,.33)+vec2(-t*.09,t*.24));
  vec2 swell=q+vec2(a*2.4+.26*q.y,.29*a-.18*q.x);
  float b=grain(swell*vec2(.94,1.62)+vec2(t*.31,t*.63)+a);
  float c=grain(swell*vec2(1.63,6.1)+vec2(-t*.57,t*1.25)+a+2.*b);
  float cap=grain((swell-.42*q.yx)*vec2(4.7,13.4)+vec2(.78*t,-1.7*t)+a+.73*b);
  float h=a*.28+b*.32+c*.23+cap*.17;
  float channel=smoothstep(-2.,22.,p.x)*smoothstep(0.,16.,p.z);
  vec3 deep=mix(vec3(.003,.017,.031),vec3(.008,.039,.036),channel);
  vec3 shoal=mix(vec3(.012,.131,.177),vec3(.015,.188,.151),channel);
  vec3 col=mix(deep,shoal,smoothstep(.14,.95,h)*(.43+.57*a));
  col*=vec3(.43,.39,.53)-vec3(.06,.11,.09)*storm;
  float sky=pow(max(0.,1.-abs(ray.y)),3.);
  float bearing=ray.y>-.33?atan(ray.x,-ray.z):ray.x;
  float moon=exp(-abs(bearing+.307+.25*(c-.5))*8.);
  float crest=smoothstep(.51,.86,h+.17*cap*c);
  col+=vec3(.24,.65,.74)*crest*crest*(.051+sky*moon*1.43+flash*.34);
  col+=sky*vec3(.042,.104,.18)*(.07+.56*sky+flash);
  float glimmer=smoothstep(.65,.96,.78*c+.22*cap+.15*b);
  col+=vec3(.19,.41,.56)*glimmer*glimmer*(.055+.19*storm+2.65*moon*sky);
  col+=vec3(.66,.32,.105)*dawn*(.077+.84*glimmer);
  if(uv.y>.5) {
    // All shoreline quads share a normalised distance from the sea wall.
    float front=uv.x+.098*sin(t*2.4+.71*q.x+q.y)+.47*(b-.5)+.32*(cap-.5);
    float foam=1.-smoothstep(.04,.82,front);
    float froth=1.-smoothstep(.025,.097,abs(front-.47));
    float cells=grain(q*8.2+vec2(a,t*.41)+b);
    col*=.41+.59*smoothstep(0.,.68,uv.x);
    col+=vec3(.18,.37,.42)*(foam*(.045+smoothstep(.36,.83,cells+.17*c))+.5*froth*c);
  }
  // Broken vertical streaks cast by the tower windows on the title shore.
  if(ray.y>-.33){
    bearing+=.062*(cap-.5)+.073*(b-.5);
    float glint=exp(-abs(bearing+.126)*31.)+exp(-abs(bearing+.49)*47.)*.46+exp(-abs(bearing+.257)*54.)*.58;
    float flicker=smoothstep(.44,.8,.3*b+.44*cap+.26*c);
    float beacon=exp(-abs(bearing+.21)*93.)*smoothstep(17.,28.,distance(p,uCameraPosition.xyz));
    col+=vec3(.97,.318,.083)*flicker*(glint+.87*beacon)*sky;
    float spray=grain(q*vec2(.19,.51)-vec2(t*.11,t*.14));
    float air=smoothstep(17.,54.,distance(p,uCameraPosition.xyz));
    col=mix(col,vec3(.047,.102,.137),air*(.16+.36*spray));
    col+=vec3(.018,.045,.065)*sky*spray;
    if(uCameraPosition.y<8.){
      // The launch at anchor breaks the moon path. Reflect the cabin
      // lamp in short warm dashes just in front of its dark hull.
      vec2 hull=q-vec2(-3.18,29.5);
      hull.y-=.21*hull.x;
      float shade=(1.-smoothstep(1.46,2.41,abs(hull.x)))*(1.-smoothstep(.06,2.16,abs(hull.y)+b*.48));
      col*=1.-.74*shade;
      float gleam=abs(hull.x+1.39-.19*hull.y+.91*(b-.5));
      col+=vec3(.84,.245,.039)*flicker*exp(-gleam*2.5-.25*abs(hull.y))*smoothstep(.04,.73,hull.y);
    }
  }
  float caustics=(1.-smoothstep(.0,.05,abs(cap-.56)))*smoothstep(.57,.83,h);
  col+=vec3(.033,.08,.116)*caustics;
  return vec4(col,1.);
}`;

// The radius channel distinguishes a room floor from the bridge that joins it.
// Bridge UVs are in plank space. Room UVs are measured from the court centre.
const paving = responseShader+`
vec4 customFragment(vec4 lit, vec3 p, vec3 n, vec2 uv){
  vec2 q=p.xz;
  vec3 v=normalize(uCameraPosition.xyz-p);
  float t=uCustom[0].x, flash=max(0.,uCustom[0].y);
  float warning=clamp(-2.*uCustom[0].y,0.,1.);
  vec3 climate=vec3(uCustom[1].z,uCustom[2].z,uCustom[3].z);
  vec3 contact=floor(.5*climate);
  climate-=2.*contact;
  float dawn=climate.x,storm=climate.y;
  float radius=vColor.r*32.;
  bool bridge=radius<1.;
  bool timber=radius<.55;
  bool temple=radius>12.;
  bool gate=vColor.b<vColor.g;
  vec2 centre=q-uv;
  bool east=centre.x>12. && centre.y>10. && !bridge;
  bool west=centre.x< -12. && !bridge;
  bool north=centre.x>12. && centre.y<=10. && !bridge;
  float r=length(uv);
  bool marked=!bridge&&(temple||radius-r<1.82||r<=3.19);
  float angle=marked?atan(uv.y,uv.x+1.e-6):0.;
  float marl=grain(q*.74);
  float vein=grain(q*3.8+vec2(marl*.92,marl*.36));
  float grit=grain(q*23.+vein*1.12);
  // Stationary depressions gather rain. Share their low-frequency field
  // with the crack mask, keeping specular pools anchored to the stone.
  float hollow=grain(q*vec2(.28,.36));
  float film=.51*hollow+.31*marl+.13*vein+.05*grit+.045*storm-.115*dawn;
  float pool=smoothstep(.487,.541,film);
  float gloss=.045+.78*pool+.17*smoothstep(.36,.69,film);
  vec2 k=q*vec2(.56,.95)+.016*(grit-.5)+.011*vein;
  if(bridge){
    k=uv*vec2(timber?2.63:.93,timber?.16:.44)+.5;
    k.x+=.018*(grit-.5);
  }else if(temple && r>3.62){
    // A drumhead of concentric basalt voussoirs surrounds the bronze centre.
    k.y=(r-3.62)*.99+.014*grit;
    float stones=16.+floor(k.y)*3.;
    k.x=angle*stones/6.283185+.5*floor(k.y)+.013*vein;
  }else{
    k.x+=floor(k.y)*.5;
    k.x+=.18*dice(vec2(17.,floor(k.y)));
  }
  vec2 f=fract(k);
  vec2 edge=min(f,1.-f);
  float seam=min(edge.x*(timber?.55:1.6),edge.y);
  float wear=(.46*grit+.33*vein+.21*marl);
  float loose=dice(floor(k));
  float crevice=grain(q*vec2(.47,.95)+marl*.69+vein*.092);
  float fracture=ink(crevice-.529,.005)*smoothstep(.43,.64,hollow);
  float eroded=seam+.021*(grit-.55)+.038*(vein-.57);
  float pit=1.-smoothstep(.003,.019,eroded);
  vec3 c=lit.rgb*vec3(.063/max(.001,vColor.r),.78,gate?1.:.87)*(.21+.34*loose+.37*wear);
  if(timber){
    float fibre=grain(vec2(uv.x*37.+vein,uv.y*1.48)+grit*.26);
    float grainLine=grain(vec2(k.x*6.+fibre*.6,k.y*4.3));
    c*=vec3(2.63,.86,.42)*(.37+.64*fibre+.33*grainLine);
    gloss*=.71;
    // Bronze tie strips, with inset studs aligned to each board.
    float side=abs(uv.y);
    float strap=1.-smoothstep(.074,.105,abs(side-2.45));
    float stud=length(vec2((f.x-.5)*.37,side-2.45));
    c=mix(c,vec3(.158,.081,.023)*(.57+.68*wear),strap);
    c+=vec3(.39,.23,.073)*(1.-smoothstep(.02,.064,stud));
  }else if(east)c*=vec3(.86,1.26,.84);
  else if(west)c*=vec3(1.02,.79,1.16);
  else if(north)c*=vec3(1.62,1.04,.74);
  else if(temple)c*=vec3(.91,.85,.94);
  c*=.18+.82*smoothstep(-.01,.05,eroded);
  float bevel=edge.x*1.6<edge.y?step(.5,f.x):step(.5,f.y);
  c+=vec3(.049,.077,.088)*ink(eroded-.027,.011)*smoothstep(.17,.77,wear)*(.34+.66*bevel);
  float small=dice(floor(q*95.));
  c*=(.74+.43*small)*(.88-.23*pool+.28*vein);
  float moss=smoothstep(.54,.83,vein)*smoothstep(.19,.79,marl);
  c=mix(c,c*vec3(.61,.84,.45),moss);
  // Damp margins retain lichen and a broken salt crust below the coping.
  float fringe=bridge?smoothstep(1.62,2.92,abs(uv.y)):smoothstep(radius-2.94,radius-.38,r);
  float silt=fringe*smoothstep(.32,.7,.58*vein+.42*grit);
  c=mix(c,vec3(.033,.065,.023)*(.46+1.3*marl),silt*(east?.93:.76));
  c+=vec3(.094,.115,.107)*silt*smoothstep(.62,.79,.59*grit+.23*vein+.18*small);
  gloss*=1.-.84*fringe;
  // Rain strikes appear as short-lived expanding rings in the film.
  vec2 drops=q*1.52;
  vec2 cell=floor(drops);
  float seed=dice(cell);
  float dt=fract(t*.86+seed);
  float drop=length(fract(drops)-.35-vec2(seed,dice(cell+.73))*.3)-.33*dt;
  float ripple=ink(drop,.012)*(1.-dt)*gloss*(1.-dawn);
  float streak=ink(drop+.057,.008)*(1.-dt)*.33;
  ripple+=streak*gloss*(1.-dawn);
  float fresnel=pow(max(0.,1.-v.y),2.);
  float silver=exp(-abs(v.x-.305+(grit-.5)*.22)*5.);
  vec3 sky=mix(vec3(.051,.134,.218),vec3(.108,.114,.265),storm);
  if(east)sky*=vec3(.66,1.19,.79);
  if(west)sky*=vec3(1.53,.74,1.14);
  if(north)sky*=vec3(1.78,.94,.79);
  sky=mix(sky,vec3(.37,.212,.105),dawn);
  vec3 reflected=sky*(.29+flash+.69*silver+2.63*fresnel*silver);
  c+=reflected*(gloss*.97+.052*grit)*(.37+.63*smoothstep(.005,.07,seam));
  c+=vec3(.09,.16,.19)*ripple;
  float shade=grain(q*.22+vec2(t*.009,0.));
  float across=bridge?uv.y:uv.x+uv.y*.23;
  float path=1.-smoothstep(.6,bridge?3.3:radius*.75,abs(across)+.72*shade);
  c*=mix(.43,1.02,shade)*(.73+.41*path);
  c+=sky*path*(.11+.21*gloss)*smoothstep(.32,.66,shade);
  if(!bridge&&(temple||centre.y>54.)){
    // Moonlight broken by the brush of wet paving. A single moving
    // reflection runs between the doors, away from the warning rim.
    float cleft=abs(uv.x+uv.y*.21+.86*(vein-.5)+.42*(grit-.5));
    float beam=1.-smoothstep(.21,temple?3.35:2.6,cleft);
    float light=(.16+.67*gloss)*(.36+.64*shade)*(1.-.81*warning)*(1.-dawn);
    c+=vec3(.063,.162,.219)*beam*light;
    if(temple){
      // The warm shafts through the six lanterns fall across the
      // stepped bronze panels, stopping short of the fighting lane.
      // Project the lanterns in the sloping arc onto the slick basalt.
      // Distort each reflected column at a rain strike or a rough joint.
      float reach=(uv.y+12.48)/max(.24,v.z);
      float x=abs(uv.x-v.x*reach+.58*(vein-.5)+.38*(grit-.5));
      float tier=clamp(floor((x-5.08)/2.28+.5),0.,2.);
      float dx=x-5.08-tier*2.28;
      float y=reach*v.y+tier*1.18;
      float warm=smoothstep(-.8,1.8,y)*(1.-smoothstep(4.,11.,y));
      warm*=smoothstep(.08,.54,v.z)*(.22+gloss)*(.28+wear+ripple)/(1.+dx*dx*3.1);
      c+=vec3(.54,.151,.027)*warm*(1.-.81*warning);
    }
  }
  if(dawn>.001){
    float shafts=smoothstep(.29,.83,shade*.36+.64*grain(vec2(q.x*.265+q.y*.19+t*.042,q.y*.039)));
    c+=vec3(.21,.127,.057)*dawn*shafts*(.37+.72*gloss);
  }
  c*=.47+.53*smoothstep(.0,.065,seam+.041*(vein-.4)+.03*(grit-.44));
  c*=1.-.67*fracture-.26*pit;
  // A broad, cool shadow runs from the threshold toward the camera.
  // The narrow occlusion under each jamb stays even without a shadow map.
  if(temple && uv.y< -6.8){
    // Closest matching member of the six sloping sanctuary pylons.
    float tier=clamp(floor((abs(uv.x)-5.08)/2.28+.5),0.,2.);
    vec2 base=vec2(abs(uv.x)-5.08-tier*2.28,uv.y+12.48-tier*1.18);
    float dist2=dot(base,base);
    c*=.19+.81*smoothstep(.54,3.76,dist2);
    base.y-=1.32;
    c+=vec3(.225,.068,.012)*(.14+gloss)/(1.+dot(base*vec2(2.7,.67),base));
  }else if(centre.y>54. && uv.y< -4.8){
    vec2 base=vec2(abs(uv.x)-5.39,uv.y+7.68);
    c*=.14+.86*smoothstep(.84,4.77,dot(base,base));
  }else if(gate && uv.y<2.8-radius){
    vec2 jamb=vec2(abs(uv.x)-3.27,uv.y+radius-.47);
    float cavity=1.-smoothstep(.39,1.21,length(jamb));
    float reach=clamp(jamb.y,0.,1.68);
    vec2 shadeBias=jamb-vec2(-.48*sign(uv.x),1.)*reach;
    float penumbra=(1.-smoothstep(.06,.72,length(shadeBias)))*(1.-reach*.44);
    c*=1.-cavity*.48-penumbra*.29;
    c+=vec3(.16,.051,.008)*gloss/(1.+dot(jamb,jamb)*2.4);
  }
  vec2 toEye=v.xz*1.51/max(.14,v.y);
  for(int i=1;i<=3;++i){
    float strength=uCustom[i].w;
    if(strength==0.)continue;
    vec2 d=uCustom[i].xy-q;
    float dist2=dot(d,d);
    if(dist2>170.)continue;
    if(strength<0.){
      // A compact cold reflection on wet surfaces, never another danger ring.
      c+=vec3(.026,.138,.241)*(-strength)*(.41+gloss)/(1.+dist2*.29);
      continue;
    }
    vec2 u=d+toEye;
    u.x+=.49*(grit-.5)+.23*(vein-.5);
    float beam=dot(u*u,vec2(2.8,.36));
    float contact=smoothstep(.26,1.54,dist2);
    vec2 foot=d+vec2(-.41,.73);
    float shadeBias=1.-smoothstep(.025,1.12,dot(foot*vec2(1.42,.81),foot));
    c*=(.21+.79*contact)*(1.-.52*shadeBias);
    c+=vec3(1.,.26,.038)*strength*(.09+.91*contact)*(.31/(1.+dist2)+.92*gloss/(.65+beam*2.7));
  }
  vec2 toHero=q-uCustom[0].zw;
  float threat=warning*(1.-smoothstep(12.,93.,dot(toHero,toHero)));
  if(contact.z>0.){
    vec4 wave=vec4(contact.xy/32.,fract(contact.z/128.),floor(contact.z/128.)/20.);
    c=groundResponse(c,q,wave,vec3(.31,.71,.98),grit,gloss,(.31+.69*gloss)*(1.-.84*warning));
  }
  c*=1.-.14*threat;
  if(bridge){
    float s=abs(uv.y);
    c*=.46+.54*(1.-smoothstep(2.36,3.,s));
    if(!timber){
      float groove=ink(s-2.46,.033)+ink(s-2.34,.016);
      float key=abs(fract(uv.x*.71)-.5);
      groove+=ink(s-2.1-.39*key,.027);
      c=mix(c,vec3(.28,.149,.048)*(.33+.94*wear),min(groove,.84));
    }
  }else if(r<radius+.03){
    float rr=radius-r;
    // Leave the broad fighting lane unmarked. Skip the crest and border
    // calculations on its pixels, which dominate near-camera combat.
    if(!marked)return vec4(c,1.);
    float band=0.;
    if(rr<1.82){
      band=ink(rr-.24,.023)+ink(rr-.35,.014)+ink(rr-.92,.024);
      vec2 braid=vec2(fract(angle*7.63944),rr);
      float saw=abs(braid.x-.5);
      band+=ink(rr-.46-saw*.61,.027)*step(.08,saw);
      band+=ink(rr-.82+saw*.56,.026)*step(saw,.42);
    }
    bool capital=abs(centre.x)<.5;
    float inlay=0.;
    if(capital&&r<3.19){
      float g=fract(angle*1.27324+.5);
      float rib=abs(g-.5);
      float disc=ink(r-2.7,.03)+ink(r-2.37,.015)+ink(r-2.84,.014)+ink(r-.84,.028)+ink(r-.73,.012);
      float spoke=step(.96,r)*step(r,2.26)*ink(rib-.39,.015);
      float scroll=max(ink(r-1.91,.038)*step(rib,.34),ink(rib-.31,.025)*step(1.25,r)*step(r,1.92));
      scroll=max(scroll,ink(r-1.28,.031)*step(.09,rib)*step(rib,.32));
      scroll=max(scroll,ink(abs(r-1.60)+rib*2.-.194,.035));
      float crest=ink(abs(uv.x)+abs(uv.y)-.56,.05)+ink(uv.x,.042)*step(abs(uv.y),.65);
      inlay=disc+spoke+scroll+crest;
    }else if(!capital){
      // A shell of linked hexagons, a pair of fish or a wind rose.
      float scale=radius>8.?1.84:1.;
      float d=r/scale;
      inlay=ink(d-1.59,.019)+ink(d-1.68,.012);
      if(east){
        float h=d*cos((fract(angle*.95493+.5)-.5)*1.047198);
        inlay+=ink(h-.51,.028)+ink(h-1.2,.025)+ink(h-1.29,.012);
        inlay+=ink(fract(angle*.95493)-.5,.021)*step(.51,h)*step(h,1.2);
        inlay+=ink(d-.28,.025);
      }else if(west){
        float curl=length(vec2(uv.x/scale,abs(uv.y/scale)-.68));
        inlay+=ink(curl-.68,.021)*step(0.,uv.x*uv.y)+ink(curl-.16,.039)+ink(d-1.36,.027);
        inlay+=ink(d-1.47+.052*sin(12.*angle),.021);
      }else{
        float feather=abs(fract(angle*1.909859+d*.16)-.5);
        inlay+=ink(abs(d-.86)+1.26*feather-.57,.024)+ink(d-.28,.02);
        inlay+=ink(feather,.017)*step(.48,d)*step(d,1.3);
      }
      if(radius>8.)band+=ink(rr-1.63,.024)+ink(rr-1.72,.012);
    }
    band+=inlay;
    if(temple){
      float flood=climate.z;
      float wheel=angle*1.27323954+4.;
      float arc=abs(fract(wheel+.5)-.5);
      if(r>9.25){
        // Eight recessed bronze plaques. All markings remain darker than attack FX.
        float plate=step(.19,arc)*step(9.59,r)*step(r,11.18);
        vec2 plaque=vec2((.5-arc)*5.41,r-10.375);
        float rune=abs(fract(plaque.y*2.2+.5)-.5);
        float level=floor(plaque.y*2.2+1.5);
        float dash=step(.14,plaque.x)+mod(floor(floor(wheel)/exp2(level)),2.);
        float edgeRing=ink(r-9.49,.025)+ink(r-11.28,.032)+ink(r-11.47,.017)+ink(r-12.57,.026);
        float rim=ink(max(abs(plaque.x)*.49,abs(plaque.y))-.72,.03);
        float seal=plate*(rim+ink(rune,.11)*min(dash,1.)*step(abs(plaque.y),.61)*step(plaque.x,1.09));
        c*=1.-plate*.45-.14*step(11.21,r)*step(r,12.58);
        band+=edgeRing+seal;
      }
      float fork=abs(fract(angle*2.546479+.5)-.5);
      float bolt=ink(abs(r-4.37)+fork*1.48-.66,.03)+ink(r-5.18,.014)+ink(r-5.29,.024);
      bolt+=ink(r-3.58,.037)+ink(abs(r-12.)+fork*1.59-.49,.031);
      bolt+=ink(arc-.039+.011*sin(2.51*r),.003)*step(5.26,r)*step(r,11.28);
      band+=bolt;
      c+=vec3(.03,.079,.16)*bolt*flood;
      // The coast ends at 3.82. Give its crest another 0.38 m of
      // padding before skipping all three flow fields beyond the bank.
      vec2 basin=(abs(uv)-vec2(6.3,0.))*vec2(1.,.66);
      if(flood>0.&&dot(basin,basin)<17.64){
        float rip=grain(q*1.31+vec2(.053*t,.41*t)+vein*.3);
        float wave=.17*sin(r*4.-t*3.)+.17*vein+.72*rip;
        float line=length(basin)+crevice*.72+wave*.31;
        float coast=1.-smoothstep(3.39,3.82,line);
        wave=.31*wave+.18*grain(q*5.+t*.55)+.23*grit+.28*grain(q*vec2(2.,9.)+t);
        c=mix(c,c*.37+vec3(.001,.033,.086)+vec3(.083,.31,.41)*smoothstep(.49,.79,wave),coast*flood);
        c+=vec3(.038,.17,.23)*ink(line-3.46,.063)*flood*wave;
        band*=1.-coast*.82*flood;
      }
    }
    vec3 metal=west?vec3(.227,.157,.29):east?vec3(.12,.274,.21):north?vec3(.365,.16,.046):vec3(.26,.157,.047);
    vec3 bronze=metal*(.16+wear*.51+.23*gloss+.67*dawn);
    bronze=mix(bronze,vec3(.043,.078,.068),smoothstep(.52,.75,vein)*.52);
    if(temple)bronze*=.78+.27*(1.-warning);
    if(temple||centre.y>54.){
      float patina=clamp(.17+.92*gloss-.4*vein,0.,1.);
      bronze+=vec3(.22,.118,.027)*patina;
    }
    bronze*=1.-.62*threat;
    c*=1.-.22*clamp(band,0.,1.);
    c=mix(c,bronze,clamp(band,0.,.94)*smoothstep(.13,.45,wear));
    c*=.43+.57*smoothstep(0.,1.1,rr);
  }
  return vec4(c,1.);
}`;

const relief = `
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv) {
  // Cut only the foreground fragments that eclipse the hero.
  vec3 dest=vec3(uCustom[0].z,.94,uCustom[0].w);
  vec3 sight=uCameraPosition.xyz-dest;
  float f=dot(p-dest,sight)/max(.001,dot(sight,sight));
  vec3 radial=p-dest-sight*f;
  if(f>.015 && f<1.08 && p.y>.28 && dot(radial,radial)<5.) {
    if(length(radial)<1.89+.12*grain(p.xy*5.04+p.z))discard;
  }
  vec3 toEye=uCameraPosition.xyz-p;
  float range2=dot(toEye,toEye);
  float distanceFade=smoothstep(190.,3100.,range2);
  float sun=uCustom[1].z;
  if(vColor.r>1.01){
    // Keep lanterns hot near the warrior and gradually haze the lit windows
    // across the strait. Emissive glass needs none of the cut-stone noise.
    float flutter=.8+.063*sin(p.x*3.+uCustom[0].x*6.);
    vec3 glass=mix(vColor.rgb,vec3(.73,.36,.148),distanceFade*.58);
    glass*=flutter*(1.-distanceFade*.36)*(1.-.53*sun);
    return vec4(glass,1.);
  }
  // Above the normal blue range we reserve two types of surface in just
  // the existing relief pass. Neither one needs a texture or a blending pass.
  if(vColor.b>2.){
    vec2 flow=vec2(uv.x,uv.y+.82*uCustom[0].x);
    float drop=grain(flow*vec2(18.,3.));
    float stream=grain(flow*vec2(47.,4.8)+drop*.46);
    if(vColor.b>3.5){
      float flicker=grain(flow*vec2(69.,1.16)+drop*.71);
      float air=1.-uv.y;
      float edge=abs(uv.x-.5)+.24*uv.y*air;
      if(edge>.41+.095*stream-.1*air*flicker)discard;
      float froth=1.-smoothstep(.0,.43,uv.y-.17*drop+.1*stream);
      float veil=smoothstep(.16,.85,.39*stream+.39*drop+.22*flicker);
      vec3 mist=mix(vec3(.012,.053,.083),vec3(.124,.28,.346),veil);
      mist+=vec3(.21,.35,.42)*pow(flicker,5.);
      mist+=vec3(.12,.22,.21)*froth;
      mist*=.53+.47*smoothstep(.01,.71,stream+flicker*.21);
      return vec4(mist,1.);
    }
    float edge=abs(uv.x-.5);
    if(edge>.43+.09*drop)discard;
    float froth=1.-smoothstep(.03,.25,uv.y+.07*stream);
    vec3 water=mix(vec3(.014,.113,.117),vec3(.24,.61,.55),smoothstep(.24,.91,stream*.58+drop*.42));
    return vec4(water*(.58+.42*drop)+froth*vec3(.19,.33,.31),1.);
  }
  if(vColor.b>1.){
    float glint=grain(vec2(uv.x*8.,uv.y*15.)+p.xy);
    vec3 c=mix(vec3(.025,.016,.069),vec3(.191,.068,.379),smoothstep(.03,.84,uv.y));
    c+=vec3(.41,.32,.49)*smoothstep(.79,.98,uv.y);
    c+=vec3(.14,.11,.27)*(1.-smoothstep(.02,.14,uv.x));
    return vec4(c*(.42+.62*abs(n.x)+.25*glint),1.);
  }
  // Green > 1 marks a cluster of leaflets. Chop the outline into fine sprays.
  if(vColor.g>1. && vColor.r<1.){
    vec2 pos=(uv-.5)*vec2(2.,1.89);
    float t=uCustom[0].x;
    pos.x+=.073*sin(t*1.6+p.x*.5+p.y)*uv.y;
    float spread=grain(pos*7.+p.xz*.42);
    float shoots=grain(pos*23.+p.zz);
    float noise=dice(floor(pos*42.));
    float limb=length(pos);
    if(limb+.31*(shoots-.5)+.72*(spread-.5)+.28*noise>.89) discard;
    vec3 c=vColor.r>.15?vec3(.43,.069,.009):vec3(.008,.047,.038);
    c*=(.43+.82*shoots+.27*noise)*(1.16-.49*limb)*(.55+.75*uv.y);
    c+=vec3(.039,.078,.09)*smoothstep(.67,.92,shoots)*noise*uv.y;
    c=mix(c,vec3(.032,.077,.092),distanceFade*.47);
    return vec4(c,1.);
  }
  vec2 q=vec2(p.x+.53*p.z,p.y+.83*p.z);
  // Strata and veils of sea mist silhouette the distant cliffs. Skip the
  // high-frequency carving, patina and wet grain below their pixel scale.
  if(uCameraPosition.y<5. && range2>580.){
    float ridge=grain(q*vec2(.94,2.21));
    vec3 distant=lit.rgb*(.46+.53*ridge);
    float banks=grain(q*vec2(.128,.39)-vec2(uCustom[0].x*.044,0.));
    float haze=(1.-smoothstep(-.5,5.,p.y+ridge-2.5*banks))*(.24+.72*banks);
    float drift=grain(vec2(p.x*.11-uCustom[0].x*.052,p.y*.98+p.z*.022));
    haze+=.36*drift*(1.-smoothstep(1.,8.,p.y));
    vec3 mist=mix(vec3(.022,.073,.109),vec3(.109,.248,.298),banks);
    distant*=.71+.29*ridge;
    haze=min(.94,haze);
    return vec4(mix(distant,mist,haze*smoothstep(880.,3030.,range2)),1.);
  }
  q+=vec2(.53,.16)*grain(p.xy*vec2(1.16,.76)+p.z*.22);
  float stripe=grain(q*vec2(1.37,2.04));
  float scar=grain(q*vec2(11.,6.3)+stripe);
  float speck=grain(q*42.+scar);
  vec3 c=lit.rgb*(.38+.39*stripe+.31*scar+.26*speck);
  float wear=grain(q*vec2(2.1,7.7)+.69*stripe);
  c*=mix(.53,1.25,wear);
  float moss=smoothstep(.58,.84,wear*.39+stripe*.61)*smoothstep(-.7,.62,p.y);
  c=mix(c,c*vec3(.61,.93,.43),moss);
  float strata=grain(q*vec2(2.21,9.02)+vec2(scar,3.2*stripe));
  c*=.84+.27*strata;
  c+=vec3(.022,.047,.065)*smoothstep(.73,.8,speck)*smoothstep(.6,.82,wear);
  float wet=smoothstep(.41,.78,scar*.41+stripe*.59);
  float rim=pow(max(0.,1.-abs(dot(normalize(toEye),n))),3.);
  c+=vec3(.025,.095,.118)*rim*(.21+wet);
  c*=.55+.45*smoothstep(-.43,1.06,p.y+.3*speck);
  c+=vec3(.053,.104,.108)*(1.-smoothstep(.028,.22,abs(p.y+.53+.18*wear)))*(.41+.47*speck);
  float nearWater=1.-smoothstep(-.3,2.74,p.y+stripe-.99*scar);
  float mist=nearWater*distanceFade;
  c=mix(c,mix(vec3(.042,.113,.144),vec3(.224,.162,.104),sun),mist*(.27+.32*wear));
  return vec4(c,1.);
}`;

const flame = `
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  vec2 d=uv-.5;
  if(vColor.b>1.5){
    float t=uCustom[0].x;
    float dawn=uCustom[1].z;
    if(vColor.b>3.5){
      vec2 q=vec2(p.x*.3-.24*t,uv.y*1.57);
      float wave=grain(q);
      float plume=grain(q*2.61+vec2(.25*t,-.43*t)+wave*.72);
      float veil=1.-smoothstep(.04,.36,abs(uv.y-.12-.38*wave-.23*plume));
      float border=(1.-smoothstep(.24,.5,abs(d.x)))*smoothstep(.0,.26,uv.y)*(1.-smoothstep(.67,1.,uv.y));
      float detail=grain(q*vec2(4.4,6.7)+plume+.17*t);
      float a=border*veil*(.068+.50*wave*plume)*(.37+.81*detail);
      return vec4(mix(vec3(.139,.299,.385),vec3(.39,.198,.061),dawn)*a,1.);
    }
    if(vColor.b<2.5){
      // Backlit storm seen through the solar disc. Jagged pulses are
      // confined to the ridgeline, well above the active combat plane.
      vec2 h=vec2(p.x,p.y-5.31);
      float dist=length(h);
      float fade=smoothstep(-1.,1.8,p.y)*(1.-smoothstep(7.,11.54,h.y))*(1.-smoothstep(14.,21.,abs(h.x)));
      float haze=grain(h*vec2(.19,.24)+vec2(-.083*t,.04*t));
      float billow=grain(h*vec2(.41,.66)+haze+.073*t);
      vec3 sky=mix(vec3(.039,.157,.29),vec3(.41,.141,.033),dawn);
      vec3 result=sky*(.24+.76*billow)*(.14+1.32*haze)/(1.+.026*dist*dist);
      float aura=exp(-abs(dist-3.16)*1.61)+.42*exp(-abs(dist-2.81)*8.);
      result+=vec3(.67,.28,.061)*aura*(.41+.82*billow);
      result+=vec3(.26,.47,.54)*exp(-.24*dist*dist)*(.6+haze);
      float edge=abs(h.x)-3.1-.77*h.y-(haze-.45)*3.-(billow-.5)*.86;
      edge+=.41*(grain(vec2(h.y*2.59,sign(h.x)*43.))-.5)+.23*(grain(vec2(h.y*6.4,8.))-.5);
      float fork=(1.-smoothstep(.01,.089,abs(edge))+.25*exp(-abs(edge)*2.))*smoothstep(1.1,2.8,h.y);
      result+=vec3(.27,.61,.9)*fork*(.16+4.*uCustom[0].y)*(1.-dawn);
      return vec4(result*fade,1.);
    }
    float penumbra=smoothstep(.0,.31,uv.y)*(1.-smoothstep(.54,1.,uv.y));
    float staves=grain(vec2(uv.x*12.+t*.19,uv.y*1.1+t*.12));
    float fall=1.-smoothstep(.07,.5,abs(d.x));
    return vec4(mix(vec3(.064,.153,.203),vec3(.22,.106,.027),dawn)*penumbra*fall*(.16+staves*staves),1.);
  }
  if(vColor.g<.99){
    float r=dot(d,d), fall=max(0.,1.-4.*r);
    float flicker=.93+.07*sin(uCustom[0].x*7.+p.x*1.43);
    float light=fall*fall*(.16+.54/(1.+128.*r))*flicker;
    return vec4(vColor.rgb*light*(1.-.78*uCustom[1].z),1.);
  }
  float t=uCustom[0].x+.72*(p.x-2.6*d.x);
  // Correct for the grazing angle of the title camera. The same quad
  // faces the chase camera when we rise above the braziers.
  d.x+=.57*d.y*(1.-smoothstep(2.,8.,uCameraPosition.y));
  float flicker=grain(vec2(d.x*11.+p.x,d.y*12.-t*3.));
  float haze=max(0.,1.-length(d)*2.);
  float k=d.x+.09*sin(t*7.+p.z+d.y*8.)*d.y+.069*d.y+.056*(flicker-.5);
  vec2 ember=vec2(k,d.y-.019);
  float flame=exp(-length(vec2(ember.x*1.93,ember.y))*14.)*(.3+flicker);
  float wick=grain(vec2(d.x*31.+p.x,d.y*6.-t*4.5)+flicker);
  float burn=smoothstep(.1,.34,.27+wick*.29-.7*abs(d.y)-length(ember*vec2(3.,.7)))*step(-.03,ember.y);
  float gust=grain(vec2(d.x*19.-3.*d.y,d.y*9.-t*4.1)+wick*.65);
  float wisp=smoothstep(.21,.48,.4+gust*.57-length(ember*vec2(3.2,1.68)))*step(0.,ember.y);
  flame+=burn*.64+wisp*.73;
  vec2 dust=vec2((d.x+d.y*.21)*16.+p.z,d.y*5.-t*1.93);
  vec2 seed=floor(dust);
  vec2 grainPos=fract(dust)-vec2(.24+.52*dice(seed),.5);
  float spark=step(.64,dice(seed+.17))*(1.-smoothstep(.01,.13,length(grainPos)));
  spark*=smoothstep(.03,.16,d.y)*(1.-smoothstep(.22,.48,length(d)));
  flame+=spark*.92;
  float glow=haze*haze*.46+flame*2.97;
  return vec4(vec3(1.32,.255,.021)*glow+vec3(.39,.55,.29)*flame*flame*.92,1.);
}`;

const barrier = `
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  float time=uCustom[0].x;
  vec2 q=uv*vec2(6.,3.6)-vec2(3.,1.3);
  float g=grain(q*vec2(5.1,1.9)+vec2(0.,time*1.7));
  float r=length(q);
  float halo=ink(r-.81,.013)+ink(r-.95,.024);
  float lock=ink(abs(q.x)+abs(q.y)-.63,.029);
  lock+=ink(q.x,.031)*step(abs(q.y),.37);
  float surge=exp(-abs(q.y+1.22+.19*g)*7.);
  float zigzag=abs(fract((q.x+.31*g)*1.37)-.5);
  float veil=.55*exp(-zigzag*13.)*(.36+.64*g);
  float a=halo+lock+surge+.11+veil;
  a*=1.-smoothstep(.64,1.,uv.y);
  return vec4(vec3(.088,.52,.97)*a,1.);
}`;

export function createWeatherMaterials(){
  function surface(key,code,settings={},lit=false){
    const material=(lit?createLambertMaterial3D:createUnlitMaterial3D)({side:'double',vertexColors:true,...settings});
    if(lit)material.environmentIntensity=0;
    material.shader=createCustomShader3D({key:'liubo-'+key,glsl:weather+code});
    return material;
  }
  return {
    sky:surface('sky',sky,{fog:false}),
    sea:surface('sea',sea),
    stone:surface('stone',paving,{},true),
    relief:surface('relief',relief,{},true),
    barrier:surface('seal',barrier,{blending:'additive',fog:false}),
    flame:surface('fire',flame,{blending:'additive',fog:false})
  };
}
