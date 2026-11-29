// Native interactive screen-marker layer on the existing attached Play stage.
// Campaign policy still selects safe, non-overlapping plates and finite pooled art.
import {createNativeScreenMarkers3D} from '@egret/engine/webgl2/world3d';
import {NODES} from '../data/map.mjs';
import {nm,getLanguage} from '../i18n.mjs';
import {createMapPlatePool} from '../ui/native-map-plates.mjs';
import {placePlate,armyPlate,plateExtent} from '../ui/native-map-plate-model.mjs';
import {placedRect,selectVisibleMarkers,markerHitArea,mapPlateHudDrop,inside,intersects} from './map-marker-math.mjs';

export function createNativeMapMarkers(host,{camera,sceneCanvas,deferredPlacement=true,onNode,onArmy,onWarning}={}){
  const game=host.game,layer=createNativeScreenMarkers3D({game:game.browser,canvas:game.canvas,sceneCanvas,camera,parent:game.ui,semantics:host.semantics}),records=new Map();
  const pool=createMapPlatePool(host,layer,record=>{
    if(record.type==='place')onNode?.(record.entity);
    else if(record.type==='army')onArmy?.(record.entity);
  },onWarning);
  let closed=false,active=0,visiblePortraits=0;
  const releaseVisual=record=>{
    if(record.visual){pool.give(record.type,record.visual);record.visual=null;}
  };
  function add(type,entity,target,options={}){
    if(closed)throw Error('Realm markers closed');
    const id=type+':'+entity;if(records.has(id))throw Error('Duplicate realm marker '+id);
    const record={id,type,entity,target,offset:options.offset??[0,0,0],maxDistance:options.maxDistance??Infinity,
      label:options.label,enabled:true,visual:null,projected:{x:0,y:0,depth:0,onScreen:false,inFront:false,distance:0}};
    records.set(id,record);
    return {get visible(){return Boolean(record.visual?.visible);},get point(){return record.projected;},
      setVisible(on){record.enabled=Boolean(on);if(!on)releaseVisual(record);},retarget(next){if(record.target!==next){record.target=next;record.visual?.retarget(next);}},
      dispose(){releaseVisual(record);records.delete(id);}};
  }
  function model(record,state,selection,player,sieges,far){
    if(record.type==='place')return placePlate(state,record.entity,selection,player,sieges);
    if(record.type==='army')return armyPlate(state,record.entity,selection,player,far);
    const words=nm(record.label);return {id:record.entity,type:'relief',name:words,words,priority:0,key:getLanguage()+':'+words};
  }
  function update({state,selection,player,visible,distance,showRelief}){
    if(closed)return;
    if(!visible){for(const record of records.values())releaseVisual(record);active=visiblePortraits=0;return;}
    const {screen,safe,scale}=host.metrics(),frame=layer.projectFrame();
    if(!frame||!(scale>0)){for(const record of records.values())releaseVisual(record);active=visiblePortraits=0;return;}
    const viewportHeight=frame.screen.height/frame.unitsPerCssPixel.y;
    const far=distance>170,sieges=new Set(Object.values(state?.armies??{}).map(a=>a.besieging).filter(Boolean));
    const occluders=[...(host.mapOcclusionRects?.()??[])],reservedBottom=Math.max(safe.y,screen.y+host.topInset/scale);
    if(reservedBottom>safe.y)occluders.push({x:safe.x,y:safe.y,width:safe.width,height:reservedBottom-safe.y});
    const candidates=[];
    for(const record of records.values()){
      if(!record.enabled)continue;
      if(record.type==='relief'&&!showRelief)continue;
      if(record.type==='place'){
        const n=NODES[record.entity];if(!n||(n.kind!=='city'&&distance>150)||(n.kind==='city'&&n.size<=2&&distance>230))continue;
      }
      const {target,offset,projected}=record;
      frame.project(target,offset,projected);
      const length=projected.distance;
      if(length>record.maxDistance||!projected.inFront||!projected.onScreen)continue;
      const data=model(record,state,selection,player,sieges,far);if(!data)continue;
      const origin=game.fromStage(projected.x,projected.y),extent=record.visual?.extent(data)??plateExtent(data),passive=record.type==='relief';
      let rect=placedRect(origin,passive?extent:markerHitArea(extent),scale);
      // The short landscape header can cover a label while its town is
      // still in view. Keep the shift bounded and let native overlap/safe
      // selection reject anything which would intersect another control.
      const drop=mapPlateHudDrop(rect,reservedBottom+4/scale,scale,viewportHeight,record.type);
      if(drop===null)continue;
      origin.y+=drop;rect={...rect,y:rect.y+drop};
      candidates.push({id:record.id,record,data,origin,rect,priority:data.priority,distance:length,passive,retained:Boolean(record.visual)});
    }
    const chosen=selectVisibleMarkers(candidates,safe,occluders),ids=new Set(chosen.map(item=>item.id));
    for(const record of records.values())if(!ids.has(record.id))releaseVisual(record);
    const placements=new Map();
    active=visiblePortraits=0;
    for(const item of chosen){
      const {record,data,origin}=item;
      record.visual??=pool.take(record.type);
      const portrait=data.type==='army'&&Boolean(data.portrait)&&visiblePortraits<24;
      if(portrait)visiblePortraits++;
      record.visual.bind(record,data,portrait);
      placements.set(record.visual.marker,{record,point:record.visual.prepare(origin,scale)});
    }
    const actual=[];
    // Commit the final resolved anchor only. A safe-area-adjusted plate must
    // not visit its raw position and then its unchanged final position on every
    // idle world frame, which would invalidate the on-demand interface.
    layer.update(candidates=>{
      const byMarker=new Map(candidates.map(c=>[c.marker,c]));
      // Recheck the real native footprint: late atlas bounds can grow between
      // model estimation and the actual frame. Never cover another control.
      for(const item of chosen){
        const visual=item.record.visual,entry=placements.get(visual.marker),candidate=byMarker.get(visual.marker);
        if(!candidate||!candidate.place(entry.point.x,entry.point.y)){candidate?.hide();continue;}
        const b=candidate.rect,a=game.fromStage(b.x,b.y),z=game.fromStage(b.x+b.width,b.y+b.height),rect={x:a.x,y:a.y,width:z.x-a.x,height:z.y-a.y};
        if(!inside(safe,rect)||occluders.some(x=>intersects(x,rect))||actual.some(x=>intersects(x,rect))){candidate.hide();continue;}
        visual.placed(b);actual.push(rect);active++;
      }
    },{deferredPlacement});
    for(const item of chosen)if(!item.record.visual?.visible)releaseVisual(item.record);
  }
  const api={
    addPlace(id,target,opts){return add('place',id,target,opts);},
    addArmy(id,target,opts){return add('army',id,target,opts);},
    addRelief(id,target,label,opts){return add('relief',id,target,{...opts,label});},
    update,dispose(){if(closed)return;closed=true;for(const r of records.values())releaseVisual(r);records.clear();pool.dispose();layer.dispose();},
    // The public PlayText.ready promises describe the captured visible label
    // revisions, not GPU presentation; diagnostic reads do not rasterize again.
    async textReadySnapshot(){const shown=[...records.values()].filter(r=>r.visual),results=await Promise.all(shown.map(async r=>({id:r.id,...await r.visual.textReady()})));return {markers:results.length,labels:results.reduce((s,x)=>s+x.count,0),ready:results.reduce((s,x)=>s+x.ready,0),aborted:results.reduce((s,x)=>s+x.aborted,0),failed:results.flatMap(x=>x.failed),ids:results.map(x=>x.id)};},
    // Read-only diagnostics for the native screen/interaction acceptance.
    snapshot(){return {records:records.size,visible:active,visiblePortraits,pool:pool.stats(),shown:[...records.values()].filter(r=>r.visual).map(r=>({id:r.id,entity:r.entity,type:r.type,x:r.visual.origin?.x,y:r.visual.origin?.y,bounds:r.visual.stageBounds}))};}
  };
  game.scope.use(api);return api;
}
