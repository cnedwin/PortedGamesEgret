// Standalone native menu controller. Data, settings and gameplay remain with the host.
import {Bitmap} from '@egret/engine';
import {createOrigins} from './origins.mjs';
import {openBirth,paintBirth,birthPaperStatus} from './birth-view.mjs';
import {createUiScreenStack} from '@egret/engine/ui';
import {palette,finishView,drawIcon,fitDecoration,preparePaintings} from './theme.mjs';
import {fretwork,lozenge,wingedSun,cloud} from './inkwork.mjs';
import {createShellWords,localized} from './words.mjs';
import {
  buildTitle,buildSettings,buildHelp,buildSaves,buildConfirm,preparationPolicy,preparationStatus,preparationRatio,
  normalizeSlots,slotCopy,saveRows,normalizeVisualOptions,optionWords,DEFAULT_VISUAL_OPTIONS,DEFAULT_HELP
} from './screens.mjs';

// Convert the portable screen cancellation signal to one supported by browser APIs.
function abortFor(context) {
  const abort=new AbortController();
  if(context.signal.aborted)abort.abort(context.signal.reason);
  else context.signal.addEventListener('abort',()=>abort.abort(context.signal.reason),{once:true});
  return abort.signal;
}
export function createRpgFrontEnd(game,{
  state=()=>({}),actions={},words=createShellWords(),art,artAspect=1.5,onArtworkError=()=>{},onTitlePrepared,branding={},showPreparation=true,confirmCopy,
  visualOptions=DEFAULT_VISUAL_OPTIONS,helpSections=DEFAULT_HELP,onError=()=>{},idPrefix='front'
}={}) {
  preparePaintings(game);
  const read=()=>((typeof state==='function'?state():state)??{});
  const options=normalizeVisualOptions(visualOptions);
  const views=new Map();
  const report=error=>{try{onError(error)}catch{/* Diagnostics cannot break a screen. */}};
  const stack=createUiScreenStack({onError:report});
  let disposed=false,titleBusy=false,titleStatus='';
  const available=key=>typeof actions[key]==='function';
  const t=(key,values)=>words.text(key,values);
  const tx=key=>({text:()=>t(key)});
  const screenId=name=>idPrefix+'-'+name;
  let refreshScript;
  function dimContinue(view){
    if(!view||showPreparation)return;
    const canContinue=preparationPolicy(read().preparation).ready&&read().canContinue&&!titleBusy&&available('continueGame');
    view.get('continue').alpha=canContinue ? 1 : .59;
  }
  function refresh(){
    refreshScript?.();
    dimContinue(views.get('title'));
    for(const view of views.values())view.refresh();
    game.invalidate?.();
  }
  function open(screen){
    if(disposed)return Promise.resolve(undefined);
    const pending=stack.open(screen);
    void pending.catch(report);
    return pending;
  }
  // A stack modal deactivates its page; some hosts forget the saved native
  // focus when two independent state machines (stack + view) close it.
  // Restore the opener only after the stack has made the title active again.
  function openFromTitle(screen,opener){
    const restore=()=>{
      if(!disposed&&stack.active===title){
        views.get('title')?.focus(opener);
        game.invalidate?.();
      }
    };
    return open(screen).then(result=>{restore();return result},error=>{restore();throw error});
  }
  const dismiss=()=>{void stack.back().catch(report)};
  // A rotation creates new native nodes, while resizing in the same orientation
  // retains them. Borrow each image once per host across both kinds of changes.
  let landscape,calligraphy;
  function installArt(view){
    const mark=view.get('title-script'),fallback=view.get('title-name');
    let picture,brush,requested=false;
    const current=()=>!disposed&&!mark.isDisposed&&view.get('title-script')===mark;
    const failure=error=>{
      if(current()){try{onArtworkError(error)}catch{/* Optional images keep the native title. */}}
    };
    const layer=art?view.get('title-art-holder'):undefined;
    function placeLandscape(width,height){
      const upright=height>width;
      const scale=width/game.safe.width;
      const fullWidth=game.screen.width*scale,fullHeight=game.screen.height*scale;
      const left=(game.screen.x-game.safe.x)*scale,top=(game.screen.y-game.safe.y)*scale;
      if(picture){
        const fitted=Math.max(fullWidth,(upright?fullHeight*.79:fullHeight)*artAspect);
        picture.scaleX=picture.scaleY=fitted/picture.naturalWidth;
        const rise=picture.naturalHeight*picture.scaleY;
        // Hold the traveller at the right third, preserving the hat and the
        // mountain ledge even in an extra-wide phone crop.
        picture.x=upright?width*.55-fitted*.66:Math.min(left,Math.max(left+fullWidth-fitted,width*.67-fitted*.66));
        const menuTop=view.rect(showPreparation?'data-status':'new').y-view.rect('title-wash').y;
        const lift=Math.min(height*.06,Math.max(0,height*.585-menuTop+9));
        picture.y=upright?top-lift:Math.min(top,Math.max(top+fullHeight-rise,height*.53-rise*.59));
      }
      return {left,top,fullWidth,fullHeight,upright};
    }
    fitDecoration(view,'title-wash',(g,width,height)=>{
      const {left,top,fullWidth,fullHeight,upright}=placeLandscape(width,height);
      const stop=(offset,alpha,color=palette.night)=>({offset,alpha,color});
      const wash=stops=>g.beginLinearGradientFill(0,top,0,top+fullHeight,stops)
        .drawRect(left,top,fullWidth,fullHeight).endFill();
      if(upright)wash([stop(0,.97),stop(.22,.62,palette.deep),stop(.38,.05),stop(.52,0),stop(.68,.9),stop(.72,1),stop(1,1)]);
      else{
        g.beginLinearGradientFill(left,0,left+fullWidth,0,[
          stop(0,.96),stop(.23,.79,palette.deep),stop(.45,.34),stop(.63,.02),stop(.85,0),stop(1,.25)
        ]).drawRect(left,top,fullWidth,fullHeight).endFill();
        wash([stop(0,.22),stop(.27,0),stop(.66,0),stop(.9,.59),stop(1,.91)]);
      }

    });
    if(art){
      landscape??=game.browser.loadTexture(art);
      void landscape.then(lease=>{
        if(!current())return;
        picture=new Bitmap(lease);
        picture.touchEnabled=false;
        const {width,height}=view.rect('title-wash');
        placeLandscape(width,height);
        layer.addChild(picture);
        game.invalidate?.();
      }).catch(failure);
    }
    const placeBrush=()=>{
      if(!brush)return;
      const {width,height,y}=view.rect('title-script');
      // A landscape browser with both toolbars can leave less vertical
      // space than the title column. Keep the first strokes inside the safe area.
      const inset=Math.min(height*.45,Math.max(0,12+view.rect('title-wash').y-y));
      const scale=Math.min(width/brush.naturalWidth,(height-inset)/brush.naturalHeight);
      brush.scaleX=brush.scaleY=scale;
      brush.x=(width-brush.naturalWidth*scale)/2;
      brush.y=inset+(height-inset-brush.naturalHeight*scale)/2;
    };
    fitDecoration(view,'title-script',placeBrush);
    refreshScript=()=>{
      if(!current())return;
      const matches=!branding.scriptLanguage||words.language===branding.scriptLanguage;
      // Play updates the holder's visibility during layout. Toggle the borrowed
      // bitmap itself so that an English resize cannot reveal both titles.
      if(brush)brush.visible=matches;
      fallback.alpha=brush&&matches?0:1;
      if(!matches||!branding.script||requested)return;
      requested=true;
      calligraphy??=game.browser.loadTexture(branding.script);
      void calligraphy.then(lease=>{
        if(!current())return;
        brush=new Bitmap(lease);
        brush.touchEnabled=false;
        mark.addChild(brush);
        placeBrush();refreshScript();
        game.invalidate?.();
      }).catch(failure);
    };
    fitDecoration(view,'title-name',(g,w)=>{
      const x=w/2;
      wingedSun(g,x-5,-19,13,palette.red,palette.gold);
      for(const side of [-1,1])cloud(g,x+side*91,-15,-side*.84,palette.gold,.74);
    });
    refreshScript();
    fitDecoration(view,'title-verse',(g,width,h)=>{
      const edge=Math.max(0,(width-302)/2);
      if(edge<7)return;
      for(const side of [1,-1]){
        const x=side===1?0:width;
        g.lineStyle(.8,palette.gold,.65).moveTo(x,h/2).lineTo(x+side*edge,h/2).lineStyle();
        lozenge(g,x+side*edge,h/2,2.6,palette.gold,.92);
      }
    });
    for(const [key,icon] of [[showPreparation?'data':'load',showPreparation?'archive':'book-marked'],['settings','settings'],['help','book-open']]){
      fitDecoration(view,key,(g,w)=>{
        const cx=w/2,cy=32;
        drawIcon(g,icon,cx,cy,29,palette.cream,1.7);
      });
    }
  }
  function viewFor(name,description,bind,initialFocus){
    const view=game.show(description,{
      state:read,bind,gamepad:true,...(description.modal?{initialFocus,dismiss}:{}),
      built(v){
        finishView(v,description,bind);
        if(name==='birth')paintBirth(game,v,actions.portrait,bind['hero-name'].tap);
        if(name==='title'){installArt(v);dimContinue(v)}
        else fitDecoration(v,'front-page',(g,w,h)=>{
          g.beginLinearGradientFill(0,0,0,h,[
            {offset:0,color:0x59311b,alpha:.26},{offset:.18,color:palette.deep,alpha:.15},
            {offset:.75,color:palette.night,alpha:.18},{offset:1,color:0x100f0a,alpha:.68}
          ]).drawRect(0,0,w,h).endFill();
          fretwork(g,w,h,palette.gold,{inset:5,arm:26,alpha:.8,rule:true});
        });
      }
    });
    views.set(name,view);
    const handle={
      show(){view.show()},hide(){view.hide()},cover(){view.cover()},reveal(){view.reveal()},
      activate(){view.activate()},deactivate(){view.deactivate()},
      close(){if(name==='title')refreshScript=undefined;views.delete(name);view.close();game.invalidate?.()}
    };
    return {view,handle};
  }
  function invoke(action,...args){
    try{return Promise.resolve(actions[action](...args))}
    catch(error){return Promise.reject(error)}
  }
  function titleRun(action,context){
    if(disposed||titleBusy||!available(action)||context.signal.aborted)return;
    titleBusy=true;titleStatus='status.busy';refresh();
    const signal=abortFor(context);
    // Invoke at the actual user activation, not a Promise continuation: file
    // pickers and audio unlock can require the browser's gesture.
    async function begin(){
      if(action!=='newGame'||!available('readHero'))return invoke(action,{signal});
      const hero=await invoke('readHero',{signal});
      if(signal.aborted)return;
      const draft=createOrigins(hero);
      titleStatus='';refresh();
      let retry=false;
      while(!signal.aborted&&!disposed){
        const selected=await openFromTitle({
          id:screenId('birth'),layer:'modal',
          open:context=>openBirth({game,draft,retry,words,viewFor,context})
        },'new');
        if(!selected||signal.aborted||disposed)return;
        try{return await invoke('newGame',{signal,hero:selected});}
        catch(error){
          // A denied write must neither grant a fresh slot nor roll a new
          // character. Only another explicit departure can retry the write.
          if(signal.aborted||disposed)return;
          report(error);
          retry=true;
        }
      }
    }
    void begin().then(result=>{
      if(!signal.aborted)titleStatus=result===false?'status.failed':'';
    },error=>{
      if(!signal.aborted){titleStatus='status.failed';report(error)}
    }).finally(()=>{
      titleBusy=false;if(!disposed)refresh();
    });
  }
  let beginNew;
  const title={
    id:screenId('title'),layer:'page',back:'none',
    open(context){
      const ready=()=>preparationPolicy(read().preparation).ready;
      const task=callback=>()=>titleRun(callback,context);
      const modal=(screen,opener)=>()=>{void openFromTitle(screen,opener).catch(report)};
      const bind={
        'title-name':{text:()=>localized(branding.name,words,t('title.name'))},
        'title-subtitle':{text:()=>localized(branding.subtitle,words,t('title.subtitle'))},
        continue:{...tx('title.continue'),visible:()=>!!read().canContinue||!!read().needsRecovery,disabled:()=>!ready()||!read().canContinue||titleBusy||!available('continueGame'),tap:task('continueGame')},
        new:{...tx('title.new'),disabled:()=>!ready()||titleBusy||!available('newGame'),
          tap:()=>{
            if(read().canContinue||read().confirmNew||read().needsRecovery)void openFromTitle(confirm,'new').then(answer=>{if(answer)titleRun('newGame',context)},report);
            else titleRun('newGame',context);
          }},
        load:{...tx('title.load'),disabled:()=>!ready()||titleBusy,tap:modal(saves,'load')},
        settings:{...tx('title.settings'),tap:modal(settings,'settings')},
        help:{...tx('title.help'),tap:modal(help,'help')},
        'data-status':{text:()=>titleStatus&&!read().preparation?.blocked?t(titleStatus):
          localized(read().notice,words,showPreparation?preparationStatus(words,read().preparation):'')},
        'data-progress':{visible:()=>!read().preparation?.blocked,value:()=>preparationRatio(read().preparation)??0,label:()=>t('prep.progress')},
        data:{...tx('title.data'),visible:()=>!read().preparation?.blocked,disabled:()=>!available('openData')||titleBusy,tap:task('openData')},
        retry:{...tx('action.retry'),visible:()=>preparationPolicy(read().preparation).retry,disabled:()=>!preparationPolicy(read().preparation).retry||!available('retryPreparation')||titleBusy,tap:task('retryPreparation')},
        // Cancellation must be independent of the pending preparation operation.
        cancel:{...tx('action.cancel'),visible:()=>preparationPolicy(read().preparation).cancel,disabled:()=>!preparationPolicy(read().preparation).cancel||!available('cancelPreparation'),
          tap:()=>{void invoke('cancelPreparation',{signal:abortFor(context)}).then(refresh,report)}}
      };
      beginNew=bind.new.tap;
      if(showPreparation)for(const key of ['menu-title','new','continue','load'])delete bind[key];
      if(!showPreparation)for(const key of ['data-progress','data','retry','cancel'])delete bind[key];
      for (const name of ['settings','help',showPreparation?'data':'load']) {
        const label=bind[name].text;
        delete bind[name].text;
        bind[name].label=label;
        bind[name+'-caption']={text:label};
      }
      const {view,handle}=viewFor('title',buildTitle({words,art,branding,showPreparation,hasSave:!!read().canContinue}),bind);
      // The public PlayView exposes text revisions for the caption labels,
      // while the enclosing tool panels carry only semantics. Artwork leases
      // are shared with installArt; missing paintings retain their native wash.
      if(onTitlePrepared){
        const labels=['title-name','title-subtitle','settings-caption','help-caption',
          ...(showPreparation?['data-caption','cancel','retry']:['load-caption','new','continue'])];
        const revisions=labels.flatMap(name=>{
          const revision=view.textReady(name);
          return revision&&view.shows(name)?[revision]:[];
        });
        void Promise.allSettled([landscape,calligraphy,...revisions]).then(()=>{
          if(disposed||views.get('title')!==view)return;
          onTitlePrepared();
          game.invalidate();
        }).catch(report);
      }
      if(!showPreparation && !globalThis.matchMedia?.('(pointer: coarse)').matches) view.focus(ready()&&read().canContinue&&available('continueGame')?'continue':ready()&&available('newGame')?'new':'settings');
      return handle;
    }
  };
  const settings={
    id:screenId('settings'),layer:'modal',
    open(context){
      const previous=read().preferences??{};
      const draft={...previous,visual:options.some(o=>o.id===previous.visual)?previous.visual:options[0].id,
        sound:previous.sound!==false,language:previous.language==='en'?'en':words.language};
      let busy=false,status='',view;
      const changed=()=>{view?.refresh();game.invalidate?.()};
      const signal=abortFor(context);
      const bind={
        'dialog-heading':tx('settings.heading'),'visual-heading':tx('settings.visual'),
        sound:{...tx('settings.sound'),checked:()=>draft.sound,disabled:()=>busy,tap:()=>{draft.sound=!draft.sound;changed()}},
        'language-heading':tx('settings.language'),'settings-status':{text:()=>status?t(status):''},
        back:{...tx('action.back'),tap:()=>context.close()},
        apply:{...tx('action.apply'),disabled:()=>busy||!available('applySettings'),tap:()=>{
          if(busy)return;busy=true;status='settings.applying';changed();
          void invoke('applySettings',{...draft},{signal}).then(result=>{
            if(signal.aborted)return;
            if(result===false){status='status.failed';return}
            words.setLanguage(draft.language);
            if(result?.persisted===false){status='settings.notSaved';refresh();return}
            refresh();context.close(true);
          },error=>{if(!signal.aborted){status='status.failed';report(error)}})
            .finally(()=>{busy=false;if(!signal.aborted)changed()});
        }}
      };
      for(const option of options)bind[option.name]={
        text:()=>optionWords(option,words),label:()=>optionWords(option,words)+(draft.visual===option.id?' · '+t('action.chosen'):''),disabled:()=>busy,
        color:()=>draft.visual===option.id?palette.jadeActive:palette.card,tap:()=>{draft.visual=option.id;changed()}
      };
      for(const lang of ['zh','en'])bind['language-'+lang]={
        ...tx('settings.'+lang),label:()=>t('settings.'+lang)+(draft.language===lang?' · '+t('action.chosen'):''),disabled:()=>busy,
        color:()=>draft.language===lang?palette.jadeActive:palette.card,tap:()=>{draft.language=lang;changed()}
      };
      const made=viewFor('settings',buildSettings({words,visualOptions}),bind,'visual-'+draft.visual);
      view=made.view;return made.handle;
    }
  };
  const help={
    id:screenId('help'),layer:'modal',
    open(context){
      const bind={'dialog-heading':tx('help.heading'),back:{...tx('action.back'),tap:()=>context.close()}};
      helpSections.forEach((section,i)=>{
        bind['help-heading-'+i]={text:()=>localized(section.label,words,section.heading?t(section.heading):'')};
        section.lines.forEach((line,j)=>{bind['help-line-'+i+'-'+j]={text:()=>typeof line==='string'?t(line):localized(line,words)}});
      });
      return viewFor('help',buildHelp({words,sections:helpSections}),bind,'back').handle;
    }
  };
  const saves={
    id:screenId('saves'),layer:'modal',
    open(context){
      const signal=abortFor(context);
      let view,slotList=[],busy=false,loading=false,status='saves.loading';
      const changed=()=>{view?.refresh();game.invalidate?.()};
      function run(action,...args){
        if(busy||signal.aborted||!available(action))return;
        busy=true;status='status.busy';changed();
        void invoke(action,...args,{signal}).then(result=>{
          if(signal.aborted)return;
          if(result===false){status='status.failed';return}
          if(action==='loadSave'){context.close(true);return}
          // Import cancellation leaves the list unchanged and open.
          if(result===undefined||result===null)status=slotList.length?'':'saves.empty';
          else load();
        },error=>{if(!signal.aborted){status='status.failed';report(error)}})
          .finally(()=>{busy=false;if(!signal.aborted)changed()});
      }
      function rows(){
        if(signal.aborted)return;
        const bind=Object.fromEntries(slotList.map(slot=>[slot.name,{
          label:()=>slotCopy(slot,words).complete,disabled:()=>!slot.eligible||busy||loading||!available('loadSave'),
          tap:()=>run('loadSave',slot)
        }]));
        view.replaceChildren('save-rows',saveRows(words,slotList),bind);changed();
      }
      function load(){
        if(signal.aborted)return;
        status='saves.loading';loading=true;changed();
        const pending=available('readSlots')?invoke('readSlots',{signal}):Promise.resolve(read().slots??[]);
        void pending.then(result=>{
          if(signal.aborted)return;
          slotList=normalizeSlots(result);status=slotList.length?'':'saves.empty';rows();
        }).catch(error=>{if(!signal.aborted){status='saves.error';report(error)}})
          .finally(()=>{loading=false;if(!signal.aborted)changed()});
      }
      const made=viewFor('saves',buildSaves({words}),{
        'dialog-heading':tx('saves.heading'),'saves-status':{text:()=>status?t(status):''},
        back:{...tx('action.back'),tap:()=>context.close()},
        import:{...tx('saves.import'),disabled:()=>busy||loading||!available('importSave'),tap:()=>run('importSave')}
      },'back');
      view=made.view;load();return made.handle;
    }
  };
  const confirm={
    id:screenId('confirm'),layer:'modal',
    open(context){
      return viewFor('confirm',buildConfirm({words,confirmCopy}),{
        'dialog-heading':tx('confirm.heading'),
        'confirm-line-1':{text:()=>localized(confirmCopy?.line1,words,t('confirm.explain.1'))},
        'confirm-line-2':{text:()=>localized(confirmCopy?.line2,words,t('confirm.explain.2'))},
        back:{...tx('action.back'),tap:()=>context.close(false)},
        'confirm-new':{...tx('confirm.new'),tap:()=>context.close(true)}
      },'back').handle;
    }
  };
  return {
    beginNew(){if(!disposed&&!titleBusy&&stack.active===title&&preparationPolicy(read().preparation).ready)beginNew?.();},
    stack,words,refresh,openTitle:()=>open(title),openSettings:()=>openFromTitle(settings,'settings'),
    openHelp:()=>openFromTitle(help,'help'),openSaves:()=>openFromTitle(saves,'load'),closeTitle:()=>stack.closeAll(),
    birthPaperStatus:()=>views.has('birth')&&birthPaperStatus(views.get('birth')),
    back:()=>stack.back(),getView:name=>views.get(name),
    setLanguage(language){words.setLanguage(language);refresh()},
    async dispose(){if(disposed)return;disposed=true;await stack.dispose()}
  };
}
