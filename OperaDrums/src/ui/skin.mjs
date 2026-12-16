// 界面的颜色和尺寸：木作、朱漆、黄铜。每个画面都是引擎的数据界面（game.show），没有颜色的部件按这里的皮肤画。
// The interface's colours and sizes: carved timber, cinnabar lacquer and brass. Every screen is one of the engine's
// views described as data (`game.show`); parts without colours of their own are drawn in this skin.

export const C = Object.freeze({
  ink: 0x0a1120,
  night: 0x0d1521,
  lacquer: 0x151c29,
  sheet: 0x111e2a,
  well: 0x202e3d,
  cell: 0x1a2c39,
  paper: 0xf7e9cf,
  cream: 0xfff0d6,
  muted: 0xd5c4a5,
  gold: 0xf2c47a,
  bright: 0xffe19a,
  edge: 0xc39754,
  wood: 0x866537,
  red: 0xb7382c,
  redDeep: 0x7c2118,
  rose: 0xf0c4a3,
  chosen: 0x8d3627,
  warn: 0x5c2f24,
  drum: 0x682323,
  drumLit: 0xc03c29,
  gong: 0x684018,
  gongLit: 0xb87120,
  gongReady: 0x986420,
  gongText: 0x21170e
});

/** The skin of every view: words in paper white on dark timber cards, timber buttons and a brass accent. */
export const SKIN = Object.freeze({
  text: C.paper,
  panel: C.sheet,
  panelAlpha: 0.97,
  button: C.well,
  buttonText: C.paper,
  disabled: 0x3a3029,
  accent: C.gold,
  track: 0x433524,
  radius: 5,
  size: 18,
  dim: 0.62
});

/** A timber edge for cards and plain buttons; a bright one for what is primary. */
export const EDGE = Object.freeze({ color: C.wood, width: 1 });
export const BRASS = Object.freeze({ color: C.edge, width: 2 });
export const BRIGHT = Object.freeze({ color: 0xe5a86c, width: 1 });

/** A plain button. */
export const button = (name, text, more = {}) => ({ type: 'button', name, text, border: EDGE, ...more });
/** The button a screen most wants pressed: cinnabar lacquer with cream words. */
export const primary = (name, text, more = {}) => ({ type: 'button', name, text, color: C.red, textColor: C.cream, border: BRIGHT, ...more });
