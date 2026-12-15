import { safePlantSize } from './river-meadows.mjs';

// Labels are billboard sprites. Work in their projected space, leaving a
// feathered margin so the adjustment starts before the name covers the hero.
export function clearLandmarkY(x,y,halfWidth,halfHeight,heroX,feet,head,radius) {
  const extraX = Math.abs(x-heroX)-halfWidth-radius;
  if (extraX >= radius || y-halfHeight>=head || y+halfHeight<=feet) return y;
  // Start the rise gradually as the lower edge passes the player's boots.
  const t = Math.max(0,extraX/radius);
  const lift = Math.min(1,(y+halfHeight-feet)/halfHeight);
  return y+(head+halfHeight-y)*(1-t*t*(3-2*t))*lift*lift*(3-2*lift);
}

// Feather only the visual trail mask. Keep route cells and height sampling
// untouched. A four-pixel-wide tile turns a 90° bend into a soft corner.
export function softenTrails({ data, width, height }, routes) {
  // Join the holes in dense courtyard paving only. A single path along
  // a mountain pass still follows the original centreline.
  const stride = width/4;
  for (let y=1;y<height/4-1;y++) for (let x=1;x<stride-1;x++) {
    const i = y*stride+x;
    if (!routes[i]) continue;
    let adjoining = 0;
    for (let row=i-stride; row<=i+stride; row+=stride) adjoining += routes[row-1]+routes[row]+routes[row+1];
    if (adjoining<5) continue;
    for (let v=0;v<4;v++) for (let u=0;u<4;u++) {
      const j = (4*x+u+width*(4*y+v))*4;
      data[j] = Math.max(data[j],172);
    }
  }
  const bands = new Uint8Array(width * height);
  for (let y=0;y<height;y++) for (let x=1;x<width-1;x++) {
    const i=y*width+x;
    if (data[i*4]) {
      bands[i-1] += data[i*4]>>2;
      bands[i] += data[i*4]>>1;
      bands[i+1] += data[i*4]>>2;
    }
  }
  for (let i=width;i<bands.length-width;i++) {
    const trail = bands[i]*.68 + .32*(bands[i-width]+bands[i+width]);
    data[i*4] = Math.min(255, Math.round(trail));
  }
}

// The ground wash is tied to world coordinates so it remains continuous
// across streaming boundaries and doesn't move under an orbiting camera.
export const groundWash = `
vec3 daybreak(vec3 lit, vec2 p) {
  float veil = sin(dot(p,vec2(.46,.16))+.8*sin(p.y*.69)) * cos(dot(p,vec2(-.13,.49)));
  float streak = sin(dot(p,vec2(.061,.19)))+.52*veil;
  float sun = smoothstep(-.82,.68,streak);
  return lit * mix(vec3(.66,.86,.98),vec3(1.08,1.08,.96),sun)
       + vec3(.007,.021,.021)*(1.-sun);
}`;

// Root the additional clumps on the terrain sampler and skip roads,
// snow, rock and water. These instances share the new brush geometry.
export function fringeMeadows(placements, data, world) {
  const brush = placements.get('brush');
  if (!brush) return;
  const original = brush.length;
  for (let i=0;i<original;i++) {
    const patch = brush[i];
    const phase = patch.x*17.37 + patch.y*5.79;
    const grow = patch.size*1.43;
    patch.size = world ? Math.max(patch.size,safePlantSize(world,data,'brush',patch.x,patch.y,grow)) : grow;
    for (let j=0;j<3;j++) {
      const angle = phase + j*2.4, r = .27+j*.117;
      const x = patch.x + r*Math.cos(angle), y = patch.y + r*Math.sin(angle);
      const col = Math.round(x), row = Math.round(y);
      if (col<0 || row<0 || col>=data.width || row>=data.height) continue;
      const cell = row*data.width+col;
      if (data.routes[cell] || data.biomes[cell*4] || data.biomes[cell*4+1] || data.biomes[cell*4+3]) continue;
      const target = .94 + .94*Math.sin(phase*.73+j)**2;
      const size = world ? safePlantSize(world,data,'brush',x,y,target) : target;
      if (size<.46) continue;
      brush.push({ x,y,angle,size,color:j===2?0xf3c474:0xd6f1a1,floor:data.heightAt(x,y)-.021 });
    }
  }
}

// A peak can straddle a steep slope. Sampling just the centre of its
// footprint leaves daylight under it along a downhill slope. Widen its
// vertical span downward, keeping the summit at its measured height.
export function seatPeaks(peaks, dimensions, heightAt) {
  if (!peaks) return;
  for (const peak of peaks) {
    const { x,y,size,angle,floor } = peak;
    const a=dimensions.x*size[0]*.45, b=dimensions.z*size[2]*.45;
    const c=Math.cos(angle),s=Math.sin(angle);
    let low = floor;
    for (const u of [-a,0,a]) for (const v of [-b,0,b]) {
      low = Math.min(low, heightAt(x+c*u+s*v, y-s*u+c*v));
    }
    peak.floor = low - Math.min(.36,dimensions.y*size[1]*.17);
    size[1] += (floor-peak.floor)/dimensions.y;
  }
}
