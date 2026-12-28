// Differential script probes only. The fixtures bypass entry and movement.
// A successful execution neither proves reachability nor covers all paths.
import {freshState,runEvent,fingerprint,seedRandom} from './verify-story-runtime.mjs';

export async function probe(ctx,events) {
  const runs=[];
  for(const row of events) {
    const site=row.possibleSites[0];
    if(!site) continue;
    for(const available of [false,true]) {
      const state=freshState(ctx);
      const argsFor=name=>row.operations.filter(c=>c[0]===name).map(c=>c[1]);
      const companions=[...new Set(argsFor('inteam'))].filter(id=>id>0);
      const usedItem=available?argsFor('isusingitem')[0]:undefined;
      if(available) {
        state.party.push(...companions.slice(0,5));
        state.inventory=new Map(ctx.data.items.map(i=>[i.id,i.id===ctx.catalog.moneyItemId?10000:1]));
      }
      state.roleState=[{id:0,morality:available?90:10,fame:available?200:0,attack:available?100:1}];
      const host=[];
      const responses=[];
      const prior=Math.random;
      Math.random=seedRandom(760+row.id);
      const params={id:row.id,scene:site.scene??70,slot:site.slot,available,usedItem};
      try {
        const result=await runEvent(ctx,state,{...params,
          onCall(name,args,value){
            host.push([name,args,value]);
            if(typeof value==='boolean') responses.push([name,args,value]);
          },
          view:{
            ask:()=>available,shop:()=>available?0:undefined,
            battle:()=>({won:available,settlement:[],inventoryDelta:[]}),
          },
        });
        runs.push({...params,responses,state:fingerprint(state),calls:fingerprint(host),ended:result.ended});
      } catch(error) {
        runs.push({...params,error:error.message});
      } finally {Math.random=prior;}
    }
  }
  return runs;
}

// Separate encounter-level checks use the default party or the record's mandatory
// lineup. The four reserved records are retained even when they contain no foes.
export async function battles(ctx) {
  const traces=[];
  for(const {id} of ctx.wars) {
    const spec=await ctx.data.loadBattle(id);
    const actions=[];
    const model=ctx.createClassicBattle(spec,{inventory:ctx.data.inventory,rng:seedRandom(760+id),
      onEvent:event=>actions.push(event)});
    model.setAuto(true);
    for(let i=0;i<4000&&model.state.result===null;i++) model.step(250);
    const {result,round,settlement,inventoryDelta}=model.state;
    traces.push({id,team:spec.team.map(role=>role.id),enemies:spec.enemy.map(role=>role.id),round,
      result:result===null?'timeout':result?'won':'lost',actions:fingerprint(actions),settlement,inventoryDelta});
  }
  return traces;
}
