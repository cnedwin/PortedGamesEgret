import { Sprite, Bitmap } from '@egret/engine';
import { drawIcon } from './control-icons.mjs';
export { drawIcon };

// Shared paper, lacquer and bronze across all native view profiles.
export const palette = Object.freeze({
  night: 0x10191e, deep: 0x18262c, card: 0x28383f, jade: 0x23494a, jadeActive: 0x376762,
  cream: 0xfff3dc, gold: 0xf1d49a, muted: 0xc6cec5, line: 0xa58758, paper: 0xeee0c0,
  red: 0xa23c2c, redDim: 0x682e29, ink: 0x30271f, paleInk: 0x33433f, disabled: 0x323b40
});
export const displayFont = 'Songti TC, Songti SC, STSong, Noto Serif CJK TC, Georgia, serif';
export const skin = Object.freeze({
  panel: palette.deep, panelAlpha: 0.96, text: palette.cream,
  button: palette.jade, buttonText: palette.cream, disabled: palette.disabled,
  accent: palette.gold, track: palette.card, dim: 0.57, radius: 4, size: 18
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
  fontFamily: 'PingFang TC, Microsoft JhengHei, Arial, sans-serif',
  width: 960, height: 540, portrait: Object.freeze({width:540,height:960}),
  fit:'expand', uiScale:Object.freeze({min:0.8,max:1.12}), pixelRatio:density, renderMode:'on-demand'
});

const C = palette;
const symbols = Object.freeze({
  'visual-jyx2':'mountain','visual-enhanced':'sparkles','visual-classic':'panels-top-left',
  new:'feather',continue:'chevron-right',retry:'refresh-cw',cancel:'x',load:'book-marked',
  data:'archive',settings:'settings',help:'book-open',back:'arrow-left',apply:'check',
  'confirm-new':'check',import:'archive','confirm-back':'arrow-left','confirm-accept':'check',
  KeyM:'footprints',KeyI:'sparkles',KeyB:'backpack',KeyV:'eye',KeyL:'moon',KeyR:'rotate-ccw',
  KeyT:'hand-heart',Enter:'check',Escape:'x',more:'ellipsis','cancel-preview':'x',
  'route-cancel':'x','explore-exit':'door-open','page-prev':'chevron-left','page-next':'chevron-right',
  'use-focused':'check','team-confirm':'check','team-all':'users-round'
});

// Decorations sit behind the engine's label, badge and focus outline. Egret
// remains in charge of hit testing, selected/disabled fills and semantics.
export function layerBehind(node) {
  const layer = new Sprite();
  layer.touchEnabled = layer.touchChildren = false;
  node.addChildAt(layer, 0);
  return layer;
}

// One pair of borrowed textures per Play host. loadTexture owns the leases
// in the browser scope. Closed or rebuilt views never receive late images.
const paintings = new WeakMap();
const surfaces = Object.freeze({
  jade:new URL('../../../title-art/jade-peaks.webp',import.meta.url).href,
  red:new URL('../../../title-art/cinnabar.webp',import.meta.url).href
});
export function preparePaintings(game) {
  if (!game?.ui || !game.browser?.loadTexture || paintings.has(game.ui)) return;
  const pending={};
  paintings.set(game.ui,pending);
  for (const [key,url] of Object.entries(surfaces)) {
    // The native gradient remains interactive while the image loads or
    // when this optional file is missing on an older offline installation.
    pending[key]=game.browser.loadTexture(url).then(lease=>({lease,game}),()=>null);
  }
}
const surfacesByPart = {
  'front-page':['jade',.81], 'data-page':['jade',.81], 'choice-shell':['jade',.86],
  'actor-card':['jade',.5], 'target-card':['jade',.5], 'dialogue-band':['jade',.4],
  'route-card':['jade',.6]
};
function addSurface(node,material) {
  if (!material) return;
  let owner=node;
  while(owner && !paintings.has(owner)) owner=owner.parent;
  if (!owner) return;
  const [key,alpha,grain]=material, underlay=layerBehind(node);
  let image,w,h;
  function resize(width,height) {
    w=width; h=height;
    if (!image || w<6 || h<6) return;
    const dx=2, dy=2;
    const iw=w-2*dx, ih=h-2*dy;
    // Keep the pavilion at the right on portrait panels. Broad controls
    // show a narrow band of foothills instead of flattening the painting.
    image.sourceRect=undefined;
    if (key==='jade') {
      const tw=grain?Math.round(image.naturalWidth*.68):image.naturalWidth;
      const th=image.naturalHeight;
      const cw=Math.min(tw,Math.max(1,Math.round(th*iw/ih)));
      const ch=Math.min(th,Math.max(1,Math.round(tw*ih/iw)));
      image.sourceRect={x:tw-cw,y:Math.round((th-ch)*.81),width:cw,height:ch};
    }
    image.x=dx; image.y=dy;
    image.scaleX=iw/image.naturalWidth; image.scaleY=ih/image.naturalHeight;
  }
  void paintings.get(owner)[key].then(record=>{
    if (!record || underlay.isDisposed || node.isDisposed || record.game.scope.signal.aborted) return;
    image=new Bitmap(record.lease);
    image.alpha=alpha;
    image.touchEnabled=false;
    underlay.addChild(image);
    resize(w,h);
    record.game.invalidate();
  });
  return resize;
}

// Egret rebuilds on profile changes but reflows existing controls on a
// same-profile resize. Only revisit live UI nodes, and never on the frame loop.
const paints = new WeakMap();
export function refitDecorations(game) {
  function visit(node) {
    paints.get(node)?.();
    for (let i=0; i<node.numChildren; i++) visit(node.getChildAt(i));
  }
  if (game?.ui) visit(game.ui);
}
export function fitDecoration(view, name, draw, material=surfacesByPart[name]) {
  const node = view.get(name);
  if (paints.has(node)) return;
  const layer = layerBehind(node);
  const resize=addSurface(name==='dialogue-band'?layer:node,material);
  let w, h;
  const paint = () => {
    const {width,height} = view.rect(name);
    if (w===width && h===height) return;
    w=width; h=height;
    resize?.(w,h);
    layer.graphics.clear();
    if (w>0 && h>0) draw(layer.graphics,w,h,layer);
  };
  paints.set(node,paint);
  paint();
}
function buttonFinish(g, part, w, h) {
  if (w<12 || h<12) return;
  const primary = part.color === C.red;
  const pale = part.color === C.paper;
  const line = pale ? C.line : primary ? 0xffdf9d : 0xe4c890;
  const bevel = primary ? .13 : .07;
  g.beginLinearGradientFill(0, 0, 0, h, [
    {offset:0,color:0xffcd8c,alpha:bevel},{offset:1,color:0x060d13,alpha:bevel}
  ]).drawRoundRect(0,0,w,h,skin.radius*2).endFill();
  if (!part.border) g.lineStyle(1,line,primary ? .88 : .45)
    .drawRoundRect(.6,.6,w-1.2,h-1.2,skin.radius*2-1).lineStyle();
  if (primary && h >= 40 && w >= 74) {
    const inset = 4;
    g.lineStyle(.8,line,.63).drawRoundRect(inset,inset,w-2*inset,h-2*inset,5).lineStyle();
    for (const x of [inset,w-inset]) for (const y of [inset,h-inset])
      g.beginFill(line,.96).moveTo(x-2.5,y).lineTo(x,y-2.5).lineTo(x+2.5,y).lineTo(x,y+2.5).endFill();
    return; // Leave the edge cloud motifs clear.

  }
  const icon = symbols[part.name];
  // Text may be replaced by a longer translation on the same button. Only
  // add an icon in the clear margin, leaving the engine's text centred.
  if (!icon || part.description) return;
  const size = Math.min(24, h*.39, w*.17);
  const ext = Array.from(String(part.text ?? '')).reduce((total,c)=>total+(c.charCodeAt(0)>255?1:.60),0);
  const clearance = (w - Math.max(3, ext) * (part.size ?? skin.size)) / 2;
  if (size >= 16 && clearance >= size + 15) {
    const cx = Math.min(clearance - size*.5 - 5, size*.5 + 16);
    drawIcon(g,icon,cx,h/2,size,pale?C.ink:C.gold);
  }
}
export function finishView(view, description) {
  if (!view?.get || !view.rect || !description) return;
  const visit = part => {
    if (part.type === 'button' && part.name) {
      const paint=part.name==='Enter'||part.color===C.paper||/^Key[WASD]$/.test(part.name) ? undefined :
        part.color===C.red ? ['red',.82] : part.name==='continue' ? ['jade',.35] : ['jade',.24,true];
      fitDecoration(view,part.name,(g,w,h)=>buttonFinish(g,part,w,h),paint);
    } else if (part.name==='choice-shell' || part.name==='data-page' || part.name==='route-card') {
      fitDecoration(view,part.name,(g,w,h)=>g.lineStyle(.8,C.gold,.55).drawRect(3,3,w-6,h-6).lineStyle());
    }
    if (part.children) for (const child of part.children) visit(child);
  };
  visit(description[view.variant] ?? description.root);
}
