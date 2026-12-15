// Heights and horizontal radii in world units, rounded out to the edge of
// each model (including the vanes, standard, flame or finial, excluding FX).
const outlines = {
  crossbow:  [[38,20],[46,21],[55,22]],
  trebuchet: [[41,17],[46,22],[51,22]],
  fire:      [[48,16],[54,17],[60,19]],
  gong:      [[39,19],[47,20],[56,22]]
};

export const markScale = mode => mode==='wide' ? 1.22 : 1;
// Keep the same pixel phase as the ground anchor for the cached level tile.
export const plateDrop = (scene, scale) => scene ? Math.round(12*scene.scale+4*scale) : 9;

// Native controls and ground plots take priority. Only test a missed point,
// in stage coordinates. At 45 degrees the projected top and foot are ellipses.
// When silhouettes overlap the nearer tower has the lower projected foot.
export function towerHit(scene, towers, mode, x, y) {
  if (!scene) return null;
  const scale=markScale(mode), drop=plateDrop(scene,scale);
  let front=-Infinity, target=null;
  for (const tower of towers) {
    if (!tower) continue;
    const foot=scene.project(tower.x,tower.y);
    if (foot.y<=front) continue;
    const dx=x-foot.x, dy=y-foot.y;
    const plate=Math.abs(dx)<=13*scale && Math.abs(dy-drop)<=7*scale;
    if (!plate) {
      // A small fixed stage-space margin helps catch narrow tips at 1x.
      const [height,radius]=outlines[tower.kind][tower.level], r=radius*scene.scale+7;
      if (Math.abs(dx)>r) continue;
      const top=scene.project(tower.x,tower.y,height);
      const end=Math.max(0,top.y-y,dy);
      if (dx*dx+2*end*end>r*r) continue;
    }
    target='plot-'+tower.plot;
    front=foot.y;
  }
  return target;
}
