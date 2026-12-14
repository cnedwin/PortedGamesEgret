import { worldSurfaceKind } from './world-layout.mjs';

export const patchSize = 5;
const turn = 2 * Math.PI;
function scatter(x,z,salt) {
  let n = Math.imul(x,374761393) ^ Math.imul(z,668265263) ^ Math.imul(salt,1597334677);
  n = Math.imul(n ^ n >>> 16,0x7feb352d);
  n = Math.imul(n ^ n >>> 15,0x846ca68b);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
}

function blocked(data,layers,x,z) {
  if (x < 0 || z < 0 || x >= data.width || z >= data.height) return true;
  const i = z*data.width+x;
  return data.routes[i] || data.biomes[4*i] || layers.building[i] || layers.buildx[i] || layers.buildy[i]
    || worldSurfaceKind(layers.surface[i] >> 1) === 'bridge';
}

// The disk covers every orientation, including the entire animated crown.
// The extra lip keeps fine stems off the antialiased edge of a path.
function fit(data,layers,form,x,z,size) {
  const col = Math.round(x), row = Math.round(z);
  if (blocked(data,layers,col,row)) return 0;
  let room = 1.5;
  for (let v=row-1; v<=row+1; v++) for (let u=col-1; u<=col+1; u++) {
    if (!blocked(data,layers,u,v)) continue;
    const dx = Math.max(0,Math.abs(x-u)-.5), dz = Math.max(0,Math.abs(z-v)-.5);
    room = Math.min(room,Math.hypot(dx,dz));
  }
  return Math.min(size,(room-form.travel-.038)/form.radius);
}

function habitat(data,layers,x,z) {
  let bank = false, verge = false, woods = false, autumn = false;
  for (let v=z-1; v<=z+1; v++) for (let u=x-1; u<=x+1; u++) {
    if (u<0 || v<0 || u>=data.width || v>=data.height) continue;
    const i = v*data.width+u, id = layers.building[i] >> 1;
    if (data.biomes[i*4]) bank = true;
    if (data.routes[i]) verge = true;
    if (id >= 1035 && id <= 1069) autumn = true;
    if (id >= 1008 && id <= 1069 || id >= 1099 && id <= 1124) woods = true;
  }
  const i = (z*data.width+x)*4;
  return { bank, verge, woods, autumn, sand:data.biomes[i+1], snow:data.biomes[i+3] };
}

function group(data,layers,forms,out,site) {
  const {x,z,bank,verge,woods,autumn,sand,snow} = site;
  const roll = k => scatter(x,z,k);
  const a = turn*roll(7);
  const rootX = x+.56*(roll(8)-.5), rootZ = z+.56*(roll(9)-.5);
  const tint = roll(10), vigor = .93+.32*roll(11);
  let serial = 0;
  function sprig(name,along,across,size) {
    const k = 21+serial++*4;
    const px = rootX+along*Math.cos(a)-across*Math.sin(a);
    const pz = rootZ+along*Math.sin(a)+across*Math.cos(a);
    const form = forms[name];
    const scale = fit(data,layers,form,px,pz,size*vigor*(.88+.23*roll(k)));
    if (scale < .49) return;
    const i = (Math.round(pz)*data.width+Math.round(px))*4;
    if (data.biomes[i+1] !== sand || data.biomes[i+3] !== snow) return;
    const hue = tint*.69+.31*roll(k+1);
    const rgb = snow ? [.80,.92,1] : sand ? [1,.78,.50] : name === 'bell' ? [.89,.97,1]
      : [.78+.22*hue,.91+.09*roll(k+2),1-.27*hue];
    out.push({form,x:px,z:pz,y:data.heightAt(px,pz),scale,rgb,yaw:turn*roll(k+3),
      radius:scale*form.radius+form.travel, distance:0, size:0});
  }
  if (snow || sand) {
    sprig(snow || roll(12) < .37 ? 'shale' : 'silvergrass',0,0,.69);
    if (sand && roll(13) < .48) sprig('sedge',.43,.11,.63);
    return;
  }

  // A high stem, a counterweight and a loose taper, tilted independently
  // from the tile axes. The same drift may cross a streaming seam.
  const spread = .51+.32*roll(12), bend = .38*(roll(13)-.5);
  const blue = roll(14) < (woods ? .78 : .46);
  const bloom = blue ? 'bell' : 'daisy';
  if (bank) {
    sprig('silvergrass',0,0,1.12);
    sprig('shale',spread,-.11,.96);
    sprig('silvergrass',-.47,.19,.79);
    sprig(blue ? 'bell' : 'fern',.29,.44,.86);
  } else if (woods && roll(15) < .67) {
    sprig('fern',0,0,1.11);
    sprig(bloom,-spread,bend,.91);
    sprig('shale',.47,.27,.83);
  } else if (verge || roll(15) < .61) {
    sprig(bloom,0,0,1.11);
    sprig(roll(16) < .65 ? bloom : blue ? 'daisy' : 'bell',spread,bend,.83);
    sprig(roll(17) < .64 ? 'silvergrass' : 'fern',-.55,.19,.80);
    if (roll(18)<.57) sprig(bloom,spread+.32,.34+bend,.65);
  } else {
    sprig('silvergrass',0,0,.97);
    sprig('silvergrass',-spread,bend,.72);
    sprig(roll(16)<.51 ? 'fern' : bloom,.42,.35,.91);
    if (woods || roll(18)<.38) sprig('bell',.28,-.34,1.03);
  }
  sprig('sedge',.13,-.52,.97);
  if (roll(19)<.76) sprig('sedge',-.83,-.21+bend,.78);
  if (autumn || woods && roll(20)<.51) sprig('maple',.24,.35,1);
}

export function growPatch(data,layers,forms,col,row) {
  const left = col*patchSize, top = row*patchSize;
  const sites = [], chosen = [], out = [];
  for (let z=top; z<top+patchSize; z++) for (let x=left; x<left+patchSize; x++) {
    if (blocked(data,layers,x,z)) continue;
    const site = habitat(data,layers,x,z);
    const roll = scatter(x,z,3);
    if (site.snow ? roll>.024 : site.sand ? roll>.052 : roll>.48) continue;
    const drift = Math.sin(x*.68+z*.37+Math.sin(z*.71)) + .6*Math.sin(z*.79-x*.21);
    const rank = roll - .068*drift - (site.bank ? .23 : site.verge ? .09 : site.woods ? .045 : 0);
    sites.push({...site,x,z,rank});
  }
  sites.sort((a,b) => a.rank-b.rank);
  const limit = 2+Math.floor(3*scatter(col,row,1));
  for (const site of sites) {
    if (chosen.some(p => (p.x-site.x)**2+(p.z-site.z)**2 < 4)) continue;
    chosen.push(site);
    group(data,layers,forms,out,site);
    if (chosen.length === limit) break;
  }
  return out;
}
