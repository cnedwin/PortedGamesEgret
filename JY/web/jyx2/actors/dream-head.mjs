import { blend, clamp, curve, dye, jade, mix, porcelain, sides, smooth, turn } from './dream-loom.mjs';

const head='Head', inkBlack=0x191722, rouge=0xb55543;
const sq = x => x*x;
const bell = (x,w) => Math.exp(-sq(x/w));

// Shape the planes of the face and the features against one common surface.
// Extra angular samples around the nose leave room for the bridge and alae.
export function sculptHead(g,r) {
  const {grid,jewel,strand,surface}=g;
  surface('skin');
  const {skin,fine,old,width,beard,ink,gold,detail,bias,age}=r;
  const w = 1 + (width-1)*.66 + .048*bias;
  const hollow = old ? .42 : fine ? .04 : .15;
  const jaw=(fine ? -.37 : .38) + .57*bias + (width-1)*2.13;
  const severe=r.stance==='claw'||r.stance==='force'||r.stance==='draw';
  const brow = fine ? .17 : .42, nose = fine ? .82+.084*bias : 1.02+(age-35)*.0025+.075*bias;
  // height, half breadth, front, back, nose projection
  const face=[
    [144.9,1.1,7.5,4.4,0],[145.4,2.86,9,1.6,0],[146.3,4.29+jaw*.46,9.45,-1.1,0],
    [147.4,5.5+jaw*.7,9.26,-3,0],[148.6,6.5+jaw*.89,9.68,-4.9,0],[149.4,6.95+jaw*.81,9.71,-5.7,.1],
    [150.3,7.48+jaw*.61,9.64,-6.8,.32],[151,7.75+jaw*.49,9.62,-7.4,.76],
    [151.3,7.89+jaw*.4,9.64,-7.7,1.32],[151.6,7.97+jaw*.4,9.64,-7.8,2.27],[152.1,8.13+jaw*.31,9.67,-8.1,2.58],[153.1,8.43+jaw*.16,9.7,-8.45,2.14],
    [154.35,8.74,9.63,-8.77,1.46],[155.5,8.78,9.49,-8.89,1.03],[156.6,8.72,9.65,-9,.74],
    [157.75,8.67,10,-9,.34],[158.7,8.7,10.14,-8.98,.06],[160.5,8.7,10,-8.67,0],
    [162.3,8.48,9.58,-8.33,0],[164.3,7.91,8.37,-7.41,0],[166.4,6.6,6.7,-6.4,0],
    [168,4.55,4.58,-4.52,0],[169.1,2.5,2.4,-2.35,0],[169.6,.1,.1,-.1,0],
  ];
  function section(y) {
    let j=1;
    while (j<face.length-1 && face[j][0]<y) j++;
    const a=face[j-1], b=face[j], t=clamp((y-a[0])/(b[0]-a[0]));
    return a.map((v,i)=>mix(v,b[i],t));
  }
  function front(x,y,row=section(y)) {
    const [,radius,f,b,n] = row, d=Math.abs(x)/w;
    const side = Math.sqrt(Math.max(0,1-sq(d/radius)));
    const plane = (f+b)*.5+(f-b)*.5*side*(1+.21*(1-side));
    return plane + nose*n*bell(d,1.18+.22*bell(y-152,1))
      + 1.14*bell(d-1.23,.67)*bell(y-151.74,.58)
      - hollow*bell(d-5.41,1.76)*bell(y-150.74,1.86)
      + .33*bell(d,2.35)*bell(y-148.88,1.32)
      + .44*bell(d-4.8,2.6)*bell(y-153.7,2.45)
      - .59*bell(d-3.8,2.12)*bell(y-155.6,1.36)
      + brow*bell(d-3.54,2.56)*bell(y-157.63,1.2);
  }
  grid(72,face.length-1,(u,v,i,j)=>{
    const a=turn*(u-.5)+.39*Math.sin(turn*u);
    const [y,rx,f,b]=face[j], x=w*rx*Math.sin(a), d=Math.abs(x), c=Math.cos(a);
    const z=c>0?front(x,y,face[j]):(f+b+(f-b)*c)/2;
    const blush=c<0 ? 0 : .25*bell(d-5.65,2.34)*bell(y-153.13,1.85)+.18*bell(d,1.55)*bell(y-151.85,.66);
    const shade=.57+.36*Math.max(0,c)+.074*bell(y-153,1.94)
      -.37*bell(y-155.9,1.25)*bell(d-4,2.6)-.22*bell(y-151,.61)*bell(d,1.65)
      -.2*bell(y-145,.97)-.25*bell(y-157.4,1.53)*bell(d-8.1,1.27)
      -.2*bell(y-147.75,.57)*bell(d,2.2)-.21*bell(y-161.55,1.43);
    return [[x,y,z],dye(skin,rouge,blush),head,shade];
  });
  const stroke=(points,color,bind=head,depth=.55) =>
    strand(points.map(([x,y,q,h=.18])=>[x,y,front(x,y)+h,q]),color,bind,6,points.length*2,depth);
  const eyes='Gaze', eyeY=155.55, lift=(fine?.39:.22)+.26*bias+(severe?.26:0)-(old?.38:0);
  const accent = detail==='lion' ? 0xa97136 : old ? dye(ink,inkBlack,.28) : ink;
  for (const s of sides) {
    surface('skin');
    // Turn the ear bowl outwards. The antihelix and rolled rim stay visible
    // in profile and the lobe reconnects to the cheek below the sideburn.
    const ear=dye(skin,rouge,.19), fold=dye(skin,rouge,.52);
    jewel(s*8.85*w,153.79,.14,1.53,2.77,1.4,ear,head,12,7);
    jewel(s*9.6*w,154.02,.94,.74,1.84,.67,fold,head,10,6);
    strand([[s*8.57*w,155.39,1.46,.21],[s*9.78*w,156.2,1.16,.39],
      [s*10.22*w,155.19,.82,.38],[s*9.92*w,153.63,.97,.29],[s*9.31*w,151.7,1.05,.11]],ear,head,7,14);
    strand([[s*9.94*w,154.94,1.51,.08],[s*9.67*w,154.14,1.69,.21],
      [s*9.58*w,153,1.52,.08]],skin,head);
    if (r.female && r.hair!=='hood') {
      surface('bronze');
      const x=s*9.22*w;
      jewel(x,151.48,1.51,.56,.62,.49,gold,head);
      strand([[x,151.5,1.5,.15],[x,148.5,1.4,.12]],gold,head,5,2);
      jewel(x,148.21,1.4,.51,.97,.5,detail==='pearl'?porcelain:jade,head);
    }
    surface('skin');
    stroke([[s*.48,151.39,.016],[s*1.02,151.4,.117],[s*1.54,151.52,.02]],0x713b32);
    const eyeWidth=(fine?3.75:3.64)+.21*bias, aperture=(old?.51:fine?.78:.632)*(severe?.9:1);
    const eye=(t,h=0,push=0)=>{
      const x=s*(1.63+.29*r.phase+eyeWidth*t), y=eyeY+lift*(t-.44)+h;
      return [x,y,front(x,y)+.14+.31*Math.sin(Math.PI*t)+push];
    };
    const arch = t=>aperture*Math.max(.016,Math.sin(Math.PI*t))**.82;
    grid(16,5,(t,h)=>[eye(t,(h-.38)*1.59*arch(t)),0xfcdec1,eyes,1.08-.47*h],false,s<0);
    // Conform the cornea to the eyelid's curved surface. Separate limbus,
    // amber lower iris and dark pupil avoid spheres poking out in profile.
    const iris=detail==='lion'?0xbfb19a:0x623a26;
    grid(18,5,(u,v,i,j)=>{
      const a=turn*u, rad=[.014,.42,.59,.75,.91,1][j];
      const t=.467+.189*rad*Math.cos(a), h=.108+aperture*.766*rad*Math.sin(a);
      const c=j<2?(detail==='lion'?0xe5dacc:0x17121a):j===5?0x241c22:iris;
      return [eye(t,h,.092+.11*(1-rad)),c,eyes,.91-.43*Math.sin(a)];
    },true,s>0);
    const [ex,ey,ez]=eye(.467-s*.052,.29,.21);
    jewel(ex,ey,ez,.121,.116,.054,0xfffbe7,eyes,7,4);
    const top=[],bottom=[],crease=[],lid=[];
    for (let i=0;i<=10;i++) {
      const t=i/10, k=Math.sin(t*Math.PI);
      top.push([...eye(t,.95*arch(t),.135),.045+.113*Math.sin(t*2.56)]);
      bottom.push([...eye(t,-.62*arch(t),.085),.015+.052*t]);
      crease.push([...eye(t,.91*arch(t)+.39*k,-.055),.01+.043*k]);
      lid.push([...eye(t,-.72*arch(t)-.14*k,-.03),.014+.09*k]);
    }
    top.push([...eye(fine?1.18:1.1,fine?.24:.14,.09),.011]);
    strand(top,inkBlack,eyes,6,16,.71);
    strand(bottom,dye(inkBlack,rouge,.53),eyes,5,12,.6);
    strand(crease,dye(skin,0x582628,.52),head,5,12,.58);
    strand(lid,dye(skin,rouge,.25),head,5,12,.58);
    const y=157.19+(fine?.44:0)-(severe?.28:0), archHeight=(fine?.59:.95)+lift+.24*bias;
    const archLine=[[1.22*s,y,.056],[2.29*s,y+.19,fine?.234:.384],[4.25*s,y+archHeight*.78,fine?.216:.35],
      [5.69*s,y+archHeight,.18],[6.88*s,y+archHeight-.4,.012]];
    stroke(archLine,accent,head,.68);
    stroke(archLine.map(([x,y,d])=>[x,y+d*.92,.014+d*.18,.21]),dye(accent,inkBlack,.2));
    if (old || age>44) {
      const patina=dye(skin,0x804336,.45);
      stroke([[2.21*s,154.55,.01],[4.4*s,154.1,.086],[6.22*s,154.7,.02]],patina);
      stroke([[1.75*s,151.5,.02],[2.54*s,150.14,.095],[3.07*s,148.42,.015]],patina);
      if (old) stroke([[.76*s,157.86,.026],[1.01*s,158.85,.11],[1.67*s,159.84,.01]],patina);
    }
    if (beard!=='none') {
      surface('hair');
      const length={stache:0,fork:10,brush:6,wild:14,flow:21}[beard];
      strand([[.12*s,150.4,10.14,.27],[1.66*s,150.22,10.14,.61],[3.1*s,149.25,9.49,.61],
        [4.58*s,147.84-length*.28,9.9,.09]],ink,head,7,10,.62);
      if (length) {
        // A continuous under-beard carries smaller, swept surface locks.
        if (s===1) g.loft([[145-length,1.3,1.17,11+length*.16,length*.11],
          [144-length*.55,4.11,3.28,8.1+length*.13,length*.05],
          [144.7,6.43,4.59,5.93],[147.68,6.87,4.38,5.16],[149.15,6.41,3.96,4.9]],
          ink,y=>blend(head,'Chest',.42*smooth((144-y)/length)),16);
        for (let k=0;k<6;k++) {
        const t=k/5, reach=length*(1-.62*t)+1.22*Math.cos(14*t+s);
        const lock=[[s*(.32+t*5.78),146.68+t*2.2,8.28-4.01*t*t,1.38],
          [s*(.47+t*4.96),144.2,10.18-2.21*t,1.29],
          [s*(.61+t*3.6)+reach*.09,144-reach*.61,11.44+.14*reach-1.45*t,.98],
          [s*(1.2+t*4.3)+reach*.13,144-reach,12+.19*reach,.037]];
        strand(lock,dye(ink,porcelain,.09*(k%2)),u=>blend(head,'Chest',smooth(u)*.42),6,9,.53);
        }
      }
    }
  }
  surface('skin');
  const lip=fine?0xab443e:dye(skin,0x89372e,.59);
  const smile=old?-.38:(r.stance==='rush'||fine?.24:-.07)+.29*bias;
  stroke([[-2.58,148.93+smile,.02],[-.89,149.27,.28],[0,149.21,.17],[.89,149.27,.28],[2.58,148.93+smile,.02]],lip);
  stroke([[-2.43,148.93+smile,.03],[0,148.61,.37],[2.43,148.93+smile,.03]],dye(lip,skin,.35));
  stroke([[-2.64,148.91+smile,.04],[0,148.97,.105],[2.64,148.91+smile,.04]],0x602e30,head,1.1);
  if (detail==='scar') stroke([[-5.7,157.8,.02],[-4.2,154.9,.19],[-2.7,152.6,.06]],0x954a3a,head,1);
  if (detail==='mask' || detail==='blind') {
    surface('cloth');
    const blind=detail==='blind';
    grid(32,5,(u,v)=>{
      const a=turn*u, z=Math.cos(a);
      const y=blind?153.94+3.66*v:145+8.4*v+1.6*(1-z);
      return [[9.42*w*Math.sin(a),y,.5+(z>0?12.64:10)*z],r.id===74?0xa8282b:r.sash,head,.68+.28*v+.12*Math.cos(v*12)];
    });
  }
  hair(g,r,w);
}

function hair(g,r,w) {
  const {jewel,strand,grid,loft,surface}=g;
  const {ink,hair:style,gold,detail,fine,sash,main}=r;
  const bald=style==='tonsure', wild=style==='mane', long=wild || ['veil','loose','twin','band','fan'].includes(style);
  const pony=style==='plume', shorn=style==='crop';
  const glint=dye(ink,0x8ba3b4,r.old?.31:.25);
  if (style==='shaved') {
    for (let i=-1;i<=1;i++) for (const j of [0,1])
      jewel(i*2,168.82-.3*i*i+j*.55,3.14-j*1.95,.33,.23,.35,0xb67953,head,6,4);
    return;
  }
  surface('hair');
  // Fluted hairline: widow's peak, temples, nape. Ridges converge at the knot.
  function scalp(a,t) {
    const c=Math.cos(a), front=Math.max(0,c);
    const edge=153.66+8.66*front**1.4+1.49*c-1.92*Math.exp(-42*(1-c))-(bald?5:0)
      - 4.7*Math.max(0,-c)**1.6+.48*Math.sin(9*a+.65);
    const tuck=smooth((.16-t)/.16)*Math.max(0,-c);
    const angle=mix(Math.asin(Math.max(-.937,(edge-157)/13.8)),1.565,t);
    const ripple=.23*Math.cos(a*22+3*t)+.19*Math.sin(11*a-6*t);
    const rad=Math.cos(angle), puff=(wild?1.35:shorn?-.12:.46)+ripple-1.35*tuck;
    return [(9.82*w+puff)*Math.sin(a)*rad,157+(13.8+puff)*Math.sin(angle),
      .25+(11.34+puff)*c*rad-.87*t];
  }
  grid(64,13,(u,v)=>{
    const a=turn*u, t=bald?.36*v:v;
    const col=style==='hood'?sash:ink;
    return [scalp(a,t),dye(col,glint,.24+.21*Math.cos(a*18+3*t)),head,.65+.31*v+.24*Math.sin(v*9+u)];
  });
  // Close the nape with overlapping tapered locks that follow the skull,
  // including when the head turns far enough to expose the far ear.
  for (let i=-5; i<=5; i++) {
    const a=Math.PI+i*.215;
    const path=[.48,.28,.13,.01].map((t,k)=>{
      const [x,y,z]=scalp(a+.31*t,t);
      return [x,y-(k===3?1.43+.7*Math.sin(i*3):0),z,[.44,1.43,1.24,.02][k]];
    });
    strand(path,dye(ink,glint,.08+.077*Math.cos(i*2.47)),head,5,7,.61);
  }
  if (shorn) return;
  if (style!=='hood' && !bald) {
    for (const s of sides) {
      for (let i=0;i<5;i++) {
        const a=.11+i*.38, path=[];
        for (let j=0;j<6;j++) {
          const v=j/5;
          const [x,y,z]=scalp(s*(a+.42*Math.sin(v*3.1)+.81*v)+.08,.02+.84*v);
          path.push([x,y,z,[.18,1.67,1.95,1.45,1,.1][j]]);
        }
        strand(path,(t,u)=>dye(ink,glint,.1+.49*Math.max(0,Math.cos(6.28*u))*Math.sin(3.14*t)),head,8,13,.56);
        const thread=path.map(([x,y,z,d])=>[x+s*d*.22,y+d*.23,z+d*.44,.015+.059*d]);
        strand(thread,dye(ink,glint,.5),head,4,8,.74);
      }
      if (style!=='slick' && style!=='round') {
        const drop=(fine?12:5)+(wild?7:0)+s*1.6;
        const lock=[[s*3.35,164.35,7.57,1.1],[s*7.12,160.5,6.96,1.33],
          [s*8.35,155.2,4.15,.92],[s*8.24,151.71-drop*.45,4.84,.51],[s*9.53,151-drop,3,.015]];
        strand(lock,ink,head,7,14,.51);
        strand(lock.map(([x,y,z,d])=>[x+s*d*.39,y+.27,z+d*.44,d*.12]),glint,head,4,11);
      }
    }
    if (pony || wild || style==='band' || style==='loose') {
      const sweep=pony?1:0;
      for (let i=0;i<3;i++) {
        strand([[4.4,164.3+i,7.1,1],[.9-i,162.6+i*.74,10.1,1.14],
          [-3-i*1.94,160.1+i*1.16,10.6-i*.39,.97],
          [-6-i*3.21,157+i*1.36-sweep*1.97,8.6-i*.87,.4],
          [-8-i*3.79,154+i*2.13,6.5-i,.016]],i===1?dye(ink,glint,.28):ink,head,7,14,.49);
      }
    }
  }
  if (long || pony || bald || style==='bun' || style==='sage' && r.fine) {
    const fans=pony?7:wild?13:9;
    for (let i=0;i<fans;i++) {
      const t=i/(fans-1)*2-1, a=i*4.31;
      const reach=(pony?24:bald?18:wild?36:43)+Math.sin(a)*5-7*t*t;
      const span=t*(wild?17:11);
      const lock=pony?[[0,172,-4,1.5],[3*t,174.4,-10,2.26],[span*.52+3,171,-17,2.43],
        [span*.66+5,168-reach*.58,-19+3*Math.sin(a),1.51],[span*.9+7,168-reach,-16+3*Math.cos(a),.05]]
        :[[7*t,162,-6,1.56],[9.14*t,155,-9.5+3*t*t,2.4],[span*.94,144,-12.7+2.6*t*t,2.8],
          [span+2*Math.sin(a),145-reach*.55,-16.6+3*Math.sin(a),2.17],
          [span*1.15+4,145-reach,-19+4*Math.cos(a),.03]];
      strand(lock,dye(ink,glint,.12+.12*Math.cos(a)),t=>blend(head,'Queue',smooth((t-.17)*1.42)),8,13,.72);
    }
  }
  if (detail==='frost') for (const s of sides)
    strand([[7.4*s,160,5,.33],[9.3*s,156,3.7,1.5],[9.64*s,148,1.1,1.12],[11*s,138,-3,.2]],0xd3d2c8,head,7,13,.51);

  const tie = detail==='braid'?0xb73829:sash;
  if (['plume','sage','bun','tuft','twin','veil','crown'].includes(style)) {
    const pair=style==='twin';
    for (const s of pair?sides:[0]) {
      const x=s*8,y=s?166:171;
      surface('hair');
      jewel(x,y,-3,5,style==='tuft'?6:4.48,5.42,ink,head,16,10);
      surface('bronze');
      loft([[y-2.7,5.45,5.41,-3,x],[y-1.94,5.7,5.7,-3,x,1,gold],[y-.37,5.73,5.8,-3,x,.91,tie],
        [y+.1,5.49,5.65,-3,x,1.12,gold]],tie,head);
      strand([[x-8,y+.6,-2,.15],[x+7,y-.28,-2,.31]],gold,head,6,3);
      jewel(x+7,y-.28,-2,.69,.8,.7,jade,head);
      if (pony || style==='crown') {
        for (let i=-1;i<=1;i++)
          strand([[x+i*3,y-2,2,.41],[x+i*2.78,y+.56,2.87,1.09],[x+i*4,y+3.54-Math.abs(i)*1.77,1.5,.04]],gold,head);
        jewel(x,y+.26,3.66,1.07,1.39,.76,jade,head);
      }
    }
  }
  if (['wrap','hood','cap','round','band','fan'].includes(style)) {
    surface('cloth');
    const cap=style==='cap', fan=style==='fan', band=style==='band';
    const color=cap?dye(main,ink,.6):fan && detail==='silver'?0x5e7684:tie;
    loft([[157.9,9.91*w,11.43,0,0,.59],[159,10.37*w,11.97,0,0,1,cap?gold:color],
      [159.58,10.55*w,12.12],[161.4,10.62*w,12.15,0,0,.81],[162.2,10.54*w,12.09],
      [band?162.57:166.8,band?10.28*w:fan?12:9.8,band?11.62:10.75,0,0,.87],
      [band?162.9:fan?174:171.89,band?9:fan?14.72:cap?9.11:6.5,band?10:fan?8.5:8.6,-.9,0,1,fan?gold:color],
      [band?163:fan?174.27:172.3,.5,.5,-1]],color,head,26,([x,y,z],a,j,c,b,l)=>
        [[x,y+Math.cos(a)*1.43+Math.sin(a)*.84+(fan?1.6*Math.sin(a)**2:0),z],c,b,l]);
    surface('bronze');
    jewel(0,162.46,12.1,1.45,1.46,.51,gold,head);
    jewel(0,162.45,12.5,.93,.98,.44,jade,head);
    if (fan || cap || style==='wrap') {
      for (const s of sides) {
        const p=fan?[[0,163.4,12.31,.21],[s*5.63,166.9,10.25,.4],[s*9.98,170.49,6.71,.38],[s*13.63,174.6,2.6,.11]]
          :[[0,162.33,12.24,.19],[s*4.4,162.48+s,11.24,.41],[s*8.59,162.11+2*s,7.27,.41],[s*10.58,162.3+3*s,1.58,.12]];
        strand(p,fan||cap?gold:dye(tie,ink,.24),head,6,12);
        if (fan) for(let j=1;j<=4;j++) {
          const [x,y,z]=curve(p,j/5);
          jewel(x,y+.83,z+.08,.67,.97,.61,j%2?gold:jade,head);
        }
      }
    }
    if (style==='wrap' || band) {
      surface('cloth');
      // The ends of the kerchief trail on the same delayed joint as the hair.
      for (const s of sides) {
        const ribbon=[[0,160,-9,1.1],[s*3,158,-11.5,2.31],[s*5+1,150,-14.3,2.65],
          [s*7+4,142+3*s,-16.41,2.37],[s*8+7,132+5*s,-17.75,.08]];
        strand(ribbon,tie,t=>blend(head,'Queue',smooth(t*1.72)),7,11,.18);
      }
      if (!band) {
        for (let j=0;j<3;j++) {
          const bandLine=[];
          for(let k=0;k<=10;k++){
            const a=turn*k/10, y=160.19+j*2.03+1.41*Math.cos(a)+Math.sin(a)*1.49;
            bandLine.push([Math.sin(a)*w*(10.42-.22*j),y,(11.94-.37*j)*Math.cos(a),.64]);
          }
          strand(bandLine,dye(tie,porcelain,.13),head,5,28,1.59,[0,1,0]);
        }
      }
    }
    if (style==='round') jewel(0,173,-1,1.9,1.8,2,0x922a28,head);
  }
  if (['flower','pearl','silver','herb'].includes(detail) && fine) {
    surface('bronze');
    for (let i=-2;i<=2;i++) {
      const x=i*3.8,y=166.29-.059*x*x,z=9.17-.047*x*x;
      for(let k=0;k<5;k++) {
        const a=k*turn/5;
        jewel(x+Math.sin(a)*.97,y+Math.cos(a)*1.02,z,.74,.84,.53,detail==='pearl'?porcelain:gold,head,6,4);
      }
      jewel(x,y,z+.43,.72,.71,.6,detail==='flower'?sash:jade,head);
    }
  }
}
