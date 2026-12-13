// Original ink-and-brass palette. It contains no themed assets or game rules.
export const palette = Object.freeze({
  night: 0x0b171d, deep: 0x11242b, card: 0x1b3337, jade: 0x214748, jadeActive: 0x306159,
  cream: 0xfff2d6, gold: 0xf1cb85, muted: 0xc1cec5, line: 0x947b50,
  red: 0x9d3727, redDim: 0x6c3027, paleInk: 0x263a35, disabled: 0x293c3f
});
export const displayFont = 'Songti TC, Songti SC, STSong, Noto Serif CJK TC, serif';
export const skin = Object.freeze({
  panel: palette.deep, panelAlpha: 0.96, text: palette.cream,
  button: palette.jade, buttonText: palette.cream, disabled: palette.disabled,
  accent: palette.gold, track: palette.card, dim: 0.72, radius: 3, size: 18
});
// At 325 CSS px tall a 540-unit landscape scales to about 0.60 CSS px
// per logical unit; 76 units leave room for clipping/rounding at 44 CSS px.
export const metrics = Object.freeze({target: 76, pad: 12, gap: 7});
// Expanded title layouts can stretch even a 1× display beyond the logical
// canvas. Rasterize the static menu at presentation size, capped on phones.
export function titleDensity(width,height,dpr){
  const scale=Math.min(Math.max(width,height)/960,Math.min(width,height)/540);
  return Math.min(2,Math.max(1,dpr)*Math.max(1,scale));
}
const density=titleDensity(globalThis.innerWidth||0,globalThis.innerHeight||0,globalThis.devicePixelRatio||1);
export const recommendedPlay = Object.freeze({
  fontFamily: 'Times New Roman, sans-serif',
  width: 960, height: 540, portrait: Object.freeze({width:540,height:960}),
  fit:'expand', uiScale:Object.freeze({min:0.8,max:1.12}), pixelRatio:density, renderMode:'on-demand'
});
