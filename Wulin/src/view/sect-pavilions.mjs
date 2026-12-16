// The east garden preserves each school's landmark. The ornaments along
// the terrace echo its silhouette, yielding to a building on either plot.
import { SEAT_PLOTS, LANDMARK_AT } from '../core/seat-layout.mjs';
import { BOX, TAPER, grad } from './shapes.mjs';
import { BRONZE, WOOD, STONE, PLASTER } from './craft.mjs';
import { workshop, sides, ink, jade, gold, ivory, wood, ring } from './pavilion-craft.mjs';
import { pagoda, belfry, stele, lotus, crane, taiji } from './pavilion-temple.mjs';
import { bamboo, mechanism, stupa, prayerLine, altar, medicine, herbRack, jar, mast, dock, shelter } from './pavilion-workshops.mjs';

function peak({box,add},s) {
  for(let i=-1;i<=1;i++){
    const h=i===0?5.28:i===s?3.78:2.96,x=i*.746,tilt=[0,0,-.19*i];
    const at=(f,w,d,color,mat)=>box(x+.189*i*h*f,h*f,i*.24,w,d,.33,color,mat,tilt);
    at(.414,.296,.839*h,grad(0xb6cdd3),PLASTER);
    at(.817,.94,.136,gold,BRONZE);
    at(.907,.16,.158*h,wood,WOOD);
    at(.989,.26,.155,gold,BRONZE);
    add(TAPER,x,.558,i*.24,1.04,1.671,.9,grad(ink),STONE,tilt);
  }
}

function moonGate({box,add,bar}){
  box(0,.226,0,7.29,.452,1.98,ink);
  box(0,.486,0,7.52,.128,1.83,ivory);
  add(ring,0,2.653,0,2.366,5.7,2.366,0x889594,STONE,[Math.PI/2,0,0]);
  add(ring,0,2.653,.439,2.314,.505,2.314,gold,BRONZE,[Math.PI/2,0,0]);
  for(const s of sides){
    box(s*2.708,1.72,0,.684,2.39,1.032,jade,STONE);
    box(s*2.708,2.948,0,.871,.162,1.169,gold,BRONZE);
    bar([s*3.04,.61,.13],[s*1.985,3.91,.13],.112,jade,WOOD,BOX);
  }
  for(let i=-3;i<=3;i++)box(0,.14,i*.91,3.982,.28,.855,0x858d85);
}

function shrine(site,id,low) {
  const l=site.local;
  switch(id){
    case 'shaolin':
      for(const [x,z,h] of [[-4,-1.2,4],[-1.46,.65,6],[1.06,-1.96,5],[3.43,.21,4],[1.28,1.84,2],[-3.97,1.84,2]])pagoda(l(x,0,z,.86),h);
      break;
    case 'wudang':taiji(l());break;
    case 'emei':
      belfry(l(),true);
      for(const s of sides)lotus(l(s*3.88,0,1.15,.794));
      break;
    case 'huashan':
      peak(l(0,0,-.58,1.22),1);
      for(const s of sides)stele(l(s*3.78,0,.75,.773));
      break;
    case 'gaibang':
      for(const s of sides)shelter(l(s*2.63,0,-1.2,1.05),s>0?0x9a784c:0x7d8c5a);
      medicine(l(0,0,2.11,.635));
      for(let j=0;j<4;j++)jar(l(1.36+.79*j,0,1.8+.26*(j%2),.51),j%2?jade:wood);
      break;
    case 'mingjiao':
      altar(l(0,0,-.31,1.27),3.15);
      for(const s of sides)altar(l(s*3.94,0,1.2,.54),2.53);
      break;
    case 'kunlun':
      stupa(l());
      for(const s of sides)prayerLine(l(),[0,5.256,-.21],[s*5.95,1.4,1.31]);
      break;
    case 'caobang':
      dock(l());
      mast(l(-.669,.97,-.47,.933));
      for(const s of sides)jar(l(s*3.62,.422,1.61,.635),jade);
      break;
    case 'yaowang':
      medicine(l(0,0,-.46,1.34));
      for(const s of sides)herbRack(l(s*4.22,0,-1.2,1.036),low);
      for(let i=-3;i<=3;i++)jar(l(i*.945,0,2.655,.607),i%2?jade:wood);
      break;
    case 'chongsheng':
      pagoda(l(0,0,.635,.88),9,true);
      for(const s of sides)pagoda(l(s*3.528,0,-1.38,.727),6,true);
      break;
    case 'quanzhen':
      moonGate(l());
      for(let i=-2;i<=2;i++)stele(l(i*2.152,0,-2.25,.546),0x374843);
      break;
    case 'tangmen':
      mechanism(site,true,1);
      for(const s of sides)bamboo(l(s*4.29,0,-.966),s,low);
      break;
    default:stele(l());
  }
}

function guardian(site,id,s,low) {
  const l=site.local;
  switch(id){
    case 'shaolin':pagoda(l(0,0,0,.88),3);break;
    case 'wudang':crane(l(),-s);break;
    case 'emei':if(s===-1)belfry(l(0,0,0,.635),false);else lotus(l(0,0,0,1.25));break;
    case 'huashan':if(s===1)stele(l(0,0,0,.865));else peak(l(0,0,0,.862),s);break;
    case 'gaibang':
      if(s===-1)shelter(l(0,0,0,.87),0xae8549);
      else {
        const {bar,box}=l();
        for(const x of [-1.176,1.176])bar([x,.08,0],[x,3.72,-.35],.064,wood);
        box(0,3.35,-.284,3.11,.129,.125,wood,WOOD);
        box(0,2.534,-.228,1.73,1.668,.063,0xbe5630,PLASTER);
        for(let i=-1;i<=1;i++)jar(l(i*1.12,0,.325,.91),i===0?0x967245:wood);
      }
      break;
    case 'mingjiao':altar(l(0,0,0,.86),2.72);break;
    case 'kunlun':
      stupa(l(0,0,0,.724));
      prayerLine(l(),[0,3.789,.01],[s*4.88,1.36,.795]);
      break;
    case 'caobang':
      mast(l(0,0,-.358,.735),s>0?0x926037:0x338783);
      for(let i=-1;i<=1;i++)jar(l(.768*i,0,.433,.588),i===1?wood:jade);
      break;
    case 'yaowang':if(s===1)medicine(l());else herbRack(l(0,0,0,1.056),low);break;
    case 'chongsheng':lotus(l(0,0,0,1.175),0xb96c51);break;
    case 'quanzhen':stele(l(),0x516062);break;
    case 'tangmen':
      bamboo(l(s*1.53,0,-.61),s,low);
      mechanism(site,false,s);
      break;
  }
}

export function sectPavilions(node,sectId,low) {
  const garden=workshop(node,LANDMARK_AT.x,LANDMARK_AT.z);
  shrine(garden,sectId,low);
  garden.finish();
  const wings=[];
  for(const s of sides){
    const wing=workshop(node,s*9.65,-15.451);
    guardian(wing,sectId,s,low);
    const mesh=wing.finish(-s*.152);
    if(mesh){
      const plot=SEAT_PLOTS.findIndex(at=>at.z===-17 && at.x===s*9);
      wings.push({mesh,plot});
    }
  }
  return layout=>{
    for(const {mesh,plot} of wings)mesh.visible=layout.emptyPlots.includes(plot);
  };
}
