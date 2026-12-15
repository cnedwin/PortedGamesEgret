// The simulation lives on XZ. Keep the oblique plan and its inverse in one place so
// the HUD, pointer and the Egret camera agree, including on an inset portrait stage.
const SIN = Math.SQRT1_2;
const clamp = (n, radius) => Math.max(-radius, Math.min(radius, n));

export function createLens(camera) {
  let w, h, cx, cy, scale, c, s, maxX, maxY;
  let version=0, zoom = 1, dx = 0, dz = 0;
  function apply() {
    dx = clamp(dx, maxX * (1 - 1 / zoom));
    dz = clamp(dz, maxY * (1 - 1 / zoom));
    const x = 480 + dx + ((w / 2 - cx) * c + (h / 2 - cy) * s / SIN) / scale;
    const z = 270 + dz + ((h / 2 - cy) * c / SIN - (w / 2 - cx) * s) / scale;
    camera.aspect = w / h;
    camera.orthographicHeight = h / scale;
    camera.setPosition(x + s * 1800, 1800, z + c * 1800).lookAt(x, 0, z);
    camera.updateViewMatrices();
    version++;
  }
  function resize({width, height, field}) {
    w = width; h = height;
    const f = field ?? {x: 0, y: 0, width, height};
    const portrait = f.height > f.width * 1.15;
    // A short landscape phone can fit the outermost plots closer to its HUD
    // by reducing the azimuth. Keep the same 45 degree elevation and hit plane.
    const wide = !portrait && w/h>=2 && f.width>f.height*2.45;
    const angle = portrait ? Math.PI / 2 : wide ? .082 : .14;
    c = Math.cos(angle); s = Math.sin(angle);
    cx = f.x + f.width * .5; cy = f.y + f.height * .5;
    maxX = 515; maxY = 305;
    const depth = wide ? 571 : 555 * c + 978 * s;
    scale = zoom * Math.min(f.width / (960 * c + 560 * s), f.height / (depth * SIN));
    apply();
  }
  function project(x, z, height = 0, out = {}) {
    const a = x - 480 - dx, b = z - 270 - dz;
    out.x = cx + (c * a - s * b) * scale;
    out.y = cy + (s * a + c * b - height) * scale * SIN;
    return out;
  }
  function unproject(x, y, height = 0) {
    const a = (x - cx) / scale, b = (y - cy) / (scale * SIN) + height;
    return { x: 480 + dx + c * a + s * b, y: 270 + dz + c * b - s * a };
  }
  function pan(x, y) {
    dx -= (c * x + s * y / SIN) / scale;
    dz -= (c * y / SIN - s * x) / scale;
    apply();
  }
  function zoomAt(factor, x = cx, y = cy) {
    const next = Math.min(3.5, Math.max(1, zoom * factor));
    const ratio = next / zoom;
    zoom = next;
    scale *= ratio;
    pan((x - cx) * (1 - ratio), (y - cy) * (1 - ratio));
    return zoom;
  }
  return { resize, project, unproject, pan, zoomAt, reset: () => zoomAt(1 / zoom),
    get version() { return version; }, get zoom() { return zoom; }, get scale() { return scale; }, get angle() { return Math.atan2(s, c); } };
}
