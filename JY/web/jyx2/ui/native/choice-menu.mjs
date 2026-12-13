// Generic native RPG choice, inventory and team UI. The caller owns every
// record, action, result, translation, image and gameplay constraint.
import {createUiScreenStack} from '@egret/engine/ui';
import {Bitmap,createTexture,createAssetType,createAssetRef,isTexture} from '@egret/engine';
import {palette as C,skin,displayFont,finishView,fitDecoration,layerBehind,drawIcon} from './theme.mjs';

const COPY={
  en:{all:'All',filter:'Categories',category:'Category',back:'Back',previous:'Previous',next:'Next',
    page:'Page',empty:'No matching choices',yes:'Yes',no:'No',proceed:'Proceed?',team:'Select team',
    allTeam:'Toggle all',confirm:'Confirm team',selected:'Selected',inventory:'Inventory',use:'Use',
    unnamed:'Unnamed choice',count:'Selected',choices:'Choices'},
  zh:{all:'全部',filter:'分類',category:'類別',back:'返回',previous:'上一頁',next:'下一頁',
    page:'頁',empty:'沒有符合條件的選項',yes:'是',no:'否',proceed:'是否繼續？',team:'選擇隊伍',
    allTeam:'全選／取消',confirm:'確認隊伍',selected:'已選擇',inventory:'行囊',use:'使用',
    unnamed:'未命名選項',count:'已選',choices:'選項'}
};
export function choiceLabels(language='zh',overrides={}) {
  return {...COPY[language==='en'?'en':'zh'],...overrides};
}
const str=value=>value===undefined||value===null?'':String(value);
const trim=(value,budget)=>{
  let width=0,out='';
  for(const ch of str(value).replace(/\s+/gu,' ')){
    const cost=/[\x20-\x7e]/u.test(ch)?0.56:1;
    if(width+cost>budget)return out.trimEnd()+'…';
    width+=cost;out+=ch;
  }
  return out;
};
function wrap(value,budget,limit=6){
  const lines=[];let width=0,out='';
  const cost=token=>Array.from(token).reduce((sum,ch)=>sum+(/[\x20-\x7e]/u.test(ch)?0.56:1),0);
  // Keep ordinary Latin tokens together when possible; CJK and overlong
  // identifiers still break by character inside the bounded native label box.
  const tokens=str(value).replace(/\s+/gu,' ').match(/[a-z0-9][a-z0-9'_-]*|\s+|./giu)??[];
  const emit=()=>{if(out.trim())lines.push(out.trim());out='';width=0};
  for(const token of tokens){
    if(lines.length>=limit)break;
    const tokenWidth=cost(token);
    const pieces=tokenWidth>budget?Array.from(token):[token];
    for(const piece of pieces){
      if(lines.length>=limit)break;
      const pieceWidth=cost(piece);
      if(width+pieceWidth>budget)emit();
      if(lines.length>=limit)break;
      if(!out&&piece.trim()==='')continue;
      out+=piece;width+=pieceWidth;
    }
  }
  if(lines.length>=limit){lines[limit-1]=trim(lines[limit-1]+'…',budget);return lines}
  emit();return lines;
}
const collect=(value,keys)=>keys.map(k=>str(value[k])).filter(Boolean).join(' · ');
export function normalizeChoiceRows(rows,{portraitUrl,itemIconUrl,fallbackImageUrl}={}) {
  if(!Array.isArray(rows))throw new TypeError('choice rows must be an array');
  return rows.map((row,index)=>{
    if(!row||typeof row!=='object')throw new TypeError('choice row must be a record');
    const name='choice-'+index;
    const image=typeof row.icon==='string'&&row.icon?row.icon:
      row.portrait&&row.headId!==undefined?portraitUrl?.(row.headId):
      row.dataset?.itemId!==undefined?itemIconUrl?.(row.dataset.itemId):undefined;
    return {...row,name,rowIndex:index,title:str(row.title??row.label),label:str(row.label??row.title),
      detail:str(row.detail),trailing:str(row.trailing),description:str(row.description),
      image:typeof image==='string'&&image?image:undefined,
      fallbackImage:row.fallbackIcon??fallbackImageUrl?.(row),disabled:row.disabled===true};
  });
}
export function choiceFilters(rows,labels,provided) {
  const choices=provided??[...new Map(rows.filter(row=>row.itemType!==undefined)
    .map(row=>[row.itemType,{type:row.itemType,label:labels.category+' '+str(row.itemType)}])).values()];
  const seen=new Set();
  const filters=[{name:'filter-all',type:undefined,label:labels.all}];
  for(const entry of choices){
    if(entry?.type===undefined||seen.has(entry.type))continue;
    seen.add(entry.type);
    filters.push({name:'filter-'+(filters.length-1),type:entry.type,label:str(entry.label)||labels.category+' '+str(entry.type)});
  }
  if(filters.length>8)throw new RangeError('At most eight visible filters; supply grouped categories through the host');
  return filters;
}
export function choicePage(rows,{filter,page=0,size=24}={}) {
  if(!Number.isSafeInteger(size)||size<1||size>48)throw new RangeError('choice page size must be between 1 and 48');
  // Explicit host actions can remain available independently of inventory tabs.
  const filtered=filter?.type===undefined?rows:rows.filter(row=>row.alwaysVisible===true||Object.is(row.itemType,filter.type));
  const pages=Math.max(1,Math.ceil(filtered.length/size));
  const current=Math.max(0,Math.min(pages-1,Math.trunc(page)||0));
  return {rows:filtered.slice(current*size,(current+1)*size),page:current,pages,total:filtered.length};
}
export function createTeamSelection(rows,{initial=[],minimum=1}={}) {
  const valid=rows.filter(row=>!row.disabled),allowed=new Set(valid.map(row=>row.value));
  if(!Number.isSafeInteger(minimum)||minimum<0||minimum>valid.length)throw new RangeError('invalid minimum team size');
  const selected=new Set(initial.filter(value=>allowed.has(value)));
  return {
    has:row=>selected.has(row.value),toggle(row){
      if(!allowed.has(row.value)||row.disabled)return;
      if(!selected.delete(row.value))selected.add(row.value);
    },
    toggleAll(){
      if(valid.every(row=>selected.has(row.value)))selected.clear();
      else for(const row of valid)selected.add(row.value);
    },
    get size(){return selected.size},get canConfirm(){return selected.size>=minimum},
    values:()=>new Set(valid.map(row=>row.value).filter(value=>selected.has(value)))
  };
}

const F='fill', B=48;
const panel=(children,opts={})=>({type:'panel',width:F,height:F,children,...opts});
const col=(children,opts={})=>panel(children,{layout:'column',gap:5,align:'stretch',...opts});
const line=(children,opts={})=>panel(children,{layout:'row',height:B,gap:6,align:'stretch',...opts});
const text=(name,value,opts={})=>({type:'text',...(name?{name}:{semantic:false}),text:value,width:F,height:24,
  color:C.cream,size:16,align:'left',...opts});
const button=(name,value,opts={})=>({type:'button',name,text:value,width:F,height:B,size:16,
  color:C.jade,textColor:C.cream,fontFamily:displayFont,...opts});
const mark=(name,size)=>panel([],{name,semantic:false,width:size,height:size});
const rule=()=>panel([],{height:1,color:C.line,alpha:.56,semantic:false});
const actionGlyphs={bag:'backpack',party:'users-round',history:'history',save:'save',load:'book-open',
  import:'bookmark',export:'scroll-text',new:'sparkles',title:'log-out',leave:'log-out'};
const sectionGlyphs={world:'scroll-text',inventory:'backpack',roster:'users-round',team:'users-round',member:'user-round'};
const itemGlyphs=['package','shield','book-open','leaf','sparkles'];

// All ornament is native vector ink and changes only with the panel size.
function paperBamboo(g,w,h){
  const x=w-24,y=h-4;
  g.lineStyle(1.1,C.paleInk,.13).moveTo(x-11,y).lineTo(x,y-31).lineTo(x+7,y-65)
    .moveTo(x-5,y-17).lineTo(x-40,y-37).moveTo(x+4,y-51).lineTo(x-17,y-68).lineStyle();
  for(const [a,b,dx,dy] of [[-20,-26,-41,1],[-23,-27,-31,-25],[-34,-33,-41,-6],
    [0,-31,18,-4],[0,-31,-13,-31],[5,-52,12,-27],[-10,-62,-30,-12],[-10,-62,-17,-29]]){
    g.beginFill(C.paleInk,.10).moveTo(x+a,y+b)
      .lineTo(x+a+dx*.34-dy*.09,y+b+dy*.34+dx*.09).lineTo(x+a+dx,y+b+dy)
      .lineTo(x+a+dx*.4+dy*.06,y+b+dy*.4-dx*.06).endFill();
  }
}
function rowCard(row,columns,mode,upright) {
  const action=row.dataset?.worldAction;
  const number=row.rowIndex, name='choice-icon-'+number;
  const title=row.title||row.label;
  const small=columns>1, hasImage=Boolean(action||row.image);
  const compact=upright&&small;
  const emblem=mode==='member'&&!action?(row.trailing?'book-open':'shield'):undefined;
  const caption=mode==='inventory'?row.trailing||row.detail:collect(row,['detail','trailing'])||row.description;
  const titleBudget=action?19:compact?5.6:small?10:25;
  const titleText=trim(title,titleBudget);
  const label=text(undefined,titleText.endsWith('…')?trim(title,titleBudget-1):titleText,{
    fontFamily:displayFont,size:action?17:compact?15:small?17:18,bold:true,height:caption?21:28,
    color:row.disabled?C.muted:C.cream
  });
  const captionLines=mode==='member'&&upright?wrap(caption,17,3):[trim(caption,small?14:35)];
  const body=col([label,...(caption?captionLines.map(line=>text(undefined,line,{
    color:mode==='inventory'?C.gold:C.muted,size:small?13:14,height:18
  })):[])],{gap:1,height:F,justify:'center'});
  return panel([
    ...(hasImage||emblem?[mark(name,row.portrait?51:action||emblem?32:41)]:[]),body,
    ...(action?[mark('action-end-'+number,17)]:[]),
    ...(mode==='team'?[text('picked-'+number,'',{semantic:false,width:17,height:24,size:17,color:C.gold})]:[])
  ],{
    name:row.name,role:'button',label:row.label||row.title,layout:'row',height:F,width:F,
    color:C.deep,padding:5,gap:6,align:'center'
  });
}
export function buildChoiceRows(rows,columns,labels,mode='choice',upright=false) {
  if(!rows.length)return [text('empty-choice-list',labels.empty,{height:58,color:C.muted,align:'center'})];
  // Row names must survive both resize and replaceChildren. Portrait
  // stacks the same pair vertically without changing collection identity.
  const groups=[],stacked=upright&&(mode==='team'||mode==='roster');
  for(let i=0;i<rows.length;i+=columns){
    const members=rows.slice(i,i+columns).map(row=>rowCard(row,stacked?1:columns,mode,upright));
    while(!stacked&&members.length<columns)members.push({type:'space',width:F,height:F});
    groups.push((stacked?col:line)(members,{name:'choice-group-'+rows[i].rowIndex,label:labels.choices,
      height:stacked?members.length*68-5:mode==='world'?50:mode==='team'||mode==='roster'?63:
        mode==='member'&&upright&&rows[i].detail?94:56,gap:5}));
  }
  return groups;
}

export function buildChoiceDescription({
  labels,title,detail='',mode='choice',columns=1,rows=[],filters=[],page=0,pages=1,
  showBack=true,memberImage,pageControls=false
}) {
  const heading=str(title), world=mode==='world', inventory=mode==='inventory', team=mode==='team';

  const paged=pageControls||pages>1;
  const variants={
    root:{width:'95%',height:'95%'},
    portrait:{upright:true,width:'97%',height:'94%'},
    tablet:{width:'88%',height:'84%'},
    tabletPortrait:{upright:true,width:'91%',height:'86%'}
  };
  function build(profile){
    const {upright}=profile;
    const rowGroups=buildChoiceRows(rows,columns,labels,mode,upright);
    const actions=[];
    if(paged){
      actions.push(button('page-prev',labels.previous,{color:C.card,size:14}),
        text('page-status',labels.page+' '+(page+1)+' / '+pages,{height:B,size:14,width:84,color:C.gold,align:'center'}),
        button('page-next',labels.next,{color:C.card,size:14}));
    }
    const header=col([
      text('choice-title',trim(heading,upright?12:30),{height:27,size:21,fontFamily:displayFont,color:C.gold,bold:true}),
      ...(detail?[text('choice-detail',trim(detail,upright?22:42),{height:19,color:C.muted,size:14})]:[])
    ],{height:B,gap:0,justify:'center'});
    const summary=line([
      mark(memberImage?'member-image-holder':'section-icon',memberImage?44:33),header,
      ...(team?[text('team-count','',{height:B,width:upright?101:140,color:C.gold,size:15,align:'center'})]:[]),
      ...(showBack?[button('back',labels.back,{width:labels.back.length>6?114:79,color:C.card,size:15})]:[])
    ],{height:B,gap:6,align:'center'});
    const list=col(rowGroups,{name:'choice-list',scroll:'vertical',height:F,color:C.night,padding:3,gap:3});
    const tabs=filters.length?line(filters.map(filter=>button(filter.name,trim(filter.label,upright?5:8),{
      role:'tab',selected:false,size:upright?(filter.label.length>7?11:12):14
    })),{name:'choice-filters',role:'tablist',label:labels.filter,gap:3}):undefined;
    const rowsPane=col([...(tabs?[tabs]:[]),list,...(actions.length?[line(actions)]:[])],{gap:5});
    const inspector=inventory?col([
      col([col([
        line([mark('item-seal',30),text('item-focus-name','',{height:30,size:19,fontFamily:displayFont,color:C.ink,bold:true})],
          {height:30,align:'center'}),
        text('item-focus-meta','',{height:20,size:14,color:C.redDim,bold:true}),rule(),
        ...Array.from({length:6},(_,index)=>text('item-focus-line-'+index,'',{height:20,size:14,color:C.ink}))
      ],{name:'item-focus-detail',label:labels.inventory,scroll:'vertical',padding:10,gap:3})],{name:'item-sheet',label:labels.inventory,color:C.paper,alpha:1}),
      button('use-focused',labels.use,{color:C.red,size:18})
    ],{width:upright?F:'34%',height:upright?207:F,gap:5}):undefined;
    const content=inventory?(upright?col([rowsPane,inspector]):line([rowsPane,inspector],{height:F,gap:10})):rowsPane;
    const footer=team?[line([button('team-all',labels.allTeam,{color:C.card,size:15}),
      button('team-confirm',labels.confirm,{color:C.red,size:16})])]:[];
    const simple=mode==='choice'&&rowGroups.length<=2&&!paged;
    return col([summary,rule(),content,...footer],{
      name:'choice-shell',label:heading,anchor:world&&!upright?'right':'center',x:world&&!upright?8:0,
      width:upright?profile.width:world?324:simple?470:mode==='member'?'78%':profile.width,
      height:simple?Math.min(256,99+rowGroups.length*62):
        upright&&world?572:upright&&!paged&&(team||mode==='roster'||mode==='member')&&rows.length<=6?
          Math.max(226,100+(team?55:0)+rowGroups.reduce((sum,row)=>sum+row.height+3,0)):profile.height,
      color:C.deep,alpha:.99,padding:upright?8:9,gap:6,border:{color:C.line,width:1}});
  }
  return {label:heading,area:'safe',skin,modal:true,
    ...Object.fromEntries(Object.entries(variants).map(([name,profile])=>[name,build(profile)]))};
}

export function createChoiceMenu(game,{
  portraitUrl=()=>undefined,itemIconUrl=()=>undefined,fallbackImageUrl,language=()=> 'zh',labels:overrideLabels,
  inventoryFilters,stack:injectedStack,onActiveChange=()=>{},onError=()=>{},
  pageSize=24,frameId='choice-menu',teamOptions={}
}={}) {
  const stack=injectedStack??createUiScreenStack({onError});
  let current,sequence=0;
  // Portrait leases belong to the map. The item atlas belongs to this
  // page of the menu and is retired when the page or menu closes.
  const itemSources=new Map();
  let artSource,itemType;
  function setArtSource(source){
    artSource=source;
    itemType=createAssetType('native-choice-items',isTexture);
    game.engine.assets.register(itemType,{
      async load(ref){
        const {image,region}=itemSources.get(ref.id);
        return createTexture(image,region);
      },
      dispose(texture){texture.dispose()}
    });
  }
  const imageQueue=[];
  let imageJobs=0;
  const report=error=>{try{onError(error)}catch{/* Diagnostics do not settle gameplay promises. */}};
  const labels=()=>choiceLabels(typeof language==='function'?language():language,typeof overrideLabels==='function'?overrideLabels():overrideLabels);
  function setActive(op){
    const changed=Boolean(current)!==Boolean(op);current=op;
    if(changed)try{onActiveChange(Boolean(op))}catch(error){report(error)}
    game.invalidate?.();
  }
  function pumpImages(){
    while(imageJobs<3&&imageQueue.length){
      const task=imageQueue.shift(),op=task.op;
      if(op.closed||task.layer.isDisposed)continue;
      imageJobs++;
      const tryImage=async()=>{
        for(const src of [task.src,task.fallback].filter((value,index,all)=>typeof value==='string'&&value&&all.indexOf(value)===index)){
          if(op.closed||task.layer.isDisposed)return;
          try{
            const picture=await game.image(src,{layer:task.layer,x:task.width/2,y:task.height/2,width:task.width});
            if(op.closed||task.layer.isDisposed)return;
            const factor=Math.min(1,task.height/(picture.height||task.height));
            picture.scaleX=factor;picture.scaleY=factor;task.placeholder.visible=false;
            game.invalidate?.();return;
          }catch{/* Keep the native placeholder if both optional sources fail. */}
        }
      };
      void tryImage().finally(()=>{imageJobs--;pumpImages()});
    }
  }
  function openRequest(title,inputRows,signal,requestedColumns=1,options={}){
    if(signal?.aborted)return Promise.reject(signal.reason);
    if(current)close();
    const L={...labels(),...options.labels},mode=options.variant??'choice';
    const columns=Math.max(1,Math.min(2,Math.trunc(requestedColumns)||1));
    const rows=normalizeChoiceRows(inputRows,{portraitUrl,itemIconUrl,fallbackImageUrl});
    const suppliedFilters=typeof inventoryFilters==='function'?inventoryFilters():inventoryFilters;
    const filters=mode==='inventory'?choiceFilters(rows,L,options.filters??suppliedFilters):[];
    const team=mode==='team'?createTeamSelection(rows,options.team??{}):undefined;
    const op={rows,filters,team,labels:L,mode,columns,filterIndex:0,page:0,size:options.pageSize??pageSize,signal,
      canCancel:options.canCancel!==false,keys:new Set(),view:undefined,closed:false,aborted:false};
    const pageControls=rows.length>op.size;
    const showBack=!rows.length||options.showBack!==false||options.returnOption===true;
    let cachedPage, cachedFilter;
    const window=()=>{
      if(!cachedPage||cachedPage.page!==op.page||cachedFilter!==op.filterIndex){
        cachedFilter=op.filterIndex;
        cachedPage=choicePage(op.rows,{filter:op.filters[op.filterIndex],page:op.page,size:op.size});
      }
      return cachedPage;
    };
    const upright=(view=op.view)=>['portrait','tabletPortrait'].includes(view?.variant);
    const rowColumns=()=>upright()&&(team||mode==='roster')?1:columns;
    const loadedLayers=new WeakSet();
    let description, itemScope, itemArt;
    function releaseItems(){
      itemScope?.dispose();
      itemScope=undefined;itemArt=undefined;
    }
    function prepareItems(records){
      if(!artSource||itemArt)return;
      const ids=[...new Set(records.map(r=>r.dataset?.itemId??r.dataset?.shopItem).filter(Number.isInteger))];
      if(!ids.length)return;
      const owner=itemScope=game.engine.createScope();
      itemArt=artSource.loadItems(ids).then(async atlas=>{
        if(op.closed||owner!==itemScope)return;
        const refs=ids.map(id=>createAssetRef(itemType,'item:'+id));
        ids.forEach((id,i)=>itemSources.set(refs[i].id,atlas.get(id)));
        try{
          const leases=await game.engine.createAssetGroup(owner,refs).ready;
          return new Map(ids.map((id,i)=>[id,leases[i]]));
        }finally{
          ids.forEach((id,i)=>{if(itemSources.get(refs[i].id)===atlas.get(id))itemSources.delete(refs[i].id)});
        }
      }).catch(()=>undefined);
    }
    function art(view,name,glyph,row,color=C.gold){
      const layer=view.get(name);
      if(loadedLayers.has(layer))return;
      loadedLayers.add(layer);
      const {width,height}=view.rect(name);
      if(!(width>0&&height>0))return;
      const placeholder=layerBehind(layer),g=placeholder.graphics;
      const size=Math.min(width,height);
      if(row?.image)g.beginFill(C.night,.82).drawRoundRect(0,0,width,height,7).endFill();
      drawIcon(g,glyph,width/2,height/2,size*.73,color);
      if(!row?.image||op.closed)return;
      layer.clipRect={x:0,y:0,width,height};
      const itemId=row.dataset?.itemId??row.dataset?.shopItem;
      const source=Number.isInteger(itemId)?itemArt?.then(map=>map?.get(itemId)):
        row.headId!==undefined?artSource?.loadPortrait(row.headId):undefined;
      if(source){
        void source.then(lease=>{
          if(!lease||op.closed||layer.isDisposed)return;
          const picture=new Bitmap(lease);
          const factor=Math.min(width/picture.naturalWidth,height/picture.naturalHeight);
          picture.scaleX=picture.scaleY=factor;
          picture.x=(width-picture.naturalWidth*factor)/2;
          picture.y=(height-picture.naturalHeight*factor)/2;
          picture.touchEnabled=false;
          layer.addChild(picture);
          placeholder.visible=false;game.invalidate?.();
        }).catch(()=>{/* The category emblem stays visible if optional art is unavailable. */});
      }else imageQueue.push({op,layer,width,height,src:row.image,fallback:row.fallbackImage,placeholder});
    }
    // replaceChildren supplies the same rows to each layout variant. Rebuild
    // only those dynamic rows on rotation, retaining the current texture leases.
    let replacedPortrait;
    function replaceRows(view){
      const page=window();
      replacedPortrait=upright(view);
      view.replaceChildren('choice-list',buildChoiceRows(page.rows,columns,L,mode,replacedPortrait),binds(page));
    }
    function buildImages(view){
      if(replacedPortrait!==undefined&&replacedPortrait!==upright(view))replaceRows(view);
      finishView(view,description);
      const records=window().rows;
      prepareItems(records);
      for(const row of records){
        const action=row.dataset?.worldAction;
        if(action||row.image)art(view,'choice-icon-'+row.rowIndex,
          actionGlyphs[action]??(row.portrait?'user-round':itemGlyphs[row.itemType]??'package'),row);
        else if(mode==='member')art(view,'choice-icon-'+row.rowIndex,row.trailing?'book-open':'shield');
        if(action)art(view,'action-end-'+row.rowIndex,'chevron-right',undefined,C.line);
      }
      const headId=options.member?.headId;
      const image=headId!==undefined?portraitUrl(headId):undefined;
      if(image)art(view,'member-image-holder','user-round',{headId,image,fallbackImage:options.member.fallbackIcon});
      else art(view,'section-icon',sectionGlyphs[mode]??'bookmark');
      if(mode==='inventory'){
        art(view,'item-seal','bookmark',undefined,C.red);
        fitDecoration(view,'item-sheet',paperBamboo);
      }
      pumpImages();
    }
    let lastFocused,inspected;
    function chosenRow(){
      const page=window().rows;
      const focused=page.find(row=>row.name===op.view?.focused&&!row.disabled);
      if(focused)lastFocused=focused;
      return page.includes(lastFocused)?lastFocused:page.find(row=>!row.disabled);
    }
    function answer(value){
      if(op.closed)return;op.closed=true;
      if(op.context)op.context.close(value);
      else void stack.close(op.screen,value).catch(report);
    }
    function select(row,confirm=false){
      if(op.closed||row.disabled)return;
      if(team){team.toggle(row);op.view.refresh();game.invalidate?.()}
      else if(options.inspect&&!confirm&&inspected!==row){
        inspected=lastFocused=row;
        op.view.focus(row.name);
        op.view.scroll('item-focus-detail').scrollTo(0);
        op.view.refresh();game.invalidate?.();
      }else answer(row.value);
    }
    function binds(page){
      return Object.fromEntries(page.rows.flatMap(row=>[[row.name,{
        label:()=>[row.label||row.title||L.unnamed,team?.has(row)?L.selected:''].filter(Boolean).join(' · '),
        disabled:()=>row.disabled||op.closed,
        color:()=>row.disabled?C.disabled:team?.has(row)?C.jadeActive:
          mode==='inventory'&&chosenRow()===row?C.jade:row.rowIndex%2?C.deep:C.card,
        tap:()=>select(row)
      }],...(team?[['picked-'+row.rowIndex,{text:()=>team.has(row)?'✓':''}]]:[])]));
    }
    function refreshRows(){
      if(!op.view||op.closed)return;
      const page=window();op.page=page.page;lastFocused=page.rows.find(row=>!row.disabled);
      replaceRows(op.view);
      releaseItems();
      buildImages(op.view);
      op.view.scroll('choice-list').scrollTo(0);
      if(mode==='inventory')op.view.scroll('item-focus-detail').scrollTo(0);
      inspected=undefined;
      if(lastFocused)op.view.focus(lastFocused.name);
      op.view.refresh();game.invalidate?.();
    }
    function changeFilter(index){
      if(!filters.length||op.closed)return;
      op.filterIndex=(index+filters.length)%filters.length;op.page=0;refreshRows();
    }
    function changePage(delta){op.page=window().page+delta;refreshRows()}
    function moveFocus(code){
      if(!op.view||op.closed)return;
      const page=window();
      const order=page.rows.filter(row=>!row.disabled).map(row=>row.name);
      if(team){
        order.push('team-all');
        if(team.canConfirm)order.push('team-confirm');
      }
      if(pageControls){
        if(page.page>0)order.push('page-prev');
        if(page.page<page.pages-1)order.push('page-next');
      }
      if(mode==='inventory'&&chosenRow())order.push('use-focused');
      if(showBack&&op.canCancel)order.push('back');
      if(!order.length)return;
      const index=order.indexOf(op.view.focused);
      const step=code==='ArrowLeft'?-1:code==='ArrowRight'?1:code==='ArrowUp'?-rowColumns():rowColumns();
      const next=index<0?0:Math.max(0,Math.min(order.length-1,index+step));
      op.view.focus(order[next]);
      if(mode==='inventory'){op.view.scroll('item-focus-detail').scrollTo(0);op.view.refresh()}
      game.invalidate?.();
    }
    op.changeFilter=changeFilter;op.changePage=changePage;op.answer=answer;
    op.moveFocus=moveFocus;
    op.screen={
      id:frameId+'-'+(++sequence),layer:'modal',back:op.canCancel?'close':'none',
      open(context){
        op.context=context;
        if(op.closed||signal?.aborted){context.close();return}
        const page=window();
        const bind={...binds(page)};
        for(const [index,filter] of filters.entries())bind[filter.name]={
          label:()=>filter.label,selected:()=>op.filterIndex===index,color:()=>op.filterIndex===index?C.jadeActive:C.card,
          tap:()=>changeFilter(index)
        };
        if(pageControls){
          bind['page-prev']={disabled:()=>window().page===0,tap:()=>changePage(-1)};
          bind['page-next']={disabled:()=>window().page>=window().pages-1,tap:()=>changePage(1)};
          bind['page-status']={text:()=>L.page+' '+(window().page+1)+' / '+window().pages};
        }
        if(team){
          bind['team-all']={tap:()=>{team.toggleAll();op.view.refresh();game.invalidate?.()}};
          bind['team-confirm']={disabled:()=>!team.canConfirm,tap:()=>{if(team.canConfirm)answer(team.values())}};
          bind['team-count']={text:()=>L.count+' '+team.size+' / '+rows.length};
        }
        if(mode==='inventory'){
          bind['use-focused']={
            disabled:()=>!chosenRow(),tap:()=>{const row=chosenRow();if(row)select(row,true)}
          };
          const detailText=()=>chosenRow()?.description??'';
          bind['item-focus-meta']={text:()=>{const row=chosenRow();return row?collect(row,['detail','trailing']):''}};
          bind['item-focus-detail']={label:()=>[chosenRow()?.label,detailText()].filter(Boolean).join(' · ')};
          bind['item-focus-name']={text:()=>trim(chosenRow()?.title??chosenRow()?.label??L.empty,13)};
          let wrapped,previousText,previousBudget;
          const lines=()=>{
            const value=detailText(),budget=upright()?18:16;
            if(previousText!==value||previousBudget!==budget){
              previousText=value;previousBudget=budget;wrapped=wrap(value,budget);
            }
            return wrapped;
          };
          for(let index=0;index<6;index++)bind['item-focus-line-'+index]={
            text:()=>lines()[index]??''
          };
        }
        if(showBack)bind.back={tap:()=>answer(undefined),disabled:()=>!op.canCancel};
        const desc=description=buildChoiceDescription({labels:L,title:options.heading??title,detail:options.detail,mode,columns,
          rows:page.rows,filters,page:page.page,pages:page.pages,showBack,memberImage:options.member?.headId!==undefined?
            portraitUrl(options.member.headId):undefined,pageControls});
        const initialFocus=page.rows.find(row=>!row.disabled)?.name??(filters[0]?.name)??(showBack?'back':undefined);
        const view=game.show(desc,{state:()=>op,bind,gamepad:true,initialFocus,built:buildImages,
          dismiss:()=>{if(op.canCancel)answer(undefined)}});
        op.view=view;
        return view;
      }
    };
    const abort=()=>{
      op.aborted=true;op.reason=signal.reason;answer(undefined);
    };
    setActive(op);signal?.addEventListener('abort',abort,{once:true});
    return stack.open(op.screen).then(result=>{
      if(op.aborted||signal?.aborted)throw op.reason??signal.reason;
      return result;
    }).finally(()=>{
      op.closed=true;releaseItems();signal?.removeEventListener('abort',abort);
      if(current===op)setActive(undefined);
    });
  }
  function choose(title,rows,signal,columns=1,options={}){
    return openRequest(title,rows,signal,columns,options);
  }
  function askJoin(signal,title=labels().proceed){
    const L=labels();
    return choose(title,[{label:L.yes,value:true},{label:L.no,value:false}],signal,2,{showBack:false});
  }
  function chooseTeam(roles,signal,options={}){
    const config={...teamOptions,...options};
    const L=labels(),records=roles.map((role,index)=>{
      const id=config.idOf?.(role,index)??role.id;
      return {...role,label:config.labelFor?.(role,index)??role.label??role.name??L.unnamed,
        title:role.title??role.name,detail:config.detailFor?.(role,index)??role.detail,
        portrait:role.headId!==undefined,headId:role.headId,value:id};
    });
    const initial=config.initialSelection?.(roles)??(records.length?[records[0].value]:[]);
    return choose(config.title??L.team,records,signal,2,{
      variant:'team',canCancel:config.canCancel??false,showBack:config.canCancel??false,
      team:{initial:[...initial],minimum:config.minimum??1}
    });
  }
  function showItems(items,use,cancel,options={}){
    const L=labels(),controller=new AbortController();
    const rows=items.map(item=>({
      label:([str(item.name),item.count!==undefined?'× '+item.count:''].filter(Boolean).join(' ')),
      title:item.name,description:item.description,detail:item.detail,trailing:item.count!==undefined?'× '+item.count:'',
      itemType:item.type,dataset:{itemId:item.id},value:item.id,disabled:item.disabled
    }));
    const pending=choose(options.title??L.inventory,rows,options.signal??controller.signal,options.columns??1,
      {...options,variant:'inventory'});
    const request=current;
    void pending.then(value=>{
      // A host transition can dismiss the UI without invoking its player
      // cancellation callback; explicit Back still calls it exactly once.
      if(request?.externalClose)return;
      return value===undefined?cancel?.():use?.(value);
    },error=>{if(!request?.aborted)report(error)});
    return pending;
  }
  function close(){
    const op=current;if(!op)return;
    op.externalClose=true;
    op.answer(undefined);
  }
  // The data-view modal owns Tab, Enter, Space, Escape and D-pad/A/B. General
  // data views do not claim arrow navigation like the built-in select widget;
  // preserve the host's directional menu commands using native view.focus.
  function handleKey(code,release){
    const op=current;if(!op)return false;
    if(!release){
      op.keys.add(code);
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(code))op.moveFocus(code);
      return true;
    }
    if(!op.keys.delete(code))return true;
    if(code==='BracketLeft')op.changeFilter(op.filterIndex-1);
    else if(code==='BracketRight')op.changeFilter(op.filterIndex+1);
    else if(code==='PageUp')op.view?.scroll('choice-list').page(-1);
    else if(code==='PageDown')op.view?.scroll('choice-list').page(1);
    else if(code==='KeyA'&&op.team){op.team.toggleAll();op.view?.refresh();game.invalidate?.()}
    else if(code==='KeyO'&&op.team?.canConfirm)op.answer(op.team.values());
    return true;
  }
  return {
    stack,choose,askJoin,chooseTeam,showItems,close,handleKey,portraitUrl,itemIconUrl,setArtSource,
    get active(){return Boolean(current)},getView:()=>current?.view,
    async dispose(){close();if(!injectedStack)await stack.dispose()}
  };
}
