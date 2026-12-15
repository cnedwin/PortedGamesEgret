// Longitudinal sections, from the poll to the lips. t runs down the face,
// d towards the nasal bridge. This puts the narrow throat *behind* the jaw.
import { PI, sin, cos, abs, smooth, clamp, mix, exp, tau, add } from './mesh.mjs';
const profiles = [
  // t, half width, ventral edge, dorsal edge
  [-63,2,-6,-3],[-56,32,-33,23],[-42,48,-53,48],[-25,55,-61,62],[-5,59,-67,70],
  [16,61,-78,75],[37,63,-90,78],[55,64,-94,78],[78,62,-89,77],[98,56,-78,76],
  [120,49,-58,77],[141,43,-45,79],[161,38,-34,80],[182,36,-24,79],
  [197,36,-16,78],[208,38,-12,76],[218,41,-17,74],[228,42,-19,71],
  [237,41,-17,65],[245,37,-11,55],[250,33,-1,50],[252,29,10,47],[255,25,14,43],[258,18,17,38],[260,.3,26,27]
];
function section(t){
  let j=1;
  while(j<profiles.length-1 && profiles[j][0]<t)j++;
  const a=profiles[j-1],b=profiles[j],m=profiles[Math.max(0,j-2)],p=profiles[Math.min(profiles.length-1,j+1)];
  const len=b[0]-a[0],s=clamp((t-a[0])/len);
  return [1,2,3].map(k=>mix(a[k],b[k],s*s*(3-2*s))+len*s*(1-s)*
    ((1-s)*(b[k]-m[k])/(b[0]-m[0])-s*(p[k]-a[k])/(p[0]-a[0])));
}
const hill=(x,y)=>exp(-x*x-y*y);
// Eye and nostril recesses are cut into the skin, with lids and alar folds
// laid over them at the same coordinates. Units match the riding solver.
function face(s,t,d,depth=0){
  const [w,lo,hi]=section(t),f=clamp((d-lo)/(hi-lo));
  const breadth=Math.sqrt(4*f*(1-f));
  const jaw=7*hill((t-74)/42,(d+36)/41);
  const orbit=6*hill((t-52)/25,(d-42)/22)-4.5*hill((t-55)/14,(d-38)/10);
  const ridge=6*hill((t-100)/46,(d-10+.29*(t-82))/10);
  const hollow=7*hill((t-145)/49,(d-25)/25);
  const nostril=7*hill((t-222)/13,(d-52)/9);
  const lip=4.7*hill((d-9-.13*(t-230))/3,(t-239)/26);
  const x=(w+jaw+orbit+ridge-hollow-nostril-lip)*breadth;
  return [s*(x+depth),691-.75*t+.66144*d,-326-.66144*t-.75*d];
}
function radial(s,t,a,r=0){
  const [,lo,hi]=section(t),d=mix(lo,hi,.5+.5*cos(a));
  return add(face(s,t,d),[s*r*sin(a),.66144*r*cos(a),-.75*r*cos(a)]);
}
export function horseHead(g,head,spine){
  const {lod,patch,seam,oval,low,high}=g,mask=head(2);
  const rows=profiles.flatMap(([t],j)=>j&&high?[(profiles[j-1][0]+t)/2,t]:[t]);
  patch('skin',lod(56,36,18),rows.length-1,(u,v,i,j)=>{
    const a=(2*u-1)*PI,t=rows[j];
    return {p:radial(a<0?-1:1,t,abs(a)),st:[abs(a)/PI,.8*(t+63)/322]};
  },mask);
  // Each feature is a continuous set of nested contours, with its own
  // aperture, wet inner rim and a wider skin fold, not intersecting spheres.
  for(const s of [-1,1]){
    const q=(x,y,z)=>[s*x,y,z];
    function inset(eye) {
      const rings=eye?[
        [.01,7,.045],[.34,6.9,.075],[.56,6.45,.175],[.78,5,.215],[.87,4.55,.29],
        [.94,5.2,.39],[1.13,4.8,.68],[1.38,2.1,.87],[1.65,.41,.95],[1.8,-2,.98]
      ]:[
        [.01,1,.41],[.51,1.4,.47],[.74,2,.5],[.94,3.2,.57],[1.15,4,.78],[1.34,2.05,.88],[1.55,-.42,.94],[1.76,-2,.97]
      ];
      patch('skin',eye?lod(32,20,9):lod(32,18,9),rings.length-1,(u,v,i,j)=>{
        const a=u*tau,c=cos(a),b=sin(a),[r,z,shade]=rings[j];
        const f=c*r,h=b*r*(eye?1-.37*c*c:1-.39*c);
        const t=eye?55+10.9*f-4.3*h:222+10.6*f-4.2*h+1.7*b*b;
        const d=eye?38+8.6*f+4.8*h:52+5.7*f+6.7*h-3.2*c*c+.6*b*b;
        const [,lo,hi]=section(t),angle=Math.acos(2*clamp((d-lo)/(hi-lo))-1);
        const overhang=(eye?1.7*b:1.52*b-1.04*c)*Math.min(r,1);
        return {p:radial(s,t,angle,z+overhang),st:[shade,(eye?.944:.852)+.038*u]};
      },mask,{reverse:s>0});
    }
    inset(true); inset(false);
    const glint=radial(s,56,1.019,7.33);
    oval('braid',glint,[1.07,1.26,1.56],mask,lod(8,6,4),lod(5,4,3));
    // The corner of the mouth turns down towards the chin.
    const mouth=[[207,7],[216,7],[230,9],[240,10],[248,11],[251,11],[252.2,10.9]];
    seam('hair',mouth.map(([t,d],i)=>[face(s,t,d,i===0?0:1),i===0?.35:1.6]),mask,lod(8,6,4));
    // Cupped, turned ears, with a change in the curvature at the curled tip.
    const ear=[[734,28,-322,14,15],[752,34,-320,16,16],[774,40,-320,18,13],
      [794,44,-322,14,10],[810,47,-326,8,6],[820,48,-331,.55,.6]];
    const earPoint=(a,j,inner)=>{
      let [y,x,z,w,d]=ear[j];
      const edge=sin(j*PI/5);
      const hollow=Math.max(0,cos(a))**3*edge;
      const lateral=w*sin(a),forward=d*cos(a)-19*hollow+(inner?.85:0);
      return q(x+lateral*.93+forward*.37,y+5*s*edge,z-forward*.93+lateral*.37+5*s*edge);
    };
    patch('portrait',lod(18,12,7),5,(u,v,i,j)=>({p:earPoint((u*2-1)*PI,j,false)}),mask,{reverse:s>0});
    patch('hair',lod(10,6,4),3,(u,v,i,j)=>({p:earPoint((u*2-1)*.89,j+1,true)}),mask,{closed:false,reverse:s>0});
    // Thin bridle following the cheek and passing clear of the eye.
    const path=[[-41,1.16],[-17,1.53],[12,1.75],[39,1.87],[64,1.93],[87,1.94],[111,1.97],[139,2.02],[166,2.08],[181,2.11],[204,2.15]];
    const leather=(key,w,r)=>patch(key,lod(4,2,1),path.length-1,(u,v,i,j)=>{
      const [t,a]=path[j];
      return {p:radial(s,t,a+(u-.5)*w,r+1.3*sin(PI*u)),st:[v,u]};
    },mask,{closed:false,reverse:s<0});
    leather('hide',.19,3.8);
    for(const i of low?[4,9]:[1,4,9]){
      const [t,a]=path[i];oval('gilt',radial(s,t,a,6),[4,6,6],mask,lod(10,7,5),lod(6,4,3));
    }
    const bit=radial(s,204,2.15,5);
    seam('hide',[[bit,3.4,,mask],[q(85,492,-376),2.8,,head(1)],[q(147,466,-219),3,,head(0)],[q(139,511,-123),3,,spine(3)],[q(96,567,-81),3,,spine(2)]],null,lod(8,6,4));
  }
  for(const [key,t,width,offset] of [['hide',178,17,3.5],['gilt',174,2,5]]){
    patch(key,lod(44,26,13),key==='hide'?3:1,(u,v)=>{
      const a=(2*u-1)*PI;
      return {p:radial(a<0?-1:1,t+width*(v-.5),abs(a),offset+sin(v*PI))};
    },mask);
  }
  // Loose forelock falling between the ears, off the centre of the blaze.
  patch('hide',lod(32,18,9),3,(u,v)=>{
    const a=(2*u-1)*1.61;
    return {p:radial(a<0?-1:1,-12+13*v-11*sin(a)**2,abs(a),3+1.5*sin(v*PI))};
  },mask,{closed:false});
  const tufts=lod(27,15,4);
  for(let i=0;i<tufts;i++){
    const f=i/(tufts-1)*2-1,k=sin(i*7.63),end=37+21*k-14*abs(f);
    const locks=[[-44,0,6],[-32,.13,14],[-17,.2,13],[0,.21,10],[end*.62,.14,7],[end,-.017,1.5]];
    seam('hair',locks.map(([t,a,r],j)=>{
      const theta=f*.51+a+.097*k, w=[4.2,4,3.6,3.5,2,.19][j];
      return [radial(theta<0?-1:1,t,abs(theta),r+k*2),w,w*.71];
    }),mask,lod(7,5,3));
  }
}
