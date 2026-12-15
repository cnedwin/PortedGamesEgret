// All dimensions are in millimetres. The cage, creases and pigment below are
// authored together. Texture coordinates follow the sculpt through every LOD.
import { PI,tau,abs,min,max,clamp,mix,exp,hypot,sin,cos,add,sub,mul,unit,cross,smooth,chain } from './mesh.mjs';
import { cast as roster } from './roster.mjs';
const sides=[-1,1];
const sq=x=>x*x;
const gauss=(x,y=0)=>exp(-x*x-y*y);
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],clamp(t)));
const shade=(a,t)=>a.map(x=>x*t);

// One side of a continuous control net. Stations measure from the sagittal
// plane, folding under the chin and turning behind the ear at the last rail.
// The two leading columns of each row give height and half-width. The last
// column sets the occiput. In between are depths at the following stations.
const rails=[0,4,8,12,16,20,24,30,36,42,48,54,60,65,69,72];
const cage=[
 // Y   W    0    4    8   12   16   20   24   30   36   42   48   54   60   65   69   72  nape
  [-30,  .1,  62,  62,  62,  62,  62,  62,  62,  62,  62,  62,  62,  62,  62,  62,  62,61.9,61.8],
  [-28,  21,  77,  77,76.8,76.6,76.4,76.1,75.8,75.3,74.8,74.2,73.4,72.4,  71,  69,  66,  61,  33],
  [-24,  34,  84,83.9,83.8,83.6,83.4,83.1,82.8,82.2,81.4,  80,  78,  75,  71,  66,  59,  48,   5],
  [-18,  44,88.5,88.4,88.3,88.1,87.8,87.4,86.7,85.5,83.7,  81,  77,  72,  66,  59,  51,  37, -14],
  [-12,  51,  89,89.1,  89,88.7,  88,  87,85.6,  83,79.9,75.8,  71,  65,  58,  51,  42,  28, -31],
  [ -5,  57,  86,86.1,  86,85.5,84.8,  84,82.7,80.4,77.2,73.1,  68,  62,  54,  46,  37,  21, -45],
  [  0,  60,84.8,  85,85.3,  85,84.6,83.8,82.8,  80,76.1,  72,66.5,60.5,  52,  44,  34,  16, -55],
  [  5,61.7,87.8,87.7,87.3,86.3,85.3,84.1,82.7,79.8,75.4,70.8,65.6,59.2,  51,  42,  31,  14, -63],
  [ 10,  63,93.4,93.2,92.7,91.4,89.3,86.6,83.7,79.7,74.9,70.1,64.8,58.3,50.3,  41,  30,  11, -70],
  [ 13,63.6,94.3,94.1,93.6,92.1,89.7,86.7,83.8,79.5,74.6,69.9,64.5,57.9,  50,40.5,  29,  10, -75],
  [ 15,  64,91.5,91.7,91.2,90.1,88.1,85.8,83.2,79.3,74.5,69.8,64.3,57.7,49.8,  40,28.4,   9, -78],
  [ 17,64.4,95.4,95.7,95.2,93.1,90.6,87.3,84.1,79.4,74.3,69.6,64.1,57.4,49.4,39.6,  28,   8, -81],
  [ 20,  65,95.7,96.4,95.4,93.3,90.5,87.3,84.4,79.5,74.4,69.5,63.9,57.1,  49,39.2,27.6,   7, -85],
  [ 24,  66,92.4,93.9,93.8,92.2,89.6,86.6,83.9,79.7,74.6,69.3,63.7,56.6,48.5,38.6,26.7,   6, -90],
  [ 30,  67,90.1,91.5,91.4,89.9,87.7,84.6,82.3,79.2,74.8,69.5,63.8,56.2,47.8,37.8,  26,   4, -96],
  [ 34,67.5,91.9,91.3,  90,88.6,86.1,83.6,81.6,78.9,  75,69.9,64.2,56.6,47.7,37.6,25.6,   3,-100],
  [ 36,  68,99.5,95.1,91.4,91.1,88.8,83.2,81.1,78.6,  75,70.3,64.7,57.1,47.8,37.6,25.3,   2,-101],
  [ 39,68.6, 107, 104,99.4,97.8,94.3,83.4,80.7,78.3,75.1,70.8,65.3,57.8,48.3,37.8,25.2,   1,-103],
  [ 43,69.4, 111, 110, 105, 100,95.2,84.1,80.2,  78,75.1,71.7,66.3,58.8,49.2,38.3,  25,   0,-105],
  [ 48,70.6, 110, 108, 102,95.1,89.3,83.7,79.9,77.7,75.1,72.6,67.7,60.3,50.7,39.3,25.1,  -1,-107],
  [ 55,  72, 106, 104,98.1,91.6,86.3,82.3,79.3,77.1,74.8,72.6,68.3,  62,52.4,40.6,25.5,  -2,-109],
  [ 62,72.5, 102, 100,94.8,88.7,83.5,79.7,77.4,75.6,73.3,70.7,67.2,  61,52.3,40.2,  25,  -3,-110],
  [ 67,72.1,99.6,97.9,92.1,85.5,80.2,  77,76.1,74.6,72.1,68.9,  65,59.8,51.6,39.3,24.1,  -4,-111],
  [ 73,71.5,97.2,95.5,89.8,82.1,76.7,74.8,74.2,72.8,70.3,66.5,62.3,57.2,49.4,37.6,22.7,  -5,-112],
  [ 78,  71,  96,94.3,  89,81.4,76.8,  75,74.2,72.4,69.8,66.1,61.6,56.3,48.3,36.4,21.6,  -6,-113],
  [ 82,70.7,96.1,94.7,90.7,84.5,80.7,79.1,78.2,76.1,73.1,68.8,63.5,57.1,48.4,36.2,  21,  -7,-113],
  [ 88,70.9,97.9,97.4,95.8,93.6,91.8,89.6,87.4,84.4,80.6,75.4,68.3,59.9,  50,36.6,20.8,  -8,-113],
  [ 93,71.5,98.5,98.1,97.1,96.5,95.9,94.2,  92,88.9,85.1,79.9,72.1,62.8,51.8,37.5,  21,  -9,-113],
  [101,72.3,96.6,96.4,96.2,  96,95.4,94.1,92.5,89.4,85.5,80.7,73.5,64.1,52.4,37.7,20.8, -10,-112],
  [115,  73,93.6,93.5,93.2,92.7,91.9,90.8,89.4,86.7,83.1,78.6,72.5,63.9,  52,37.6,20.2, -11,-111],
  [135,  72,  89,88.9,88.5,87.9,87.1,85.8,84.2,81.5,77.8,73.4,67.8,  60,49.5,35.7,18.4, -12,-107],
  [154,  63,  71,70.9,70.5,69.9,  69,67.8,66.4,63.8,60.4,56.8,51.6,  45,  37,  27,  12, -14, -97],
  [170,  47,  46,45.9,45.6,45.1,44.5,43.6,42.6,40.8,  38,35.6,  32,  27,  21,  14,   4, -15, -75],
  [181,  27,  17,16.9,16.8,16.5,16.2,15.7,15.1,  14,12.6,  11,   9,   6, 2.6,-1.5,  -7, -17, -51],
  [185,  .1,-17.9,-17.9,-17.9,-17.9,-17.9,-17.9,-17.9,-17.9,-17.9,-17.9,-17.9,-17.9,-17.9,-17.9,-17.9, -18,-18.1]
];

// Nonuniform cubic Hermite interpolation keeps the profile fair between
// stations. Limiting the tangent at reversals protects lid and lip ridges.
function curve(axis,values,x) {
  let i=1;
  while(i<axis.length-1 && x>axis[i]) i++;
  const a=axis[i-1],b=axis[i],d=b-a,t=clamp((x-a)/d);
  const slope=j=>(values[j+1]-values[j])/(axis[j+1]-axis[j]);
  const sec=slope(i-1);
  const slopeAt=r=>sec*r<=0?0:2*r*sec/(r+sec);
  const p=i>1?slopeAt(slope(i-2)):sec;
  const q=i<axis.length-1?slopeAt(slope(i)):sec;
  return mix(values[i-1],values[i],t*t*(3-2*t))+d*t*(1-t)*(p*(1-t)-q*t);
}
const columns=cage[0].map((_,i)=>cage.map(row=>row[i]));
const profile=y=>columns.map(values=>curve(columns[0],values,y));
const women=id=>roster[id].gender==='female';
const cast={
  // cheek, jaw, chin & nose projections, eye height, beard coverage
  yulin:   [ .979, .933, -.8, .7,1.21,.55],
  tiger:   [ .942, .821,-3.6,-3.9,1.30,0],
  archer:  [ .955,.829,-3.1,-4.12,1.325,0],
  plume:   [ .956, .862,-1.65,-.5,1.25,  0],
  vanguard:[1.022,1.012,1.1,1.8,1.095,.88]
};
const features={
  // Vertical proportions, expression and regional control point offsets.
  yulin:   {age:.31,tip: .5,chin:.9,flare:-1.1,cheek:.9,tilt:1.45,span:15.5,brow: .73,rise:.266,lip: .67,spread:.9},
  tiger:   {age:.04,tip:2.3,chin:5.8,flare:-1.94,cheek:3.3,tilt:2.42,span:16.92,brow:.42,rise:.293,lip:.93,spread:.82},
  archer:  {age:.03,tip:2.14,chin:7.2,flare:-2.11,cheek:4.65,tilt:1.05,span:16.13,brow:2.95,rise:.082,lip:2.84,spread:-1.35},
  plume:   {age:0,tip:1.7,chin:2.1,flare:-1.9,cheek:2.15,tilt:2.28,span:16.5,brow:2.37,rise:.185,lip:1.04,spread:-.33},
  vanguard:{age:.69,tip:-1.6,chin:-.55,flare:.23,cheek:-.94,tilt: .96,span:15.2,brow:-.35,rise:.202,lip:-.03,spread:1.62}
};
const uvX=x=>.5+x/226;
const uvY=y=>y<=122?(y+30)/171:(152+19*(y-122)/63)/171;
const chartY=v=>171*v<=152?171*v-30:122+(171*v-152)*63/19;
function orbit(id,x,sign) {
  const u=(x-(women(id)?31.11:31.35))/features[id].span;
  const lid=Math.pow(max(0,1-u*u),id==='tiger'?.79:id==='archer'?.68:.73);
  const centre=73.5+features[id].tilt*u+.21*sign+(id==='archer'?.51*(1-u*u):0);
  const aperture=cast[id][4]*(1+sign*.019);
  const top=centre+(3.99-(id==='archer'?.42:.72)*u)*lid*aperture;
  const base=centre-(3.01+.67*u)*lid*aperture;
  return {u,lid,centre,top,base};
}
const cheekContour={
  height:[-30,-28,-24,-18,-12,-5,0,5,10,15,25,35,45,55,67,78,94,112,135,160],
  tiger: [.1,13,23,32,38,44,47.4,50.4,53.5,55.8,59.5,62.9,65.4,67.2,67.7,67.1,67.2,68.2,67.4,56],
  archer:[.1,16,25,33.2,40,46.1,49.4,52.3,55.1,57.6,61,64.5,66.9,68.2,68.3,67.3,67.1,68.9,68.1,57]
};
const mouth=x=>15.3+.31*gauss((x-5)/3.4)-.27*gauss((x-17)/5.4)+.3*smooth(19,26,x);
function sculpt(id,sx,y,row) {
  const sign=sx<0?-1:1,x=abs(sx);
  const f=features[id];
  const [cheek,jaw,chin,nose]=cast[id],feminine=women(id);
  const w=feminine&&y<=135?curve(cheekContour.height,cheekContour[id],y):row[1]*mix(jaw,cheek,smooth(-11,55,y));
  const underJaw=smooth(10,-21,y)*smooth(-30,-24,y);
  if(x>72) {
    const a=(x-72)*PI/52;
    return [sign*w*cos(a),y+f.chin*smooth(3,-24,y)+4.3*underJaw,mix(row[17],row[18],sin(a))];
  }
  let z=curve(rails,row.slice(2,18),x);
  const spot=(cx,cy,rx,ry)=>gauss((x-cx)/rx,(y-cy)/ry);
  z+=chin*spot(0,-12,28,17)+nose*spot(0,52,11,30);
  const {u,centre,lid,top,base}=orbit(id,x,sign);
  // Eyes are recessed into the orbit. The upper lid folds over the cornea,
  // with a very small shelf above the lower lid and an oblique tear trough.
  z+=5.95*gauss(u/.87,(y-centre)/10.1);
  z+=lid*(1.19*gauss((y-top-.64)/1.46)+ .51*gauss((y-base+.78)/1.26));
  z-=lid*( .52*gauss((y-top-3.15)/1.48)+.41*gauss((y-base+4.2)/1.65));
  z+=.83*spot(22,88+f.brow+f.rise*(x-21),23,6);
  z-=.37*spot(21,67-.58*(x-21),9,2.85);
  // Inset alar opening, outer curl, septum and the two philtral columns.
  z-=2*spot(9.3,37.9+.24*(x-9.3),3.7,1.7)+1.6*spot(19.2,41,2.2,4.8);
  z+=.69*spot(14.7,41.6,3.15,3.75)-.75*spot(0,27,2.7,4.8);
  z-= .83*spot(21.2+(33-y)*.44,31,2.4,13);
  z-=.91*spot(27,15,3.4,2.45);
  z+=sign*.48*spot(35,41,24,30);
  let height=y+(mouth(x)-15)*gauss((y-15)/8);
  height+=1.04*spot(5.4,21,3.6,4.2)-1.12*spot(18,20,7,4.3);
  height+=.35*sign*spot(19,17,13,13)+1.78*spot(0,43,7.4,5.6);
  // Local changes leave the rear seam and helmet seat unaltered.
  const corner=spot(24,16,12,11);
  const flare=f.flare*spot(14,42,12,16);
  const jawRound=smooth(3,-24,y);
  let dx=flare+f.spread*corner-.82*spot(48,-19,21,9);
  height+=f.lip*corner+f.tip*spot(2,46,18,14)+f.chin*jawRound;
  height+=4.3*underJaw*sq(x/72);
  z+=f.cheek*spot(40,34,19,24)-2.1*spot(42,52,19,13);
  z+=1.33*spot(35,66,16,9)-1.39*spot(13,91,19,8);
  z-=1.1*spot(22,-18,17,10)+1.4*spot(54,37,10,16);
  z-=f.age*(.88*spot(33,65,14,1.9)+1.14*spot(25+(26-y)*.32,26,2.3,13));
  // The cheek pad is continuous with the temple. Keep a shallow hollow
  // just below it, then turn the jaw inwards in a single sweeping line.
  const softness=feminine?1:id==='plume'?.75:id==='yulin'?.48:.18;
  z+=softness*(2.9*spot(44,60,22,17)+1.8*spot(49,26,13,21));
  z-=softness*(3.8*spot(20,94,35,11)+2.1*spot(0,70,14,23));
  z+=softness*(1.33*spot(33,73,25,13)-1.25*spot(31,10,15,20));
  z+=1.55*spot(14,38,12,3.4)-1.05*spot(14,42,8,5);
  z+=1.01*spot(0,37,3.5,5.7)-.5*spot(5,27,5,5);
  dx+=.89*spot(31,74,18,8)-1.1*spot(50,3,17,11);
  if(feminine) {
    height+=1.01*spot(4,17,26,15)+.43*spot(14,41,19,14);
    height-=.42*spot(12,73,26,12);
    z-=2.1*spot(14,87,20,12)+1.4*spot(0,77,12,26);
    z+=1.12*spot(13,7,16,5)-1.38*spot(6,24,17,7);
    z+=1.3*spot(7,45,5,4)-1.06*spot(0,39,10,4);
    dx-=.58*spot(26,-12,17,13)+.41*spot(39,-5,14,14);
    z+=2.02*spot(29,29,16,19)-2.1*spot(0,-10,19,8);
    z+=1.2*spot(24,66,12,7)-1.73*spot(0,58,12,18);
    z-=1.2*spot(12,41,10,5);
    z+=.13*spot(9,12,12,3.7)+1.71*spot(10,1,17,6.4);
    height+=.31*spot(1,3,19,8)+.34*spot(13,13,5,6);
    dx-=1.1*spot(17,43,8,9);
    if(id==='archer') {
      z+=2.08*spot(46,42,16,18)+.8*spot(20,62,12,8);
      height-=1.65*spot(21,76,19,11);
    }
  }
  // Ease the crease under the lips and soften the vertical cut of the chin.
  height+=softness*(1.9*spot(0,-10,29,14)+1.43*spot(17,19,20,13));
  z+=softness*(1.86*spot(19,14,15,15)+1.3*spot(0,1,16,5));
  if(feminine){
    dx-=1.25*spot(16,43,13,13)+1.76*spot(48,3,18,15);
    z+=1.51*spot(20,52,7,12)-1.58*spot(0,39,8,8);
    height+=.84*spot(4,21,7,10)+.94*spot(26,16,9,9);
  }
  // Softer profile at the lip seam, fuller jaw at the angle just below the ears.
  z-=(feminine?2.8:1.44)*spot(0,16,14,10);
  z+=softness*(1.73*spot(2,-10,18,13)+1.09*spot(8,1,15,4));
  height-=softness*2.85*spot(62,-7,14,16);
  if(id==='archer') {
    dx+=1.18*spot(47,34,18,24);
    height+=1.12*spot(8,43,14,18);
    z-=1.82*spot(0,45,10,12);
  }
  if(y===-30) return [sign*.1*x/72,y+f.chin,62];
  return [sign*(w*x/72+dx*smooth(0,10,x)*smooth(72,60,x))+.49*spot(0,48,14,23),height,z];
}

export const pigments={
  tiger:[188,130,102],archer:[193,141,116],yulin:[178,120,91],vanguard:[159,98,74],plume:[185,133,106]
};
function eyes(c,id,x,y,s,grain) {
  const {u,lid,top,base}=orbit(id,x,s);
  const woman=women(id);
  const f=gauss(u/1.13);
  const fold=top+1.96+1.24*u+.66*lid;
  c=shade(c,1-.16*f*gauss((y-fold)/1.08)-.065*f*gauss((y-base+4.2)/1.57));
  c=shade(c,1+.19*f*gauss((y-top-1.85)/1.04)+.081*f*gauss((y-base+2.2)/1.35));
  const corner=smooth(1.15,.91,abs(u));
  const tail=smooth(.53,.97,u)*smooth(1.24,.98,u)*gauss((y-75-features[id].tilt*u-3.1*(u-1))/.84);
  if(woman) c=blend(c,[91,36,35],.30*gauss((y-top-2.2)/3.5,(u-.41)/.6)+.21*gauss((y-base+2.3)/1.9,(u-.68)/.32));
  const edge=smooth(woman?2.54:1.69,.13,abs(y-top-.31))*corner+.83*tail;
  c=blend(c,[30,16,16],(woman?1.12:1)*edge);
  if(woman) {
    const lash=gauss((y-top-1.19)/1.55)*smooth(-.8,.5,u)*smooth(1.09,.89,u);
    const fine=sin(4.14*x-2.5*(y-top)+.63*sin(1.87*x));
    c=blend(c,[37,19,20],lash*(.33+.27*fine));
    c=shade(c,1+.17*gauss((y-base+1.1)/.6)*gauss(u/.76));
  }
  c=blend(c,[94,47,36],.52*corner*gauss((y-base+.3)/.9));
  if(lid<.01) return c;
  const opening=smooth(-.4,.61,y-base)*smooth(-.13,.72,top-y);
  if(!opening) return c;
  const ix=x-(woman?29.65:29.21),iy=y-74.65-.21*s;
  const r=hypot(ix,iy),phi=Math.atan2(iy,ix);
  const fibres=.12*sin(39*phi+r*.9)+.085*sin(76*phi)+grain*.21;
  const ring=smooth(6.86,5.23,r)*smooth(2.65,3.9,r);
  const brown=shade([87,49,29],1+fibres-.38*smooth(-3,3,iy));
  let iris=blend([20,14,15],brown,ring);
  iris=blend(iris,[9,9,11],smooth(3.4,2.52,r));
  const white=blend([85,51,47],woman?[123,108,101]:[117,104,99],smooth(.02,.96,lid));
  const eye=blend(white,iris,smooth(woman?8.08:7.30,woman?7.26:6.44,r));
  const occlusion=.38+.55*smooth(.07,5.4,top-y);
  const reflected=gauss((ix-1.95*s)/1.16,(iy-1.41)/1.11)+.36*gauss((ix+2.45*s)/1.12,(iy+2.71)/.81);
  return blend(c,blend(shade(eye,occlusion),[251,245,224],reflected*(woman?1.09:.97)),opening);
}

export function portrait(id,u,v,grain,wear,noise) {
  const sx=(u-.5)*226,x=abs(sx),y=chartY(v),s=sx<0?-1:1;
  const base=shade(pigments[id],.924),beard=cast[id][5],f=features[id],woman=women(id);
  if(sx< -99.4) {
    const across=(sx+112)/11;
    const strand=sin(13*tau*across+1.1*sin(5*v)+.8*sin(4*tau*across+3*v));
    const part=cos(4*tau*across+.75*sin(7*v));
    const fibre=shade([30,21,22],1+.41*strand+.27*part+.18*grain+.13*wear);
    return [fibre,.67-.063*part,.02,.016*strand+.029*part];
  }
  if(x>99.4) return pinnaMap(base,(x-101)/11,tau*v,grain);
  const spot=(cx,cy,rx,ry)=>gauss((x-cx)/rx,(y-cy)/ry);
  const flick=grain+wear+.22*sin(12*sx+sin(y*.27));
  const hairline=(woman?131:133)-9*spot(0,130,13,42)-16*smooth(43,57,x)-34*smooth(56,65,x)-46*smooth(65,69,x)-29*smooth(69,80,x)-28*smooth(79,89,x);
  const hair=shade([26,19,21],1+.21*flick+.15*sin(sx*4.38+sin(.04*y)*3.8));
  if(woman && x>73 && x<=98.01){
    const arc=(x-73)/25;
    const phase=11.3*arc+sin(.066*y+arc*2.3)*.54+.017*y;
    const swept=sin(phase*6.7+3.2*wear);
    const lock=sin(phase*1.46);
    const wisp=shade([36,26,24],1+.23*swept+.16*lock+.15*wear);
    const root=smooth(73,79,x+1.05*flick)*smooth(-4,16,y+3*wear+1.3*swept);
    return [blend(shade(base,.69),wisp,root),.71-.07*lock,0,.028*swept+.022*lock];
  }
  if(y>hairline+4||x>78) return [hair,.66,0,.04*flick];
  let c=shade(base,1+.067*grain+.079*wear-.19*smooth(53,72,x));
  c=blend(c,[184,79,61],.34*spot(40,52,19,12)+.24*spot(6,44,15,11)+.17*spot(10,73,16,11));
  c=blend(c,[101,65,62],.31*spot(33,68,16,5.3)+.19*spot(58,31,7,22));
  c=shade(c,1+.09*spot(44,56,14,7)+.1*spot(3,59,6,23)+.05*spot(0,-12,14,12));
  c=shade(c,1-(woman?.12:.16)*spot(25,79,24,13)-.09*spot(41,84,18,8)-.08*spot(13,72,5,11));
  c=shade(c,1-.079*spot(19,65-.49*(x-20),6,2.7)-.09*spot(54,79,7,18));
  c=shade(c,1-.056*spot(40,63+.38*(x-40),12,1.2)-.11*spot(15,88,13,3.1));
  c=shade(c,1-.062*spot(20+(34-y)*.47,28,2.4,10)-.125*spot(10,2,11,3.1));
  if(woman) {
    c=blend(c,[191,79,78],.3*spot(38,55,19,11)+.29*spot(44,74,7,5));
    c=blend(c,[183,95,86],.18*spot(26,20,16,24));
    if(id==='tiger') c=blend(c,[77,40,27],.68*gauss((sx-39)/.71,(y-64)/.63));
    c=blend(c,[143,64,53],.24*spot(35,79,15,4));
    c=shade(c,1+.14*spot(27,65,14,5)+.12*spot(34,70,12,1.14)+.09*spot(12,81,8,9));
  }
  if(x<55&&y>61&&y<88) c=eyes(c,id,x,y,s,grain);

  const brow=85.93+f.brow+f.rise*(x-11)-(woman?.0121:.0089)*sq(max(0,x-30))+.43*s
    +(id==='archer'?1.32*gauss((x-31)/15):id==='tiger'?.61*s*gauss((x-43)/16):0);
  const wrinkle=spot(43,65+.31*(x-43),9,.78)+spot(49,71-.24*(x-49),6.5,.66)
    +spot(22,66-.57*(x-22),8,1.02)+spot(27,24-.22*sq(x-28),1.34,8);
  const crease=spot(8+.17*(y-92),92,1.25,7)+spot(15,99+.035*x,19,.86);
  c=shade(c,1-f.age*(.16*wrinkle+.16*crease));
  if(id==='vanguard'&&s<0) {
    const mark=39+.25*(y-82);
    c=blend(c,[113,41,28],.57*spot(mark,86,1.28,17)*smooth(75,79,y));
    c=shade(c,1+.23*spot(mark+1.19,86,.9,14)*smooth(75,79,y));
  }
  const root=smooth(woman?10:8,woman?19:16,x+flick*.84);
  const width=(woman?(id==='tiger'?2.46:1.96):2.93)+.67*beard-(woman?1.63:2.57)*smooth(30,56,x);
  const strand=sin(7.6*(x-.52*(y-brow)-.049*(y-brow)*x)+1.9*wear);
  const tips=abs(y-brow)+.54*flick+.27*strand;
  const mask=root*smooth(width+1.16,width-1.6,tips)*smooth(58,44,x)*(id==='vanguard'&&s<0?smooth(.55,2.23,abs(x-39-.25*(y-82))):1);
  c=blend(c,shade(woman?[52,34,30]:[39,27,24],1+.18*strand+.22*flick),.99*mask);
  c=shade(c,1-.11*spot(9,36.9,10.1,2.7)-.17*spot(18,41,1.45,5.9)-.12*spot(2,29,3,7));
  const nostril=spot(9.45,38+.24*(x-9.45),3.84,1.22);
  c=blend(c,[49,21,19],(woman?.91:1.07)*nostril);
  const verge=id==='archer'?smooth(24,15,x):smooth(26,17,x);
  const lipTop=(id==='archer'?19.94:20.2)+(id==='archer'?1.05:1.31)*gauss((x-6)/5)-3.6*smooth(9,24,x);
  const lipBase=(woman?(id==='archer'?8.12:8.98):7.4)+5.68*smooth(8,25,x);
  const lip=smooth(lipBase-1,lipBase+1.1,y)*smooth(lipTop+1,lipTop-.93,y)*verge;
  c=blend(c,shade(woman?(id==='tiger'?[143,41,55]:[160,56,60]):[145,73,62],.85+.21*smooth(15,12,y)+.06*flick),(woman?.78:.63)*lip);
  c=shade(c,1+.15*spot(5,11,9,.93)-.18*spot(24,14,3,2.2));
  const divide=15.08+(woman?.36*gauss((x-8)/4.8)-.42*gauss(x/5):0);
  c=blend(c,[56,24,20],smooth(25,19,x)*smooth(woman?1.19:1.49,.04,abs(y-divide)+.15*grain));
  // Keep the wet mask inside the lids. Roughness is sampled linearly in
  // the shader, independently of the warmer cheek and cooler temple colours.
  const {lid,base:lower,top:upper}=orbit(id,x,s);
  const eye=smooth(.04,.55,lid)*smooth(0,1.5,y-lower)*smooth(0,1.5,upper-y);
  const cheek=spot(40,53,19,17),temple=spot(58,85,16,25);
  const bridge=spot(0,51,13,21),forehead=spot(0,104,28,18);
  const mottling=noise(sx*.19,y*.16)+.48*noise(sx*.64,y*.6);
  const pores=noise(sx*1.53,y*1.28);
  const blush=clamp(.45+1.4*mottling);
  const beardShade=(woman?.05:.24)*smooth(36,5,y)*smooth(13,39,x);
  const uncovered=(1-eye)*(1-lip)*(1-mask)*smooth(hairline,hairline-5,y);
  c=blend(c,[92,79,77],uncovered*(.12*temple+beardShade));
  c=blend(c,[157,76,58],uncovered*blush*(.19*cheek+.1*bridge));
  c=shade(c,1+uncovered*(.054*mottling+.072*pores-.057*forehead-.09*bridge-.05*spot(1,-6,23,14)));
  // Occlusion from the brow, nose, cheek and lower lip stays in the
  // atlas, including when the smallest tier has no live shadow map.
  const cover=smooth(woman?91:80,woman?129:104,y);
  const sideNose=spot(10+.12*(56-y),56,5.4,16);
  const hollow=spot(45,35+.44*(x-42),15,8.2);
  const ala=spot(11,37,8,3.1);
  const philtrum=spot(0,28,3.1,7);
  const chin=spot(1,5,16,3);
  const creaseShade=.117*sideNose+.095*hollow+.126*ala+.088*philtrum+.12*chin;
  const orbitShade=.094*spot(32,74,21,8)+.115*spot(14,77,9,10);
  const occlusion=.31*cover+creaseShade+orbitShade+.14*smooth(49,70,x)+.14*smooth(-7,-23,y);
  c=shade(c,1-uncovered*occlusion-.104*lip);
  c[0]*=1-.045*uncovered;
  c[2]*=1+.034*uncovered;
  c=blend(c,[123,57,46],.09*uncovered*cheek);
  const tearLine=gauss((y-lower-.75)/.55);
  const rough=mix(.795+.046*cheek-.11*bridge-.068*forehead+.085*mottling+.11*pores+.05*grain-.112*lip,.758-.19*tearLine,eye);
  const relief=uncovered*(.052*pores+.017*grain+.014*mottling)+.022*mask+.012*lip*sin(3.7*sx+.54*y);
  c=shade(c,1-.17*spot(23,15.4,1.54,1.05)+.14*spot(20,16.36,2.15,.68));
  if(woman) {
    c=shade(c,1+.065*spot(3,11,9,1.37)+.12*spot(8,21,5,1.04));
    c=blend(c,[213,154,122],.33*spot(5,11,4.91,.73)+.23*spot(3,21,3.41,.6));
    c=blend(c,hair,smooth(-3,2,y-hairline+1.8*flick));
    return [c,rough,0,relief];
  }
  // Moustache fans out from the philtrum. Sideburns fade into the beard.
  // Track changes of direction around the corners of the mouth and the
  // curve of the chin. Fine hairs and broader groups have separate phases.
  const moustacheStrand=x*.76+(y-25)*(.63-.00047*sq(x-12))+.28*sin(.7*x+.41*y+s);
  const jawStrand=x-.25*y+.09*sq(y/5)+.35*sin(x*.43-y*.14+s);
  const fibre=mix(jawStrand,moustacheStrand,smooth(5,17,y)*smooth(42,26,x));
  const tuft=sin(1.91*fibre+1.19*sin(fibre+.2*s));
  const shaft=.68*sin(5.21*fibre+1.82*tuft)+.32*sin(7.54*fibre+.82*tuft+s);
  const fuzz=flick*1.67+shaft*1.61+tuft*1.09;
  const above=(id==='yulin'?26.2:27)-.012*sq(x)-.069*x;
  const moustache=smooth(-1.28,5.4,x+.79*fuzz)*smooth(36,24,x-fuzz)*smooth(8.8,2.16,abs(y-above)+fuzz);
  const flank=smooth(45,69,x)*smooth(56,19,y+fuzz);
  const outline=(id==='vanguard'?-5+.009*sq(x):id==='archer'?-7+.005*sq(x):-5-.012*sq(x)+.00028*x*x*x)+1.4*cos(x*.19);
  const goatee=smooth(7,-6,y-outline+fuzz)+.67*spot(1,1,9,6);
  const stubble=clamp(.19+grain*1.24+.32*shaft)*smooth(35,-2,y)*smooth(14,26,x);
  const coverage=max(flank,moustache,clamp(goatee),.47*stubble);
  const threads=shade([41,31,28],1.04+.38*shaft+.21*tuft+f.age*grain*.69);
  c=blend(c,threads,beard*coverage*clamp(.89+.15*shaft+.09*tuft+.05*grain));
  c=blend(c,hair,smooth(-3,2,y-hairline+1.8*flick));
  return [c,rough+.034*coverage,0,relief+.023*coverage*shaft];
}

// Add stations on either side of sharp folds, and reserve fewer divisions
// for the back of the skull where the folded cloth or helm hides the crown.
function skull(g,origin) {
  const {lod,patch,id}=g;
  const xs=lod(
    [0,2,4,6,8,9.5,11,12,14,16,18,20,22,24,26,28,30,32,34,36,38,40,42,44,46,48,51,54,57,60,62.5,65,67,69,70.5,71.5,72,74,77,80,83,87,91,95,98],
    [0,4,8,10,12,16,19,21,24,27,31,35,39,43,46,49,54,60,65,69,71,72,76,81,86,92,98],
    [0,7,12,18,24,31,39,47,55,64,70,72,79,89,98]);
  const ys=lod(
    [...columns[0],-26,-21,-9,-2,3,7,11.5,14,16,18,22,27,32,35,37,38,40.5,45,51,59,64,66,68.5,70,71,72,74.5,76,77,79,80,81,83.5,85,90,96,108,125],
    [...columns[0],38,70,71.5,75.5,79.5,81,85],
    [-30,-25,-17,-4,4,11,15,19,26,34,38,44,54,64,70,74,78,82,91,105,128,158,185]).sort((a,b)=>a-b);
  const cols=[...xs.slice(1).reverse().map(x=>-x),...xs];
  const rows=ys.map(profile);
  let grid=rows.map((row,j)=>cols.map(x=>sculpt(id,x,ys[j],row)));
  // Relax the control net in physical units. The spacing is deliberately
  // nonuniform, so a uniform Laplacian would move the eyelid margins.
  for(let k=0;k<lod(6,3,1);k++) grid=grid.map((line,j)=>line.map((point,i)=>{
    if(!i||!j||j===rows.length-1||i===line.length-1) return point;
    const x=abs(cols[i]),y=ys[j];
    const wx=(cols[i]-cols[i-1])/(cols[i+1]-cols[i-1]);
    const wy=(y-ys[j-1])/(ys[j+1]-ys[j-1]);
    const preserve=gauss((x-32)/19,(y-74)/6);
    return point.map((value,d)=>{
      const along=mix(line[i-1][d],line[i+1][d],wx);
      const across=mix(grid[j-1][i][d],grid[j+1][i][d],wy);
      return mix(value,.5*(along+across),.59-.31*preserve);
    });
  }));
  patch('portrait',cols.length-1,ys.length-1,(u,v,i,j)=>{
    const x=cols[i],y=ys[j];
    let n;
    if(abs(x)<69&&y>-26&&y<118) {
      // The colour of thin, lit skin diffuses across the neighbouring
      // planes of the nose and cheeks. Mix the local and wider normals.
      const normal=(a,b)=>{
        const horizontal=sub(grid[j][i+a],grid[j][i-a]);
        const vertical=sub(grid[j+b][i],grid[j-b][i]);
        return unit(cross(horizontal,vertical));
      };
      const depth=min(lod(3,2,1),j,rows.length-1-j);
      const fine=normal(1,1),wide=normal(depth,depth);
      const soft=smooth(69,49,abs(x))*smooth(-26,-17,y)*smooth(118,96,y);
      n=unit(add(mul(fine,1-.33*soft),mul(wide,.33*soft)));
      const plane=smooth(18,42,abs(x))*smooth(69,52,abs(x))*smooth(72,51,y)*smooth(-24,-13,y);
      if(plane>0) n=unit(add(n,mul([x/58,.09,1],plane*.25)));
      const muted=1.19*gauss(x/22,(y-38)/9)+1.05*gauss(x/41,(y-86)/10)+.76*gauss(x/29,(y-11)/9);
      if(women(id)||id==='plume') n=unit(add(n,mul([x/63,.06,1],soft*(.06+.22*plane))));
      n=unit(add(n,mul([0,.14,.35],muted)));
    }
    return {p:add(origin,grid[j][i]),st:[uvX(x),uvY(y)],n};
  },'head');
}

// Curl the outer rim back into the mastoid. Separate inner ridges frame
// the concha, with a low interruption at the tragus and a soft free lobe.
function pinnaMap(base,r,a,fuzz) {
  const u=r*cos(a),v=r*sin(a);
  const shadeFactor=.83+.08*fuzz-.61*gauss((u-.15)/.34,(v+.12)/.34)
    -.19*gauss((r-.72)/.09)*smooth(-.66,.06,v)+.098*gauss((r-.87)/.1)
    -.16*gauss((u+.16+.31*v)/.15,(v-.27)/.33);
  return [shade(blend(base,[145,72,58],.36),shadeFactor),.72,0,.018*fuzz];
}
function pinna({patch,lod,id},s,p) {
  const rings=lod([[.001,0],[.22,.4],[.41,2.8],[.54,4.2],[.7,1],[.77,3.9],[.87,5.5],[.97,3.7],[1,.2],[.92,-4.6],[.65,-8],[.1,-12]],
    [[.001,0],[.52,4.3],[.71,1],[.88,5],[1,1],[.9,-4],[.1,-12]],
    [[.001,0],[.86,4],[1,0],[.14,-11]]);
  patch('portrait',lod(28,18,10),rings.length-1,(u,v,i,j)=>{
    const [r,h]=rings[j],a=u*tau,dy=r*sin(a),dz=r*cos(a);
    const z=dz*(15+2.8*dy)-4.6*dy;
    const rim=smooth(-.79,-.3,dy)*smooth(.94,.24,dz);
    const tragus=5.2*gauss((dz-.49)/.23,(dy+.13)/.24);
    const x=(73.6-lod(0,.35,1.96))*cast[id][0]+.4*dy-.35*smooth(-.6,-.94,dy)-.31*z+mix(.45,1,rim)*h+tragus;
    return {p:p(x*s,53+28.1*dy,5+z),st:[uvX(101+11*r),u]};
  },'head',{reverse:s<0});
}

// The captured head joint is a pivot, not the underside of the chin.
// Fit each skull and everything attached to it to the collar and clavicles.
// Keep the bind transforms and authored action tracks intact.
function neckline(g,N,origin){
  const {lod,patch,id}=g,light=women(id);
  const D=origin[1]-N[1],Z=origin[2]-N[2];
  const scale=light?1:id==='vanguard'?1.188:1.124;
  // y above the base of the neck, half width, throat, nape, texture height.
  // The nape rises further than the throat. Its upper rings nest inside
  // the occiput and under the jaw, even when the head turns.
  const profile=[
    [-51,85,61,-75,0],[-16,69,61,-72,.15],[3,56,57,-66,.26],
    [20,46,56,-61,.37],[D-31,40,55,-52,.46],
    [D-15,38,Z+21,Z-77,.54],[D-4,39,Z+35,Z-75,.64],
    [D+9,41,Z+39,Z-72,.75],[D+26,40,Z+26,Z-73,.86],[D+50,33,Z+10,Z-68,1]
  ];
  const skin=chain([[N[1]-33,'spine_05'],[N[1]+12,'neck_01'],[N[1]+D-27,'neck_02'],[N[1]+D+10,'head']]);
  const rows=g.high?profile:profile.filter((_,i)=>![1,4,7].includes(i));
  patch('skin',lod(28,12,8),rows.length-1,(u,v,i,j)=>{
    const [y,w,front,back,h]=rows[j],a=(u-.5)*tau,f=cos(a);
    const angle=abs(a),muscle=gauss((angle-.48-1.14*h)/.25,(h-.5)/.3);
    const radius=w*scale+2.8*muscle;
    const x=mix(N[0],origin[0],h)+radius*sin(a);
    const lift=18*smooth(.26,.85,h)*smooth(.25,-.88,f);
    const throat=front+3*muscle+gauss(a/.31,(h-.43)/.072)*(light?1.1:3.2);
    const z=N[2]+mix(back-(scale-1)*58,throat+(scale-1)*33,.5+.5*f);
    return {p:[x,N[1]+y+lift,z],st:[.61*u,h]};
  },p=>skin(p[1]));
}
export function head(g) {
  const {loft,at,lod,heavy}=g;
  const h=at('head'),N=at('neck_01');
  const origin=[h[0],N[1]+(women(g.id)?74:80),h[2]+(women(g.id)?21:19)];
  const p=(x,y,z)=>add(origin,[x,y,z]);
  function turn(key,rows,mod={}) {
    loft(key,rows.map(([y,w,d,z=0,x=0])=>[y+origin[1],w,d,z+origin[2],x+origin[0]]),'head',lod(38,21,12),mod);
  }
  neckline(g,N,origin);
  skull(g,origin);
  for(const s of sides) pinna(g,s,p);
  if(heavy) helm(g,p,turn);
  else topknot(g,p,turn);
}

// A low, close-fitting bowl with a bent leather edging and small laced
// plates descending behind the ears. The ties continue under the mandible.
function helm({id,lod,seam,oval,low},p,turn) {
  const guard=id==='vanguard',white=id==='plume';
  const binding=guard?'hide':'boot';
  const arc=(q,a)=>add(q,[0,5*cos(a)+1.8*cos(3*a),0]);
  const dome=[[94,84,109,-5],[111,85,111,-5],[129,83,108,-7],[143,79,103,-8],
    [157,72,94,-10],[169,63,83,-12],[178,54,71,-15],[186,41,55,-17],
    [192,27,35,-18],[195,14,19,-19],[196,.3,.3,-19]];
  turn('iron',low?dome.filter((_,i)=>![2,4,7,9].includes(i)):dome,{warp:(q,a,v)=>add(q,[0,6.5*cos(a)*(1-v),0])});
  turn(binding,[[93,78,105,-5],[93,86,113,-5],[97,88,115,-5],
    [110,87,114,-5],[115,84,110,-5]],{warp:arc});
  turn(guard?'iron':'gilt',[[95,87,114,-5],[97,89,116,-5],[99,88,115,-5]],{warp:arc});
  const tiers=guard?4:3;
  for(let j=0;j<tiers;j++) {
    const y=67-31*j,w=88+3.1*j,d=113+3.2*j;
    const border=.94+(guard?-.08:.042)*j;
    const opts={range:[border,tau-border],warp:(q,a,v)=>add(q,[0,10*cos(a)+(1-v)*.86*sin(a*28),-2]),texture:(u,v)=>[u,v<.5?0:v*1.8-.8]};
    turn('scales',low?[[y,w,d,-5],[y+35,w-4,d-3,-5]]:[[y,w,d,-5],[y+3,w+1,d+1,-5],[y+38,w-2,d-1,-5]],opts);
    if(!low) turn(binding,[[y-2,w-2,d-1,-5],[y,w+2,d+2,-5],[y+3,w+2,d+2,-5],[y+5,w,d,-5]],opts);
    else if(j===tiers-1) turn(binding,[[y-1,w+1,d+1,-5],[y+3,w+1,d+1,-5]],opts);
  }
  for(const s of sides) {
    const track=[[64,105,68],[69,84,55],[70,57,48],[67,29,48],[60,8,47],[48,-8,47],[27,-21,45],[0,-29,44]];
    seam(binding,track.map(([x,y,z],i)=>[p(s*x*mix(1,cast[id][1],smooth(2,5,i)),y+features[id].chin*smooth(3,7,i),z),i<3?9:7,3.3]),'head',lod(10,6,4),{side:[.17*s,0,-1]});
    oval('gilt',p(s*73,76,56),[3.1,5.5,4.8],'head',lod(10,7,5),lod(6,4,3));
    if(low) continue;
    for(const a of [s*.53,s*1.81,s*2.79]) {
      const rib=dome.slice(1,-1).map(([y,w,d,z],k)=>[p((w+.8)*sin(a),y+5.6*cos(a)*(1-k/10),z+(d+.8)*cos(a)),2.1,1.75]);
      seam(guard?'boot':'iron',rib,'head',lod(6,4,3));
    }
    for(const a of [.17,.49,.81,1.13,1.5,1.91,2.35,2.77]) {
      oval('gilt',p(s*87*sin(a),105+5*cos(a)+1.8*cos(3*a),114*cos(a)-5),[2.7,2.7,2.7],'head',lod(7,5,4),4);
    }
  }
  if(!low) turn(binding,[[185,34,42,-17],[190,33,39,-17],[195,20,23,-18],[199,9,12,-18]]);
  turn('gilt',[[192,22,25,-18],[196,21,24,-18],[200,11,13,-19],[209,10,11,-20],[210,1,1,-20]]);
  if(guard) return;
  const count=lod(15,9,4);
  for(let i=0;i<count;i++) {
    const t=2*i/(count-1)-1,r=sin(4.1*i+.17*i*i)*lod(.72,.56,.34),L=(white?57:41)*(1-.18*t*t);
    const path=[[t*7,204,-20,3.2],[t*9,215,-24+3*r,4.5],[t*13,219+.5*L,-37+8*r,5.2],
      [t*19,219+.79*L+4*r,-54+16*r,5.7],[t*26,218+.92*L+7*r,-79+20*r,4.5],
      [t*29,215+.85*L+7*r,-107+27*r,2.8],[t*32,204+.8*L+13*r,-125+31*r,.25]];
    const fan=low?path.filter((_,k)=>k!==1&&k!==5):path;
    const breadth=lod(1.12,1.34,2.08);
    seam(white?'robe':i%5?'sash':'hide',fan.map(([x,y,z,w])=>[p(x,y,z),w*breadth,w*.86]),'head',lod(6,4,3));
  }
}

// The two unhelmeted figures have different dressing patterns. Tiger wraps
// a scarlet kerchief around a high, tightly doubled knot. The archer's
// parted hair is swept back above the ears and folded over a transverse pin.
function topknot({patch,seam,oval,lod,high,low,id},p,turn) {
  const archer=id==='archer';
  const waves=(q,a,v)=>{
    const r=(1-v*v)*(1.07*sin(a*11+v*3.4)+.8*sin(a*17-v*2));
    return add(q,[r*sin(a),.76*sin(6*a+v*3),r*cos(a)]);
  };
  turn('hair',[[115,69,101,-11],[126,72,104,-11],[137,73,104,-12],[146,71,99,-14],[156,66,92,-17],
    [168,57,80,-20],[178,45,62,-24],[184,33,45,-28],[189,21,30,-29],[191,.1,.1,-31]],
    {warp:(q,a,v)=>add(waves(q,a,v),[0,10*cos(a)*(1-v),-2.5*(1-v)])});
  const lock=(points,side,width=1,material='hair')=>{
    if(material!=='hair') {
      seam(material,points.map(([x,y,z,w,d=w])=>[p(x,y,z),w*width,d*width]),'head',lod(9,6,4),{side});
      return;
    }
    const control=points.map(([x,y,z,w,d=w])=>[x,y,z,w*width,d*width]);
    const rows=[];
    for(let i=0;i<control.length;i++) {
      const a=control[max(0,i-1)],b=control[i],c=control[min(control.length-1,i+1)];
      if(i===0||i===control.length-1) rows.push(b);
      else if(high) rows.push(b.map((v,j)=>mix(a[j],v,.74)),b.map((v,j)=>mix(v,c[j],.26)));
      else rows.push(b.map((v,j)=>.21*(a[j]+c[j])+.58*v));
    }
    const path=rows.map(([x,y,z])=>p(x,y,z));
    const frames=path.map((_,j)=>{
      const tangent=unit(sub(path[min(path.length-1,j+1)],path[max(0,j-1)]));
      const front=unit(cross(side,tangent));
      side=unit(cross(tangent,front));
      return [mul(side,rows[j][3]),mul(front,rows[j][4])];
    });
    patch('portrait',lod(9,6,4),rows.length-1,(u,v,i,j)=>{
      const [axis,up]=frames[j];
      const point=add(path[j],add(mul(axis,sin(tau*u)),mul(up,cos(tau*u))));
      return {p:point,st:[uvX(-112+11*u),.02+.96*v]};
    },'head');
  };
  if(high) for(const s of sides){
    // Separate the shine on each gathered lock from the cloth underneath.
    for(let i=0;i<4;i++){
      const crown=[[8,130,91],[11,144,86],[12,165,62],[14,179,32],[13,187,-2],[11,185,-23],[8,174,-48]];
      const line=crown.map(([x,y,z],k)=>[s*(x-7+9*i),y-1.1*i*i-1,z-1.48*i*i+(s<0?1:0),[2,6,7,6,6,5,1][k],2.87]);
      lock(line,[1,0,0]);
    }
  }
  const wrap=(q,a,v)=>add(q,[.91*sin(a*8+v*3),-7+17*cos(a)+3.1*sin(2*a+3*v)+5*sin(a),1.1*cos(a*4+v*4)]);
  if(!archer) {
    turn('robe',[[99,67,103,-8],[100,75,111,-8],[105,77,114,-9],[111,76,113,-9],
      [113,78,115,-9],[127,77,113,-10],[131,73,109,-11]],{warp:wrap});
    const fold=(q,a,v)=>add(q,[0,9*cos(a)-8*sin(a)+3*cos(a*2+.4)+2*v,1.5*sin(a*3)]);
    turn('sash',[[105,75,110,-7],[108,79,116,-7],[113,79,116,-7],[116,75,112,-7]],{warp:fold});
    turn('robe',[[178,22,27,-36],[184,31,35,-37],[193,30,34,-38],[199,24,28,-40]],{warp:waves});
    turn('gilt',[[188,32,37,-37],[191,33,38,-37],[195,31,36,-38]]);
    turn('hair',[[192,23,31,-39],[200,31,38,-41],[212,35,42,-44],[226,33,39,-44],
      [239,24,32,-42],[245,15,19,-40],[247,.2,.2,-40]],{warp:waves});
    if(!low) {
      lock([[-24,192,-23,5],[-31,208,-24,9],[-26,225,-25,11],[-9,238,-23,12],[12,236,-18,11],[26,220,-17,9],[21,197,-23,5]], [0,0,1]);
      lock([[-22,197,-21,4],[-18,210,-7,6],[3,219,-4,7],[22,227,-16,6],[27,233,-35,2]], [0,1,0]);
      lock([[-24,218,-25,4],[-21,227,-12,8],[-4,233,-11,6],[14,237,-20,6],[21,237,-37,2]], [0,1,0]);
    }
    lock([[-51,198,-39,.23],[-33,202,-39,2],[36,213,-39,3],[41,214,-39,4],[48,215,-39,2],[51,216,-39,.25]], [0,1,0],1,'gilt');
    for(const s of sides) {
      const trail=[[-7,77,-114,8,3],[-14+s*6,69,-128,12,3.2],[-20+s*14,51,-136,11,2.9],
        [-18+s*23,32,-134,12,2.9],[-18+s*32,6,-127,10,2.6],[-12+s*35,-21-(s>0?28:4),-133,8,1]];
      lock(trail,[1,0,0],1,'robe');
    }
    oval('robe',p(-13,81,-118),[18,14,16],'head');
    if(!low) for(const s of sides) {
      oval('gilt',p(43,214+4*s,-36),[3.1,5.8,3.2],'head',8,5);
      oval('gilt',p(42,214,-36+4*s),[3.1,3.1,5.4],'head',8,5);
    }
  } else {
    const tie=(q,a,v)=>add(q,[0,-12+15*cos(a)+2.8*sin(2*a+.6)+4*sin(a),2*cos(a)]);
    turn('robe',[[127,70,103,-10],[129,75,112,-10],[136,75,112,-10],[138,70,103,-10]],{warp:tie});
    turn('hair',[[127,28,31,-73],[150,43,41,-76],[169,47,42,-78],[185,44,39,-75],
      [199,38,34,-71],[207,26,21,-69],[211,.2,.2,-67]],{warp:waves});
    lock([[-56,160,-68,.27],[-35,166,-68,2.3],[43,189,-68,3.1],[55,193,-68,3],[63,196,-68,4.6],[67,197,-68,.38]], [0,1,0],1,'gilt');
    if(!low) {
      for(let j=0;j<5;j++) {
        const a=j*tau/5;
        oval('gilt',p(62+6*cos(a),197+6*sin(a),-63),[4.1,4.4,2.5],'head',7,4);
      }
      oval('robe',p(62,197,-57),[4.6,4.6,3.6],'head',8,5);
      lock([[62,191,-63,1],[63,182,-64,.7],[63,171,-64,.62]],[1,0,0],1,'gilt');
      oval('robe',p(63,170,-64),[2.7,4.1,2.6],'head',7,4);
      for(const s of sides) {
        const trail=[[s*24,147,-92,6,2],[s*43,123,-115,10,2],[s*47,94,-119,10,2.5],
          [s*54,68,-114,9,2],[s*60,38,-110,9,2],[s*62,13,-115,7,2],[s*67,s*12-22,-113,6,1],[s*68,s*12-26,-112,.45,.2]];
        lock(trail,[1,0,0],1,'robe');
      }
    }
    for(const s of sides) {
      const sweep=[[-3,129,89,9,5],[s*9-2,125,94,11,7],[s*22,122,91,11,6],[s*39,115,81,13,6],
        [s*52,108,67,14,7],[s*63,101,46,15,7],[s*69,96,21,15,7],[s*70,99,-15,17,8],
        [s*63,111,-53,18,8],[s*44,139,-82,17,8],[s*12,152,-92,8,4]];
      lock(sweep,[0,1,0]);
      if(!low) {
        const upper=sweep.map(([x,y,z,w,d],j)=>[x*.97,y+7+j*.41,z-5.8,w*.86,d*.94]);
        lock(upper,[0,1,0]);
        if(high) {
          const edge=sweep.map(([x,y,z,w,d],j)=>[x*.98,y-8.91+.4*j,z+1.1,w*.23,d*.59]);
          lock(edge,[0,1,0]);
        }
      }
      lock([[s*46,77,-13,3],[s*65,74,-22,8],[s*67,66,-42,10],[s*65,73,-66,12],[s*55,91,-84,14],
        [s*35,117,-103,15],[s*18,139,-114,11],[s*3,153,-100,8]],[0,1,0]);
    }
  }
  for(const s of sides) {
    const line=[[s*49,117,62,5,3],[s*58,102,55,7,4],[s*62,86,45,7,4],[s*66,68,35,6,3],
      [s*65,50,30,5,2],[s*59,35,34,.24,.19]];
    lock(line,[-s*.39,0,1]);
    if(!low) {
      const w=archer?1.58:1.13;
      const offset=s===1?0:5;
      const wisp=[[s*45,116,64,2.5,1.7],[s*56,99,63,4.2,2.3],[s*60,82,54,3.1,1.7],
        [s*65,62,46,2.8,1.5],[s*65,44,44,1.86,1],[s*(archer?65:61),28-offset,43,1,.7],
        [s*56,(archer?-5:10)-offset,47,.13,.13]];
      lock(wisp,[-s*.6,0,1],w);
      if(high) lock(wisp.map(([x,y,z,r,d],k)=>[x+s*2.4*sin(k*.62),y+k*1.8,z+4.3*cos(k*.73),r*.41,d*.29]),[-s*.6,0,1],w);
    }
    if(high){
      // Taper stray locks along the temples.
      const loops=archer?8:3;
      const strands=[[45,118,71,4,2],[54,101,68,4.6,2.6],[60,82,58,3.4,1.9],
        [61,65,54,2.3,1.2],[56,47,57,1.6,1],[54,32,57,.76,.52],[55,25-loops,58,.14,.1]];
      lock(strands.map(([x,y,z,r,d],i)=>[s*(x+(s<0?1.5:-1)*sin(i*.81)),y+(s<0?6:0),z,r,d]),[-s*.65,0,1],s<0?.61:1);
      if(s===-1&&!archer)lock([[-19,111,99,3.8,2],[-24,107,99,3,1.7],[-34,103,92,2,1],[-40,96,85,1,.63],[-41,86,83,.12,.11]],[0,1,0]);
    }
    const z=8;
    oval('gilt',p(s*71.2,31.4,z),[3.5,3.7,3.6],'head',lod(9,6,4),lod(5,4,3));
    if(archer) {
      lock([[s*72,31,z,1],[s*72,24,z,.84],[s*72,17,z,.87]],[1,0,0],1,'gilt');
      oval('robe',p(s*72,15,z),[3.6,5.1,3.6],'head',lod(9,6,4),lod(6,4,3));
    }
  }
}
