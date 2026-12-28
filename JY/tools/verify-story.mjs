// node JY/tools/verify-story.mjs <private-evidence-directory>
// These files contain story spoilers. Keep them outside the deployed game.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {openStory,digest,fingerprint,revision} from './verify-story-runtime.mjs';
import {probe,battles} from './verify-story-probes.mjs';
import {verifyCases} from './verify-story-cases.mjs';
import {battleModelFor} from '../web/jyx2/actors/battle-models.mjs';
import {submapStoryActor,submapStoryRoles} from '../web/jyx2/scene/story-cast.mjs';
import {placeStyle,sunlightAt} from '../web/jyx2/scene/place-style.mjs';

const dest = process.argv[2];
assert(dest,'Supply a private evidence directory');
mkdirSync(dest,{recursive:true});
const save = (name,value) => writeFileSync(join(dest,name+'.json'),JSON.stringify(value,null,2)+'\n');
function table(name,rows) {
  save(name,rows);
  const keys = [...new Set(rows.flatMap(row=>Object.keys(row)))];
  const quote = x => '"'+String(x==null?'':typeof x==='object'?JSON.stringify(x):x).replaceAll('"','""')+'"';
  writeFileSync(join(dest,name+'.csv'),'\ufeff'+[keys,...rows.map(row=>keys.map(k=>row[k]))]
    .map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n');
}

const old = await openStory(true);
const ctx = await openStory();
const {data,catalog,programs,wars} = ctx;
const cases=await verifyCases(ctx);
assert.deepEqual(cases,await verifyCases(old),'first staged rule divergence');
table('fixture-traces',cases);
const signatures={};
let route;
if(process.argv.includes('--with-route')) {
  const load=name=>JSON.parse(readFileSync(join(dest,name+'.json')));
  route=load('route');
  const baseline=load('route-old');
  assert(!route.original&&baseline.original);
  assert(route.finished&&baseline.finished);
  assert.equal(fingerprint(route.log),route.traceSHA256);
  assert.equal(route.traceSHA256,baseline.traceSHA256);
  assert.deepEqual(route.log,baseline.log);
  assert.deepEqual(route.state,baseline.state);
  assert.deepEqual(route.awards.map(a=>a.book),Array.from({length:14},(_,i)=>144+i));
}
const actions=kind=>route?.log.filter(e=>e.action===kind)??[];
const plays=actions('event'),fights=actions('battle');
function compare(key,before,after) {
  const a=fingerprint(before),b=fingerprint(after);
  assert.equal(a,b,key);
  signatures[key]=b;
}
for(const key of ['base','config','inventory','roles','items','shops','magics','scenes','saveIdentity']) {
  compare(key,old.data[key],data[key]);
}
compare('eventIds',[...old.catalog.eventIds],[...catalog.eventIds]);
compare('leaveEvents',old.catalog.leaveEvents,catalog.leaveEvents);
compare('wars',old.wars,wars);
for(const path of ['list/levelup.txt','list/leave.txt','resource/talkutf8.txt','resource/war.sta',
  'resource/warfld.grp','resource/warfld.idx','save/0.zip']) {
  compare(path,digest(await old.store.read(path)),digest(await ctx.store.read(path)));
}
for(const {id} of wars) {
  const before=await old.data.loadBattle(id), after=await data.loadBattle(id);
  compare('battle/'+id,before,after);
}
assert.deepEqual([data.roles.length,data.items.length,data.magics.length,data.shops.length,data.scenes.length,wars.length,programs.size],
  [320,200,93,5,84,140,994]);

const fields = ['event1','event2','event3'];
const calls = new Map();
const sites = new Map();
const branches = [];
const speech = [];
const effects = [];
const events = [];
const changes = [];
const grid = [];
const records = [];
const queue = [];
function add(id,site) {
  if (!(id>0)) return;
  if (!sites.has(id)) sites.set(id,[]);
  const found = sites.get(id);
  if (found.some(s=>s.scene===site.scene&&s.slot===site.slot&&s.field===site.field&&s.x===site.x&&s.y===site.y)) return;
  found.push(site);
  queue.push([id,site]);
}
const maps = data.scenes.map(({id})=>data.loadScene(id));
for(const scene of maps) {
  compare('scene/'+scene.id,old.data.loadScene(scene.id),scene);
  scene.events.forEach((event,slot)=>records.push({scene:scene.id,slot,...event}));
  scene.layers.eventIndex.forEach((slot,index)=>{
    if (slot<0) return;
    const e = scene.events[slot];
    const site = {scene:scene.id,slot,x:index%64,y:Math.floor(index/64)};
    const actor = submapStoryActor(scene.id,slot,e.currentPic);
    grid.push({...site,map:scene.name,...Object.fromEntries(fields.map(f=>[f,e[f]])),
      currentPic:e.currentPic,beginPic:e.beginPic,endPic:e.endPic,actor:actor?.role,
      cannotWalk:e.cannotWalk,sourceX:e.x,sourceY:e.y});
    for(const field of fields) add(e[field],{...site,field,via:'initial'});
  });
}
assert.equal(grid.length,1255);
for(const [role,id] of catalog.leaveEvents) add(id,{scene:null,slot:-1,field:'leave',via:'party/'+role});
add(932,{scene:70,slot:11,field:'event1',x:18,y:21,via:'addfame (before <= 200 && after > 200)'});
const value = n => n.kind==='literal'?n.value:n.kind==='negate'?-value(n.operand):expression(n);
function expression(n) {
  switch(n.kind) {
    case 'not': return '!'+expression(n.operand);
    case 'negate': return '-'+expression(n.operand);
    case 'call': return n.name+'('+n.args.map(expression).join(',')+')';
    case 'binary': return '('+expression(n.left)+n.operator+expression(n.right)+')';
    case 'name': case 'literal': return String(n.value);
    case 'index': return n.name+'['+expression(n.index)+']';
    case 'array': return '{'+n.values.map(expression).join(',')+'}';
    default: throw Error('Unknown expression '+n.kind);
  }
}
function scan(id,tree,path) {
  if (!tree||typeof tree!=='object') return;
  if (tree.kind==='if') branches.push({id,path,condition:expression(tree.condition),yesStatements:tree.yes.length,noStatements:tree.no.length});
  if (tree.kind==='call') {
    const args=tree.args.map(value);
    const op={id,path,name:tree.name,args};
    calls.get(id).push(op);
    if (['talk','newtalk'].includes(op.name)) {
      const [head,style,voice]=args.filter(Number.isFinite);
      speech.push({id,path,head,style,voice,text:args.find(v=>typeof v==='string')});
    }
    if (/^(play|lightscene|darkscene|backhome|breakstone|changemainmapmusic)/.test(op.name)) effects.push(op);
    if (/^(modifyevent|add3eventnum|setsubmaplayerdata|changesubmappic|open|addfame)/.test(op.name)) changes.push(op);
  }
  for (const [key,child] of Object.entries(tree)) scan(id,child,path+'/'+key);
}
for(const [id,ast] of programs) {
  const path='script/event-cifa/'+id+'.cifa';
  const hash=digest(await ctx.store.read(path));
  assert.equal(hash,digest(await old.store.read(path)),path);
  compare('ast/'+id,old.programs.get(id),ast);
  calls.set(id,[]);
  scan(id,ast,'');
  events.push({id,sha256:hash,astSHA256:fingerprint(ast),compatibilityFix:[458,676].includes(id),
    conditions:branches.filter(b=>b.id===id).map(b=>b.condition),
    operations:calls.get(id).filter(op=>!['talk','newtalk'].includes(op.name)).map(op=>[op.name,...op.args]),
    lines:speech.filter(line=>line.id===id).length});
}

// Enumerate possible sites, without assuming that every branch can be taken.
// Counters 27/73/74 combine independent one-time producers. The 701 and 751
// dialogue chains increment their own item entry until the last script.
const counters=[];
const producers=new Map();
for(const [id,site] of queue) {
  for(const op of calls.get(id)??[]) {
    if (!['modifyevent','add3eventnum'].includes(op.name)) continue;
    const [map,slotArg,...args]=op.args;
    const scene=map<0?site.scene:map, slot=slotArg<0?site.slot:slotArg;
    const initial=maps[scene]?.events[slot];
    if (!initial) continue;
    const x=op.name==='modifyevent'&&args[9]>=-1 ? args[9] : initial.x;
    const y=op.name==='modifyevent'&&args[10]>=-1 ? args[10] : initial.y;
    fields.forEach((field,i)=>{
      const next={scene,slot,field,x,y,via:id};
      if(op.name==='modifyevent') {
        add(args[i+2],next);
      } else if (args[i]) {
        const key=[scene,slot,field].join('/');
        if(!producers.has(key)) producers.set(key,new Set());
        producers.get(key).add(id);
        const self=scene===site.scene&&slot===site.slot&&field===site.field;
        const start=self?id:initial[field];
        const target=start+args[i]*(self?1:producers.get(key).size);
        counters.push({...next,start,delta:args[i],target,contributors:[...producers.get(key)]});
        add(target,next);
      }
    });
  }
}

const idsFor = (name,arg) => [...calls].filter(([,ops])=>ops.some(op=>op.name===name&&op.args[0]===arg)).map(([id])=>id);
const recruits=[...new Set([...calls.values()].flat().filter(c=>c.name==='join').map(c=>c.args[0]))].sort((a,b)=>a-b);
const factions=[
  ['武當',[43],[5]],['峨嵋',[33],[6]],['崑崙',[68],[7]],['崆峒',[34],[8]],['明教',[11,12,13],[9,10,11,12,13,14,15,16,17]],
  ['華山',[57,81],[19,30,35]],['衡山',[58],[20]],['恆山',[31],[21]],['嵩山',[27],[22]],['泰山',[29],[23]],
  ['青城',[36],[24]],['五毒',[37],[25]],['日月',[26],[26,27]],['梅莊',[55,82],[31,32,33,34]],['雪山',[39],[43]],
  ['俠客島',[74],[39,40,41,42]],['星宿',[35],[46,47]],['少林',[28],[49,70]],['丐幫',[51],[50,69]],['燕子塢',[52],[51]],
  ['逍遙',[53],[52]],['桃花島',[75],[56,57,63]],['古墓',[18],[58,59]],['白駝山',[69],[60,61]],['鐵掌',[48],[67]],
  ['全真',[19],[64,68]],['神龍',[71],[71]],['霹靂堂',[76],[72]],['福威鏢局',[56],[36]],['金輪寺',[16],[62]],
  ['大輪寺',[8],[]],['藥王莊',[49],[2]],['絕情谷',[22,80],[]],['回族部落',[17],[]],
];
const affiliations = factions.map(([name,maps,ids])=>({name,maps,roles:data.roles.filter(r=>ids.includes(r.id)
  || r.id>80&&r.name.startsWith(name)).map(r=>r.id),review:'manual association, stage and membership pending review'}));
const roles=data.roles.map(role=>({...role,affiliations:affiliations.filter(f=>f.roles.includes(role.id)).map(f=>f.name),
  combatModel:battleModelFor(role)??null,sceneModelMaps:maps.filter(m=>submapStoryRoles(m.id).has(String(role.id))).map(m=>m.id),
  battleIds:wars.filter(w=>w.enemy.includes(role.id)||w.autoTeamMate.includes(role.id)).map(w=>w.id),
  joins:idsFor('join',role.id),leave:catalog.leaveEvents.get(role.id),headScripts:[...new Set(speech.filter(l=>l.head===role.headId).map(l=>l.id))]}));
for (const row of events) {
  row.possibleSites=sites.get(row.id)??[];
  row.routeRuns=plays.filter(p=>p.id===row.id).length;
  row.fixtureRuns=cases.filter(c=>c.id===row.id).length;
  row.status=row.routeRuns?'fresh game route':row.fixtureRuns?'fixture assertions; staged battle responses':row.possibleSites.length?'parsed; possible entry':'parsed; unresolved entry';
}
const encounters=await battles(ctx);
assert.deepEqual(encounters,await battles(old),'encounter divergence');
table('encounters',encounters);
const probes=await probe(ctx,events);
assert.deepEqual(probes,await probe(old,events),'probe divergence');
table('probes',probes);
for(const row of events) row.probes=probes.filter(p=>p.id===row.id&&!p.error).length;
table('actors',roles.map(r=>({...r,teamAppearances:fights.filter(f=>f.team.includes(r.id)).length,
  enemyAppearances:fights.filter(f=>wars[f.id].enemy.includes(r.id)).length})));
table('factions',affiliations.map(f=>({...f,eventsOnSite:plays.filter(p=>f.maps.includes(p.scene)).length})));
table('scenes',data.scenes.map(s=>({...s,routeScripts:[...new Set(plays.filter(p=>p.scene===s.id).map(p=>p.id))],style:placeStyle(s.id),sun:sunlightAt(s.id),
  cells:grid.filter(c=>c.scene===s.id).length,affiliations:affiliations.filter(f=>f.maps.includes(s.id)).map(f=>f.name)})));
table('skills',data.magics.map(m=>({...m,manuals:m.id?data.items.filter(i=>i.magicId===m.id).map(i=>i.id):[],
  roles:roles.filter(r=>r.learnedMagics.some(skill=>skill.id===m.id)).map(r=>r.id)})));
table('items',data.items.map(i=>({...i,useScripts:idsFor('isusingitem',i.id),awardOrSpend:idsFor('additem',i.id)})));
table('shops',data.shops.map((stock,id)=>({id,stock})));
table('battles',wars.map(w=>({...w,routeFights:fights.filter(f=>f.id===w.id).length,events:idsFor('trybattle',w.id),tournament:w.id>=102&&w.id<=131})));
table('events',events);
table('event-cells',grid);
table('event-slots',records);
table('conditions',branches);
table('changes',changes);
table('counters',counters);
table('effects',effects);
table('dialogues',speech);
table('hidden-review',events.filter(e=>e.conditions.length||e.lines||e.operations.length).map(e=>({id:e.id,
  siteStatus:e.status,sites:e.possibleSites,conditions:e.conditions,specialOps:e.operations.filter(([name])=>/^(random|check|inteam|isusingitem|play|join|oldlearn|backhome)/.test(name)),
  review:'candidate only; review dialogue, effects, item descriptions, scenery and alternative branches'})));
table('books',data.items.slice(144,158).map(i=>({id:i.id,name:i.name,grants:idsFor('additem',i.id),
  routeAward:route?.awards.find(a=>a.book===i.id),placement:idsFor('isusingitem',i.id),alsoRandomTrainer:true})));
save('ast',Object.fromEntries(programs));
save('signatures',signatures);
const summary={revision,
  autoEncounters:encounters.length,autoTimeouts:encounters.filter(e=>e.result==='timeout').map(e=>e.id),
  probeSteps:probes.length,probeErrors:probes.filter(p=>p.error),probeScripts:new Set(probes.map(p=>p.id)).size,
  route:route&&{scripts:route.uniqueScripts,events:route.events,training:route.trainer,combat:route.battles,
    uniqueBattles:route.uniqueBattles,steps:route.steps,water:route.waterSteps,sceneCount:new Set(plays.map(p=>p.scene)).size,
    missingBattles:wars.filter(w=>!fights.some(f=>f.id===w.id)).map(w=>w.id),
    awards:route.awards,finished:route.finished,traceSHA256:route.traceSHA256},
  node:process.version,saveIdentity:data.saveIdentity,matchedSignatures:Object.keys(signatures).length,
  scenes:maps.length,eventCells:grid.length,events:events.length,branchNodes:branches.length,dialogs:speech.length,
  initialScripts:events.filter(e=>e.possibleSites.some(site=>site.via==='initial')).length,
  unresolved:events.filter(e=>!e.possibleSites.length).map(e=>e.id),missingReferences:[...sites.keys()].filter(id=>!programs.has(id)),
  fixtureSteps:cases.length,fixtureScripts:new Set(cases.map(c=>c.id)).size,
  recruits,recruitCount:recruits.length,leaveCount:catalog.leaveEvents.size,factionCandidates:affiliations.length,
  roles:roles.length,skills:data.magics.length,items:data.items.length,battles:wars.length,shops:data.shops.length,
  limitations:['Static sites are candidates. No inference of in-game reachability, independent quest counts or complete Easter egg coverage.',
    'Portrait IDs and shared models do not establish cast identity. Faction labels are review leads.']};
save('summary',summary);
console.log(JSON.stringify(summary));
