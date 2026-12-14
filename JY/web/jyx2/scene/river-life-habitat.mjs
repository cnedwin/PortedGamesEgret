import { dressRoads } from './river-meadows.mjs';
import { worldBuildingKind, worldSurfaceKind } from './world-layout.mjs';

const right = .824, front = .566;
const sq = x => x*x;

// The first two lanes favour low grasses in the foreground. The others
// spread out along the flowering verge, including beyond the courtyard.
const lanes = [[2.7,1.1],[-3.4,2.4],[4.6,-2.8],[-6.4,-3.9],[5.7,2.3],[-7.4,-1.4],[8.4,-3.8]];

export function createHabitat(data, world) {
  const { width, height, routes, biomes, heightAt } = data;
  const { building, buildx, buildy, surface } = world.layers;
  const sites = lanes.map(() => ({ live: false }));
  const water = { live: false };
  let lastX = Infinity, lastZ = Infinity;

  function meadow(x,z) {
    if (x < .65 || x > width-1.65 || z < .65 || z > height-1.65) return false;
    const i = Math.round(z)*width+Math.round(x);
    if (building[i] || buildx[i] || buildy[i] || routes[i] ||
      biomes[4*i] || biomes[4*i+1] || biomes[4*i+3]) return false;
    const kind = worldSurfaceKind(surface[i] >> 1);
    return !kind || kind === 'flowers' || kind === 'field';
  }

  // Test the full flight corridor, including the lateral drift between
  // feeding stops. Never jump a road, roof, river or snowy verge.
  function corridor(a,b) {
    const dx = b.x-a.x, dz = b.z-a.z;
    for (let j = 0; j <= 12; j++) {
      const t = j/12, x = a.x+dx*t, z = a.z+dz*t;
      const d = .11*Math.sin(t*Math.PI);
      if (!meadow(x,z) || !meadow(x-dz*d,z+dx*d) || !meadow(x+dz*d,z-dx*d)) return false;
    }
    return true;
  }

  function populate(x,z) {
    const left = Math.max(1,Math.round(x)-12), top = Math.max(1,Math.round(z)-12);
    const endX = Math.min(width-1,Math.round(x)+13), endZ = Math.min(height-1,Math.round(z)+13);
    const plants = new Map(), stops = [];
    dressRoads(plants,world,data,left,top,endX,endZ);
    // Take actual flower and grass coordinates from the visual dressing
    // pass. Original flower tiles also contain a ring of three clumps.
    for (const [key,list] of plants) {
      for (const p of list) {
        if (meadow(p.x,p.y)) stops.push({ x:p.x, z:p.y, h:.32*p.size, weight:key === 'brush' ? 0 : 8 });
      }
    }
    for (let v = top; v < endZ; v++) for (let u = left; u < endX; u++) {
      if (!meadow(u,v)) continue;
      const i = v*width+u, bloom = worldSurfaceKind(surface[i] >> 1) === 'flowers';
      if (bloom || (u*13+v*7)%5 === 0) {
        stops.push({ x:u, z:v, h:.36, weight:bloom ? 10 : -9 });
      }
    }
    for (let j = 0; j < sites.length; j++) {
      const site = sites[j];
      if (site.live) continue;
      const [side,depth] = lanes[j];
      let best = Infinity, anchor;
      for (const p of stops) {
        const dx = p.x-x, dz = p.z-z, u = right*dx-front*dz, v = front*dx+right*dz;
        if (Math.abs(u) < 1.55 || v > 4.9 || v < -8 || dx*dx+dz*dz > 109) continue;
        const score = sq(u-side)+sq(v-depth) - p.weight + biomes[(Math.round(p.z)*width+Math.round(p.x))*4+2]*.013;
        if (score >= best || sites.some(s => s.live && sq(p.x-s.x)+sq(p.z-s.z) < 2.25)) continue;
        best = score;
        anchor = p;
      }
      if (!anchor) continue;
      best = Infinity;
      let next = anchor;
      for (const p of stops) {
        const dx = p.x-anchor.x, dz = p.z-anchor.z, d = dx*dx+dz*dz;
        if (d < .53 || d > 5.6 || Math.abs(right*(p.x-x)-front*(p.z-z)) < 1.3) continue;
        const score = sq(d-2.8)-p.weight*.43;
        if (score >= best || sites.some(s => s.live && sq(p.x-s.x)+sq(p.z-s.z) < 1) || !corridor(anchor,p)) continue;
        best = score;
        next = p;
      }
      Object.assign(site,{ live:true, x:anchor.x, z:anchor.z, h:anchor.h,
        dx:next.x-anchor.x, dz:next.z-anchor.z, dh:next.h-anchor.h });
    }
  }

  function wet(x,z) {
    if (x < 1 || x > width-2 || z < 1 || z > height-2) return false;
    return biomes[(Math.round(z)*width+Math.round(x))*4] > 0;
  }

  // Prefer a reach with water at both wingtips. Search eight headings
  // from the nearest suitable bend, so estuaries and canals read differently.
  function river(x,z) {
    let best = Infinity;
    for (let v = Math.round(z)-10; v <= z+10; v++) for (let u = Math.round(x)-10; u <= x+10; u++) {
      if (!wet(u,v)) continue;
      const dx = u-x, dz = v-z, side = right*dx-front*dz, depth = front*dx+right*dz;
      if (dx*dx+dz*dz > 100) continue;
      const score = sq(Math.abs(side)-4.5)+sq(depth+.7)+(side > 0 ? 0 : 2);
      if (score < best) {
        best = score;
        water.x = u;
        water.z = v;
      }
    }
    water.live = best < Infinity;
    if (!water.live) return;
    best = -Infinity;
    for (let i = 0; i < 8; i++) {
      const a = .49+i*Math.PI/8, dx = Math.cos(a), dz = Math.sin(a);
      let score = 0;
      for (let k = -8; k <= 8; k++) {
        if (wet(water.x+dx*k,water.z+dz*k)) score += 10-Math.abs(k);
      }
      if (score <= best) continue;
      best = score;
      water.dx = dx;
      water.dz = dz;
    }
    water.side = (water.z-z)*water.dx-(water.x-x)*water.dz < 0 ? -1 : 1;
  }

  function survey(x,z) {
    if (sq(x-lastX)+sq(z-lastZ) < 4) return;
    lastX = x;
    lastZ = z;
    for (const s of sites) {
      if (s.live && sq(x-s.x)+sq(z-s.z) > 121) s.live = false;
    }
    if (sites.some(s => !s.live)) populate(x,z);
    if (!water.live || sq(x-water.x)+sq(z-water.z) > 121) river(x,z);
  }

  // Soft envelope above nearby crowns, roof ridges and crags. The
  // approach starts before the leading wing reaches the occupied tile.
  function altitude(x,z,low) {
    let y = heightAt(x,z)+low;
    for (let v = Math.max(0,Math.ceil(z-4)); v <= Math.min(height-1,z+4); v++) {
      for (let u = Math.max(0,Math.ceil(x-4)); u <= Math.min(width-1,x+4); u++) {
        const i = v*width+u;
        if (!building[i] && !buildx[i] && !buildy[i]) continue;
        const kind = worldBuildingKind(building[i] >> 1);
        const top = kind === 'mountain' ? 5.85 : kind === 'stone' || kind === 'hill' ? 1.65
          : kind === 'inn' || kind === 'temple' || buildx[i] || buildy[i] ? 3.8 : 2.95;
        const fall = Math.max(0,Math.hypot(u-x,v-z)-1.25);
        y = Math.max(y,heightAt(u,v)+top-.85*fall*fall);
      }
    }
    return y;
  }
  return { sites, water, survey, meadow, altitude };
}
