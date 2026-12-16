// Side galleries sit on the unused back corners of the main terrace.
// Their roof lines never enter a buildable plot, even when both flank
// ornaments have been replaced by other buildings.
import { BOX, ROD, TAPER, SPIKE, beam, grad, shade, mix } from './shapes.mjs';
import { BRONZE, STONE, WOOD, PLASTER, PAINT, COURSES } from './craft.mjs';

// Eaves height, ridge, roof finish, posts, pavilion type.
const wings={
  shaolin:   [3.6,1.19,0x4e565a,0x923e31,'bells'],
  wudang:    [4.1,1.51,0x315b52,0x77332c,'bells'],
  emei:      [3.52,1.08,0x9b743f,0x426768,'lotus'],
  huashan:   [3.63,1.43,0x424e66,0x48536d,'stele'],
  gaibang:   [2.84,.62,0xb29252,0x715137,'straw'],
  mingjiao:  [3.77,1.12,0x812e21,0x8a3021,'flame'],
  kunlun:    [4.04,.48,0x843024,0x613328,'snow'],
  caobang:   [3.06,1.16,0x343a43,0x47312b,'gable'],
  yaowang:   [3.24,.91,0x577046,0x644533,'herbs'],
  chongsheng:[3.88,1.23,0xb18853,0x8d4732,'lotus'],
  quanzhen:  [3.48,1.44,0x424063,0x743826,'bells'],
  tangmen:   [4.21,1.13,0x41224c,0x382127,'watch']
};
const sides=[-1,1];
export function cloisters(parts,lit,region,hallZ){
  const [eave,rise,tile,timber,style]=wings[region.id]??wings.shaolin;
  const shadeStone=shade(region.slate,.64),topStone=shade(region.slate,1.24);
  const accent=region.accent;
  for(const s of sides){
    const x0=s*8.85,z0=hallZ-1.52;
    const at=(x,y,z)=>[x0+x*s,y,z0+z];
    const add=(shape,x,y,z,w,h,d,c,m=WOOD,rot)=>parts.push([shape,at(x,y,z),[w,h,d],c,rot,m]);
    const box=(...args)=>add(BOX,...args);
    const bar=(a,b,w,c,mat=WOOD)=>{
      const piece=beam(at(...a),at(...b),w,c,BOX);
      piece[5]=mat;
      parts.push(piece);
    };
    const glow=(x,y,z,w,h,color)=>lit.push([BOX,at(x,y,z),[w,h,.09],color]);
    // Split-faced base, contrasting drip course and projecting tread.
    box(0,.823,0,3.47,.412,3.76,region.slate,COURSES);
    box(0,1.041,0,3.725,.132,3.85,topStone,STONE);
    box(0,.719,2.071,2.57,.199,.5,shadeStone,STONE);
    box(0,.87,1.939,2.41,.185,.342,region.slate,STONE);
    if(style==='snow'){
      // Whitewashed, battered corners and stepped ochre-red parapets.
      box(0,2.503,0,3.23,2.942,3.58,0xd3cbb9,PLASTER);
      for(const sign of sides){
        box(1.414*sign,2.466,1.8,.526,3.042,.42,0xe9dfce,PLASTER,[0,0,sign*s*.063]);
        box(.461*sign,2.741,1.81,.766,.94,.15,timber);
        glow(.461*sign,2.741,1.91,.52,.71,0xba551c);
        box(.461*sign,2.741,1.967,.065,.719,.05,timber);
      }
      for(let j=0;j<3;j++)box(0,eave-.36+j*.17,0,3.64,j===1 ? .061:.173,3.994,j===1?accent:tile,j===1?BRONZE:WOOD);
      box(0,eave+.05,0,3.872,.19,4.15,0xffffff,PLASTER);
      box(0,eave+.239,0,2.588,.221,2.97,0xcbc7b9,PLASTER);
      box(0,eave+.406,0,2.766,.14,3.12,0xfbf7ee,PLASTER);
      for(const sign of sides)add(SPIKE,sign*.92,eave+.856,1.12,.116,.9,.116,accent,BRONZE);
      continue;
    }

    const open=['bells','lotus','stele','flame'].includes(style);
    const h=eave-1.12;
    if(!open){
      const tone=style==='watch'?0x39313d:region.wall;
      box(0,1.08+h*.5,-.321,2.61,h,2.434,grad(tone,1,.52),PLASTER);
      box(0,1.15+h*.5,.938,1.914,h*.62,.14,shade(timber,.76));
      for(let j=-2;j<=2;j++){
        glow(j*.335,1.134+h*.5,1.033,.278,h*.45,style==='watch'?0xb96225:0xb57632);
        box(j*.335,1.084+h*.52,1.093,.287,.062,.04,timber);
      }
    }
    for(const dx of sides)for(const dz of sides){
      const x=1.432*dx,z=1.495*dz;
      box(x,1.044+h*.5,z,.213,h+.14,.213,grad(timber,.83,.62));
      box(x,1.227,z,.301,.259,.324,shadeStone,STONE);
      box(x,eave-.118,z,.435,.34,.42,timber);
      if(dz>0)bar([x,eave-.622,z],[x-dx*.57,eave-.139,z],.12,accent);
    }
    box(0,eave-.073,0,3.539,.243,3.71,shade(timber,.68));
    box(0,eave-.14,1.886,2.964,.213,.102,0xf9ebca,PAINT);

    if(open){
      // Guardrail and shade behind the shrine.
      box(0,1.547,-1.503,2.88,.127,.159,timber);
      box(0,1.326,-1.503,2.88,.213,.136,shade(timber,.68));
      if(style==='bells'){
        const y=eave-.97;
        add(ROD,0,y+.573,.165,.082,.802,.082,timber);
        add(TAPER,0,y,.165,.665,1.065,.665,0x736343,BRONZE);
        for(const dy of [-.511,-.235,.331]){
          const r=.61-dy*.218;
          add(ROD,0,y+dy,.165,r,.071,r,accent,BRONZE);
        }
        add(ROD,0,y-.64,.165,.115,.277,.115,0x60523f,BRONZE);
      }else{
        const monument=style==='stele';
        box(0,1.34,0,1.452,.489,1.385,region.slate,COURSES);
        add(TAPER,0,1.68,0,.69,.259,.69,accent,BRONZE);
        if(monument){
          box(0,2.41,0,.845,1.322,.313,shadeStone,STONE);
          for(let j=0;j<4;j++)box(0,2.093+j*.229,.174,.143,.143,.044,accent,BRONZE,[0,0,.785]);
        }else{
          for(let j=-2;j<=2;j++){
            const a=j*.494;
            add(SPIKE,.515*Math.sin(a),1.884+.42*Math.cos(a),-.185*Math.cos(a),
              .208,1.07,.208,style==='flame'?0xce5725:0xe2b9ad,PLASTER,[0,0,-a*s]);
          }
          glow(0,2.207,.178,.198,.641,0xd18136);
        }
      }
    }
    const straw=style==='straw';
    if(open){
      // Two concave roof courses, a bronze rail and four kicked-up hips.
      add(TAPER,0,eave+.217*rise,0,2.119,rise*.423,2.352,grad(tile,.84,1.11),WOOD,[0,Math.PI/8,0]);
      add(SPIKE,0,eave+.706*rise,0,1.285,rise*.577,1.421,tile,WOOD,[0,Math.PI/8,0]);
      for(const dx of sides)for(const dz of sides){
        bar([dx*1.74,eave+.387,dz*1.739],[dx*.846,eave+rise*.311,dz*.844],.116,tile);
        bar([dx*.846,eave+rise*.311,dz*.844],[0,eave+rise,0],.069,accent,BRONZE);
      }
      add(SPIKE,0,eave+rise+.199,0,.154,.599,.154,accent,BRONZE);
    }else{
      const angle=Math.atan2(rise,2.133);
      for(const dz of sides)add(BOX,0,eave+rise*.5,dz*1.066,4.01,straw ? .354:.187,
        Math.hypot(rise,2.133),tile,WOOD,[dz*angle,0,0]);
      box(0,eave+rise+.093,0,4.17,.206,.236,shade(tile,.63));
      if(style==='gable')for(let j=0;j<3;j++)box(1.824,eave+.44*j,0,.224,1.064,4.097-j*1.27,region.wall,PLASTER);
      if(style==='watch')for(const sign of sides){
        bar([sign*1.42,1.334,1.596],[sign*.766,eave-.126,1.577],.117,timber);
        bar([sign*1.07,1.985,1.642],[sign*1.07,eave-.203,1.642],.075,accent,BRONZE);
        box(sign*1.511,eave+rise+.413,0,.213,.659,.165,accent,BRONZE,[0,0,-s*sign*.528]);
      }
    }
  }
}
