import {padPosition} from '../sim/pad.mjs';
import {Bitmap, Sprite} from '@egret/engine';
import {createBitmapText} from '@egret/engine/bitmapfont';
import {createWorld3DOverlay} from '@egret/engine/webgl2/world3d';
import {createActionControl,createHoverControl} from '@egret/engine/ui';
import {face,emblem,paper,ink,dot,gilt} from './woodcut.mjs';
import {textFor} from './i18n.mjs';
import {menus} from './folios.mjs';
import {hud} from './running.mjs';

export async function createPressUI(canvas,dispatch,fail=console.error) {
  const overlay=await createWorld3DOverlay(canvas,{
    width:1280,height:720,portrait:{width:450,height:800},fit:'expand',pixelRatio:2,
    blendSpace:'srgb',passThrough:true,renderMode:'on-demand',webgl2PageBatching:'single-page',
    hover:true,onError:fail,
  });
  const {game}=overlay;
  let title,seal,numbers;
  try {
    [title,seal,numbers]=await Promise.all([
      game.loadTexture(new URL('../../assets/press/title.png',import.meta.url).href),
      game.loadTexture(new URL('../../assets/press/seal.png',import.meta.url).href),
      game.createGlyphFont({characters:'0123456789:./×%',fontFamily:'Arial',fontSize:54,fontWeight:700}),
    ]);
  } catch(err) {
    await overlay.dispose(); throw err;
  }
  let live=true,page,screenKey='',lastMode,vm,enteredAt=0;
  const change=game.onScreenChange(()=>{screenKey='';if(vm)update(vm);});
  function makePage(mode,initial) {
    const scope=game.engine.createScope();
    const own=v=>scope.use(v);
    const root=game.stage.addChild(own(new Sprite()));
    const safe=game.screen.safe, w=safe.width,h=safe.height;
    root.x=safe.x; root.y=safe.y;
    const language=vm.settings.language;
    const nodes=[];
    const active=()=>live&&!scope.signal.aborted;
    const refresh=()=>{if(active())game.invalidate();};
    let focus=initial;
    function group(parent=root,x=0,y=0) {
      const obj=parent.addChild(own(new Sprite()));
      obj.x=x;obj.y=y;
      return obj;
    }
    function bitmap(parent,image,x,y,w) {
      const src=image==='title'?title:seal;
      const obj=parent.addChild(own(new Bitmap(src)));
      obj.x=x;obj.y=y;obj.scaleX=obj.scaleY=w/(image==='title'?1350:256);
      return obj;
    }
    function label(parent,words,x,y,size,color=ink,width=Infinity,align='center',serif=false,weight=700) {
      const slot=group(parent,x,y);
      let str=String(words),label;
      function position() {
        const b=label.bounds;
        const ratio=Math.min(1,width/Math.max(1,b.width));
        label.display.scaleX=label.display.scaleY=ratio;
        label.display.x=-ratio*(b.x+b.width*(align==='center'?.5:align==='right'?1:0));
        label.display.y=-ratio*(b.y+b.height/2);
        refresh();
      }
      function pending() {
        const requested=str;
        label.ready.then(()=>{if(active()&&requested===str)position();}).catch(e=>{if(active())fail(e);});
      }
      const family=serif?(language==='zh'?'Songti SC':'Georgia'):(language==='zh'?'PingFang SC':'Arial');
      game.createAtlasLabel({scope,text:str,fontFamily:family,fontSize:size,fontWeight:weight,color,locale:language})
        .then(value=>{
          if(!active())return;
          label=value;slot.addChild(value.display);
          if(label.text!==str)label.text=str;
          pending();
        }).catch(e=>{if(active())fail(e);});
      return {slot,set(value){
        if(str===String(value))return;
        str=String(value);
        if(label){label.text=str;pending();}
      }};
    }
    function counter(parent,x,y,size,color=paper,align=.5) {
      const text=own(createBitmapText({...numbers,text:'0',color,letterSpacing:Math.min(0,30-numbers.font.glyph(48).xAdvance)}));
      parent.addChild(text.display);
      const ratio=size/numbers.font.lineHeight;
      text.display.scaleX=text.display.scaleY=ratio;
      text.display.y=y-size/2;
      let last;
      return value=>{
        if(last===value)return;
        text.text=last=String(value);text.display.x=x-align*text.width*ratio;refresh();
      };
    }
    function setFocus(index) {
      if(!nodes.length)return;
      const old=focus;
      focus=(index+nodes.length)%nodes.length;
      nodes[old]?.paint();nodes[focus].paint();
    }
    function action(parent,x,y,w,h,words,key,{primary=false,locked=false,icon,value,size=21,plain=false,align=false}={}) {
      const obj=group(parent,x,y),base=group(obj);
      obj.touchEnabled=!locked;obj.touchChildren=false;obj.hitArea={x:0,y:0,width:w,height:h};
      const index=locked?-1:nodes.length;
      let ctrl,hover;
      const paint=()=>{
        if(!active())return;
        const held=!!ctrl?.pressed;
        obj.y=y+(held?2:0);
        if(icon==='pause') {
          const g=base.graphics;
          g.clear();
          dot(g,w/2,h/2,20,ink,held ? .96 : hover?.hovered ? .8 : .45);
          g.lineStyle(1.4,hover?.hovered?gilt:paper,.9).drawCircle(w/2,h/2,19).lineStyle(0);
        } else face(base.graphics,w,h,{primary,locked,flat:plain,held,hover:hover?.hovered,focused:focus===index&&!locked&&mode!=='play'});
        refresh();
      };
      if(!locked){
        const activate=()=>{if(active())dispatch(key,value);};
        nodes.push({activate,paint});
        ctrl=own(createActionControl({input:game.pointer,activation:'releaseInside',target:obj,onActivate:activate,onPressChange:paint}));
        if(game.hover)hover=own(createHoverControl({hover:game.hover,target:obj,onHoverChange:paint}));
      }
      paint();
      if(words)label(obj,words,align?22:w/2+(icon?14:0),h/2,size,paper,w-(primary?72:icon?52:22),align?'left':'center',primary);
      if(icon)emblem(group(obj).graphics,icon,words?26:w/2,h/2,paper);
      return obj;
    }
    const ui={root,group,label,counter,bitmap,action,w,h,tall:h>w,refresh,enteredAt,...textFor(language)};
    const screen=mode==='play'?hud(ui,vm):menus(ui,vm);
    if(nodes.length&&focus>=nodes.length)setFocus(0);
    return {
      update:screen?.update,dispose:()=>scope.dispose(),get focus(){return focus;},
      command(key) {
        if(!nodes.length||mode==='play')return false;
        if(key==='confirm'){nodes[focus]?.activate();return true;}
        if(!['left','right','up','down'].includes(key))return false;
        // Book entries are contiguous, then the Back button. In a partial
        // row a column step must land on the last open entry or on Back.
        const back=nodes.length-1;
        if(screen?.cols&&(key==='up'||key==='down')){
          const cols=screen.cols;
          if(key==='down'){
            if(focus===back)setFocus(0);
            else if(Math.floor(focus/cols)===Math.floor((back-1)/cols))setFocus(back);
            else setFocus(Math.min(back-1,focus+cols));
          }else setFocus(focus===back?back-1:focus<cols?back:focus-cols);
        }else setFocus(focus+(['left','up'].includes(key)?-1:1));
        return true;
      },
    };
  }
  function update(next) {
    if(!live)return;
    vm=next;
    const mode=vm.mode==='fall'?'play':vm.mode;
    const key=mode+'/'+vm.settings.language+'/'+Number(vm.touch)+'/'+vm.s.course.index+'/'+Number(vm.warning)
      +'/'+(mode==='title'?Number(vm.canContinue):mode==='book'?vm.unlocked:0);
    if(screenKey!==key){
      const index=mode===lastMode?page?.focus??0:mode==='book'?vm.unlocked:0;
      if(mode!==lastMode)enteredAt=vm.time;
      page?.dispose();
      screenKey=key; lastMode=mode;
      page=makePage(mode,index);
      game.invalidate();
    }
    page.update?.(next);
  }
  return {update,pad:()=>padPosition(game.screen,overlay.canvas.getBoundingClientRect()),command:key=>page?.command(key)??false,async dispose(){
    if(!live)return;
    live=false;change();page?.dispose();await overlay.dispose();
  }};
}
