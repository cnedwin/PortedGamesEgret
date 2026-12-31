// One set of Egret passes for the outer realms. The artwork is selected by
// a constant per draw, never by adding lights, framebuffers or texture sets.
import {createLambertMaterial3D,createCustomShader3D,createUnlitMaterial3D,waterPreset3D} from '@egret/engine/world3d';
import {responseShader,gustShader} from './surface-response.mjs';
import {weather} from './weather.mjs';

// Uniforms: time, danger, hero x/z | dawn, sluice, realm, daylight.
const stone=responseShader+`
// Distances to three neighbours on a triangular lattice. A warped
// bisector gives stable, connected rock fractures instead of noisy dots.
// Distance to the fault, distance to the core and which lip faces the
// key light. Unfold the triangle before evaluating the light direction.
vec3 splitRock(vec2 p){
  vec2 f=fract(vec2(p.x-p.y*.57735,p.y*1.1547));
  bool flip=f.x+f.y>1.;
  if(flip)f=1.-f;
  vec2 v=vec2(f.x+f.y*.5,f.y*.866025);
  float a=dot(v,v),b=a+1.-2.*v.x,d=a+1.-v.x-1.73205*v.y;
  float lo=min(a,min(b,d)),hi=max(a,max(b,d));
  vec2 axis=a==hi?vec2(-.5,.866025):b==hi?vec2(.5,.866025):vec2(1.,0.);
  float side=(a==hi?b:a)==lo?1.:-1.;
  return vec3((a+b+d-hi-2.*lo)*.5,lo,dot(axis,vec2(.49,-.87))*side*(flip?-1.:1.));
}

// Broad occlusion beneath a chipped rim, with a narrower sunlit bevel.
// Keep the two edges together when their separation falls below a pixel.
float bevel(vec3 slab,float grit,float width){
  float aa=min(.12,fwidth(slab.x)*.64);
  float rim=smoothstep(.0,width+aa,slab.x);
  float light=ink(slab.x-width*.81,width*.37)*width/(width+aa);
  return .48+.52*rim+slab.z*light*(.37+.41*grit);
}

// Cross-ripples: a long swell against broken, much shorter highlights.
// The slower swell is anchored to the bank even when the camera orbits.
vec2 surfaceLight(vec2 p,float phase,float warp){
  float swell=grain(p*vec2(1.96,4.3)+vec2(.31*phase,.74*phase+warp));
  float chop=grain(p*vec2(4.3,12.1)+vec2(-.74*phase+warp,2.1*swell-phase));
  float crest=.61*swell+.39*chop;
  return vec2(crest,smoothstep(.66,.87,crest));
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
    // Continuous strata in metres, independent of room UV or camera zoom.
    float wear=grain(q*mat2(1.37,.68,-.51,1.21)+shift*.8+cut*.18);
    vec2 chip=vec2(shift*.59+cut*.073,wear*.14-shift*.23)+rough*.022;
    float chips=wear*.74+mineral*.26;
    float polish=smoothstep(.21,.76,chips);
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
      float bed=dune*.57+.19*wear+.018*rough;
      float layer=fract(bed),iron=sin(bed*15.7+wear*1.8);
      float dust=smoothstep(-.05,.43,.73*shift+.32*wear+.083*iron);
      // Split along the bedding plane. Sand collects in the bottoms
      // of the steps and progressively buries the rock joints.
      vec3 shale=splitRock(vec2(.31*q.x-.14*q.y,bed*1.41)+chip*.37);
      float lip=ink(layer-.073,.037);
      float steppe=.81+.32*smoothstep(.18,.67,layer)-.25*ink(layer-.91,.067);
      vec3 rock=c*vec3(1.05,.71,.53)*steppe*(.64+.39*wear+.32*mass);
      rock*=mix(1.,bevel(shale,rough,.069),.56)*(.92+.08*iron);
      rock+=vec3(.18,.071,.021)*lip*chips;
      rock+=vec3(.13,.046,.019)*ink(fract(4.3*bed)-.4,.066)*mineral;
      float drift=.5+.5*sin(29.*dune+3.7*wear);
      vec3 sand=c*vec3(1.39,1.08,.71)+vec3(.21,.092,.035)*(.43+.55*drift);
      c=mix(rock,sand,.82*dust);
    }else if(chapter==5.){
      // Charred lava crust. Fissures widen towards the furnace. The
      // underlying glow recedes before a cast so warnings win in value.
      vec3 slab=splitRock(q*mat2(.42,-.11,.18,.56)+chip+vec2(.21*wear,.14*mineral)+.17*sin(q.yx*.91));
      vec3 crust=splitRock(q*mat2(1.72,-.58,.45,1.11)+.67*chip);
      float magma=slab.x+.035*cut+.028*rough;
      float width=.003+.013*fringe+.029*max(0.,shift);
      response=vec3(1.75,.42,.042);
      film=-1.;fleck=1.-smoothstep(width,width+.13,magma);
      float heat=smoothstep(.28,.78,mass+.14*fringe+.23*wear);
      float pulse=.83+.17*sin(t*1.63+q.x*.7+shift*5.);
      vec3 basalt=c*vec3(.34,.42,.57)*(.46+.71*mass+1.4*slab.y);
      basalt*=bevel(slab,rough,.086)*mix(1.,bevel(crust,mineral,.074),.67);
      float ash=smoothstep(.44,.79,wear+.33*cut)*smoothstep(.07,.25,slab.x);
      c=basalt+vec3(.043,.032,.033)*ash*(.33+1.18*rough);
      float fire=heat*quiet*pulse;
      float edgeHeat=exp(-24.*max(0.,magma-width));
      c+=vec3(1.27,.095,.009)*edgeHeat*fire*(.36+.71*rough);
      c+=vec3(2.37,.69,.067)*ink(magma-width*.51,width+.006)*fire;
      c+=vec3(.63,.085,.006)*ink(crust.x,.026)*edgeHeat*fire;
    }else if(chapter==6.){
      // Twin streams braid through pale calcite shoals. Sun threads
      // flow in opposite directions on either side of the watershed.
      float bend=q.x*.77+q.y*.27+sin(q.y*.67+shift)*1.36+cut*.26;
      float bar=sin(bend+shift*2.21)*.27+shift+.097*cut+.13*(wear-.5)+.033*(rough-.5);
      float shoal=smoothstep(.015,.073,bar);
      response=vec3(.29,.86,1.);
      film=1.-shoal;
      float depth=smoothstep(-.53,.042,bar);
      vec3 limestone=splitRock(q*mat2(.59,.46,-.13,1.33)+1.68*chip+wear*.21);
      vec3 shore=c*vec3(1.51,1.35,1.01)*mix(1.,bevel(limestone,rough,.087),.61)*(.51+.69*chips);
      shore*=.46+.73*smoothstep(.01,.25,bar);
      vec2 v=vec2(q.x+.14*q.y,q.y-.19*q.x);
      vec2 swell=surfaceLight(v,t*.79,shift*3.+.67*wear);
      vec3 pool=mix(vec3(.002,.056,.083),vec3(.018,.253,.214),depth)*(.68+.62*wear);
      // Pale stones show through the shallows. Reflected sky narrows
      // towards the zenith, leaving the wet ledges readable at low angles.
      pool+=shore*.54*depth*depth;
      float sky=smoothstep(.25,.87,swell.x+.21*glare-.14*shift);
      pool+=vec3(.065,.194,.218)*sky*(1.42-eye.y)*quiet;
      float foam=ink(bar+.013,.024)*smoothstep(.22,.84,rough+.31*wear);
      float lace=ink(bar+.086+.043*swell.x,.012)*swell.x;
      c=mix(pool,shore,shoal);
      c+=vec3(.56,.89,.92)*quiet*(.51*foam+.22*lace+.49*film*swell.y*(.44+glare));
      c+=vec3(.19,.32,.31)*glare*polish*quiet*shoal;
    }else if(chapter==7.){
      // Splintered shale and bone dust in the wake of the beast.
      vec2 bed=q*mat2(.79,-.15,.32,.32);
      vec3 split=splitRock(bed+chip*1.31+vec2(.29*wear,.14*cut)+.11*sin(q.yx*.96));
      float strata=grain(bed*vec2(3.56,.91)+chip*1.08);
      float scar=abs(grain(q*vec2(.57,.23)+vec2(shift*.6,cut*.15))-.51+.044*cut);
      response=vec3(.71,.4,1.);
      film=-1.;fleck=1.-smoothstep(.0,.099,scar);
      float ivory=smoothstep(.57,.84,strata*.52+mass*.41+.22*chips+.099*cut);
      c*=vec3(.51,.47,.71)*(.39+.59*strata+.42*wear);
      c+=vec3(.24,.192,.143)*ivory*(.49+.58*rough);
      c+=vec3(.15,.126,.079)*ink(strata-.63,.033)*ivory;
      c*=mix(1.,bevel(split,mineral,.079),.33+.54*polish)*(.21+.79*smoothstep(.001,.041,scar));
      c+=vec3(.43,.059,.82)*exp(-scar*67.)*(.15+fringe)*quiet*mineral;
      c+=vec3(.121,.073,.19)*ink(scar-.032,.005)*rough;
    }else if(chapter==8.){
      // A suspended jade astrolabe. The cloud inclusions continue through
      // the plate joints. The boss's real 4 m grid takes precedence.
      vec2 tile=q*.5;
      vec2 face=fract(tile)-.5;
      float joint=max(abs(face.x),abs(face.y));
      float block=dice(floor(tile));
      float jade=grain(q*mat2(.23,.34,-.19,.57)+vec2(.72*shift+.12*cut,shift*1.36+.29*wear));
      response=vec3(.51,.98,.85);
      float bright=smoothstep(.26,.69,jade);
      float vein=jade-.51+.16*shift+.047*cut+.088*(wear-.5);
      float lacquer=(.25+.75*mass)*quiet;
      c*=mix(vec3(.092,.36,.42),vec3(1.19,1.15,.96),bright);
      c*=.75+.32*block+.16*wear;
      c*=1.-.31*ink(vein,.021);
      c+=vec3(.186,.29,.22)*ink(vein-.043,.011)*mineral*lacquer;
      c+=vec3(.32,.167,.048)*ink(vein+.024,.006)*polish*lacquer;
      c+=vec3(.21,.26,.19)*glare*lacquer;
      // Cut the outer jade paving only. The nine playable blocks each
      // retain a single uninterrupted surface and their own brass border.
      vec2 d=p.xz-vec2(0.,-38.);
      if(max(abs(d.x),abs(d.y))>=6.){
        float side=abs(face.x)>abs(face.y)?face.x:-face.y;
        c*=1.-.72*smoothstep(.479,.502,joint);
        c+=vec3(.21,.24,.163)*ink(joint-.476,.006)*step(0.,side)*quiet;
      }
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
      float bank=peat*.65+.35*mass+.078*cut+.095*(wear-.5)+.037*(rough-.5)-level;
      float moss=smoothstep(-.002,.055,bank);
      response=vec3(.48,.78,.22);
      film=1.-moss;
      // Still black water mirrors the canopy. Submerged root shadows
      // and sparse duckweed replace the luminous grid on the swamp.
      vec2 ripple=surfaceLight(q*mat2(1.47,.31,-.46,.73),t*.23,shift*2.+.43*peat);
      float grove=grain(vec2(q.x*.92+q.y*.42,q.y*.24)+ripple.x*.44);
      float gap=smoothstep(.29,.87,grove+.59*(ripple.x-.5));
      vec3 water=vec3(.004,.023,.024)+vec3(.013,.061,.059)*ripple.x;
      water+=vec3(.07,.141,.11)*gap*(1.31-eye.y)*quiet;
      water+=vec3(.23,.35,.19)*gap*ripple.y*quiet;
      // Deposits cluster along the former high water mark as it drains.
      vec2 pads=q*mat2(3.18,1.12,-1.97,3.64)+vec2(.023*t+.78*peat,.79*wear+.011*t);
      vec2 cell=floor(pads);
      float seed=dice(cell);
      vec2 leaf=fract(pads)-.5+vec2(fract(seed*9.37)-.5,dice(cell+1.53)-.5)*.65;
      float pond=1.-smoothstep(.026,.17,abs(bank+.033));
      float flock=smoothstep(.56,.89,.58*wear+.34*seed+.25*pond+.12*mineral);
      float pad=ink(length(leaf*vec2(.9,1.21)),.079+.114*seed)*flock;
      water=mix(water,mix(vec3(.039,.091,.014),vec3(.33,.38,.059),seed),pad*(.39+.59*pond));
      vec3 turf=c*vec3(.91,.73,.52)*(.41+.73*chips);
      float velvet=smoothstep(.28,.69,wear+.41*cut+.25*(rough-.5));
      turf+=vec3(.154,.195,.033)*velvet*(.37+.57*rough);
      turf*=.37+.77*smoothstep(.012,.155,bank);
      c=mix(water,turf,moss);
      c+=vec3(.139,.239,.058)*ink(bank-.011,.011)*polish*quiet;
    }else{
      // Bubbles and rifts under blue ice. The reflected solar terminator
      // sweeps sideways on the dragon's change of phase.
      // Uneven, elongated plates. The buried fracture is displaced in
      // the viewing direction, so the two edges separate at grazing angles.
      vec2 fault=q*mat2(.106,.127,-.14,.236)+.36*chip+vec2(.072*wear,.034*cut);
      fault+=.14*sin(q.yx*.53+.37*shift);
      vec3 top=splitRock(fault);
      vec3 under=splitRock(fault+vec2(.043,.066)*eye.xz);
      float seam=top.x;
      float hair=abs(grain(q*mat2(-.61,.25,.54,.19)+chip*.35)-.46);
      float sheet=smoothstep(.26,.69,mass+.33*wear);
      float frost=smoothstep(.36,.8,mass+.24*cut+.25*(wear-.5)+.27*fringe);
      response=vec3(.47,.84,1.28);
      film=-1.;fleck=1.-smoothstep(.0,.08,min(hair,seam));
      float ray=smoothstep(-.32,.42,a.x*.61+sun*1.16-.85+.15*shift);
      vec3 tint=mix(vec3(.084,.49,.91),vec3(.99,.38,.097),ray);
      float cloud=grain(q*mat2(.59,.51,-.45,1.63)+.81*mass+wear*.58+eye.xz*.14);
      float veil=smoothstep(.26,.81,cloud+.36*shift);
      c*=vec3(.173,.414,.88)*(.49+.51*mineral+.53*veil);
      c+=vec3(.071,.171,.263)*veil*chips;
      c*=.71+.29*smoothstep(.002,.048,under.x);
      float fork=ink(hair,.009)*(1.-smoothstep(.03,.36,seam))*polish;
      c+=vec3(.089,.174,.31)*quiet*ink(under.x-.017,.009)*(.27+mineral);
      c+=tint*(.019+.51*exp(-seam*74.)*(.11+.91*sheet)+.38*fork)*quiet;
      c+=vec3(.33,.54,.71)*ink(seam,.004)*(.34+.29*top.z)*sheet*quiet;
      c+=vec3(.21,.35,.41)*frost*(.31+.52*rough);
      c+=vec3(.18,.28,.43)*glare*quiet*(.23+.62*polish);
      // Small pockets trapped in the milky edge, never a field of snow.
      vec2 bubbles=q*7.3+wear*.71+eye.xz*.39;
      float air=ink(length(fract(bubbles)-.5),.136)*step(.72,dice(floor(bubbles)));
      c+=vec3(.23,.47,.55)*air*frost*quiet;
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

const current=waterPreset3D('river'),pond=waterPreset3D('lake');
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
    float algae=grain(q*vec2(.51,.24)+vec2(drift,.079*t));
    float murk=1.-.66*uCustom[1].y;
    float gleam=grain(q*vec2(1.81,8.43)+vec2(.16*t,wave+.23*t));
    c=vec3(.004,.016,.021)+vec3(.049,.137,.082)*smoothstep(.36,.87,algae+.23*gleam);
    c+=vec3(.29,.403,.076)*smoothstep(.67,.83,drift*wave)*murk;
    vec2 cell=q/3.56;
    float seed=dice(floor(cell));
    float age=fract(seed+.34*t);
    float r=length(fract(cell)-.5+.34*vec2(seed-.5,fract(seed*13.)-.5));
    c+=vec3(.09,.18,.104)*ink(r-.26*age,.008)*(1.-age)*murk*step(.62,seed);
    // Patches of sky between the trees break into ripples at grazing angles.
    float sky=1.-abs(normalize(uCameraPosition.xyz-p).y);
    float reflection=smoothstep(.39,.68,algae+.12*wave)*sky*sky;
    c+=vec3(.097,.22,.20)*reflection*murk*(.48+gleam+${pond.rippleStrength}*sin(q.y*7.+t));
  }else if(realm==10.){
    vec3 sky=mix(vec3(.055,.047,.162),vec3(.282,.076,.037),uCustom[1].w);
    float arc=sin(q.x*.33+q.y*.22+t*.39+drift);
    c=sky*(.26+wave)+vec3(.029,.147,.198)*drift*drift;
    c+=vec3(.099,.361,.411)*pow(abs(arc),17.)*wave*drift;
  }else{
    // Elongate the current under the cataracts and soften the white crest
    // as it recedes. Dust, lava, cloud and ice retain their own palettes.
    float white=grain(q*vec2(2.47,12.39)+1.6*wave-t*.72);
    float ripple=abs(fract((q.y+.8*drift+.3*wave-.78*t)/${current.wavelength})-.5);
    float thread=1.-smoothstep(.01,${current.foamWidth/current.wavelength},ripple);
    c=mix(vec3(.003,.049,.087),vec3(.022,.236,.248),drift);
    c+=vec3(.33,.61,.62)*smoothstep(.45,.82,white*wave);
    c+=vec3(.042,.071,.076)*wave;
    c+=vec3(.13,.32,.33)*thread*white*(1.-smoothstep(13.,38.,length(p-uCameraPosition.xyz)));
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
