import { PI,tau,abs,min,max,clamp,mix,sin,cos,add,sub,mul,unit,cross,dot,lerp3,smooth,section,weights,chain } from './mesh.mjs';
import { cast } from './roster.mjs';
import { head } from './portrait.mjs';
const sides=[['l',1],['r',-1]];
const up=[0,1,0], forward=[0,0,1];
const between=(a,b,t)=>lerp3(a,b,t);
const fold=(a,t)=>sin(a*6+t*4)*.041+sin(a*10-t*2.4)*.042+sin(a*13-t*7)*.015;

function chest(g) {
  const {id,high,low,lod,at,seam,loft,oval,heavy}=g;
  const hip=at('pelvis'), neck=at('neck_01'), B=hip[1]+(heavy?78:id==='tiger'?111:123),T=neck[1],width=(at('upperarm_l')[0]-at('upperarm_r')[0])/2;
  const c=y=>between(hip,neck,clamp((y-hip[1])/(T-hip[1])));
  const shade=chain([['pelvis',0],['spine_01',0],['spine_02',20],['spine_03',22],['spine_04',38],['spine_05',50]].map(([n,offset])=>[at(n)[1]+offset,n]));
  const skin=p=>shade(p[1]),R=width*.962,mantle=id==='plume'||id==='yulin';
  const profile=heavy?[[hip[1]-116,width*.762,99],[hip[1]-82,width*.97,120],[B-46,width*1.05,133],[B+39,width*.941,123],[T-265,R*.85,124],[T-183,R*.975,140],[T-128,R,145],[T-77,R*.973,132],[T-36,R*.88,108],[T-16,R*.65,91],[T-2,60,66]]:[
    [hip[1]-93,154,112],[hip[1]-51,176,122],[hip[1]+14,169,121],
    [B-48,144,107],[B-5,123,94],[B+47,120,92],[T-303,128,100],
    [T-262,138,108],[T-215,151,122],[T-184,155,128],[T-151,156,124],
    [T-110,164,114],[T-77,172,96],[T-45,155,84],[T-22,114,72],[T-2,60,58]
  ];
  const size=y=>section(profile,y).slice(1);
  function row(y,extra=0) {
    const [w,d]=size(y),[x,,z]=c(y);const balance=heavy?0:13*smooth(T-295,T-184,y)*smooth(T-79,T-151,y);
    return [y,w+extra,d+extra,z+balance,x];
  }
  function point(y,a,extra=0) {
    const [,w,d,z,x]=row(y,extra);return [x+w*sin(a),y,z+d*cos(a)];
  }
  const n=lod(30,16,heavy?9:8);
  loft('robe',(low?profile.filter((_,i)=>i%2===0||i===3||i===5||i===profile.length-1):profile).map(([y])=>row(y,-11*smooth(T-126,T-240,y))),skin,n,{warp:(p,a,v)=>add(p,[3*sin(a*7-v*4),3*cos(a*6+v*3),2*sin(a*11)])});
  // The neck opening dips towards the breastbone. The left lapel crosses the
  // right and continues below the placket at the wearer's right side.
  loft('robe',(heavy?[[T-34,119,107],[T,102,93],[T+39,87,85],[T+56,75,76],[T+58,62,65]]:[[T-41,115,91],[T+9,90,84],[T+32,73,74],[T+52,60,66],[T+57,46,52]]).map(([y,w,d])=>[y,w,d,neck[2],neck[0]]),
    p=>weights('spine_05','neck_01',smooth(T-61,T+66,p[1])),lod(32,18,10),{
      warp:(p,a)=>add(p,[0,-54*max(0,cos(a))**4+4*sin(2*a),0])
    });
  if (!heavy) {
    const edgeRows=[[T+35,73,76],[T+44,68,73],[T+52,61,67],[T+55,54,60]];
    loft('braid',(low?[edgeRows[0],edgeRows[2]]:edgeRows).map(([y,x,z])=>[y,x,z,neck[2],neck[0]]),
      p=>weights('spine_05','neck_01',smooth(T-61,T+66,p[1])),lod(32,18,10),
      {warp:(p,a)=>add(p,[0,-54*max(0,cos(a))**4+4*sin(2*a),0])});
  }
  const count=heavy&&!low?5:id==='tiger'?3:4, step=(T-B-(heavy?120:id==='tiger'?177:145))/count;
  for(let k=0;k<count;k++){
    const y=B+(heavy?38:29)+step*k;
    for(const d of [0,PI]) {
      const range=[d-PI/2,d+PI/2];
      const slope=(p,a,v)=>add(p,[-4*cos(16*a)*sin(a),(heavy?6:8)*sin(a+.5)+k*3*(abs(sin(a))-.5),-4*cos(16*a)*cos(a)]);
      const inset=heavy?0:6;
      loft('scales',low?[row(y,25-inset),row(y+step+4,14-inset)]:[row(y,20-inset),row(y+5,25-inset),row(y+step+4,14-inset)],skin,lod(32,14,8),{range,warp:slope,texture:(u,v,a,h)=>[u,(h-y)/(step+4)]});
      if(high&&k===count-1) loft('gilt',[row(y,21-inset),row(y+4,24-inset)],skin,lod(24,14,9),{range,warp:slope});
    }
  }
  // Crossover lapels and two padded suspension straps. Those on the lighter
  // jackets pass diagonally, changing sides between the chest and the back.
  for(const [,s] of sides) {
    const outer=s===1;
    const collarPts=heavy?[
      [T+39,1.82*s,19],[T+25,1.15*s,22],[T+5,.87*s,24],[T-26,.53*s,22],
      [T-57,.32*s,22],[T-88,.133*s,outer?27:20],[T-119,-.071*s,outer?37:23],
      [T-161,-.32*s,outer?37:3],[T-198,-.53*s,outer?27:-19],[T-227,-.69*s,outer?8:-29]
    ]:[
      [T+29,1.94*s,2],[T+31,1.38*s,15],[T+17,.98*s,18],[T-16,.54*s,18],
      [T-44,.351*s,19],[T-68,.165*s,outer?24:19],[T-111,-.06*s,outer?27:17],
      [T-152,-.35*s,outer?29:6],[T-192,-.61*s,outer?27:-15],[T-229,-.76*s,outer?9:-26]
    ];
    const band=collarPts.map(([y,a,e])=>point(y,a,e));
    for(let i=1;i<band.length-1;i++) band[i]=between(band[i],between(band[i-1],band[i+1],.5),.42);
    seam('boot',band.map((p,j)=>[p,j===9?11:heavy?26:21,heavy?9:7]),skin,lod(10,7,5));
    const rim=band.map((p,i)=>[add(p,[s*10,-4,i<3?8:11]),heavy?7:5,heavy?6:4]);
    seam(id==='tiger'?'braid':'sash',rim,skin,lod(7,5,4));
    // End both straps at the collar instead of bridging the arm socket.
    // The mantle carries its own straps and studs on the outside.
    if(heavy||s===1) {
      const front=heavy?[
        [B+17,.66*s,29],[T-246,.55*s,26],[T-175,.45*s,25],[T-118,.423*s,25],
        [T-76,.385*s,15],[T-32,.36*s,10],[T-26,.37*s,6]
      ]:[
        [B+17,.66*s,22],[T-246,.55*s,26],[T-175,.58*s,29],[T-118,.62*s,33],
        // The archer's lifted shoulder turns inward. Tuck the front tie
        // under the lapel before it reaches the edge of the leather cap.
        ...(id==='archer'
          ?[[T-76,.59*s,27],[T-32,.70*s,26],[T-15,.81*s,16]]
          :[[T-76,.65*s,30],[T-32,.84*s,33],[T-15,1.12*s,26]])
      ];
      const back=heavy?[[T-31,2.75*s,10],[T-60,2.72*s,23],[T-134,2.76*s,27],[T-232,2.68*s,25],[B+17,2.46*s,25]]:[[T-31,2.66*s,10],[T-60,2.53*s,23],[T-134,2.63*s,27],[T-232,2.59*s,25],[B+17,2.46*s,25]];
      for(const path of mantle?[front]:[front,back]) {
        seam('hide',path.map(([y,a,e])=>[point(y,a,heavy?e:e-7),heavy?17:14,8]),skin,lod(10,7,4));
      }
      if(!low) for(const [y,a,e] of mantle?[front[1],front[3]]:[front[1],front[3],back[2],back[3]]) {
        oval('gilt',point(y,a,e+(heavy?9:0)),[8,9,8],skin,lod(7,5,4),lod(4,3,3));
      }
    }
    if(!heavy) {
      const base=s===1?0:PI;
      if (s===1&&id==='tiger') continue;
      const top=s===1
        ?[[T-118,.55,35],[T-78,.639,24],[T-32,.81,31],[T-14,1.12,23]]
        :[[T-118,.47,35],[T-78,.52,24],[T-32,.65,17],[T-27,.79,7]];
      const path=[[B+6,-.81,21],[B+58,-.55,29],[T-314,-.27,29],[T-250,.021,29],[T-181,.31,37],...top];
      const strapPath=path.map(([y,a,r])=>[point(y,base-a*s,r),23,8]);
      seam('boot',strapPath,skin,lod(10,7,5));
      if(!low) {
        for(const side of [-1,1]) {
          seam('hide',path.map(([y,a,r])=>[point(y+side*(y>T-33?7:14),base-s*(a-side*.131),r+2),5,6]),skin,5);
        }
        for(const index of [2,4,5]){
          const [y,a,r]=path[index];
          oval('gilt',point(y,base-a*s,r+9),[8,9,7],skin,8,4);
        }
      }
    }
  }
  const wrap=(q,a,v)=>add(q,[0,6*sin(a+2)+7*sin(a*2-.2),0]);
  loft('sash',[row(B-78,14),row(B-56,25),row(B,24),row(B+35,25),row(B+54,23)],skin,n,{warp:wrap});
  loft('hide',[row(B-43,22),row(B-39,34),row(B+20,35),row(B+25,24)],skin,n,{warp:wrap});
  for(const y of [B-42,B+16]) loft('gilt',[row(y,36),row(y+5,36)],skin,n,{warp:wrap});
  const buckle=point(B+4,0,heavy?57:41);
  oval('gilt',buckle,heavy?[56,41,16]:[41,31,13],skin,lod(16,10,8));
  oval('iron',add(buckle,[0,0,11]),heavy?[40,29,11]:[30,20,9],skin,lod(14,9,6));
  oval('gilt',add(buckle,[0,1,19]),heavy?[14,20,7]:[10,15,6],skin);
  for(const [,s] of sides) {
    // Ends of the knotted sash are inset into the waist and drape on one hip.
    if(s===-1) {
      const strapSkin=(p,u,t)=>weights('pelvis','thigh_r',smooth(0,.7,t));
      const strap=heavy?[[B-14,87,152],[B-42,95,169],[B-72,109,171],[B-112,119,190],[B-166,127,201],[B-227,143,218],[B-284,161,205]]:[[B-17,76,114],[B-48,84,134],[B-108,108,147],[B-146,116,155],[B-194,131,154],[B-264,136,164],[B-352,158,167]];
      for(let j=0;j<2;j++) {
        seam('sash',strap.slice(0,7-j).map(([y,x,z],k)=>[[hip[0]-x+j*k*9,y,hip[2]+z+j*14],18+k*.75,5]),strapSkin,lod(10,7,4));
      }
      oval('sash',point(B-14,-.47,50),[31,26,21],skin);
    }
    for(const j of low?[]:high?[1,2,3,4,5]:[1,2,4]) {
      const a=s*(.25+.44*j);
      oval('gilt',point(B-4,a,37),[9,9,9],skin,lod(7,5,4),lod(4,3,3));
    }
  }
  // The archer carries a soft kit bag on the back and a spare pouch at the hip.
  if(id==='archer') {
    const base=[hip[0],T-259,neck[2]-174];
    const path=[[0,-127,0,.1],[0,-124,0,48],[7,-94,-9,64],[18,86,-12,73],[22,109,0,66],[21,123,10,53],[21,127,10,.1]];
    const row=([x,y,z,r])=>[add(base,[x,y,z]),r,min(r,36)];
    seam('hide',path.map(row),'spine_05',lod(22,14,8));
    for(const i of [-1,1]){
      const y=base[1]+90*i;
      loft('boot',[[y-9,69,39,base[2]-9,base[0]+10],[y+8,69,39,base[2]-9,base[0]+10]],'spine_05',lod(17,10,7));
    }
    seam('boot',[[add(base,[8,-131,-15]),53,20],[add(base,[7,-113,-24]),61,17],[add(base,[10,-71,-31]),63,16]],'spine_05',lod(16,8,6));
    oval('gilt',add(base,[11,-83,-47]),[9,9,6],'spine_05');
  }
  if(!low&&(id==='vanguard'||id==='archer')) {
    const p=point(B-44,.98,53);
    const pouch=p=>[[add(p,[0,-61,1]),.1,.1],[add(p,[0,-58,1]),37,27],[add(p,[0,-48,4]),53,34],[add(p,[0,31,0]),51,36],[add(p,[0,46,-3]),38,26],[add(p,[0,49,-3]),.1,.1]];
    seam('hide',pouch(p),'pelvis',lod(14,9,6));
    seam('boot',[[add(p,[1,-3,30]),41,8],[add(p,[0,38,24]),45,12],[add(p,[0,49,3]),42,22]],'pelvis',lod(10,7,5));
    oval('gilt',add(p,[0,8,39]),[7,8,5],'pelvis');
  }
  // A shaped, quilted mantle behind the guard.
  if(mantle) {
    const drop=id==='plume'?84:0;
    const rows=[[T-401-drop,134,146],[T-368-drop,157,156],[T-264,176,162],[T-196,172,169],[T-116,155,168],[T-56,132,135],[T-24,121,103],[T-6,89,87]];
    // Fit the cape to the available shoulder span of the rig.
    const spread=min(1,width/202),cutout=id==='yulin'?2.21:2.06;
    for(const row of rows) row[1]*=mix(1,spread,smooth(T-228,T-123,row[0]));
    function panel(mat,delta,idx) {
      loft(mat,idx.map(i=>{const [y,w,d]=rows[i], [x,,z]=c(y);return [y,w+delta,d+delta,z-36,x];}),skin,low?8:n,{range:[cutout,tau-cutout],warp:(q,a,v)=>add(q,[0,36*(1-(q[1]-T+452)/446)*sin(a)**2,8*sin(12*a+v)])});
    }
    panel('robe',0,[0,1,2,3,4,5,6,7]);
    panel('sash',7,[0,1]);
    if(id==='plume') panel('sash',9,[4,5]);
    for (const [,s] of sides) {
      const path=rows.slice(1,-1).map(([y,w,d],i)=>{
        const [x,,z]=c(y),k=i/5;
        return [[x+s*w*(.16+.51*k),y,z-d-43+29*k*k],11,6];
      });
      seam('hide',path,skin,lod(9,6,4));
      if(high) for(const i of [1,3,4]) oval('gilt',add(path[i][0],[0,0,-5]),[7,7,6],skin,7,4);
    }
  }
}

function arms(g,s,sign) {
  const {heavy,loft,at,seam,oval,lod,low,high,id}=g;
  const bone=k=>k+'_'+s;
  const A=at(bone('upperarm')),E=at(bone('lowerarm')),W=at(bone('hand'));
  const skin=chain([[-.28,'clavicle'],[.13,'upperarm'],[.37,'upperarm_twist_01'],[.7,'upperarm_twist_02'],[.92,'upperarm'],[1.11,'lowerarm'],[1.35,'lowerarm_twist_02'],[1.64,'lowerarm_twist_01'],[1.91,'lowerarm'],[2.07,'hand']].map(([t,k])=>[t,bone(k)]));
  const along=t=>t<1?between(A,E,t):between(E,W,t-1);
  const sleeve=heavy?id==='vanguard'?.96:.89:id==='archer'?.635:.672;
  // The clavicle carries the padded shoulder seam. The shell turns over it.
  const lining=add(A,[-sign*(heavy?25:18),-4,0]);
  oval('robe',lining,heavy?[91,87,89]:[68,59,57],bone('clavicle'),lod(heavy?16:9,8,4),lod(heavy?9:5,5,3));
  const shellSkin=t=>weights(bone('upperarm'),bone('clavicle'),.07*smooth(.09,.5,t));
  const bands=(mat,rows,n,options={})=>seam(mat,(!high&&rows.length>8?rows.filter((_,i)=>i%2===0||i===rows.length-1||(!low&&i%3===0)):rows).map(([t,w,h=w])=>{
    const k=mix(sleeve,heavy?.95:.782,smooth(.9,1.46,t));
    return [along(t),w*k,h*k,mat==='robe'&&t<.66?shellSkin(t):skin(t)];
  }),null,n,{side:forward,...options});
  const cloth=(p,a,v)=>add(p,mul([sign*(8*sin(a*3+v*4)+fold(a,v)*59),sin(a*2+v*9)*6,cos(a*3+v*11)*5],heavy?.19+.81*smooth(.09,.39,v):.21+.47*smooth(.28,.57,v)));
  bands('robe',[[-.154,12],[-.117,60],[-.03,80,79],[.12,86,83],[.23,84,80],[.26,82,77],[.37,82,76],[.48,76,73],[.53,69,66],[.61,80,75],[.66,85,81],[.71,77,73],[.79,74,69],[.84,82,74],[.89,77,69],[.97,79,72],[1.06,68,64],[1.12,78],[1.16,80],[1.2,69],[1.24,58],[1.3,51]],lod(19,11,7),{warp:cloth});
  const n=lod(17,10,heavy?7:6);
  bands(heavy?'iron':'hide',[[1.2,56],[1.26,68],[1.44,64],[1.67,54],[1.9,41],[1.96,38],[2,33]],n);
  for(const [t,r] of low?[[1.26,69],[1.9,45]]:[[1.26,69],[1.74,53],[1.9,45]]) {
    bands('boot',[[t-.05,r-2],[t-.036,r+2],[t+.04,r],[t+.06,r-4]],n);
    if(high) bands('gilt',[[t-.023,r+3],[t+.003,r+2]],n);
  }
  // Leave the armpit open when the arm crosses the breastplate. The rim
  // and scales use the same weights as the sleeve, including at full roll.
  const k=heavy?lod(18,9,5):lod(11,8,5);
  const pauldron=(mat,rows)=>{
    // The raised off arm rolls more than the other arm. Shorten its wrap
    // on the medial side so the rim clears the collar.
    const highGuard=sign===1&&heavy;
    const center=(sign===1?0:PI)-sign*(highGuard?.97:.43),span=highGuard?1.17:1.54;
    const path=rows.map(([t,r])=>[along(t),r*sleeve,r*sleeve,shellSkin(t)]);
    const warp=(p,a,v,i,j)=>{
      const t=rows[j][0];
      // The cut edges turn under into the lining, avoiding a paper-thin lip.
      const tuck=!low&&(i===0||i===k);
      const q=tuck?between(path[j][0],p,.745):p;
      return add(q,mul(sub(E,A),-t*.14*((a-center)/span)**4));
    };
    seam(mat,path,null,k,{side:forward,range:[center-span,center+span],warp});
  };
  if(heavy) {
    pauldron('iron',[[-.124,28],[-.117,84],[-.081,102],[-.02,111],[.14,112],[.21,106]]);
    for(let i=0;i<3;i++){
      const t=.098+.128*i,r=113-i*6;
      pauldron('scales',[[t,r-5],[t+.093,r+3],[t+.156,r+6]]);
      if(high||i===2) pauldron(i===2?'gilt':'hide',[[t+.132,r+8],[t+.158,r+8],[t+.173,r-8]]);
    }
    if(high) pauldron('hide',[[-.034,112],[-.007,114],[.019,112]]);
  } else {
    if(id==='archer'||sign===-1) pauldron('hide',[[-.118,44],[-.093,98],[.012,105],[.13,107],[.27,101],[.29,86]]);
    bands('sash',[[.54,84],[.6,93],[.69,92],[.73,84]],n,{warp:(p,a)=>add(p,[sign*10*sin(a),0,0])});
    if(high&&(id==='archer'||sign===-1)) pauldron('gilt',[[.236,103],[.255,103]]);
  }
  // Separate phalanges and a flexible palm. Pivots come from this character's actual grasp.
  const first=k=>at(bone(k+'_01'));
  const outer=first('index'),inner=first('pinky'), tip=between(outer,inner,.5);
  const axis=unit(sub(outer,inner));
  const palm=bone('hand'),grip=t=>between(W,tip,t), width=Math.hypot(...sub(outer,inner))*.5+10;
  const handSkin=(p,u,t)=>{
    const column=3*clamp(.5+.5*dot(sub(p,grip(t)),axis)/width);
    const metacarpals=['pinky','ring','middle','index'];
    const start=min(2,Math.floor(column)), mix=column-start;
    const weight=smooth(.17,.85,t);
    return {
      [palm]:1-weight,
      [bone(metacarpals[start]+'_metacarpal')]:weight*(1-mix),
      [bone(metacarpals[start+1]+'_metacarpal')]:weight*mix
    };
  };
  seam('boot',heavy?[[grip(-.105),32,28],[grip(.11),36,26],[grip(.35),42,25],[grip(.65),width+3,21],[grip(.92),width+4,16],[grip(1.04),width-4,11],[grip(1.06),width-7,2]]:[[grip(-.09),26,22],[grip(.11),27,21],[grip(.35),36,19],[grip(.65),width+1,19],[grip(.91),width+1,14],[grip(1.02),width-6,9],[grip(1.035),width-8,2]],handSkin,lod(14,9,6),{side:axis});
  bands('boot',[[1.95,37],[1.99,39],[2.06,37],[2.089,35]],n);
  for(const [f,radius] of [['index',11],['middle',11],['ring',10],['pinky',9],['thumb',13.3]]) {
    const r=heavy?radius:radius*.879;
    const keys=[1,2,3].map(i=>bone(f+'_0'+i)),[a,b,c]=keys.map(at);
    const end=add(c,mul(unit(sub(c,b)),f==='thumb'?22:17));
    if(id==='tiger'&&s==='l'&&f!=='thumb'){
      const curve={index:10,middle:15,ring:20,pinky:22}[f];
      c[1]-=curve*.42;
      end[1]-=curve;
      end[0]-=curve*.36;
    }
    const finger=[
      [between(a,b,-.34),f==='thumb'?r*1.43:r*1.18,,palm],[a,r*1.11,,weights(palm,keys[0],.6)],
      [between(a,b,.41),r*.92,,keys[0]],[b,r*1.02,,weights(keys[0],keys[1],.55)],
      [between(b,c,.45),r*.87,,keys[1]],[c,r*.845,,weights(keys[1],keys[2],.53)],
      [between(c,end,.65),r*.78,,keys[2]],[between(c,end,.92),r*.56,,keys[2]],[end,r*.1,,keys[2]]
    ];
    seam('skin',high?finger:finger.filter((_,i)=>i!==2&&i!==7&&(!low||i!==4)),null,lod(9,6,4),{side:up,texture:(u,v)=>[.66+.34*u,v]});
  }
}

function legs(g,s,sign) {
  const {at,heavy,id,low,high,lod,loft,oval,seam}=g;
  const bone=k=>k+'_'+s;
  const H=at(bone('thigh')),K=at(bone('calf')),A=at(bone('foot')),F=at(bone('ball')),hip=at('pelvis');
  const seq=[[0,'thigh'],[.34,'thigh_twist_01'],[.65,'thigh_twist_02'],[.88,'thigh'],[1.12,'calf'],[1.33,'calf_twist_02'],[1.65,'calf_twist_01'],[1.85,'calf'],[2.08,'foot']];
  const skin=chain(seq.map(([t,k])=>[t,bone(k)]));
  const point=t=>t<=1?between(H,K,t):between(K,A,t-1);
  const n=lod(16,9,7);
  function sock(key,rows,options={}) {
    seam(key,(!high&&rows.length>8?rows.filter((_,i)=>i%2===0||i===rows.length-1||(!low&&i%3===0)):rows).map(([t,w,d=w])=>[point(t),heavy?w:w*.87,heavy?d:d*.87,skin(t)]),null,n,options);
  }
  sock('boot',[[-.22,56,78],[-.11,79,97],[.1,91,101],[.32,87,94],[.5,92],[.66,84],[.74,92],[.8,81],[.85,83],[.91,73],[.98,78],[1.03,75],[1.08,82],[1.14,78],[1.21,84],[1.25,71],[1.31,62]],{warp:(p,a,v)=>add(p,[5*sin(5*a+v*8),12*sin(a*2+v*3),7*sin(a*4-v*4)])});
  sock(heavy?'boot':'braid',[[1.22,66],[1.26,74],[1.36,72],[1.55,64],[1.73,55],[1.91,51],[2.04,48]]);
  for(const [t,r] of low?[[1.26,75],[1.78,56]]:[[1.26,75],[1.51,68],[1.78,56]]) {
    sock('hide',[[t-.024,r+1],[t+.01,r+2],[t+.051,r-1]]);
    if(high&&heavy) sock('gilt',[[t-.017,r+2],[t-.005,r+3]]);
  }
  if(id!=='vanguard') for(let i=0;i<3;i++) {
    const t=1.34+i*.184, r=76-8*i;
    sock(heavy?'hide':'boot',low?[[t-.03,r+2],[t+.014,r+1]]:[[t-.04,r-3],[t-.026,r+1],[t+.014,r-2]],{warp:(p,a)=>add(p,[0,sign*15*sin(a),0])});
  }
  if(id==='vanguard') {
    sock('iron',[[1.11,69],[1.21,85],[1.42,81],[1.66,66],[1.91,57]],{range:[1.58,4.7]});
    sock('gilt',[[1.23,86],[1.26,88]],{range:[1.58,4.7]});
  }
  const soleY=F[1]-18;
  const forward=unit([F[0]-A[0],0,F[2]-A[2]]),side=cross(up,forward);
  const reach=dot(sub(F,A),forward);
  const floorPoint=(t,x,y)=>{
    const length=heavy?t:t<0?t*.93:t>reach?reach+(t-reach)*.85:t;
    return add(add([A[0],soleY+y,A[2]],mul(forward,length)),mul(side,heavy?x:x*.86));
  };
  const ankle=bone('foot'),toe=bone('ball');
  const shoe=(key,rows)=>{
    if(low) rows=rows.filter((_,i)=>i!==3&&i!==6);
    g.patch(key,lod(16,10,8),rows.length-1,(u,v,i,j)=>{
      const [t,r,h,base]=rows[j],a=(u-.5)*tau;
      const x=r*Math.sign(sin(a))*abs(sin(a))**.65;
      const y=base+h*(.5-.5*Math.sign(cos(a))*abs(cos(a))**.6);
      return {p:floorPoint(t,x,y),w:weights(ankle,toe,smooth(reach-48,reach+6,t))};
    });
  };
  const ankleHeight=A[1]-soleY;
  shoe('boot',[[-70,.12,.3,30],[-64,36,85,13],[-48,48,ankleHeight+30,12],[-17,52,ankleHeight+65,12],[24,55,ankleHeight+60,12],[48,54,ankleHeight+3,13],[reach-19,56,65,12],[reach+16,58,58,10],[reach+56,56,52,11],[reach+79,43,49,14],[reach+92,23,38,19],[reach+96,.12,.2,36]]);
  if(!low) {
    shoe(heavy?'iron':'hide',[[reach+31,59,51,16],[reach+39,61,52,17],[reach+55,60,49,17],[reach+77,48,47,20],[reach+90,29,39,23],[reach+101,.2,.2,39]]);
    if(high) shoe('hide',[[-65,38,67,14],[-59,45,78,14],[-43,51,75,14],[-28,53,58,15]]);
  }
  shoe('hide',[[-72,.12,.2,15],[-62,43,18,0],[-36,53,20,0],[8,54,20,0],[53,54,17,2],[reach-10,59,20,0],[reach+33,61,24,0],[reach+70,55,22,3],[reach+93,31,20,13],[reach+97,.1,.2,29]]);
}

// The skirt is cut on two arcs rather than extruded from the trousers. The fly
// overlaps the inside edge of both panels and is allowed to split in a lunge.
function tunic(g) {
  const {at,heavy,low,high,id,lod,patch}=g;
  const hip=at('pelvis'), top=hip[1]+(heavy?39:id==='tiger'?86:91);
  const edgeRise={yulin:37,vanguard:-24,plume:94,archer:147,tiger:104};
  const hem=at('calf_l')[1]+edgeRise[id];
  const fall=top-hem;
  const n=lod(28,16,10);
  function cut(key,a0,a1,rows,div,cover=false) {
    patch(key,div,rows.length-1,(u,v,i,j)=>{
      const [t,offset]=rows[j],a=mix(a0,a1,u);
      const sweep=smooth(.012,heavy?.54:.396,t);
      const f=sin(a),c=cos(a), side=Math.sign(f);

      const pleats=fold(a,t)*(low?45:84)+3*sin(17*a+t*6);
      const flare=mix(heavy?1:.78,heavy?1.33:id==='tiger'?1.175:1.122,sweep)+.061*t;
      const radius=offset+(key==='scales'?2-3*cos(u*tau*8):0)+(cover&&heavy&&key==='scales'?4:0);
      const x=hip[0]+(184*flare+radius+pleats)*Math.sign(f)*abs(f)**.82;
      const z=hip[2]+(mix(heavy?132:101,heavy?171:143,sweep)+radius+pleats)*Math.sign(c)*abs(c)**.61;
      const y=top-t*fall+t*t*(43*abs(c)**3+17*sin(3*a+.8)+6*sin(a*4)+(heavy?0:19*sin(a)));
      const edge=heavy?.44:.17;
      const left=cover?smooth(-edge,edge,f):side>0?1:0;
      const k=smooth(.035,.58,t);
      return {p:[x,y,z],st:[u,(t-rows[0][0])/(rows.at(-1)[0]-rows[0][0])],w:{pelvis:1-k,thigh_l:k*left,thigh_r:k*(1-left)}};
    },null,{closed:false,reverse:true});
  }
  for(const d of [0,PI]) {
    const edge=.018;
    const fabric=[[0,-9],[.14,-3],[.27,0],[.42,0],[.57,1],[.76,2],[.92,1],[.965,2],[1,3]];
    if(high) fabric.splice(3,0,[.31,4],[.37,-1]);
    const left=d+edge,right=d+PI-edge;
    cut('robe',left,right,low?fabric.filter((_,i)=>i%2===0):fabric,n);
    cut('sash',left,right,[[heavy?.91:.927,6],[.965,7],[.995,7]],n);
    if(high) cut(heavy?'gilt':'hide',left,right,[[heavy?.936:.908,9],[heavy?.948:.934,9]],n);
    if(heavy) {
      const rows=low?3:id==='vanguard'?5:id==='plume'?3:4;
      const start=d+.26,end=d+PI-.26;
      for(let i=0;i<rows;i++) {
        const t=.092+.744*i/rows, step=.744/rows;
        cut('scales',start,end,low?[[t,11],[t+step*1.032,20]]:[[t,8],[t+step*.83,16],[t+step*1.032,19]],lod(26,14,8));
        if(i===rows-1||high) cut(i===rows-1?'gilt':'hide',start,end,[[t+step*.96,20],[t+step*1.033,20]],lod(26,14,8));
      }
    }
    // The overlap is deliberately shorter than the side vents.
    const angle=d+(heavy?.032:-.114), span=heavy?.48:.66;
    if(id==='plume'&&d===0) continue;
    const front=[[.02,-10],[.11,9],[.21,16],[.34,23],[.56,heavy?21:34],[.71,heavy?21:42],[.82,heavy?21:47],[.842,heavy?21:47]];
    const a=angle-span,b=angle+span;
    cut(heavy?'boot':'robe',a,b,front,lod(15,10,6),true);
    if(heavy) for(let i=0;i<4;i++){
      const t=.129+.148*i;
      cut('scales',a,b,[[t,24],[t+.15,29]],lod(16,10,6),true);
    }
    if(heavy) cut('gilt',a,b,[[.781,26],[.816,26]],lod(16,10,6),true);
    else {
      cut('sash',a,b,[[.782,48],[.842,49]],lod(16,10,6),true);
      if (high) {
        cut('braid',a,b,[[.782,49],[.794,49]],16,true);
        for (const end of [a,b-.064]) cut('hide',end,end+.064,front.map(([u,v])=>[u,v+3]),3,true);
      }
    }
  }
}

export function tailor(g) {
  g.heavy=cast[g.id].kit==='heavy';
  head(g);
  chest(g);
  tunic(g);
  for(const [s,d] of sides) { arms(g,s,d); legs(g,s,d); }
}
