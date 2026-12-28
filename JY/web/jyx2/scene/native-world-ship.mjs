import {
  Mesh3D, Object3D, createCustomShader3D, createGeometry3D, createStandardMaterial3D,
  createUnlitMaterial3D, quatFromAxisAngle, quatFromEuler, quatMultiply, vec3TransformMat4,
} from '@egret/engine/world3d';
import { buildMooredBoat } from './river-boat-geometry.mjs';
import { hullGeometry, mastZ, rigGeometry } from './river-boat.mjs';

export const worldHeadings = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];
const vertical = [0, 1, 0];
const deck = [0, .32, -.92];

export function createMooredMesh(name, bounds) {
  if (name === 'boat') return buildMooredBoat(bounds);
}

const windVertex = `
vec3 customVertex(vec3 world, vec3 local, vec3 normal, vec2 uv, vec4 color) {
  vec4 wind = uCustom[0];
  if (uv.x < -2.5) {
    float flick = sin(8.6*uv.y - 5.2*wind.x) * uv.y * wind.w;
    world.xz += wind.yz * (.095*flick);
    world.y += .036*flick;
  } else if (uv.x >= 0. && uv.x <= 1.) {
    float belly = sin(18.849556*uv.y) * sin(3.141593*uv.x);
    world.xz += wind.yz * (.022*belly*belly*wind.w*sin(2.3*wind.x+5.*uv.y));
  }
  return world;
}`;

// Ink travels with the cloth. Reverse its horizontal sample on the back
// so the egret faces the same way on either tack.
// Grain follows the board as it curves, staying still when the ship turns.
const boatFragment = `
vec4 customFragment(vec4 lit, vec3 world, vec3 normal, vec2 uv) {
  vec2 pixel = fwidth(uv);
  if (uv.x > 1.5) {
    float grain = uv.y + .065*sin(uv.x*5.6+uv.y*1.8) + .027*sin(uv.x*11.-uv.y);
    float seam = abs(fract(uv.y+.5)-.5);
    float rings = sin(32.*grain + sin(15.*grain+uv.x));
    lit.rgb *= 1. + .14*rings*(1.-smoothstep(.045,.18,pixel.y));
    lit.rgb *= .66+.34*smoothstep(0.,.04+.3*pixel.y,seam);
    // Old water stains stay on the cedar as it pitches. Keep the live
    // wake on the water and leave the deck and painted sail untouched.
    float tide = objectPosition.y + .012*sin(objectPosition.z*17. + rings);
    float stain = 1.-smoothstep(.075,.165,tide);
    lit.rgb *= mix(vec3(1.), vec3(.56,.70,.77), stain);
  } else if (uv.x >= -.1) {
    vec2 p = vec2(gl_FrontFacing ? uv.x : 1.-uv.x, uv.y);
    p = (p - vec2(.50,.51))*vec2(1.15,1.05) + .5;
    vec2 stamp = texture(uMap,p).gb;
    float bird = 1.-stamp.g;
    float accent = stamp.g-stamp.r;
    float border = min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
    vec3 linen = mix(vec3(.009,.046,.065),vec3(.017,.116,.138),.5+.5*cos(uv.y*37.7));
    vec3 ink = mix(linen,vec3(.98,1.,.973),bird);
    ink += vec3(.123,.62,.567)*accent;
    ink = mix(vec3(.72,.394,.132),ink,smoothstep(.021,.031,border));
    lit.rgb = ink * (.65+.82*lit.r);
  } else if (uv.x < -1.01 && uv.x > -2.5) {
    lit.rgb += vec3(.87,.236,.028)*smoothstep(.12,.96,-1.-uv.x);
  }
  float rim = 1.-abs(dot(normal,normalize(uCameraPosition.xyz-world)));
  lit.rgb += vec3(.069,.038,.012)*rim*rim*rim;
  return lit;
}`;

// A second, water-level draw, independent of the rolling deck. Local +Z
// points forward. The long divergent crests break into small cross waves.
const wakeFragment = `
vec4 customFragment(vec4 lit, vec3 world, vec3 normal, vec2 uv) {
  float t = uCustom[0].x;
  float aft = 1.65-uv.y;
  float pulse = aft*7.7-t*4.45;
  float chop = sin(pulse+uv.x*3.8)+.47*sin(uv.x*13.-aft*11.+t*6.);
  float beam = .095 + .685*(1.-exp(-aft*1.54))+.157*aft;
  float side = abs(uv.x)-beam-.034*chop;
  float width = .055+.021*aft;
  float crest = 1.-smoothstep(.0,width,abs(side));
  float spray = 1.-smoothstep(.0,.72*width,abs(side-.112-.018*aft));
  float broken = smoothstep(-.52,.77,chop+.61*sin(37.*uv.x+8.*aft));
  float curl = sin(pulse-6.*uv.x*uv.x+.76*chop);
  float trail = smoothstep(2.87,3.71,aft)*(1.-smoothstep(.17,.93,abs(uv.x)));
  float foam = crest*(.52+.48*broken)+.55*spray*broken
             + trail*(.105+.33*smoothstep(.38,.98,curl));
  float speed = uCustom[0].y;
  float tail = mix(2.7,7.05,speed);
  float fade = smoothstep(.02,.54,aft)*(1.-smoothstep(tail*.39,tail,aft));
  return vec4(mix(vec3(.29,.59,.56),vec3(.90,.91,.76),broken),lit.a*foam*fade);
}`;

function createWake() {
  const footprint = [-2.31,1.65, 2.31,1.65, 2.31,-5.4, -2.31,-5.4];
  const geometry = createGeometry3D({
    positions: [-2.31,0,1.65, 2.31,0,1.65, 2.31,0,-5.4, -2.31,0,-5.4],
    uvs: footprint, indices: [0,1,2,0,2,3],
  });
  const material = createUnlitMaterial3D({ alphaMode:'blend', depthWrite:false });
  material.shader = createCustomShader3D({ key:'jianghu-river-wake', glsl:wakeFragment });
  material.touch();
  const wake = new Mesh3D(geometry,material);
  wake.name = 'River foam';
  wake.castShadow = wake.receiveShadow = wake.pickable = false;
  return wake;
}

export function createNativeWorldShip({ sail } = {}) {
  // The world view owns the sail texture.
  const ship = new Object3D();
  ship.name = 'player-sailing-ship';
  const material = createStandardMaterial3D({ map:sail, vertexColors:true, roughness:.79, metallic:0, side:'double' });
  const wind = createCustomShader3D({ key:'jianghu-river-boat', objectSpace:true, glsl:boatFragment, glslVertex:windVertex });
  material.shader = wind;
  material.touch();
  const body = ship.addChild(new Mesh3D(hullGeometry(),material));
  const rig = ship.addChild(new Mesh3D(rigGeometry(),material)).setPosition(0,0,mastZ);
  body.name = 'Cedar hull and covered cabin';
  rig.name = 'Battened sail and pennon';
  body.pickable = rig.pickable = false;
  const wake = createWake();
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const rider = new Float32Array(3), yawRotation = new Float32Array(4), tilt = new Float32Array(4);
  let time, previousX, previousZ, power = 0, disposed = false;
  ship.visible = wake.visible = false;

  return { ship, wake,
    update({ x, y, yWorld, direction, sailing, moving, elapsedMs }) {
      if (disposed) return;
      const delta = Math.max(0, Math.min(90, elapsedMs - (time ?? elapsedMs)));
      time = elapsedMs;
      ship.visible = sailing;
      if (!sailing) {
        power = 0;
        previousX = previousZ = undefined;
        wake.visible = false;
        return;
      }
      const animate = !reducedMotion?.matches;
      const seconds = animate ? elapsedMs*.001 : 0;
      const phase = seconds / .53;
      const bob = Math.sin(phase)*.055;
      const yaw = worldHeadings[direction] ?? 0;
      quatFromAxisAngle(yawRotation, vertical, yaw);
      quatFromEuler(tilt, Math.sin(phase*.72)*.024, 0, animate ? Math.cos(phase*.91)*.044 : 0);
      quatMultiply(yawRotation, yawRotation, tilt);
      ship.setPosition(x,yWorld+bob,y).setQuaternion(yawRotation[0],yawRotation[1],yawRotation[2],yawRotation[3]);
      const trim = -.178 + Math.sin(phase*.51)*.061;
      rig.setRotation(0,trim,0);
      wind.uniforms[0] = seconds;
      wind.uniforms[1] = Math.cos(yaw+trim);
      wind.uniforms[2] = -Math.sin(yaw+trim);
      wind.uniforms[3] = Number(animate);
      // Sample interpolated travel, not the number of input events.
      // Leave a short bow ripple as a step finishes, then coast to rest.
      const speed = previousX===undefined || !delta ? 0 : Math.hypot(x-previousX,y-previousZ)*1000/delta;
      previousX = x;
      previousZ = y;
      const target = moving ? .25+.75*Math.min(1,speed/7.5) : 0;
      power += (target-power)*(animate ? 1-Math.exp(-delta/135) : 1);
      wake.visible = power > .03;
      wake.setPosition(x,yWorld+.022,y).setRotation(0,yaw,0);
      wake.material.opacity = .78*power;
      wake.material.shader.uniforms[0] = seconds;
      wake.material.shader.uniforms[1] = power;
      ship.updateWorldMatrices();
      return vec3TransformMat4(rider,deck,ship.matrixWorld);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      ship.visible = wake.visible = false;
      ship.removeFromParent();
      wake.removeFromParent();
      body.geometry.dispose();
      rig.geometry.dispose();
      material.dispose();
      wake.geometry.dispose();
      wake.material.dispose();
    },
  };
}
