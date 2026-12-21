// Silhouette contours measured on the atlas in logical pixels from the foot pin.
// A standing hero plants one boot towards the viewer and one in profile.
// Reuse the cut facing the direction of travel for both moving legs. The
// heel, sole and kneecap come from the paint, not the padded crop bounds.
const BOOTS = {
  guard:         [[-20,0,-15],[10,-7,9]],
  guardBack:     [[-18,-9,-13],[9,0,8]],
  ranger:        [[-21,0,-16],[12,-7,10]],
  rangerBack:    [[-25,-2,-18],[9,0,8]],
  ritualist:     [[-16,0,-15],[9,-3,10]],
  ritualistBack: [[-19,-2,-18],[7,0,7]]
};

// The moving knees overlap the hem, including the pointed coat tails.
// Keep the weapon and the outside edge of the cloak on the torso.
const HEMS = {
  guard: [-27,-41, -5,-37, -2,-26, 1,-40, 5,-38, 20,-44],
  guardBack: [-22,-46, -11,-44, -4,-33, 5,-46, 8,-39, 20,-41],
  ranger: [-25,-40, -7,-35, -1,-44, 5,-37, 19,-45],
  rangerBack: [-23,-41, -17,-45, -2,-36, 0,-44, 19,-46],
  ritualist: [-23,-18, -10,-16, 8,-18, 18,-19],
  ritualistBack: [-22,-17, -10,-14, -5,-17, 14,-19]
};

export function strideSource(legs, index, frontal) {
  return legs[0].boot ? (frontal ? 0 : 1) : index;
}

const LEG_CUTS = {
  guard: [
    [-20, -34, [-24,-43, -2,-37, -2,-18, -11,2, -28,2, -28,-19]],
    [11, -33, [0,-36, 20,-42, 27,-6, 6,-5, 0,-22]]
  ],
  guardBack: [
    [-18, -34, [-28,-41, -1,-41, -4,-13, -11,-6, -27,-6]],
    [9, -33, [-1,-36, 21,-40, 28,3, 1,3]]
  ],
  ranger: [
    [-21, -35, [-26,-45, 0,-37, -4,-24, -10,1, -25,1, -25,-19]],
    [15, -35, [1,-39, 19,-44, 21,-20, 29,-9, 28,-6, 9,-7, 1,-27]]
  ],
  rangerBack: [
    [-25, -35, [-22,-42, -8,-38, -8,-28, -18,-2, -31,-2, -29,-19]],
    [10, -35, [-4,-38, 16,-42, 18,-12, 24,-3, 22,1, 3,1]]
  ],
  ritualist: [
    [-16,-20, [-19,-21,-11,-21,-12,1,-23,1]],
    [11,-21, [6,-21,15,-21,14,-8,21,-4,21,-2,5,-2]]
  ],
  ritualistBack: [
    [-19,-20, [-21,-20,-13,-19,-14,0,-25,0]],
    [7,-20, [1,-21,11,-21,12,-10,18,-6,18,1,1,1]]
  ],
  raider: [
    [-11,-18, [-17,-23,-5,-19,-4,2,-18,2]],
    [17,-21, [11,-25,23,-31,30,-14,12,-14]]
  ],
  shaman: [
    [-20,-14, [-30,-19,-11,-15,-12,2,-32,2]],
    [6,-15, [0,-21,11,-25,18,-6,0,-6]]
  ],
  sentinel: [
    [-10,-23, [-18,-30,0,-22,-4,1,-22,1]],
    [29,-18, [23,-23,35,-26,45,-4,19,-4]]
  ],
  channeler: [
    [-12,-12, [-19,-16,-5,-14,-6,2,-18,2]],
    [20,-12, [12,-14,24,-20,32,-5,12,-5]]
  ],
  boss: [
    [-23,-24, [-34,-30,-9,-30,-12,2,-35,2]],
    [29,-29, [20,-35,34,-38,46,-20,18,-20]]
  ],
  riverLord: [
    [-32,-21, [-40,-26,-18,-22,-22,1,-45,1]],
    [17,-16, [9,-21,23,-25,34,-4,5,-4]]
  ],
  warMarshal: [
    [-12,-25, [-20,-33,1,-30,-2,1,-24,1]],
    [44,-23, [33,-26,49,-30,58,-5,32,-5]]
  ]
};

function contour(g, path) {
  g.beginPath();
  g.moveTo(path[0], path[1]);
  for (let i = 2; i < path.length; i += 2) g.lineTo(path[i], path[i+1]);
  g.closePath();
}

export function strideLayers(entries) {
  const layers = [];
  for (const entry of entries) {
    if (!entry.key.endsWith(':0')) continue;
    const kind = entry.key.slice(0,-2).replace(/^hero(?:Elite)?(?:Steel)?/, 'guard');
    const cuts = LEG_CUTS[kind];
    if (!cuts) continue;
    const legs = cuts.map(([heel, knee, path],i) => {
      const xs = [], ys = [];
      for (let i = 0; i < path.length; i += 2) { xs.push(path[i]); ys.push(path[i+1]); }
      const x = Math.min(...xs)-1, y = Math.min(...ys)-1;
      const boot=BOOTS[kind]?.[i];
      return { heel, knee, x, y, w:Math.max(...xs)-x+1, h:Math.max(...ys)-y+1, path, boot };
    });
    layers.push({ ...entry, key: 'stride:'+entry.key, legs,
      draw(g) {
        g.save();
        entry.draw(g);
        // Underlap at the knee covers the joint even through the passing pose.
        g.globalCompositeOperation = 'destination-out';
        if (HEMS[kind]) {
          const hem=HEMS[kind], robe=kind.startsWith('ritualist');
          const bow=kind==='rangerBack';
          const left=bow ? [-32,3,-30,-10,-28.5,-22,-28,-33,-24,-36,-22,-38] : [-33,5,-33,-13,hem[0],-25];
          contour(g,[...hem,robe ? hem.at(-2) : 32,robe ? -8 : -16,32,5,...left]);
          g.fill();
          g.restore();
          return;
        }
        for (const leg of legs) {
          g.save();
          g.beginPath();
          g.rect(leg.x-1,leg.knee+3,leg.w+2,leg.h+2);
          g.clip();
          contour(g,leg.path);
          g.lineWidth=.9;
          g.stroke();
          g.fill();
          g.restore();
        }
        g.restore();
      }
    });
    for (const [i, leg] of legs.entries()) layers.push({
      key: 'leg'+i+':'+entry.key, w:leg.w, h:leg.h, pivotY:-leg.y,
      draw(g) {
        g.translate(-leg.x-leg.w/2,0);
        contour(g,leg.path);
        g.clip();
        entry.draw(g);
      }
    });
  }
  return layers;
}
