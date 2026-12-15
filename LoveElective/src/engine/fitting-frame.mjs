// The actor uses the space above the drawer. The tray keeps its own native
// control scale even on short phones so the model never hides a colour row.
const desk = { x: 472, y: 16, w: 792, h: 688 };

// Read the current projection after a rotation. The browser session may
// still expose the units-per-pixel value captured at startup.
export function fittingDensity(stage) {
  const box = stage.canvasElement.getBoundingClientRect();
  return box.width > 0 ? stage.native.screen.width / box.width : 1;
}

export function fittingFrame({ portrait, w, h }, unitsPerPixel = 1) {
  if (!portrait && unitsPerPixel > 1.13) {
    // A short landscape phone uses the same thumb-friendly tabs as a portrait
    // phone, beside rather than below the model. The preview never moves.
    const scale = Math.min(1.88, Math.max(1.4, unitsPerPixel * .86));
    const height = Math.min(418, Math.max(368, desk.h / scale));
    return { x: desk.x, y: (h - height * scale) / 2, w: desk.w / scale, h: height, scale, compact: true };
  }
  if (!portrait) return desk;
  const height = Math.max(368, Math.min(418, Math.round(h * .464)));
  return { x: 0, y: h - height, w, h: height, scale: 1 };
}
