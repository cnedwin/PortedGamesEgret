// Visibility comes from sight tests on this frame's rig. Keep the guide on
// the ground even when only a passing mane covers the player's shoulders.
export function guardianMarker(project,p,boss,cover=0){
  if(!boss?.major||boss.hp<=0||p.hp<=0||cover<=.01)return null;
  const foot=project(p.x,p.z,.08),tip=project(p.x+Math.sin(p.angle),p.z+Math.cos(p.angle),.08);
  if(!foot||!tip)return null;
  return {x:foot.x,y:foot.y,alpha:cover,heading:Math.atan2(tip.y-foot.y,tip.x-foot.x)*180/Math.PI};
}
