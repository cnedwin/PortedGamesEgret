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
  grass: ['grass', 0x789f70, 5.5], dirt: ['grass', 0xbd9f78, 4.9], sand: ['rock', 0xdac096, 5.5],
  stone: ['paving', 0xc5c0af, 2.35], wood: ['wood', 0xc1a181, 3.2], carpet: ['wood', 0xb76c57, 3.4],
  snow: ['rock', 0xb4cce2, 5.6], cave: ['paving', 0xa59583, 2.8],
  water: ['water', 0x6d9d9a, 4.2], swamp: ['water', 0x97936c, 4.2],
};
const outdoor = ['grass', 'dirt', 'sand', 'snow'];
const corners = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]];
const edges = [[0, -1, 0, 1], [1, 0, 1, 2], [0, 1, 2, 3], [-1, 0, 3, 0]];

const grainShader = groundWash + `vec4 customFragment(vec4 color, vec3 position, vec3 normal, vec2 uv) {
  float shade = dot(texture(uEmissiveMap, uv).rgb, vec3(.26, .65, .09));
  color.rgb *= mix(1.0, .72 + .51 * sqrt(clamp(shade, 0.0, 1.0)), uCustom[0].x);
  color.rgb = daybreak(color.rgb,position.xz);
  return color;
}`;

const streamShader = `vec4 customFragment(vec4 color, vec3 point, vec3 normal, vec2 uv) {
  float wave = sin(point.x*4.32 + point.z*7.53 + uCustom[0].x + sin(point.z*1.64));
  float glint = smoothstep(.82, .998, wave) * smoothstep(-.24, .85, sin(point.z*1.6-point.x+uCustom[0].x*.53));
  vec3 river = mix(vec3(.023,.132,.159), vec3(.127,.324,.275), .46+.32*wave);
  color.rgb = mix(color.rgb,river,uCustom[0].y) + vec3(.23,.22,.172)*glint;
  return color;
}`;

export function createNativeSubmapTerrain(textures) {
  const root = new Object3D(), geometries = [];
  const styles = new Map(Object.entries(floorStyle).map(([kind, [texture, hex, repeat]]) => {
    const outside = outdoor.includes(kind);
    const material = createStandardMaterial3D({ vertexColors: true, roughness: texture === 'water' ? .50 : .91,
      ...(outside ? { emissiveMap: textures[texture] } : { map: textures[texture] }) });
    if (outside) material.shader = createCustomShader3D({ key: 'kys-submap-ground-grain', glsl: grainShader,
      uniforms: [kind === 'snow' ? .65 : .58] });
    if (texture === 'water') material.shader = createCustomShader3D({ key:'jianghu-stream',glsl:streamShader,
      uniforms:[0,kind==='water'?.70:.33] });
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

    const outside = outdoor.reduce((best, kind) => (coverage.get(kind) ?? 0) > (coverage.get(best) ?? 0) ? kind : best, 'grass');
    if (!cave && (coverage.get(outside) ?? 0) > 480) {
      const { material, color, repeat } = styles.get(outside);
      const lo = -10, hiX = width + 9, hiY = height + 9;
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
          const light = natural ? .92 + .09 * Math.sin(u * .63 + v * .52) * Math.sin(v * .39 - u * .18)
            + .075 * (submapVariation(u + .5, v + .5, 0) - .5) : intensity;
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
