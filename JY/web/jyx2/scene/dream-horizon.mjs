import { Mesh3D, createCustomShader3D, createGeometry3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { releaseBatch } from './dream-craft.mjs';

// A tall viewport sees over the far edge of the baked terrain. Place a
// painted horizon beyond the playable foreground, aligned with the camera
// bearing. Its lower edge fades into the last few rows of grass.
export function makeHorizon(scene, courtyard) {
  const corners = [[-1.38,-.65],[1.38,-.65],[1.38,1.15],[-1.38,1.15]];
  const geometry = createGeometry3D({
    positions:corners.flatMap(([x,y]) => [x,y,0]), uvs:corners.flat(), indices:[0,1,2,0,2,3],
  });
  const material = createUnlitMaterial3D({ side:'double', fog:false, depthWrite:false, alphaMode:'blend' });
  material.shader = createCustomShader3D({key:'jianghu-horizon',uniforms:[Number(courtyard)],glsl:`
    vec4 customFragment(vec4 color, vec3 world, vec3 n, vec2 p) {
      float room = uCustom[0].x;
      float h = p.y+mix(.196,.322,room);
      // Measure the solar disc in screen pixels to compensate for the
      // steep view and the imported camera's asymmetric grid correction.
      mat2 footprint = mat2(dFdx(p),dFdy(p));
      vec2 delta = p-vec2(.18,mix(.138,-.018,room));
      float sun = length(inverse(footprint)*delta)*length(footprint[0]);
      vec3 sky = mix(vec3(.86,.843,.697),vec3(.236,.495,.569),smoothstep(.035,.76,h));
      float air = sin(p.x*6.-p.y*25.)+.48*sin(p.x*15.+p.y*41.)+sin(p.y*72.);
      sky = mix(sky,vec3(.96,.91,.77),.29*smoothstep(.24,1.86,air));
      sky += vec3(.285,.133,.016)*(1.-smoothstep(0.,.27,sun));
      sky = mix(sky,vec3(1.,.707,.37),1.-smoothstep(.043,.047,sun));
      for (int i=0;i<3;i++) {
        float layer = float(i);
        float x = p.x+layer*4.137;
        float rock = abs(sin(19.*x+.74*sin(x*11.)))+.21*sin(x*31.)+.076*cos(x*93.);
        float crag = .013*sin(x*87.)+.006*sin(x*201.)+.004*sin(x*336.);
        float ridge = (.107-.017*layer)*rock*(.9+.26*sin(x*12.1))+crag+.083-.032*layer;
        vec3 tone = mix(vec3(.387,.539,.536),vec3(.121,.291,.307),layer*.41);
        float shade = .17*smoothstep(.01,.06,ridge-h)+.09*sin(x*91.);
        sky = mix(sky,tone,(1.-smoothstep(ridge-.005,ridge+.002,h))*(.41+.27*rock-shade));
      }
      vec3 mist = mix(vec3(.4,.491,.498),vec3(.222,.346,.323),room);
      return vec4(mix(mist,sky,smoothstep(-.041,.145,h)),smoothstep(-.29,-.042,h));
    }` });
  const panel = scene.addChild(new Mesh3D(geometry,material));
  panel.name = 'Mountain dawn';
  panel.castShadow = panel.receiveShadow = panel.pickable = false;
  panel.renderOrder = -1;
  const distance = courtyard ? 26 : 68;
  return {
    place(camera,x,z) {
      panel.visible = camera.aspect < 1.17;
      if (!panel.visible) return;
      const [cx,cy,cz] = camera.position;
      const angle = Math.atan2(cx-x,cz-z);
      panel.setPosition(cx-distance*Math.sin(angle),cy,cz-distance*Math.cos(angle));
      panel.setRotation(0,angle,0).setScale(distance);
    },
    dispose() { releaseBatch(panel); },
  };
}
