// One set of Egret passes for the outer realms. The artwork is selected by
// a constant per draw, never by adding lights, framebuffers or texture sets.
import {createLambertMaterial3D,createCustomShader3D,createUnlitMaterial3D} from '@egret/engine/world3d';
import {responseShader,gustShader} from './surface-response.mjs';
import {weather} from './weather.mjs';

// Uniforms: time, danger, hero x/z | dawn, sluice, realm, daylight.
const stone=responseShader+`
// Distances to three neighbours on a triangular lattice. A warped
// bisector gives stable, connected rock fractures instead of noisy dots.
vec2 splitRock(vec2 p){
  vec2 u=vec2(p.x-p.y*.57735,p.y*1.1547);
  vec2 f=fract(u);
  if(f.x+f.y>1.)f=1.-f;
  vec2 v=vec2(f.x+f.y*.5,f.y*.866025);
  float a=dot(v,v),b=a+1.-2.*v.x,d=a+1.-v.x-1.73205*v.y;
  float lo=min(a,min(b,d)),hi=max(a,max(b,d));
  return vec2((a+b+d-hi-2.*lo)*.5,lo);
}
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  float t=uCustom[0].x,chapter=uCustom[1].z,sun=uCustom[1].w;
  float quiet=1.-.78*uCustom[0].y;
  vec3 eye=normalize(uCameraPosition.xyz-p);
  vec2 q=p.xz+vec2(.78,.27)*p.y;
  float rough=grain(q*16.9),mineral=grain(q*2.79+rough*.14);
  vec3 c=lit.rgb*(.51+.41*rough+.49*mineral);
  if(uv.x>1.5){
    bool road=uv.x>7.;
    vec2 a=uv-vec2(road?10.:4.,0.);
    float r=road?abs(a.x):length(a);
    float mass=grain(q*vec2(.227,.263)+mineral*.087);
    float shift=mass-.5,cut=mineral-.5;
    float glare=pow(max(0.,dot(eye,normalize(vec3(-.34,1.,.78)))),24.);
    float fringe=smoothstep(.52,1.,r);
    // Local contact at the foot of the exposed lip, varied by erosion.
    float edge=smoothstep(.79,.99,r+.14*shift+.041*cut);
    vec3 response=vec3(.96,.58,.24);
    float film=0.,fleck=rough;
    if(road&&(chapter==4.||chapter==9.)){
      float board=a.y*1.69+cut*.023;
      float end=abs(fract(board)-.5);
      float knots=grain(vec2(q.x+q.y*8.,a.y*21.));
      float moss=chapter==9.?smoothstep(.39,.75,mass+.17*mineral)*fringe:0.;
      c*=.57+.6*dice(vec2(floor(board),.6))+.32*knots;
      c*=1.-.81*smoothstep(.408,.49,end);
      c+=vec3(.14,.064,.023)*ink(end-.407,.023);
      c=mix(c,c*vec3(.62,1.23,.49),moss);
    }else if(chapter==4.){
      // Five winds: iron oxide beds cut by dry washes. Long sweeping
      // contours, ripples of blown sand and coarse sandstone scree.
      float dune=q.y*.69+q.x*.31+shift*1.21+sin(q.x*.43+q.y*.32)*1.27+cut*.093;
      float terrace=sin(dune*2.1+sin(dune*3.1)*.39);
      float fan=sin(dune*16.+mineral*1.52);
      float dust=smoothstep(-.24,.33,shift+terrace*.28);
      float crack=abs(grain(q*vec2(.42,.27)+vec2(shift,cut*.14))-.47);
      c*=vec3(1.,.71,.48)*(.43+.68*dust+.37*mass);
      c+=vec3(.24,.108,.041)*dust*(.7+.31*fan)*(.42+.63*rough);
      c+=vec3(.092,.052,.021)*ink(terrace-.79,.055)*(.3+mass);
      c*=1.-.61*ink(crack,.007+.012*fringe);
      c+=vec3(.155,.068,.014)*ink(crack-.023,.004)*rough;
    }else if(chapter==5.){
      // Charred lava crust. Fissures widen towards the furnace. The
      // underlying glow recedes before a cast so warnings win in value.
      vec2 slab=splitRock(q*vec2(.47,.49)+vec2(.73*shift+.108*cut,.39*shift-.083*cut));
      float magma=slab.x+.031*cut+.021*rough;
      float width=.007+.018*fringe+.04*max(0.,shift);
      response=vec3(1.75,.42,.042);
      film=-1.;fleck=1.-smoothstep(width,width+.13,magma);
      float heat=smoothstep(.13,.66,mass+.26*fringe);
      float pulse=.83+.17*sin(t*1.63+q.x*.7+shift*5.);
      c*=vec3(.56,.58,.74)*(.53+.72*mass+1.2*slab.y);
      c+=vec3(.12,.064,.059)*ink(slab.x-.056,.011)*rough;
      c*=.36+.64*smoothstep(.0,.06,magma);
      c+=vec3(1.,.088,.006)*exp(-26.*max(0.,magma-width))*heat*quiet*pulse*.56;
      c+=vec3(1.6,.44,.038)*(1.-smoothstep(.0,width+.009,magma))*heat*quiet;
    }else if(chapter==6.){
      // Twin streams braid through pale calcite shoals. Sun threads
      // flow in opposite directions on either side of the watershed.
      float bend=q.x*.77+q.y*.27+sin(q.y*.67+shift)*1.36+cut*.26;
      float bar=sin(bend+shift*2.21)*.29+shift+.08*cut;
      float shoal=smoothstep(.015,.091,bar);
      response=vec3(.29,.86,1.);
      film=1.-shoal;
      vec2 river=vec2(q.x*1.3,q.y*.77-t*.56);
      float wave=sin(river.x*2.3+sin(river.y*2.3+shift))+sin(river.y*2.08+sin(river.x*2.31+t*.44));
      float net=ink(wave+.49*cut,.046);
      c*=mix(vec3(.17,.66,.97),vec3(1.37,1.22,.79),shoal)*(.63+.43*mass);
      c+=vec3(.019,.177,.19)*(.53+cut+.43*wave*wave)*(1.-shoal);
      c+=vec3(.27,.51,.47)*quiet*(ink(bar,.022)*(.51+.56*rough)+net*(1.-shoal)*(.37+.62*mineral));
      c+=vec3(.12,.29,.31)*glare*mineral*quiet;
    }else if(chapter==7.){
      // Splintered shale and bone dust in the wake of the beast.
      float strata=grain(q*mat2(1.46,-.28,1.1,.29)+shift*.7);
      float scar=abs(grain(q*vec2(.57,.23)+vec2(shift*.6,cut*.15))-.51);
      response=vec3(.71,.4,1.);
      film=-1.;fleck=1.-smoothstep(.0,.099,scar);
      float ivory=smoothstep(.54,.84,strata*.48+mass*.6+cut*.23);
      c*=vec3(.63,.53,.85)*(.42+.56*strata);
      c+=vec3(.33,.258,.197)*ivory*(.52+.52*rough);
      c*=.24+.76*smoothstep(.004,.034,scar);
      c+=vec3(.43,.059,.82)*exp(-scar*67.)*(.21+fringe)*quiet*mineral;
      c+=vec3(.14,.099,.18)*ink(scar-.028,.004)*rough;
    }else if(chapter==8.){
      // A suspended jade astrolabe. The cloud inclusions continue through
      // the plate joints. The boss's real 4 m grid takes precedence.
      float jade=grain(q*vec2(.29,.58)+vec2(shift+cut*.098,shift*1.36));
      response=vec3(.51,.98,.85);
      float bright=smoothstep(.26,.69,jade);
      // Dark inclusions run beneath the polished surface. Offset their
      // narrow sunlit side without tracing a second vein through the plate.
      float fault=abs(jade-.51+.16*shift+.047*cut);
      float inclusion=1.-smoothstep(.007,.034,fault);
      float lacquer=(.25+.75*mass)*quiet;
      c*=mix(vec3(.12,.45,.53),vec3(1.31,1.19,.99),bright)*(1.-.49*inclusion);
      c+=vec3(.22,.31,.21)*ink(fault-.038,.012)*mineral*lacquer;
      c+=vec3(.21,.26,.19)*glare*lacquer;
      vec2 d=p.xz-vec2(0.,-38.);
      if(max(abs(d.x),abs(d.y))<6.){
        vec2 cell=floor((d+6.)*.25);
        vec2 offset=mod(d+6.,4.)-2.;
        float side=max(abs(offset.x),abs(offset.y));
        float id=cell.x+3.*cell.y;
        float safe=1.-step(.25,abs(id-uCustom[2].x));
        float line=ink(side-1.955,.034)+.52*ink(side-1.805,.019);
        float notch=ink(abs(offset.x)+abs(offset.y)-.68,.041);
        // The nine tesserae are cut individually. Recess the brass in
        // a shadow groove and keep all scoring inside its existing edge.
        float sunward=side==abs(offset.x)?offset.x:-offset.y;
        float rim=ink(side-1.718,.028)*step(.0,sunward);
        float leaf=1.-smoothstep(.033,.069,abs(abs(offset.x)-abs(offset.y)));
        float corner=leaf*smoothstep(1.36,1.71,side);
        c*=(.91+.081*fract(id*.62)+.05*sunward)*(1.-.69*smoothstep(1.71,1.96,side));
        c+=vec3(.27,.27,.14)*rim*mineral*quiet;
        c+=vec3(.37,.20,.061)*(line+.67*corner)*(.68+.51*rough)*quiet;
        c+=vec3(.01,.72,.48)*safe*(line+notch+.37*smoothstep(1.21,1.87,side));
      }else{
        float border=road?abs(a.x):max(max(abs(a.x),abs(a.y)),dot(abs(a),vec2(.7071)));
        float track=ink(border-.81,.008)+.66*ink(border-.87,.004);
        if(!road)track+=ink(r-.69,.004)+ink(r-.66,.003);
        c+=vec3(.63,.34,.064)*track*(.51+.71*mineral);
      }
    }else if(chapter==9.){
      // Peat islands and stagnant water. The sluice exposes a damp,
      // silt-stained contour without changing collision or the safe lane.
      float peat=grain(q*vec2(.41,.52)+vec2(shift*.74,cut*.27));
      float level=.28+.18*(1.-uCustom[1].y);
      float bank=peat*.65+.35*mass+.078*cut-level;
      float moss=smoothstep(.0,.071,bank);
      response=vec3(.48,.78,.22);
      film=1.-moss;
      vec2 stream=vec2(.83*q.x-.63*q.y,.47*q.x+.76*q.y);
      float scum=grain(stream*vec2(1.84,3.57)+vec2(.031*t+cut*.62,shift+.09*t+peat));
      c*=mix(vec3(.13,.36,.46),vec3(1.32,1.07,.62),moss)*(.53+.58*mineral);
      c+=vec3(.097,.219,.022)*smoothstep(.064,.29,bank)*rough;
      c+=vec3(.18,.35,.034)*(ink(bank,.013)*scum+smoothstep(.59,.91,scum)*rough*(1.-moss))*quiet;
      c+=vec3(.118,.22,.133)*(1.-moss)*glare*scum;
    }else{
      // Bubbles and rifts under blue ice. The reflected solar terminator
      // sweeps sideways on the dragon's change of phase.
      vec2 fault=q*mat2(.47,.31,-.27,.41);
      // The fractures fork at acute angles, tapering into hairlines.
      // The small displaced copy sits below the surface of the ice.
      vec2 bend=vec2(.21*abs(fract(fault.y*.53)-.5),shift*.21);
      vec2 lines=fract(vec2(fault.x*.43,fault.y*.16)+bend+.016*cut+.059*shift)-.5;
      float seam=min(abs(lines.x),abs(lines.y));
      // A second edge is refracted under the ice. Its offset changes
      // with viewing angle and vanishes when seen from above.
      lines+=vec2(.021,-.015)*eye.xz;
      float under=min(abs(lines.x),abs(lines.y));
      float hair=abs(grain(fault*.81+.07*mineral)-.49);
      response=vec3(.47,.84,1.28);
      film=-1.;fleck=1.-smoothstep(.0,.08,min(hair,seam));
      float drift=smoothstep(.54,.88,mass+cut*.16+.17*fringe);
      float aurora=sin(q.x*.78+q.y*.51+t*.32+shift*1.7);
      float ray=smoothstep(-.32,.42,a.x*.61+sun*1.16-.85+.15*shift);
      vec3 tint=mix(vec3(.099,.423,.82),vec3(1.,.36,.063),ray);
      c*=vec3(.26,.53,.91)*(.49+.51*mineral+.47*aurora*aurora);
      float channel=1.-smoothstep(.0,.043,under);
      c*=1.-.53*channel;
      c+=tint*(.033+.68*exp(-seam*79.)*(.29+mass)+
        .42*ink(hair,.009)*smoothstep(.24,.58,mass))*quiet;
      c+=vec3(.16,.42,.61)*quiet*ink(under-.017,.004)*(.13+mineral);
      c+=vec3(.33,.52,.61)*drift*(.31+.73*rough);
      c+=vec3(.19,.29,.39)*glare*quiet*(.31+.62*mass);
      c+=vec3(.025,.149,.154)*quiet*(1.-eye.y)*smoothstep(.46,.95,aurora)*(.32+mass);
    }
    if(uCustom[3].w>0.)c=groundResponse(c,p.xz,uCustom[3],response,fleck,film,quiet);
    // Project broken shade from the surrounding cliffs into the arena,
    // even on a phone with shadow mapping off. Use existing samples.
    float occlusion=smoothstep(.48,.97,fringe*.65+mass*.54+cut*.21+.13*a.x);
    c*=1.-edge*.36-occlusion*.37;
    // A pale background behind a similarly coloured enemy erases its
    // silhouette. Cool the reflected light beneath the combat tells.
    float warning=uCustom[0].y;
    float wet=(chapter==9.||chapter==6.)?1.:0.;
    c=mix(c,vec3(dot(c,vec3(.23,.54,.23)))*vec3(.57,.64,.86),
      (.19+.23*wet)*warning);
    c*=1.-.21*wet*(1.-fringe);
  }else{
    // Avoid having a hanging gate or near cliff fill the camera.
    if(p.y>.21&&p.z>uCustom[0].w+.09){
      vec3 v=p-vec3(uCustom[0].z,1.,uCustom[0].w);
      float d=length(v-eye*dot(v,eye));
      float keep=smoothstep(2.12,4.38,d)*smoothstep(2.,6.,length(p-uCameraPosition.xyz));
      if(keep<.999&&dice(floor(gl_FragCoord.xy))>keep)discard;
    }
    float rim=pow(max(0.,1.-abs(dot(n,eye))),2.);
    float layer=grain(vec2(q.x+q.y*.37,p.y*4.81)+mineral*.62);
    c*=.65+.62*layer;
    c+=vec3(.112,.099,.087)*rim*(.37+rough);
    if(chapter==4.)c+=vec3(.17,.057,.014)*smoothstep(.63,.85,layer)*mineral;
    if(chapter==6.)c+=vec3(.061,.147,.119)*smoothstep(.65,.89,layer)*mineral;
    if(chapter==8.){
      // Stone and gilding share a weathered undercut in the cloud sea.
      c*=.71+.29*smoothstep(-.7,.84,p.y+.72*layer);
      c+=vec3(.115,.126,.089)*smoothstep(.57,.86,layer)*mineral*rim;
    }
    if(chapter==9.)c+=vec3(.062,.143,.017)*smoothstep(.55,.84,layer)*mineral;
    if(vColor.r>1.||vColor.b>1.||vColor.g>1.)c=vColor.rgb*(.53+.43*mineral+.29*rim);
    // The solar metal on the dial and ridges changes hue with the dragon.
    if(chapter==10.&&vColor.b>2.5)c=mix(vec3(.36,.67,1.48),vec3(1.73,.41,.064),sun)*(.64+.53*rough);
  }
  return vec4(c,1.);
}`;

const basin=`
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  float t=uCustom[0].x,realm=uCustom[1].z;
  vec2 q=p.xz;
  float drift=grain(q*.22+vec2(.17*t,.05*t));
  float wave=grain(q*vec2(.81,2.61)+vec2(drift,.21*t));
  vec3 c;
  if(realm==4.){
    float curl=grain(q*vec2(.19,.54)+vec2(t*.14,wave*.37));
    c=mix(vec3(.024,.012,.023),vec3(.32,.121,.045),curl*drift+.09*wave);
  }else if(realm==5.){
    float lava=grain(q*.48+vec2(drift,.4*wave));
    float seam=abs(lava-.41);
    c=vec3(.037,.009,.018)+vec3(1.21,.132,.014)*exp(-seam*17.)*(.25+.62*wave);
    c+=vec3(.35,.061,.019)*drift*drift;
  }else if(realm==7.){
    float abyss=grain(q*.32+vec2(wave*.25,-t*.08));
    c=vec3(.013,.008,.034)+vec3(.192,.031,.219)*pow(abyss,3.)*drift;
    c+=vec3(.089,.011,.069)*exp(-25.*abs(abyss-.36))*wave;
  }else if(realm==8.){
    float cloud=grain(q*.39+.39*wave+vec2(.14*t,drift));
    c=mix(vec3(.047,.106,.174),vec3(.279,.397,.406),cloud*drift+.18*wave);
    c+=vec3(.28,.17,.054)*smoothstep(.59,.92,cloud);
  }else if(realm==9.){
    float algae=grain(q*.71+vec2(drift,.082*t));
    float murk=1.-.66*uCustom[1].y;
    float skin=abs(algae-.54);
    c=vec3(.007,.028,.023)+vec3(.106,.218,.023)*algae*drift*murk;
    c+=vec3(.19,.39,.041)*wave*exp(-skin*34.)*murk;
    vec2 cell=q/3.56;
    float age=fract(dice(floor(cell))+.42*t);
    float r=length(fract(cell)-.5);
    c+=vec3(.17,.31,.075)*ink(r-.32*age,.014)*(1.-age)*murk;
  }else if(realm==10.){
    vec3 sky=mix(vec3(.055,.047,.162),vec3(.282,.076,.037),uCustom[1].w);
    float arc=sin(q.x*.33+q.y*.22+t*.39+drift);
    c=sky*(.26+wave)+vec3(.029,.147,.198)*drift*drift;
    c+=vec3(.099,.361,.411)*pow(abs(arc),17.)*wave*drift;
  }else{
    float white=grain(q*vec2(1.83,5.9)+wave-t*.38);
    c=mix(vec3(.003,.049,.087),vec3(.022,.236,.248),drift);
    c+=vec3(.33,.61,.62)*smoothstep(.32,.78,white*wave);
    c+=vec3(.042,.071,.076)*wave;
  }
  return vec4(c,1.);
}`;

const wind=`
out float vFade;
vec3 customVertex(vec3 p,vec3 local,vec3 normal,vec2 uv,vec4 color){
  float t=uCustom[0].x;
  vFade=1.;
  if(color.b<.5){
${gustShader}
    float age=fract(color.r+t*(.18+.14*color.g));
    p.x-=age*(1.13+.45*sin(6.28*color.r+t));
    p.y+=(uCustom[1].z==10.?1.-age:age)*(1.87+color.g*2.4);
    p.z+=.31*cos(age*7.+color.r);
    vFade=smoothstep(0.,.19,age)*(1.-smoothstep(.62,1.,age));
  }
  return p;
}`;

const air=`
in float vFade;
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  vec2 q=uv-.5,gap=p.xz-uCustom[0].zw;
  float t=uCustom[0].x,realm=uCustom[1].z,danger=uCustom[0].y;
  float clear=1.-.83*danger;
  vec3 tint=(realm==4.||realm==5.)?vec3(1.,.228,.031):vec3(.19,.69,.92);
  vec3 c;
  if(realm==7.)tint=vec3(.65,.21,.92);
  if(realm==8.)tint=vec3(.98,.61,.19);
  if(realm==9.)tint=vec3(.39,.83,.073);
  if(realm==10.)tint=mix(vec3(.27,.54,1.),vec3(1.,.263,.041),uCustom[1].w);
  if(vColor.b<.5){
    float glow=max(0.,1.-4.*dot(q,q));
    c=tint*glow*glow*vFade*clear*1.42;
  }else if(vColor.b<1.5){
    float r=dot(q,q),halo=max(0.,1.-4.*r);
    c=tint*halo*halo*(.21+1.27/(1.+99.*r))*(.92+.08*sin(t*4.+p.x));
    if(realm==8.)c*=.37;
  }else if(vColor.b<2.5){
    // Thin veils between the vertical layers. Graded rays only, no
    // depth-buffer reads and no full-screen volume pass.
    float u=uv.x+vColor.r+.024*sin(t*.41+q.y);
    float rays=.6+.26*sin(u*19.+.34*t)+.074*cos(u*65.-.31*t);
    float fade=1.-smoothstep(0.,.48,abs(q.x));
    c=tint*.29*fade*fade*rays*clear*vColor.g*smoothstep(0.,.19,uv.y)*(1.-smoothstep(.62,1.,uv.y));
  }else if(vColor.b<3.5){
    float ring=ink(length(q*vec2(1.8,1.))-.26,.009);
    float seal=ink(abs(q.x)+.5*abs(q.y)-.093,.011);
    float haze=grain(vec2(uv.x*39.,uv.y*3.-1.64*t));
    c=tint*(ring+seal+.13+.62*haze*haze+.81*exp(-uv.y*14.))*(1.-smoothstep(.47,1.,uv.y));
  }else if(vColor.b<4.5){
    // Cascading water, broken into vertical threads and clouds of spray.
    float flow=grain(vec2(uv.x*37.,uv.y*3.8+t*4.2));
    float foam=grain(vec2(uv.x*76.,uv.y*12.6+t*9.1)+flow*.44);
    float mist=1.-smoothstep(.02,.31,uv.y);
    float width=1.-smoothstep(.32,.49,abs(q.x)+.087*(flow-.5));
    c=vec3(.25,.51,.58)*width*(.14+.74*flow*foam+.54*flow*flow+.42*mist);
    c*=1.-smoothstep(.91,1.,uv.y);
    // Opening the sluice parts only the waterfall at the switch.
    if(realm==6.)c*=1.-.93*uCustom[1].y*step(.9,vColor.r)*(1.-smoothstep(.18,.31,abs(q.x)));
  }else if(vColor.b>7.5){
    // Sun above a moving shelf of atmospheric haze, partially occluded
    // by two distant ridges. The dial's last day alters both light bands.
    float drift=grain(vec2(p.x*.19+.035*t,p.y*.43));
    float crest=grain(vec2(p.x*.21,realm))*.29+grain(vec2(p.x*.63,realm))*.063;
    float valley=smoothstep(crest*.58,.33+crest*.57,uv.y);
    float ridge=smoothstep(crest,crest+.036,uv.y);
    float dust=smoothstep(.0,.13,uv.y)*(1.-smoothstep(.34,.94,uv.y));
    float lift=realm==4.?.18:realm==5.?.24:realm==9.?.36:.28;
    vec2 sun=vec2(q.x*3.04,uv.y-.37);
    sun.x+=realm==4.?.39:realm==9.?-.41:.0;
    float orb=exp(-length(sun)*9.);
    // A diffused glow only. The distant painted sky owns the solar disk.
    c=tint*dust*(.61+drift*.49)*(lift*(.33+.37*ridge+.36*valley)+.45*orb*ridge);
    if(realm==10.)c*=.37+.61*uCustom[1].w;
    c*=1.-smoothstep(.36,.49,abs(q.x));
  }else if(vColor.b>6.5){
    // Aurora ribbons over Zhongshan.
    float ribbon=uv.y-.43-.16*sin(p.x*.69+t*.61+vColor.r*4.);
    float wave=grain(vec2(p.x*2.21+t*.36,ribbon*2.31));
    float fade=1.-smoothstep(.23,.5,abs(q.x));
    c=mix(vec3(.032,.291,.369),tint,.17+.22*wave)*exp(-abs(ribbon)*5.7)*fade*wave;
  }else if(vColor.b>5.5){
    float mist=grain(p.xz*.36+vec2(-t*.16,q.y+t*.08));
    float weight=1.-smoothstep(.09,.5,length(q));
    c=tint*weight*mist*.28*clear;
    if(realm==8.){
      // Thread the cloud belt between successive peaks. Leave the tops
      // and bases of the sheets clear even in grazing views.
      float height=abs(q.y+.23*(mist-.5)+.09*q.x);
      float belt=(1.-smoothstep(.04,.33,height))*(1.-smoothstep(.24,.49,abs(q.x)));
      c=vec3(.129,.16,.17)*belt*(.19+.76*mist)*clear;
    }
    if(realm==9.)c*=1.-.76*uCustom[1].y;
  }else{
    vec2 a=vec2(uv.x*6.+vColor.r*9.,uv.y*3.-t*2.19);
    float curl=grain(a),fork=grain(a*2.3+curl);
    float heat=clamp(1.11-1.33*uv.y-1.57*abs(q.x)+.54*curl+.32*fork,0.,1.);
    heat*=1.-smoothstep(.27,.5,abs(q.x));
    c=vec3(1.31,.124,.006)*heat*heat+vec3(.61,.44,.026)*pow(heat,7.);
  }
  float near=smoothstep(1.6,5.1,length(uCameraPosition.xyz-p));
  return vec4(c*near*(1.-smoothstep(620.,1620.,dot(gap,gap))),1.);
}`;

export function frontierLight(chapter){
  function make(key,code,settings={},vertex){
    const lit=key==='stone';
    const m=(lit?createLambertMaterial3D:createUnlitMaterial3D)({side:'double',vertexColors:true,...settings});
    if(lit)m.environmentIntensity=0;
    m.shader=createCustomShader3D({key:'realm-'+key,glsl:weather+code,glslVertex:vertex});
    m.shader.uniforms[6]=chapter;
    return m;
  }
  return {stone:make('stone',stone),water:make('basin',basin),air:make('air',air,{blending:'additive',fog:false},wind)};
}
