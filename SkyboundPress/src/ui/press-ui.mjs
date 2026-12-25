import {padPosition} from '../sim/pad.mjs';
import {Bitmap, Sprite} from '@egret/engine';
import {createBitmapText} from '@egret/engine/bitmapfont';
import {createWorld3DOverlay} from '@egret/engine/webgl2/world3d';
import {createActionControl,createHoverControl} from '@egret/engine/ui';
import {createUiSemantics,semanticBoundsOf} from '@egret/engine/ui/semantics';
import {createBrowserSemantics} from '@egret/engine/web/semantics';
import {face,emblem,paper,ink,dot,gilt} from './woodcut.mjs';
import {textFor} from './i18n.mjs';
import {menus} from './folios.mjs';
import {hud} from './running.mjs';
import {loadSign,prepareSigns,drawSign} from './signs.mjs';
import {overlayBudget} from './surface-budget.mjs';

export async function createPressUI(canvas,dispatch,fail=console.error,warn,compatibility=false) {
  // Reuse the context already opened by the world. A second full-size HUD
  // can exceed a driver limit even when the 3D renderer fits its own target.
  const gl=canvas.getContext('webgl2');
  const {pixelRatio,edge}=overlayBudget(canvas.getBoundingClientRect(),
    gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_VIEWPORT_DIMS),compatibility);
  const overlay=await createWorld3DOverlay(canvas,{
    width:1280,height:720,portrait:{width:450,height:800},fit:'expand',pixelRatio,
    blendSpace:'srgb',passThrough:true,renderMode:'on-demand',webgl2PageBatching:'single-page',
    hover:true,onError:fail,
  });
  const {game}=overlay;
  const font={characters:'0123456789:./×%',fontFamily:'Arial',fontSize:54,fontWeight:700};
  let title,seal,numbers,strip,digits;
  // The bottom edge of a landscape notice is at 15 + 122 + 17 = 154.
  // Reserve a landscape width on portrait starts. Wider resizes keep one stage.
  const stripHeight=160;
  const stripWidth=game.screen.orientation==='landscape'?Math.ceil(game.screen.safe.width)+1:2048;
  try {
    [title,seal,numbers]=await Promise.all([
      loadSign(game,'title.png',{warn}),
      loadSign(game,'seal.png',{warn}),
      game.createGlyphFont(font),
    ]);
    await prepareSigns(game,title,seal);
    // Only the upper readouts change every frame. A narrow, noninteractive
    // second stage keeps the same pixel grid without resolving a phone-sized
    // transparent canvas on each timer tick.
    if(!compatibility&&matchMedia('(pointer: coarse)').matches&&devicePixelRatio>=1.75&&stripWidth>1&&stripWidth*pixelRatio<=edge) {
      try {
        strip=await createWorld3DOverlay(overlay.canvas,{
          width:stripWidth,height:stripHeight,fit:'stretch',pixelRatio,
          blendSpace:'srgb',passThrough:false,renderMode:'on-demand',webgl2PageBatching:'single-page',
          onError:fail,
        });
        strip.canvas.style.pointerEvents='none';
        strip.canvas.style.transformOrigin='0 0';
        strip.canvas.style.visibility='hidden';
        digits=await strip.game.createGlyphFont(font);
      } catch {
        // A device without room for another WebGL context can still use the full HUD.
        await strip?.dispose();
        strip=undefined;
      }
    }
  } catch(err) {
    await overlay.dispose(); throw err;
  }
  let live=true,page,screenKey='',lastMode,vm,enteredAt=0;
  let restoring=false;
  async function restoreSigns() {
    if(restoring||!live)return;
    restoring=true;
    screenKey='';
    try {
      const [nextTitle,nextSeal]=await Promise.all([
        title||loadSign(game,'title.png',{warn}),
        seal||loadSign(game,'seal.png',{warn}),
      ]);
      if(!live)return;
      title=nextTitle;
      seal=nextSeal;
      await prepareSigns(game,title,seal);
    } catch(error) {
      if(live)warn?.(error.message);
    } finally {
      restoring=false;
      screenKey='';
    }
  }
  const semantics=createUiSemantics();
  const projection=game.scope.use(createBrowserSemantics({semantics,canvas:overlay.canvas,
    width:game.screen.width,height:game.screen.height,onError:fail}));
  function publish() {
    semantics.publish();
    projection.sync({width:game.screen.width,height:game.screen.height});
  }
  const change=game.onScreenChange(()=>{screenKey='';if(vm)update(vm);});
  function surface(game,numbers,scope,safe,language) {
    const own=v=>scope.use(v);
    const root=game.stage.addChild(own(new Sprite()));
    root.x=safe.x; root.y=safe.y;
    const active=()=>live&&!scope.signal.aborted;
    const refresh=()=>{if(active())game.invalidate();};
    function group(parent=root,x=0,y=0) {
      const obj=parent.addChild(own(new Sprite()));
      obj.x=x;obj.y=y;
      return obj;
    }
    // Each page owns its own outstanding placements, including after a change of orientation.
    let placing=0;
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
        placing++;
        label.ready.then(()=>{
          placing--;
          if(active()&&requested===str)position();
        }).catch(e=>{if(active()&&requested===str)fail(e);});
      }
      const family=serif?(language==='zh'?'Songti SC':'Georgia'):(language==='zh'?'PingFang SC':'Arial');
      placing++;
      game.createAtlasLabel({scope,text:str,fontFamily:family,fontSize:size,fontWeight:weight,color,locale:language})
        .then(value=>{
          placing--;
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
    return {root,group,label,counter,refresh,active,own,labelsPlaced:()=>placing===0,...textFor(language)};
  }
  function makePage(mode,initial) {
    const scope=game.engine.createScope();
    const {width,height,safe}=game.screen,w=safe.width,h=safe.height;
    const language=vm.settings.language;
    const stage=surface(game,numbers,scope,safe,language);
    const {group,label,refresh,active,own}=stage;
    const nodes=[];
    let commandId=0;
    let focus=initial;
    function bitmap(parent,image,x,y,w) {
      const src=image==='title'?title:seal;
      if(!src)return drawSign(stage,parent,image,x,y,w);
      const obj=parent.addChild(own(new Bitmap(src)));
      obj.x=x;obj.y=y;obj.scaleX=obj.scaleY=w/(image==='title'?1350:256);
      return obj;
    }
    function setFocus(index) {
      if(!nodes.length)return;
      const old=focus;
      focus=(index+nodes.length)%nodes.length;
      nodes[old]?.paint();nodes[focus].paint();
      if(old!==focus)publish();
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
      const activate=()=>{
        if(locked||!active())return;
        if(key==='restoreSigns')void restoreSigns();
        else dispatch(key,value);
      };
      const name=words||(key==='start'?stage.name(value):stage.t('pauseAction'));
      const item=semantics.add({id:mode+'-action-'+commandId++,role:'button',
        onActivate:activate,onFocus:()=>{if(active()&&!locked)setFocus(index);},
        describe:()=>({name,bounds:semanticBoundsOf(obj),disabled:locked,focused:index===focus&&!locked&&mode!=='play'})});
      own({dispose:()=>item.remove()});
      if(!locked){
        nodes.push({activate,paint});
        ctrl=own(createActionControl({input:game.pointer,activation:'releaseInside',target:obj,onActivate:activate,onPressChange:paint}));
        if(game.hover)hover=own(createHoverControl({hover:game.hover,target:obj,onHoverChange:paint}));
      }
      paint();
      if(words)label(obj,words,align?22:w/2+(icon?14:0),h/2,size,paper,w-(primary?72:icon?52:22),align?'left':'center',primary);
      if(icon)emblem(group(obj).graphics,icon,words?26:w/2,h/2,paper);
      return obj;
    }
    const ui={...stage,bitmap,action,w,h,tall:h>w,enteredAt};
    let band;
    if(strip&&mode==='play'&&vm.touch&&w+1<=stripWidth&&w>h) {
      // Both canvases follow the same CSS rectangle. Move whole design units
      // to the compositor and keep fractional inset pixels on the Egret stage.
      const x=Math.floor(safe.x),y=Math.floor(safe.y);
      strip.canvas.style.transform=`translate(${100*x/width}%,${100*y/height}%) scale(${stripWidth/width},${stripHeight/height})`;
      strip.canvas.style.visibility='visible';
      const stripScope=strip.game.engine.createScope();
      own({dispose(){
        strip.canvas.style.visibility='hidden';
        stripScope.dispose();
      }});
      band=surface(strip.game,digits,stripScope,{x:safe.x-x,y:safe.y-y},language);
    }
    const screen=mode==='play'?hud(ui,vm,band):menus(ui,{...vm,missingSign:!title||!seal,restoring});
    if(nodes.length&&focus>=nodes.length)setFocus(0);
    return {
      labelsPlaced:stage.labelsPlaced,update:screen?.update,dispose:()=>scope.dispose(),get focus(){return focus;},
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
      publish();
      game.invalidate();
    }
    page.update?.(next);
  }
  return {update,get labelsPlaced(){return page?.labelsPlaced();},pad:()=>padPosition(game.screen,overlay.canvas.getBoundingClientRect()),command:key=>page?.command(key)??false,async dispose(){
    if(!live)return;
    live=false;change();page?.dispose();await Promise.all([strip?.dispose(),overlay.dispose()]);
  }};
}
