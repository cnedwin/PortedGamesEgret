import { Sprite, Bitmap } from '@egret/engine';
import { drawIcon } from './control-icons.mjs';
import {fretwork,lacquer,lozenge,inkHills} from './inkwork.mjs';
export { drawIcon };

// Ink, silk and a single warm accent shared by native screens.
export const palette = Object.freeze({
  night: 0x090f11, deep: 0x101d20, card: 0x1c3031, jade: 0x223e3f, jadeActive: 0x2b5652,
  cream: 0xfaf6e9, gold: 0xe6cb91, muted: 0xbac8c8, line: 0x96896c, paper: 0xf0e7d5,
  red: 0x9e301e, redDim: 0x733428, ink: 0x282321, paleInk: 0x284a4a, disabled: 0x253137,
  wood: 0x79432c, lacquer: 0x442820, sea: 0x9cdccd
});
export const displayFont = 'Songti TC, Songti SC, STSong, Noto Serif CJK TC, Georgia, serif';
export const skin = Object.freeze({
  panel: palette.deep, panelAlpha: 0.97, text: palette.cream,
  button: palette.jade, buttonText: palette.cream, disabled: palette.disabled,
  accent: palette.gold, track: palette.card, dim: 0.61, radius: 3, size: 18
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

// The pack selector and the installed title are separate documents. Neither
// can depend on a launcher global from the other. Let Play own both canvases.
export async function startTitle(play, options) {
  const settings = { ...recommendedPlay, ...options };
  try {
    return await play(settings);
  } catch (error) {
    if (settings.canvas || (settings.backend ?? 'auto') !== 'auto' ||
        error?.code !== 'ENGINE_START_FAILED' || error.cause?.code !== 'WEBGPU_START_FAILED') throw error;
    return play({ ...settings, backend: 'webgl2' });
  }
}

const C = palette;
const symbols = Object.freeze({
  'visual-jyx2':'mountain','visual-enhanced':'sparkles','visual-classic':'panels-top-left',
  reroll:'refresh-cw',undo:'rotate-ccw',new:'feather',continue:'chevron-right',retry:'refresh-cw',cancel:'x',load:'book-marked',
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

// Observe the host's native pointer stream once. This layer owns no input
// capture or activation. A drag into a scroller, a cancellation and a lost
// capture all extinguish the same light, including simultaneous contacts.
const pressTargets=new WeakMap();
export function pressFinish(node,enabled=()=>true){
  pressTargets.set(node,enabled);
}
function observePress(game){
  const pointer=game.browser.pointer;
  if(!pointer?.observe||!game.scope?.use)return;
  const held=new Map();
  const stop=pointer.observe(({kind,contact,target})=>{
    const {session,globalX:x,globalY:y}=contact;
    if(kind==='begin'){
      let owner=target;
      while(owner&&!pressTargets.has(owner))owner=owner.parent;
      if(!owner?.hitArea||owner.isDisposed||owner.hitArea.width<6||owner.hitArea.height<6||owner.alpha<.75||!pressTargets.get(owner)())return;
      const {width:w,height:h}=owner.hitArea;
      const flash=new Sprite();
      flash.touchEnabled=flash.touchChildren=false;
      const circle=/^(explore-(bag|talk|menu)|Key[WASD])$/.test(owner.name);
      const radius=circle ? Math.min(w,h)-2 : 8;
      const width=circle ? radius : w-2;
      flash.graphics.beginLinearGradientFill(0,0,0,h,[
        {offset:0,color:C.gold,alpha:.26},{offset:1,color:C.cream,alpha:.09}
      ]).drawRoundRect((w-width)/2,1,width,h-2,radius).endFill();
      flash.graphics.lineStyle(1.6,C.gold,.94).drawRoundRect((w-width)/2,1,width,h-2,radius).lineStyle();
      owner.addChild(flash);
      held.set(session,{flash,x,y});
      game.invalidate();
      return;
    }
    const live=held.get(session);
    if(!live||kind==='move'&&Math.hypot(live.x-x,live.y-y)<10)return;
    held.delete(session);
    if(!live.flash.isDisposed){live.flash.dispose();game.invalidate()}
  });
  game.scope.use({dispose(){
    stop();
    for(const {flash} of held.values())if(!flash.isDisposed)flash.dispose();
    held.clear();
  }});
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
  observePress(game);
  // Borrow each illustration only if a panel actually requests it.
  for(const [key,url] of Object.entries(surfaces)){
    let request;
    Object.defineProperty(pending,key,{get:()=>request??=game.browser.loadTexture(url).then(lease=>({lease,game}),()=>null)});
  }
}
const surfacesByPart = {
  'front-page':['jade',.21], 'data-page':['jade',.10], 'choice-shell':['jade',.12]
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
  const resize=addSurface(node,material);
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
  const primary=part.color===C.red;
  const pale=part.color===C.paper||part.color===C.gold||part.textColor===C.night;
  const title=['new','continue','retry','cancel'].includes(part.name)&&[C.paper,C.deep].includes(part.color);
  const tone=pale?C.redDim:C.gold;
  if(title||primary){
    if(title)g.beginLinearGradientFill(0,0,w,0,[
      {offset:0,color:pale?0xffebc9:C.deep,alpha:.85},{offset:.47,color:pale?0xfff7e5:C.jade,alpha:.94},
      {offset:1,color:pale?0xe2bc83:C.card,alpha:.91}
    ]).drawRect(1,1,w-2,h-2).endFill();
    if(w>170)inkHills(g,3,h-3,w*.47,h*.44,tone,.10);
    lacquer(g,w,h,{edge:tone,light:pale,alpha:.83});
    fretwork(g,w,h,tone,{inset:5,arm:15,alpha:.75});
    if(title)drawIcon(g,part.name==='retry'?'refresh-cw':part.name==='cancel'?'x':'chevron-right',w-31,h/2,22,tone,2);
    else if(w>205)for(const x of [26,w-26])lozenge(g,x,h/2,3,tone,.87);
    return;
  }
  lacquer(g,w,h,{edge:tone,light:pale,alpha:pale?.73:.44});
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
export function finishView(view, description, bind={}) {
  if (!view?.get || !view.rect || !description) return;
  const visit = part => {
    if(part.name&&(part.type==='button'||part.type==='toggle'||part.role==='button')){
      const disabled=bind[part.name]?.disabled;
      // Dynamic choices get their own press policy when a collection changes.
      if(!/^choice-\d+$|^explore-move-/.test(part.name))pressFinish(view.get(part.name),()=>!disabled?.());
    }
    if (part.type === 'button' && part.name && part.name!=='hero-name') {
      fitDecoration(view,part.name,(g,w,h)=>buttonFinish(g,part,w,h),
        part.color===C.red?['red',.29]:part.name==='reroll'?['jade',.20,true]:null);
    } else if (part.name==='choice-shell' || part.name==='data-page' || part.name==='route-card') {
      fitDecoration(view,part.name,()=>{});
    }
    if (part.children) for (const child of part.children) visit(child);
  };
  visit(description[view.variant] ?? description.root);
}
