// Pack the cadence above the existing shape cue. No extra meshes, stencil
// layers, HTML overlays or per-attack shader compilations.
export function symbol(h){
  const mark=h.pounce?9:h.ember?10:h.torrent?h.merge?13:h.side===1?12:11:h.rush?14:
    h.palace?15:h.venom?16:h.eclipse?h.day?17:18:0;
  return mark?mark+20*((h.beat??1)-1):0;
}
export const pattern=`
  if(motif>=9.){
    float slot=mod(motif,20.);
    float beat=floor(motif*.05);
    float advance=line?uv.y:progress;
    float inner=edgeInk(radius-.819,.019);
    float rim=edgeInk(radius-.972,.016+.01*fast);
    float soot=edgeInk(radius-.957,.058);
    float angle=atan(q.y,q.x+.0001);
    float lane=line?uv.y:angle*.15915494;
    float index=fract(lane*(line?3.:5.));
    float tick=step(index,.074+.056*beat)*inner;
    float moving=edgeInk(advance-t,.019);
    float wave=fract(advance*3.-t*2.);
    float blade=abs(q.x);
    float glyph=0.;
    vec3 tone;
    if(slot==9.||slot==14.){
      // Three slashes at the landing point. Stacked V marks point along
      // the real direction of travel, including a clipped charge.
      bool bone=slot==14.;
      tone=bone?vec3(1.12,.82,.43):vec3(1.54,.188,.023);
      float v=edgeInk(fract(uv.y*3.+blade*.289-t)-.5,.052)*step(blade,.637);
      float toe=edgeInk(abs(fract((q.x-q.y*.19)*2.55)-.5)-.019,.057);
      float paw=toe*step(.725,uv.y)*step(uv.y,.862)*step(blade,.56);
      glyph=line?max(.78*v,paw):inner*step(.6,fract(lane*9.));
      if(bone&&line)glyph=max(glyph,.75*edgeInk(uv.y-.926,.013));
    }else if(slot==10.){
      // Flame tongues along the inside edge. They never extend into the
      // safe pocket in the middle of a ring.
      tone=vec3(1.63,.157+.093*fast,.019);
      float flame=sin(46.*lane+4.*t)*.086+sin(111.*lane-6.*t)*.047;
      glyph=edgeInk(radius-.713-flame,.034)*.71;
      if(!ring)glyph=max(glyph,.49*edgeInk(wave-.26,.065));
    }else if(slot<14.){
      tone=slot==11.?vec3(.07,.99,.84):slot==12.?vec3(.26,.42,1.72):vec3(.46,1.13,1.61);
      float surge=sin(31.*advance-11.*t);
      glyph=line?edgeInk(wave+.186*blade-.64,.061):edgeInk(radius-.69-.057*surge,.031);
      if(slot==13.&&!ring){
        float delta=abs(abs(q.y)-blade);
        glyph=max(glyph,edgeInk(delta,.029)*step(radius,.53));
      }
    }else if(slot==15.){
      // A gate's legs and lintel. The bright outer ring is authoritative.
      tone=vec3(1.62,.794,.147);
      float gate=max(blade-.326,abs(q.y+.067)-.437);
      float lattice=edgeInk(abs(q.y+.091)-.142,.016)*step(blade,.446);
      glyph=max(lattice,edgeInk(gate,.022)*step(q.y,.321));
      if(ring||line)glyph=inner*step(.53,fract(lane*8.));
    }else if(slot==16.){
      tone=vec3(.65,1.18,.079);
      float curl=advance+.067*sin(lane*42.+t*6.);
      glyph=.69*edgeInk(fract(curl*2.6+t*1.4)-.53,.051);
    }else{
      bool day=slot==17.;
      tone=day?vec3(1.71,.432,.031):vec3(.615,.28,1.58);
      float ray=fract(lane*(day?12.:6.))-.5;
      glyph=max(inner,.81*edgeInk(ray,.059)*step(.58,radius)*step(radius,.87));
      if(!line&&!ring){
        float core=day?edgeInk(radius-.29,.018):
          edgeInk(radius-.38,.026)*smoothstep(.36,.39,length(q-vec2(.113,-.089)));
        glyph=max(glyph,core);
      }
    }
    // The row of notches is a second, non-colour cue for cast order.
    // A ring never stamps anything in its safe hollow.
    if(!ring){
      vec2 stamp=vec2(q.x/.143+.5*beat,line?(uv.y-.152)*4.7:q.y-.589);
      float rune=abs(fract(stamp.x+.5)-.5)*.137+abs(stamp.y);
      float notches=(1.-smoothstep(.032,.059,rune))*step(-.46,stamp.x)*step(stamp.x,beat+.46);
      glyph=max(glyph,notches);
    }
    float raised=mix(.55,1.,smoothstep(.21,.839,t));
    float pulse=max(max(rim,max(raised*glyph,tick)),moving*.72);
    float thin=1.-smoothstep(.972,1.,radius);
    float later=step(.5,beat)*(1.-smoothstep(.4,.8,t));
    vec3 stroke=mix(tone*(1.-.49*later),vec3(1.77,1.36,.8),fast*.76);
    vec3 body=mix(vec3(.082,.014,.025),tone*.34,step(advance,t));
    body=mix(body,vec3(.023,.011,.015),soot);
    float opacity=max(.79*soot,(.115+.105*t+.189*fast)*thin);
    vec3 c=mix(body,stroke,pulse);
    return vec4(c,max(opacity,pulse*(.74+.26*raised-.18*later))*thin);
  }
`;

const stone=[1.62,.429,.033],ember=[1.76,.184,.017],mist=[.14,1.04,.96],indigo=[.33,.69,1.75],
  bone=[1.5,1.084,.626],sun=[1.93,.885,.192],venom=[.714,1.41,.083],ice=[.801,.453,2.16],white=[1.63,1.483,1.09];
const pigments=[stone,ember,mist,indigo,white,bone,sun,venom,sun,ice];
export function realmSignals({rays,sparks,wash,beam,rng,low,reduced}){
  function shards(e,n,color,v=1){
    const count=reduced?2:low?Math.ceil(n*.61):n;
    for(let j=0;j<count;j++){
      const a=(j+rng()*.413)*6.283/count,k=(.93+rng()*3.8)*v;
      const dx=Math.sin(a),dz=Math.cos(a);
      sparks.push({x:e.x+dx*.341,y:.11,z:e.z+dz*.341,tint:j%3?color:white,t:0,
        gravity:14,vx:dx*k,vy:2.162+rng()*3.783,vz:dz*k,w:.082+rng()*.088,life:.206+rng()*.261});
    }
  }
  function emit(e){
    const {type,x,z,angle=0,r=2}=e;
    switch(type){
      case 'breakCast':
        wash(x,z,3.62,mist,.37,.13);shards(e,11,mist);return true;
      case 'stoneBeat':{
        wash(x,z,1.21,stone,.27,.18);shards(e,5,stone,.58);
        const dx=Math.sin(angle),dz=Math.cos(angle);
        for(let j=-1;j<=1;j++){
          const x0=x+dx*.64+dz*j*.31,z0=z+dz*.64-dx*j*.31;
          rays.push({last:[x0,.74,z0],next:[x0+dx*1.34,.154,z0+dz*1.34],
            width:.119,tint:sun,life:.202,t:0,alpha:.85});
        }
        return true;
      }
      case 'kindle':
        wash(x,z,r*1.15,ember,.33,.22);shards(e,16,ember,.95);return true;
      case 'confluence':
        wash(x,z,r*1.27,indigo,.359,.147);shards(e,22,mist,1.32);return true;
      case 'boneBreak':
        wash(x,z,3.19,bone,.44,.21);shards(e,24,bone,1.59);return true;
      case 'palaceBeat':
        wash(x,z,1.28,sun,.24,.41);return true;
      case 'venomSpit':
        shards(e,6,venom,.48);return true;
      case 'sunTurn':
        wash(x,z,3.19,e.day?sun:ice,.44,.39);shards(e,8,e.day?sun:ice);return true;
      case 'surge':break;
      default:return false;
    }
    const id=symbol(e)%20;
    if(id<9)return false;
    const color=pigments[id-9];
    const dx=Math.sin(angle),dz=Math.cos(angle);
    if(e.kind==='line'){
      const l=e.length;
      for(let side=-1;side<=1;side++){
        const a=x+dz*r*.786*side,b=z-dx*r*.786*side;
        rays.push({last:[a,side?.401:.192,b],next:[a+dx*l,.111,b+dz*l],
          width:side?.122:.256,tint:side?color:white,life:side?.238:.134,t:0,alpha:.91});
      }
      if(e.source==='kui'&&(e.pounce||e.rush))wash(x+dx*l,z+dz*l,r*1.33,color,.32,.15,.156);
    }else{
      const ring=e.kind==='ring';
      wash(x,z,r+1.07,color,.337,ring?.923:.145);
      if(ring||reduced)return true;
      const count=low?5:9;
      for(let j=0;j<count;j++){
        const a=j*6.283/count,ax=x+r*.74*Math.sin(a),az=z+r*.74*Math.cos(a);
        const tall=e.palace||e.eclipse;
        rays.push({last:[ax,tall?3.36:.098,az],next:[ax+dx*.176,tall?.11:1.216+rng()*.729,az+dz*.176],
          width:.161,life:.189,tint:color,t:0,alpha:.82});
      }
    }
    return true;
  }
  function draw(s,quiet){
    const boss=s.enemies.find(e=>e.id==='kui');
    if(!boss||boss.hp<=0)return;
    const t=(s.actionTick??s.tick)/60;
    if(s.chapter===6&&!s.drained&&s.power!==0&&!boss.stun){
      const dx=Math.cos(boss.angle),dz=-Math.sin(boss.angle);
      for(const d of [-1,1]){
        const height=2.49+(quiet?0:.21*Math.sin(t*4.1));
        beam(boss.x+dx*.849*d,1.94,boss.z+dz*.849*d,boss.x,height,boss.z,.134,d>0?indigo:mist,.683);
      }
    }
    if(s.chapter===5&&!quiet){
      // A few embers mark the seed of the advancing fire. Nearby rings
      // retain the same clear core, even in the final volley.
      for(const h of s.hazards){
        if(h.source!=='kui'||h.t>.86||h.kind!=='circle')continue;
        for(let j=0;j<(low?3:6);j++){
          const a=j*2.4,k=(t*2.18+j*.729)%1;
          const x=h.x+Math.cos(a)*h.r*.76,z=h.z+Math.sin(a)*h.r*.76;
          beam(x,.13+k*.815,z,x+.127*k,.297+k*.893,z,.083,ember,.84*(1-k));
        }
      }
    }
  }
  return {emit,draw};
}
