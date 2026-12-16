import { siegeBuilder, SIEGE_COLORS as C } from './siege-kit.mjs';

const FORWARD = [Math.PI / 2, 0, 0];
const AXLE = [0, 0, Math.PI / 2];
const ROOF_PITCH = .34;
export const RIM = { x:.333, z:.334, radius:.155 };

export function carriageWheel(detail) {
  const rig=siegeBuilder(detail);
  rig.wheel(0,0,0,RIM.radius,1);
  return rig.finish();
}

function striker({ block, round, cloth }, detail) {
  round(C.timber, [0, .35, .18], .07, .07, 1.08, detail ? 12 : 10, FORWARD);
  round(C.darkWood, [0, .35, -.36], .066, .075, .06, detail ? 10 : 8, FORWARD);
  for (const z of [-.245, .45]) {
    round(C.rope, [0, .35, z], .077, .077, .052, detail ? 10 : 8, FORWARD);
    if (detail) round(C.hide, [0, .35, z + .022], .08, .08, .008, detail ? 10 : 8, FORWARD);
  }
  // Faceted collar and silver face read against the dark opening under the roof.
  round(C.iron, [0, .35, .67], .108, .08, .13, detail ? 10 : 8, FORWARD);
  round(C.ironEdge, [0, .35, .748], .09, .108, .035, detail ? 10 : 8, FORWARD);
  round(C.iron, [0, .35, .781], .06, .093, .055, detail ? 10 : 8, FORWARD);
  for (const side of [-1, 1]) {
    if (detail) round(C.bronze, [side * .094, .35, .676], .016, .016, .015, 5, AXLE);
    cloth(C.flagTrim, [side * .068, .348, -.105], [.014, .043, .075]);
    block(C.darkWood, [side * .052, .398, .495], [.018, .018, .22]);
  }
}

/** Covered ram with a separate timber and metal striker for the battle animation. */
export function siegeRam(detail, includeStriker, split=false) {
  const rig = siegeBuilder(detail);
  const { block, round, beam, cloth, wheels } = rig;

  wheels(RIM.x, [-RIM.z,RIM.z], RIM.radius,split);
  for (const side of [-1, 1]) {
    block(C.darkWood, [side * .234, .172, 0], [.106, .115, 1.05]);
    block(C.edgeWood, [side * .235, .237, 0], [.134, .035, 1.045]);
    for (const end of [-1, 1]) {
      const z = end * .399;
      block(C.iron, [side*.234,.188,end*.494],[.14,.151,.049]);
      block(C.timber, [side * .239, .411, z], [.076, .415, .076]);
      block(C.iron, [side * .24, .243, z], [.088, .061, .092]);
      block(C.iron, [side * .24, .57, z], [.088, .055, .092]);
      beam(C.darkWood, [side * .243, .27, z], [side * .243, .57, end * .092], .044);
      if (detail) for (const y of [.247, .575]) {
        round(C.bronze, [side * .287, y, z], .013, .013, .014, 5, AXLE);
      }
      beam(C.darkWood, [side * .322, .62, end * .555], [0, .735, end * .555], .044, .041);
    }
    block(C.darkWood, [side * .238, .601, 0], [.077, .072, 1.015]);
    for (let row = 0; row < 2; row++) {
      block(C.planks[row * 2], [side * .255, .32 + row * .059, -.062], [.037, .052, .52]);
    }

    const slope = [0, 0, -side * ROOF_PITCH];
    // Uneven, overlapping strips of rain-dark leather. The faded colours
    // stay in the same family even when the sun is directly overhead.
    block(C.darkWood, [side*.151,.671,0],[.337,.044,1.135],slope);
    const panels=detail?9:6;
    for(let i=0;i<panels;i++){
      const step=1.137/panels, z=(i+.5)*step-.5685;
      const dye=[C.hide,C.planks[0],C.hide,C.planks[2]][i%4];
      block(dye,[side*(.155+(i%3)*.002),.696+(i%2)*.003,z],[.347,.021,step-.001],slope);
    }
    block(C.timber,[side*.315,.614,0],[.038,.056,1.136]);
    for(const z of [-.544,-.184,.191,.548]){
      block(C.iron,[side*.156,.716,z],[.348,.014,.028],slope);
      block(C.iron,[side*.322,.61,z],[.044,.082,.031]);
      if(detail&&Math.abs(z)>.3)block(C.bronze,[side*.345,.613,z],[.009,.016,.016]);
    }
    // Slashed hems, knotted ends and wrapped posts break up the silhouette.
    for(let i=-1;i<=1;i++){
      const h=.162+.019*(i===0?2:i*side);
      cloth(C.flag,[side*.306,.604-h/2,i*.155],[.012,h,.15],[0,0,side*.062]);
      cloth(C.flagTrim,[side*.312,.62-h,i*.155],[.013,.013,.15]);
    }
    for(const z of [-.4,.4]){
      for(const y of (detail?[.494,.522]:[.51])){
        block(C.rope,[side*.239,y,z],[.082,detail?.023:.036,.085],[0,0,side*.035]);
      }
      beam(C.darkWood,[side*.244,.61,z],[side*.075,.395,z*.67],.024);
    }
    for(const z of [-.26,.26])beam(C.rope,[side*.32,.614,z],[side*.265,.39,z*.9],.011);
  }
  block(C.darkWood,[0,.755,0],[.058,.043,1.187]);
  for(const d of [-1,1]){
    block(C.iron,[0,.751,d*.55],[.065,.06,.039]);
    block(C.darkWood,[0,.59,d*.521],[.56,.056,.055]);
    for(let j=-2;j<=2;j++){
      const h=.168-Math.abs(j)*.031;
      block(C.planks[(j+2)%4],[j*.097,.562+h/2,d*.553],[.095,h,.019]);
    }
    block(C.iron,[0,.593,d*.571],[.494,.029,.013]);
    for(const sign of [-1,1]){
      cloth(C.flag,[sign*.211,.502,d*.58],[.058,.156,.013],[0,0,.04*sign]);
      block(C.iron,[sign*.21,.586,d*.59],[.066,.054,.015]);
      if(detail)block(C.bronze,[sign*.21,.59,d*.602],[.018,.018,.01]);
    }
  }
  for (const z of [-.464, .464]) block(C.darkWood, [0, .18, z], [.6, .105, .072]);
  if (includeStriker) striker(rig, detail);
  return rig.finish();
}

export function siegeRamBeam(detail) {
  const rig = siegeBuilder(detail);
  striker(rig, detail);
  return rig.finish();
}
