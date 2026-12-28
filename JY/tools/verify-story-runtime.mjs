// Read-only Node adapter. No server, DOM, persistent player slot or network access.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire, registerHooks } from 'node:module';
import { openHostedStore } from './hosted-store.mjs';

export const revision = '824fa1c8a1944153644c6c0b9b93bdcccb80211f';
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export const fingerprint = value => digest(JSON.stringify(value, (_, x) => x instanceof Map ? [...x] : x));
const root = new URL('../', import.meta.url);

async function oldStore(dir) {
  const decoder = new URL('browser/vendor/sevenzip-wasm/sevenzip-wasm.js',dir);
  const hook = registerHooks({load(url,context,next) {
    return next(url, url === decoder.href ? {...context,format:'commonjs'} : context);
  }});
  let sevenZip;
  try { sevenZip = createRequire(dir)('./browser/vendor/sevenzip-wasm/sevenzip-wasm.js'); }
  finally { hook.deregister(); }
  const zip = await sevenZip({print() {}, wasmBinary:readFileSync(new URL('./sevenzip-wasm.wasm',decoder))});
  const source = execFileSync('git',['show',revision+':JY/data/jy-original.7z'],{cwd:new URL('..',root),maxBuffer:64*1024**2});
  assert.equal(digest(source),'9a09199453028cd5fc1797712efba5b0d3d407e1190fd212ba1f970722a2107c');
  const { FS } = zip;
  FS.writeFile('/source.7z',source);
  assert.equal(zip.callMain(['x','-bd','-y','/source.7z']),0);
  const files = new Map();
  function collect(folder) {
    for (const name of FS.readdir(folder)) {
      if (name === '.' || name === '..') continue;
      const path = folder + '/' + name;
      if (FS.isDir(FS.lstat(path).mode)) collect(path);
      else files.set(path.slice('/game/'.length).toLowerCase(),FS.readFile(path));
    }
  }
  collect('/game');
  return { paths:[...files.keys()],read:async path=>files.get(path) };
}

export async function openStory(original = false) {
  const temporary = original && mkdtempSync(join(tmpdir(),'story-rules-'));
  const dir = original ? pathToFileURL(join(temporary,'JY') + '/') : root;
  const previous = globalThis.fetch;
  try {
    if (original) {
      const input = execFileSync('git',['archive',revision,'JY/src','JY/browser','JY/third-party',
        'JY/web/jyx2/ui/native/origins.mjs'],{cwd:new URL('..',root),maxBuffer:64*1024**2});
      execFileSync('tar',['-xf','-','-C',temporary],{input});
    }
    globalThis.fetch = async url => {
      const wasm = new URL('third-party/sql.js/sql-wasm-browser.wasm',dir);
      assert.equal(String(url),wasm.href);
      return new Response(readFileSync(wasm));
    };
    const [pack,api,script,events,battle,progress,origins,trainer] = await Promise.all([
      'browser/pack-data','browser/pack-api','src/cifa-game','src/game-events','src/classic-battle',
      'src/battle-progression','web/jyx2/ui/native/origins','src/cifa-trainer',
    ].map(path=>import(new URL(path+'.mjs',dir))));
    const store = original ? await oldStore(dir) : await openHostedStore();
    const data = await pack.createPackData(store);
    // Exercise the SQLite reader in this isolated process, including the native save path.
    const db = await pack.openPackSqlite(data.initialDatabase);
    db.close();
    const serve = await api.createPackFetch(store,data);
    async function read(path,options) {
      const response = await serve('/api/'+path,options);
      if (!response.ok) throw Error(path+' '+response.status+' '+await response.text());
      return response;
    }
    const catalog = await (await read('catalog')).json();
    catalog.eventIds = new Set(catalog.eventIds.sort((a,b)=>a-b));
    catalog.leaveEvents = new Map(catalog.leaveEvents);
    const programs = new Map();
    const sources = new Map();
    for (const eventId of catalog.eventIds) {
      const source = await (await read('event/'+eventId)).text();
      sources.set(eventId,source);
      programs.set(eventId,script.parseGameScript(source,{eventId}));
    }
    const wars = pack.decodeBattleList(await store.read('resource/war.sta'));
    return {original,store,data,catalog,read,sources,programs,wars,...script,...events,...battle,...progress,...origins,...trainer};
  } finally {
    globalThis.fetch = previous;
    if (temporary) rmSync(temporary,{recursive:true,force:true});
  }
}

export function seedRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value,1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function freshState({data}) {
  const {base,config} = data;
  return {
    party:[...data.party],inventory:new Map(Object.entries(data.inventory).map(([id,n])=>[Number(id),n])),
    roleState:[],scenePatches:new Map(),save:{flags:{}},mainX:base.mainX,mainY:base.mainY,
    location:{id:config.beginScene,x:config.beginX,y:config.beginY,facing:base.facing},
  };
}

export function sceneFor(ctx,game,id) {
  return ctx.applyScenePatch(ctx.data.loadScene(id),game.scenePatches.get(id));
}

export function snapshot(ctx,game) {
  const openingEvents = sceneFor(ctx,game,ctx.data.config.beginScene).events.slice(0,2);
  return { ...game.save, location:game.location,mainX:game.mainX,mainY:game.mainY,party:game.party,
    inventory:[...game.inventory],roleState:game.roleState,scenePatches:[...game.scenePatches],
    openingEvents,openingDone:openingEvents[0].event3!==691 };
}

export function restore(save) {
  const {party,inventory,scenePatches,roleState,location,mainX,mainY,flags,lastBattle} = save;
  return {party,inventory:new Map(inventory),scenePatches:new Map(scenePatches),roleState,location,mainX,mainY,save:{flags,lastBattle}};
}

export async function runEvent(ctx,game,{scene,slot,id,usedItem,view={},onCall}) {
  const location = {...game.location};
  const result = await ctx.playGameEvent({
    game, catalog:ctx.catalog,sceneId:scene,eventSlot:slot,usedItem,program:ctx.programs.get(id),
    run:(program,invoke)=>ctx.runGameScript(program, async (name,...args)=>{
      const value = await invoke(name,...args);
      onCall?.(name,args,value);
      return value;
    }),
    view:{
      getScene:id=>sceneFor(ctx,game,id), getProgram:id=>ctx.programs.get(id),
      talk(){}, preview(){}, reward(){}, message(){}, wave(){}, music(){}, fade(){},hidePlayer(){},
      oldTalk:async id=>(await ctx.read('talk/'+id)).json(),
      animation(map,target,frames,final,update){update(final,final-(frames[0]??final));},
      setFacing(direction){ location.facing=direction; },
      setPosition(x,y){ Object.assign(location,{x,y}); },
      travel(moving,sx,sy,x,y) {
        if (moving) Object.assign(location,{x,y,facing:y!==sy ? y>sy?3:0 : x>sx?1:2});
      },
      ...view,
    },
  });
  if (result.ended!=='defeat') {
    const { inventory,party,roleState,scenePatches,flags,lastBattle } = result;
    if (result.ended==='complete') flags.finished=true;
    Object.assign(game,{inventory,party,roleState,scenePatches,location,save:{flags,lastBattle}});
  }
  return result;
}
