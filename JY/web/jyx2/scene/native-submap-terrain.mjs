import {
  Mesh3D, Object3D, colorFromHex, createCustomShader3D, createGeometry3D, createStandardMaterial3D,
} from '@egret/engine/world3d';
import { groundWash } from './dream-landscape.mjs';
import { submapEarthKind } from './submap-layout.mjs';

export const submapElevation = raw => Math.max(0, raw) / (18 * Math.sqrt(1.5));
export const submapPicture = raw => Math.trunc(raw / 2);
export const submapVariation = (x, y, id) => ((Math.imul(x + 7, 1597334677) ^ Math.imul(y + 13, 3812015801)
  ^ Math.imul(id, 1597334677)) >>> 0) / 4294967296;

const floorStyle = {
  grass: ['grass', 0x54794e, 5.5], dirt: ['grass', 0xbd9f78, 4.9], sand: ['rock', 0xdac096, 5.5],
  stone: ['paving', 0xc4baa1, 2.35], wood: ['wood', 0xb89877, 3.2], carpet: ['wood', 0xb76c57, 3.4],
  snow: ['rock', 0xb4cce2, 5.6], cave: ['paving', 0xa59583, 2.8],
  water: ['water', 0x6d9d9a, 4.2], swamp: ['water', 0x97936c, 4.2],
};
const outdoor = ['grass', 'dirt', 'sand', 'snow'];
const corners = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]];
const edges = [[0, -1, 0, 1], [1, 0, 1, 2], [0, 1, 2, 3], [-1, 0, 3, 0]];

const grainShader = groundWash + `vec4 customFragment(vec4 color, vec3 position, vec3 normal, vec2 uv) {
  float shade = dot(texture(uEmissiveMap, uv).rgb, vec3(.26, .65, .09));
  color.rgb *= mix(1.0, .72 + .51 * sqrt(clamp(shade, 0.0, 1.0)), uCustom[0].x);
  vec2 p = position.xz;
  float air = dot(sin(p * vec2(.54,.68)),cos(p.yx * vec2(.82,.27)));
  vec3 ink = mix(vec3(.62,.82,.94),vec3(1.18,1.06,.72),smoothstep(-1.5,1.6,air));
  color.rgb = daybreak(color.rgb*mix(ink,vec3(1.),uCustom[0].y),p);
  return color;
}`;

const streamShader = `vec4 customFragment(vec4 color, vec3 point, vec3 normal, vec2 uv) {
  // Cross the long swell with finer, current-driven ripples. The previous
  // single sine crossed every lake as a set of evenly spaced bright bars.
  float t = uCustom[0].x;
  vec2 p = point.xz;
  vec2 flow = vec2(.71,.71);
  vec2 st = vec2(dot(p,flow),dot(p,vec2(.71,-.71)));
  float gust = sin(p.x*1.87 + p.y*.46 + t*.31) * cos(p.y*1.78 - t*.25);
  float chop = sin(st.x*7.9 + 1.66*gust + sin(st.y*3.71+t*.42) + t);
  float crosswind = sin(st.y*4.23 + st.x*15.73 + gust*3.45 - t*1.18);
  float leaf = sin(p.x*9.14 - p.y*11.47 + sin(p.y*3.65+t*.74));
  float wave = .44*chop + .335*crosswind + .225*leaf;
  float glint = smoothstep(.63,.95,wave) * smoothstep(-.21,.57,gust);
  vec3 river = mix(vec3(.012,.08,.104),vec3(.071,.253,.212),.47+.235*wave+.27*gust);
  color.rgb = mix(color.rgb,river,uCustom[0].y) + vec3(.41,.36,.247)*glint;
  return color;
}`;

export function createNativeSubmapTerrain(textures) {
  const root = new Object3D(), geometries = [];
  const styles = new Map(Object.entries(floorStyle).map(([kind, [texture, hex, repeat]]) => {
    const outside = outdoor.includes(kind);
    const material = createStandardMaterial3D({ vertexColors: true, roughness: texture === 'water' ? .50 : .91,
      ...(outside ? { emissiveMap: textures[texture] } : { map: textures[texture] }) });
    if (outside) material.shader = createCustomShader3D({ key: 'kys-submap-ground-grain', glsl: grainShader,
      uniforms: [kind === 'snow' ? .65 : .76, kind === 'grass' ? .08 : .67] });
    if (texture === 'water') material.shader = createCustomShader3D({ key:'jianghu-stream',glsl:streamShader,
      uniforms:[0,kind==='water' ? .87 : .56] });
    return [kind, { material, color: colorFromHex(new Float32Array(3), hex), repeat }];
  }));

  function clear() {
    root.removeChildren();
    for (const geometry of geometries.splice(0)) geometry.dispose();
  }

  function add(material, positions, uvs, colors, indices) {
    const geometry = createGeometry3D({ positions, uvs, colors, indices });
    geometries.push(geometry);
    const mesh = root.addChild(new Mesh3D(geometry, material));
    mesh.castShadow = false;
    return mesh;
  }

  function build(map, tiles, coverage, cave) {
    clear();
    const { width, height, layers } = map;
    const cellAt = (x, y) => x >= 0 && y >= 0 && x < width && y < height ? y * width + x : -1;
    let groundBlend;
    if (!cave || map.blendOutdoorGround) {
      groundBlend = new Float32Array((width + 1) * (height + 1)*2);
      const kinds = Array.from(layers.earth, raw => submapEarthKind(submapPicture(raw)));
      for (let y = 0; y <= height; y++) for (let x = 0; x <= width; x++) {
        let grass = 0, dirt = 0, snow = 0;
        for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 0; dx++) {
          const kind = kinds[cellAt(x + dx, y + dy)];
          if (kind === 'grass') grass++;
          if (kind === 'dirt') dirt++;
          if (kind === 'snow') snow++;
        }
        const index = (y*(width+1)+x)*2;
        if (snow && dirt) dirt*=1.8;
        const count = Math.max(1,grass+dirt+snow);
        groundBlend[index] = dirt/count;
        groundBlend[index+1] = snow/count;
      }
    }

    // Bake contact at shared corners first. Adjacent floor batches sample
    // the same ambient occlusion even across wood / stone and soil seams.
    const cornersAcross = width+1, shade = new Float32Array(cornersAcross*(height+1));
    for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
      const index=y*width+x;
      if (!(layers.building[index]>0 || layers.decoration[index]>0)) continue;
      const corner=y*cornersAcross+x;
      const amount=layers.building[index]>0 ? .118 : .055;
      for (const j of [corner,corner+1,corner+cornersAcross,corner+cornersAcross+1]) shade[j]+=amount;
    }
    const outside = outdoor.reduce((best, kind) => (coverage.get(kind) ?? 0) > (coverage.get(best) ?? 0) ? kind : best, 'grass');
    const outdoorCells = coverage.get(outside) ?? 0;
    if (!cave && (outdoorCells > 480 || map.blendOutdoorGround)) {
      // Some battle terraces are paved all the way to the last cell.
      const { material, color, repeat } = styles.get(outdoorCells > 480 ? outside : 'stone');
      // A tall battle lens can see past the usual ten-cell exploration border.
      // Extend only this existing textured quad, leaving every playable tile intact.
      const margin = map.blendOutdoorGround ? 64 : 10;
      const lo = -margin, hiX = width + margin - 1, hiY = height + margin - 1;
      const backdrop = add(material, [lo, -.025, lo, hiX, -.025, lo, lo, -.025, hiY, hiX, -.025, hiY],
        [lo / repeat, lo / repeat, hiX / repeat, lo / repeat, lo / repeat, hiY / repeat, hiX / repeat, hiY / repeat],
        [...color, ...color, ...color, ...color], [0, 2, 1, 1, 2, 3]);
      backdrop.name = 'submap-outdoor-backdrop';
    }

    for (const [kind, cells] of tiles) {
      const { material, color, repeat } = styles.get(kind) ?? styles.get('stone');
      const positions = [], uvs = [], colors = [], indices = [];
      const blend = groundBlend && (kind === 'grass' || kind === 'dirt' || kind==='snow');
      const grass = styles.get('grass').color, dirt = styles.get('dirt').color, frost = styles.get('snow').color;
      for (const [x, y, yWorld, id] of cells) {
        const next = positions.length / 3;
        const natural = outdoor.includes(kind);
        const intensity = natural ? 1 : .94 + submapVariation(x, y, id) * .10;
        for (const [dx, dz] of corners) {
          // Share a corner value across adjacent natural tiles. A continuous
          // wash and fine grain break up the grid without more texture taps.
          const u = x + dx, v = y + dz;
          positions.push(u, yWorld, v);
          const shadow = Math.min(.42,shade[(v+.5)*cornersAcross+u+.5]);
          const light = (1-shadow) * (natural ? .92 + .09 * Math.sin(u * .63 + v * .52) * Math.sin(v * .39 - u * .18)
            + .075 * (submapVariation(u + .5, v + .5, 0) - .5) : intensity);
          if (blend) {
            const corner = (y + dz + .5) * (width + 1) + x + dx + .5;
            const amount = groundBlend[corner*2], snow = groundBlend[corner*2+1];
            uvs.push((x + dx) / 5.5, (y + dz) / 5.5);
            for (let i = 0; i < 3; i++) {
              colors.push((grass[i]*(1-amount-snow) + dirt[i]*amount + frost[i]*snow)*light);
            }
          } else {
            uvs.push((x + dx) / repeat, (y + dz) / repeat);
            colors.push(color[0] * light, color[1] * light, color[2] * light);
          }
        }
        indices.push(next, next + 3, next + 1, next + 1, next + 3, next + 2);
        if (yWorld < .14) continue;
        for (const [dx, dy, a, b] of edges) {
          const neighbor = cellAt(x + dx, y + dy);
          const lower = neighbor < 0 ? 0 : submapElevation(layers.buildingHeight[neighbor]);
          if (lower >= yWorld - .03) continue;
          const start = positions.length / 3;
          for (const [corner, vertical] of [[a, yWorld], [b, yWorld], [a, lower], [b, lower]]) {
            const xx = positions[(next + corner) * 3], zz = positions[(next + corner) * 3 + 2];
            positions.push(xx, vertical, zz);
            uvs.push((dx ? zz : xx) / repeat, vertical / repeat);
            colors.push(color[0] * .75, color[1] * .75, color[2] * .75);
          }
          indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
        }
      }
      const mesh = add(material, positions, uvs, colors, indices);
      mesh.name = `submap-floor-${kind}`;
    }
  }

  return { root, build, tick(time) {
    styles.get('water').material.shader.uniforms[0] = time;
    styles.get('swamp').material.shader.uniforms[0] = time;
  }, dispose() {
    clear();
    for (const { material } of styles.values()) material.dispose();
    root.removeFromParent();
  } };
}
