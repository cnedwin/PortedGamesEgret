// Native trip ticket. It borrows the route panel's corner instead of pausing
// the convoy or obscuring the road. Only the numbers use the moving bitmap HUD.
import { DisplayObjectContainer, Sprite } from '@egret/engine';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { INK, PAPER, SAFFRON, SANS, TURQUOISE } from './kit.mjs';
import { glyph } from './engraving.mjs';
import { PAY, REQUIRED, DROP_SPEED, COAST_METRES, product } from '../play/haul.mjs';

export async function createHaulPanel({ root, scope, kit, semantics, parent, english:en, touch, bitmap, onChoose }) {
  const box = root.addChild(scope.use(new DisplayObjectContainer()));
  const sprite = () => box.addChild(scope.use(new Sprite()));
  const plate = sprite().graphics;
  box.visible = false;
  plate.beginLinearGradientFill(0,0,272,0,[
    {offset:0,color:INK,alpha:.98},{offset:1,color:0x1a4343,alpha:.93}
  ]).drawRoundRect(0,0,272,106,9).endFill();
  glyph(plate, 'crate', 18, 17, SAFFRON, .74);
  const button = (mode, x, title, n) => {
    const text = (touch ? '' : n + '  ') + title + ' +' + PAY[mode];
    return kit.button({ container:box, text, sub:' ', x, y:31, width:129, small:true,
      name:title, onActivate:()=>onChoose(mode) });
  };
  const [header, detail, gentle, rush] = await Promise.all([
    kit.label(box,'',{ x:36, y:4, maxWidth:228, size:19, weight:700, color:SAFFRON }),
    kit.label(box,'',{ x:12, y:38, maxWidth:166, size:18, family:SANS, color:PAPER }),
    button('gentle',5,en?'Steady':'稳送',1),
    button('rush',138,en?'Express':'快送',2)
  ]);
  const figure = bitmap(box, '', 187, 33, 175, .46);
  const bed = sprite(), meter = sprite();
  bed.graphics.beginFill(PAPER,.25).drawRoundRect(12,78,248,7,3).endFill();
  meter.x=12; meter.y=78;
  meter.graphics.beginFill(TURQUOISE).drawRoundRect(0,0,248,7,3).endFill();
  const expiry = sprite();
  expiry.x = 8; expiry.y = 101;
  expiry.graphics.beginFill(SAFFRON).drawRect(0,0,256,3).endFill();
  let lastTitle='', lastDetail='', lastDigits='', enabled, lastOrder, phase, cue, clock;
  function showButtons(on) {
    if(enabled === on) return;
    enabled=on;
    for (const choice of [gentle,rush]) {
      choice.root.visible=on;
      choice.setEnabled(on);
    }
    expiry.visible=on;
    detail.display.visible=figure.display.visible=bed.visible=meter.visible=!on;
  }
  showButtons(false);
  kit.own(semantics.add({
    id:'hud-haul', parent, role:'status', describe:()=>({
      name:[lastTitle,lastDetail,lastDigits].filter(Boolean).join(' · '),
      hidden:!root.visible || !box.visible, bounds:semanticBoundsOf(box)
    })
  }));
  function draw(o,s,timed=false) {
    const offer=o?.phase==='offer', loading=o?.phase==='loaded';
    const active=offer || loading || o?.phase==='running';
    box.visible=active;
    showButtons(offer);
    if (!active) return false;
    const quick=o.mode==='rush';
    // The progress gauge keeps draw topology and its texture at every speed.
    if (offer) expiry.scaleX=Math.max(0,(o.start-o.peak)/(o.start-o.open));
    else {
      const metres=Math.ceil(Math.max(0,(loading?o.start:o.end)-s));
      const digits=!loading && quick ?
        '0:' + String(Math.max(0,Math.ceil(o.limit-o.elapsed))).padStart(2,'0') : metres + 'm';
      if (digits!==lastDigits) figure.text=lastDigits=digits;
      meter.scaleX=Math.min(1,loading?(o.peak-o.open)/(o.start-o.open):
        quick?(o.cue==='handoff'?o.coast/COAST_METRES:(o.peak-o.start)/(o.end-o.start)):o.good/((o.end-o.start)*REQUIRED));
    }
    if (lastOrder===o && phase===o.phase && cue===o.cue && clock===timed) return true;
    lastOrder=o; clock=timed; phase=o.phase; cue=o.cue;
    const productName=product(o,en), slow=(en?'Max ':'限速 ')+o.cap+' km/h';
    const deadline=o.limit+(en?' s · brake':' 秒 · 减速交');
    let title, prompt='';
    if(offer){
      title=productName+(timed?(en?' · Main timer on':' · 药材计时中'):(en?' · Optional pickup':' · 可选捎货'));
      lastDigits='';
      void gentle.setSub(slow);
      void rush.setSub(deadline);
    }else{
      title=(quick?(en?'Express':'快送'):(en?'Steady':'稳送'))+' · '+productName+'  +'+PAY[o.mode];
      if(loading) prompt=en?'Pickup ahead':'前方自动装货';
      else if(o.cue==='road') prompt=en?'Regain traction':'回到路面稳住车';
      else if(quick){
        if(o.cue==='race') prompt=en?'Slow at drop':'交货前减速';
        else if(o.cue==='handoff') prompt=(en?'Hold steady ':'稳行交货 ')+COAST_METRES+' m';
        else prompt=(o.cue==='brake'?(en?'Brake':'减速'):(en?'Drop':'交货'))+' 4–'+DROP_SPEED+' km/h';
      }else prompt=o.cue==='brake'?(en?'Brake ≤ ':'减至 ≤ ')+o.cap+' km/h':
        (REQUIRED*100)+(en?'% at ≤ ':'% 路程 ≤ ')+o.cap+' km/h';
    }
    if(title!==lastTitle) void header.set(lastTitle=title);
    if(prompt!==lastDetail) void detail.set(lastDetail=prompt);
    return true;
  }
  return { box, draw };
}
