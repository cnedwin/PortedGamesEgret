import { wallFrame } from './dream-craft.mjs';
import { censer, collar, offering, qin, sutras } from './court-furnishings.mjs';
import { cloudMirror, landscape, pennant, rack, valance, wisteria } from './court-silk.mjs';

// Coordinates refer to existing supports. An occupied tabletop keeps its
// original art. A free one can take the place of the default tea service.
const tables = {
  11: [[42,28,censer]],
  18: [[18,16,offering]],
  19: [[23,19,sutras],[39,20,censer]],
  26: [[17,42,censer]],
  27: [[14,18,sutras]],
  28: [[13,30,censer],[13,6,sutras],[19,11,sutras],[16,42,censer]],
  33: [[43,32,qin],[33,15,offering]],
  36: [[24,13,sutras],[32,13,offering]],
  43: [[15,29,sutras],[18,25,offering],[18,32,offering]],
  57: [[19,25,sutras],[34,13,sutras]],
  75: [[28,12,qin],[13,16,offering]],
};

export function createCourtIdentity(map, b) {
  const { id, layers, width, height } = map;
  const surfaces = tables[id];
  if (!surfaces || map.blendOutdoorGround) return;
  const clear = (x,z) => {
    if (x < 0 || z < 0 || x >= width || z >= height) return false;
    const i=z*width+x;
    return layers.building[i]>0 && layers.decoration[i]<=0 && !(layers.eventIndex?.[i]>=0);
  };
  function table(x,z,top,angle) {
    const match = surfaces.find(([a,c]) => x===a && z===c);
    if (!match || !clear(x,z)) return false;
    match[2](b,wallFrame(b,x,top,z,Boolean(angle)));
    return true;
  }

  function finish(placements) {
    // Validate against the fitted meshes after wall junctions, substitutes
    // and story overrides have been resolved. Never bridge a missing bay.
    function run(name,x,z,n,alongZ) {
      const entries=placements.get(name);
      if (!entries) return;
      let first;
      for (let i=0;i<n;i++) {
        const a=x+(alongZ ? 0 : i), c=z+(alongZ ? i : 0);
        if (!clear(a,c)) return;
        const item=entries.find(p => p.x===a && p.y===c);
        if (!item || (alongZ !== undefined && Boolean(item.angle)!==alongZ)) return;
        first ??= item;
        if (first.yWorld!==item.yWorld || first.h!==item.h || first.d!==item.d) return;
      }
      return first;
    }
    function wall(name,x,z,n,alongZ,make) {
      const item=run(name,x,z,n,alongZ);
      if (!item) return;
      const span=(n-1)/2, face=item.d/2;
      const frame=wallFrame(b,x+(alongZ ? face : span),item.yWorld,z+(alongZ ? span : face),alongZ);
      make(b,frame,n,item.h);
    }
    function top(x,z,make) {
      const p=run('cabinet',x,z,1);
      if (p) make(b,wallFrame(b,x,p.yWorld+p.h,z,Boolean(p.angle)));
    }
    function posts(cells,color,bloom=false) {
      for (const [x,z] of cells) {
        const p=run('post',x,z,1);
        if (p) collar(b,wallFrame(b,x,p.yWorld,z),p.h,color,bloom);
      }
    }
    const banner = (batch,frame,n,h) => pennant(batch,frame,0,h,.727,1.28);
    const timber = 'wall-timber', lattice = 'wall-lattice';
    switch (id) {
      case 28: {
        wall(timber,19,23,5,true,(batch,frame,n,h) => {
          for (const s of [-1.59,0,1.59]) pennant(batch,frame,s,h,s ? .71 : 1.23,s ? 1.14 : 1.526);
        });
        wall(timber,12,27,2,true,(batch,frame,n,h) => pennant(batch,frame,0,h,1.21,1.48));
        wall(timber,12,31,1,true,banner);
        wall(timber,19,33,1,true,banner);
        wall(timber,15,22,2,false,(batch,frame,n,h) => pennant(batch,frame,0,h,1.12,1.44));
        top(13,24,sutras);
        top(13,25,(batch,f) => sutras(batch,f,0x8d3b26));
        top(13,26,(batch,f) => offering(batch,f,false));
        break;
      }
      case 43: {
        wall(timber,13,25,8,true,valance);
        wall(timber,14,15,3,false,valance);
        wall(timber,20,15,3,false,valance);
        wall(lattice,21,36,4,true,valance);
        const a=run('cabinet',14,28,1), c=run('cabinet',14,29,1);
        if (a && c && a.yWorld===c.yWorld && a.h===c.h) {
          cloudMirror(b,wallFrame(b,14,a.yWorld+a.h,28.5,true),.712,.678);
        }
        posts([[20,24],[22,24],[20,33],[22,33]],0x296775);
        break;
      }
      case 57:
        wall('masonry',14,24,5,false,landscape);
        wall('masonry',19,24,2,false,(batch,f,n,h) => rack(batch,f,h));
        wall('masonry',28,19,2,false,(batch,f,n,h) => rack(batch,f,h));
        wall('masonry',39,19,5,false,landscape);
        posts([[13,34],[15,34],[30,21],[35,21],[40,21],[45,21]],0x384767);
        break;
      case 33:
        wall('brick',26,26,7,true,wisteria);
        wall('brick',26,22,3,true,wisteria);
        wall('brick',15,22,7,false,wisteria);
        for (const x of [27,29,33,35]) top(x,22,offering);
        top(28,22,qin);
        top(34,22,sutras);
        posts([[26,25],[37,25],[26,33],[37,33],[30,18],[32,18]],0x805472,true);
        break;
      case 11:
        posts([[21,10],[38,10],[21,20],[38,20],[21,27],[38,27]],0xa03f22);
        break;
      case 19:
        wall(timber,27,18,1,false,banner);
        posts([[26,27],[29,27],[21,31],[21,33]],0x365c58);
        break;
      case 26:
        wall(lattice,2,26,3,true,(batch,f,n,h) => landscape(batch,f,n,h,true));
        posts([[16,22],[24,22],[16,34],[24,34]],0x872526);
        break;
      case 27:
        wall(lattice,13,31,4,false,landscape);
        wall(timber,29,19,2,false,(batch,f,n,h) => rack(batch,f,h));
        posts([[33,19],[38,19],[33,37],[38,37]],0x764732);
        break;
      case 36:
        posts([[28,24],[30,24],[23,17],[23,19]],0x38675b);
        break;
      case 75:
        wall(lattice,12,24,3,false,landscape);
        wall('plaster',19,20,4,false,wisteria);
        posts([[32,17],[34,17],[41,17],[43,17]],0x9b504d,true);
        break;
    }
  }
  return { table, finish };
}
