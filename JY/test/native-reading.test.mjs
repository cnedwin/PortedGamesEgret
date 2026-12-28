import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const { checkView,planView } = await import('@egret/engine/web/view');
const { paginateDialogue, createOpeningDialogue, dialogueDescription } = await import('../web/opening-dialogue.mjs');
const { createDialogueJournal, journalDescription, reflowJournalText } = await import('../web/jyx2/ui/dialogue-journal.mjs');
const { createReadingRows, readingLabels } = await import('../web/jyx2/ui/native/reading-view.mjs');

const defer=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
const turn=()=>new Promise(resolve=>setImmediate(resolve));
function scope(){const c=new AbortController(),rows=[];return {signal:c.signal,use(value){rows.push(value);return value},dispose(){if(c.signal.aborted)return;c.abort();for(const x of rows)x.dispose?.()}};}
function lab(){
  let latest,blocks=[],width=400;const callbacks=[];
  const game={scope:scope(),engine:{createScope:scope},invalidate(){},
    browser:{async createParagraphLabel(offer){
      const job=defer(),label={ready:job.promise,bounds:{height:50},display:{text:offer.text},
        set({text}){this.display.text=text;}};
      callbacks.push({offer,job,label});return label;
    }},
    show(description,options){
      const positions=new Map();let disposed=false;
      const view={description,options,focus(){return true},refresh(){},show(){},hide(){},activate(){},deactivate(){},cover(){},reveal(){},
        close(){disposed=true},textReady(){return Promise.resolve()},rect(){return {width,height:300}},
        get(name){if(!positions.has(name))positions.set(name,{addChild(x){blocks.push(x)}});return positions.get(name)},
        replaceChildren(name,children){this.children=children},scroll(){return {maximum:10,scrollTo(){}}},
        get disposed(){return disposed}};
      latest=view;options.built?.(view);return view;
    }};
  return {game,callbacks,get latest(){return latest},get blocks(){return blocks},resize(value){width=value;latest.options.built?.(latest)}};
}
const generic='An original training page with independent fixture writing. '.repeat(4);

test('logical pagination is retained; no layout change adjusts event acknowledgement',async()=>{
  const h=lab(),pages=[],frames=[],barrier=defer();let acknowledgements=0;
  const dialogue=createOpeningDialogue({game:h.game,onPage:page=>pages.push(page),presentFrame:()=>{frames.push(1);return barrier.promise},onAcknowledge:()=>acknowledgements++});
  const flow=dialogue.talk({text:generic,head:-1,style:3,voice:7});
  await turn();assert.equal(dialogue.waiting,false);assert.equal(dialogue.confirm(),false);
  h.callbacks[0].job.resolve();await turn();assert.equal(frames.length,1);assert.equal(pages.length,0);barrier.resolve();await turn();
  assert.equal(dialogue.waiting,true);assert.equal(pages.length,1);assert.equal(pages[0].voice,7);
  assert.equal(pages[0].text,paginateDialogue(generic)[0]);assert.equal(dialogue.confirm(),true);assert.equal(dialogue.confirm(),false);
  await turn();h.callbacks[1].job.resolve();await turn();assert.equal(pages[1].page,2);assert.equal(dialogue.skip(),true);
  assert.equal(await flow,false);assert.equal(acknowledgements,2);assert.equal(dialogue.presenting,false);
});

test('closing a pending acknowledgement rejects the caller, never reports a further page',async()=>{
  const h=lab(),pages=[];const dialogue=createOpeningDialogue({game:h.game,onPage:p=>pages.push(p)});
  const action=dialogue.talk({text:generic,head:-1,style:3});await turn();h.callbacks[0].job.resolve();await turn();
  assert.equal(dialogue.waiting,true);dialogue.close();await assert.rejects(action,{name:'AbortError'});
  assert.equal(dialogue.confirm(),false);assert.equal(pages.length,1);
});

test('a superseded portrait/landscape paragraph cannot attach into the replacement view',async()=>{
  const h=lab();const rows=createReadingRows({game:h.game,scope:h.game.scope,body:'body',rows:()=>[{body:'New fixture'}]});
  const view=h.game.show({},{});const one=rows.render(view);let done=false;void rows.ready().then(()=>{done=true});
  const two=rows.render(view);await turn();h.callbacks[0].job.resolve();await one;assert.equal(done,false);
  h.callbacks[1].job.resolve();await two;await rows.ready();assert.equal(h.blocks.length,1);assert.equal(h.blocks[0].text,'New fixture');
  rows.close();
});

test('journal review, paging, and close preserve caller entries and their 60-page bound',async()=>{
  const h=lab(),controller=new AbortController(),entries=[];let restored=0;
  const journal=createDialogueJournal(entries,{game:h.game,signal:controller.signal,restoreFocus:()=>restored++});
  for(let i=0;i<62;i++)journal.record('Fixture '+i,'Independent review note '+i);
  assert.equal(entries.length,60);assert.equal(entries[0].speaker,'Fixture 2');const before=structuredClone(entries);
  journal.show();await turn();assert.ok(journal.open);for(const p of h.callbacks)p.job.resolve();await turn();
  const view=h.latest;view.options.bind['journal-previous'].tap();await turn();for(const p of h.callbacks)p.job.resolve();await turn();
  assert.deepEqual(entries,before);assert.equal(journal.handleKey('Escape',false),true);await turn();assert.equal(journal.open,false);assert.equal(restored,1);
  assert.deepEqual(entries,before);controller.abort();
});

test('journal removes the legacy 40-unit wraps without changing authored newlines or pagination',()=>{
  for(const value of ['一'.repeat(21)+'\n'+'二'.repeat(45),generic,'a'.repeat(39)+'江\n'+'a'.repeat(95)]){
    assert.deepEqual(paginateDialogue(value).map(reflowJournalText),paginateDialogue(value,''));
  }
});

test('native dialogue and journal expose the scene, keep touch targets separate and retain page controls',()=>{
  for(const lang of ['en','zh'])for(const [width,height,form] of [
    [932,320,'phone'],[640,360,'phone'],[360,779,'phone'],[824,566,'tablet'],[560,840,'tablet']
  ]){
    const area={x:12,y:7,width,height},portrait=width<height,L=readingLabels(lang);
    const plan=description=>{
      assert.ok(checkView(description).size>0);
      const v=planView(description,{orientation:portrait?'portrait':'landscape',form,screen:area,safe:area});
      return name=>v.parts[v.names.get(name)]?.rect;
    };
    function targets(rect,names){
      const occupied=[];
      for(const name of names){
        const r=rect(name);
        assert.ok(r.width>=44&&r.height>=44,name+' meets minimum target size');
        assert.ok(r.x>=area.x&&r.y>=area.y&&r.x+r.width<=area.x+width+1e-5&&r.y+r.height<=area.y+height+1e-5,name);
        for(const a of occupied)assert.ok(a.x+a.width<=r.x||r.x+r.width<=a.x||a.y+a.height<=r.y||r.y+r.height<=a.y,name+' overlaps');
        occupied.push(r);
      }
    }
    for(const right of [true,false]){
      const rect=plan(dialogueDescription(L,{portrait:true,right,heading:'長風',index:0,pages:2}));
      const band=rect('dialogue-band');
      assert.ok(band.height<=height*.4&&band.y+band.height>=area.y+height-10);
      assert.ok(rect('dialogue-body').height>=80);
      // The speaker stays at the left edge across all source portrait styles.
      const art=rect('dialogue-art'),body=rect('dialogue-body');
      if(!portrait)assert.ok(art.x+art.width<=body.x);
      else assert.ok(art.x+art.width<=rect('dialogue-speaker').x);
      assert.ok(rect('dialogue-copy').width>=width*.93);
      assert.ok(rect('dialogue-history').y+rect('dialogue-history').height<band.y);
      assert.ok(rect('dialogue-skip-read').y+rect('dialogue-skip-read').height<band.y);
      targets(rect,['dialogue-history','dialogue-skip-read','dialogue-continue']);
    }
    const one=plan(journalDescription(L,1,1)),many=plan(journalDescription(L,20,60));
    targets(one,['journal-back']);
    assert.equal(one('journal-previous'),undefined);
    assert.equal(one('journal-next'),undefined);
    targets(many,['journal-back','journal-previous','journal-next']);
    assert.ok(many('journal-body').height>=140);
  }
});

test('a subtitle tap reveals unseen lines first, then advances once after the accepted frame',async()=>{
  const h=lab(),pages=[],ack=[];
  const dialogue=createOpeningDialogue({game:h.game,onPage:p=>pages.push(p.page),onAcknowledge:v=>ack.push(v.skip)});
  const result=dialogue.talk({text:'短篇對話',head:-1,style:3});
  await turn();
  const copy=h.latest.options.bind['dialogue-copy'];
  assert.equal(copy.pointerOnly,true);
  copy.tap();
  assert.deepEqual(ack,[]);
  h.callbacks[0].job.resolve();
  await turn();
  assert.deepEqual(pages,[1]);
  const scroll={offset:0,maximum:48,page(n){this.offset+=n*48;}};
  h.latest.scroll=()=>scroll;
  copy.tap();
  assert.equal(scroll.offset,48);
  assert.deepEqual(ack,[]);
  copy.tap();
  h.latest.options.bind['dialogue-continue'].tap();
  assert.equal(await result,true);
  assert.deepEqual(ack,[false]);
  dialogue.close();
});

test('the last Han character does not occupy a page of its own',()=>{
  const text='江'.repeat(80)+'湖';
  const pages=paginateDialogue(text,'');
  assert.equal(pages.length,2);
  assert.ok(pages[1].length>=20);
  assert.equal(pages.join(''),text);
});

test('intro page numbers skip animations, and a complete sentence stays with its punctuation',async()=>{
  const {openingProgress}=await import('../web/opening-dialogue.mjs');
  const first='壹'.repeat(49)+'．', second='貳'.repeat(9)+'遊戲'+'參'.repeat(20);
  const source=first+second;
  const parts=paginateDialogue(source);
  assert.deepEqual(parts.map(reflowJournalText),[first,second]);
  assert.equal(paginateDialogue(source,'').join(''),source);
  const count=openingProgress([{name:'Talk',args:[source]},{name:'PlayAnimation'},{name:'Talk',args:['晚安。']}]);
  assert.deepEqual(count(0),{offset:0,total:3});
  assert.equal(count(1),undefined);
  assert.deepEqual(count(2),{offset:2,total:3});
});

test('the native paragraph and journal keep legacy dot runs together and move short tails to a clause',async()=>{
  for(const body of ['dialogue-body','journal-body']){
    for(const [left,right,split] of [
      ['江'.repeat(18)+'，','風吹過樹林了呀．．．．．．'+'水'.repeat(25),31],
      ['風'.repeat(25)+'，','行到水窮處再歸來吧．',31],
      ['林'.repeat(18)+'，','再往前走就是山路了。',19],
    ]){
      const h=lab(),view=h.game.show({},{}),source=left+right;
      const rows=createReadingRows({game:h.game,scope:h.game.scope,body,rows:()=>[{body:source}]});
      const job=rows.render(view);
      const jobInfo=h.callbacks[0];
      jobInfo.label.metrics={width:310,lines:[
        {start:0,end:split,width:split*10},{start:split,end:source.length,width:(source.length-split)*10}
      ]};
      jobInfo.job.resolve();await job;
      assert.equal(h.blocks[0].text,split===left.length?source:left+'\n'+right);
      assert.equal(view.children[0].children.at(-1).label,source);
      rows.close();
    }
  }
});

test('English sentences and words cross the legacy grid intact without changing the number of pages',()=>{
  const first='Follow the path through the old pine forest and look for the lantern. ';
  for(const source of [first+'The lantern swings softly in the evening breeze. '.repeat(3),
    'Carefully cross the stream and follow the road '.repeat(10)]){
    const parts=paginateDialogue(source,'');
    assert.equal(parts.join(''),source);
    assert.equal(parts.length,Math.ceil(source.length/160));
    assert.ok(parts.every(part=>part.length<=160));
    assert.deepEqual(paginateDialogue(source).map(reflowJournalText),parts);
    for(const part of parts.slice(0,-1))assert.match(part,/ $/);
    if(source.startsWith(first))assert.equal(parts[0],first+'The lantern swings softly in the evening breeze. ');
  }
});

test('a narrow paragraph reflows once without pinning later breaks from the old width',async()=>{
  const h=lab(),view=h.game.show({},{}),left='甲'.repeat(18)+'，';
  const right='乙'.repeat(7)+'．．．．．．'+'丙'.repeat(15)+'！'+'丁'.repeat(9);
  const rows=createReadingRows({game:h.game,scope:h.game.scope,body:'dialogue-body',rows:()=>[{body:left+right}]});
  const rendered=rows.render(view);
  const {label,job}=h.callbacks[0],revision=defer();
  label.metrics={width:416,lines:[
    {start:0,end:26,width:416},{start:26,end:52,width:416},{start:52,end:57,width:80}
  ]};
  label.set=({text})=>{label.display.text=text;label.ready=revision.promise};
  job.resolve();await turn();
  assert.equal(h.blocks.length,0);
  revision.resolve();await rendered;
  assert.equal(h.blocks[0].text,left+'\n'+right);
  rows.close();
});

test('remeasure after a dot-run repair before balancing a stranded stop or a partial last sentence',async()=>{
  for(const [width,first,second,last] of [
    [32,'客倌，看你一身打扮，不像是本地人，大老遠趕來，','想必旅途一定勞累了．要不要在這住上一宿，','讓你的體力，元氣恢復恢復．'],
    [31,'甲'.repeat(18)+'，','乙'.repeat(7)+'．．．．．．'+'丙'.repeat(15)+'！','怎麼突然就睡著了．'],
  ]){
    const h=lab(),view=h.game.show({},{}),source=first+second+last;
    const rows=createReadingRows({game:h.game,scope:h.game.scope,body:'dialogue-body',rows:()=>[{body:source}]});
    const rendered=rows.render(view);
    const {label,job}=h.callbacks[0];
    const measure=text=>{
      let start=0;
      const lines=[];
      for(const part of text.split('\n')){
        const end=start+part.length;
        while(start<end){
          const to=Math.min(end,start+width);
          lines.push({start,end:to,width:to-start});
          start=to;
        }
        start++;
      }
      return {width,lines};
    };
    label.metrics=measure(source);
    label.set=({text})=>{label.display.text=text;label.metrics=measure(text)};
    job.resolve();await rendered;
    assert.equal(h.blocks[0].text,[first,second,last].join('\n'));
    assert.equal(label.metrics.lines.length,3);
    assert.equal(view.children[0].children.at(-1).label,source);
    rows.close();
  }
});

test('Continue and keyboard confirmation reveal remaining lines before reporting progress',async()=>{
  const h=lab(),ack=[];
  const dialogue=createOpeningDialogue({game:h.game,onAcknowledge:({skip})=>ack.push(skip)});
  const result=dialogue.talk({text:'測試山路',head:-1,style:3});
  await turn();h.callbacks[0].job.resolve();await turn();
  const body={offset:0,maximum:96,page(n){this.offset+=n*48;}};
  h.latest.scroll=()=>body;
  const bind=h.latest.options.bind;
  bind['dialogue-continue'].tap();
  assert.equal(body.offset,48);
  assert.match(bind['dialogue-page'].text(),/↓/);
  assert.equal(dialogue.confirm(),false);
  assert.equal(body.offset,96);
  assert.doesNotMatch(bind['dialogue-page'].text(),/↓/);
  assert.equal(dialogue.waiting,true);
  assert.deepEqual(ack,[]);
  assert.equal(dialogue.confirm(),true);
  assert.equal(await result,true);
  assert.deepEqual(ack,[false]);dialogue.close();
});
