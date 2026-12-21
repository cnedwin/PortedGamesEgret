import { SERIF, wrapText } from '../engine/ui.mjs';
import { poly, rrect } from '../art/draw.mjs';
import { pearl, champagne, mist, cameo, muse, starRule } from '../art/journal.mjs';
import { paintProfile } from '../art/character-art.mjs';
import { stopwatch, lapPhoto } from '../art/lap-photo.mjs';
import { loadJournalArt } from '../art/campus-art.mjs';
import { drawKeepsake } from '../art/keepsakes.mjs';
import { HEROINES } from '../data/cast.mjs';
import { PLACES, SLOTS_OF_DAY } from '../data/places.mjs';
import { FIRST_EVENING, firstEveningTime, firstEveningAction } from '../first-evening.mjs';
import { datePlan, inbox, nextMeeting, readMessage, sendReply } from '../messages.mjs';

const TOPIC = {
  lap:['錯過的一圈','Yesterday’s lap'],
  hello: ['剛認識的那天', 'First impressions'],
  evening: ['櫻花道的邀請', 'One lap together'],
  promise: ['下次的約定', 'Our next date'],
  after: ['約會以後', 'After our date'],
};
const PER_PAGE = 6;

function status(row) {
  if(row.kind==='evening' && row.phase==='missed')return ['已錯過','Missed'];
  if (!row.read) return ['未讀', 'New'];
  if (row.kind === 'evening') return TOPIC.evening;
  if (row.kind === 'promise') return TOPIC.promise;
  if (row.choice === null) return ['等你回覆', 'Your turn'];
  return row.reunited ? TOPIC[row.kind] : ['見面再聊', 'See you soon'];
}

export function whenAndWhere(L, meet) {
  if (!meet) return L(['本學期已沒有合適的時段', 'No time left this term']);
  const when = meet.now ? L(['現在', 'Now']) : L(['第 ' + meet.day + ' 天', 'Day ' + meet.day]) + ' ' + L(SLOTS_OF_DAY[meet.slot].name);
  return when + ' · ' + L(PLACES[meet.place].name);
}

/** Keep each row in place while it is open, even as unread messages become read. */
export function createInbox(game, { close, repaint, openFirst }) {
  const { state: s, L } = game;
  const initial = inbox(s);
  const ids = initial.map(row => row.id);
  let track;
  if(initial.some(r=>r.kind==='lap'))void loadJournalArt('field').then(image=>{
    track=image;
    if(image && selected==='linxia-lap') repaint();
  });
  const preferred = openFirst && !ids.includes('linxia-lap') ? 'first-evening' : initial.find(row => !row.read)?.id
    ?? initial.find(row => row.kind === 'promise' || (row.lines && row.choice === null))?.id;
  let selected = ids.includes(preferred) ? preferred : ids[0];
  let page = Math.max(0, Math.floor(ids.indexOf(selected) / PER_PAGE));
  const total = Math.ceil(ids.length / PER_PAGE);

  function open(id = selected) {
    selected = id;
    if (readMessage(s, id)) game.save();
  }
  function choose(id) {
    open(id);
    repaint();
  }
  let focusRow;
  function pocket(p,rows,item,lead) {
    const {w,h}=p.panel, {g}=p;
    const list=ids.slice(page*PER_PAGE,(page+1)*PER_PAGE);
    const slots=PER_PAGE+(total>1?2:0);
    const span=w/slots;
    const strip=ids.length>1;
    if(strip) {
      g.fillStyle='#0f1b37b0'; g.fillRect(0,56,w,60);
      const start=(w-list.length*span)/2;
      for(const [i,id] of list.entries()) {
        const row=rows.get(id), person=HEROINES[row.girl], active=id===selected;
        const x=start+span*i;
        cameo(g,row.girl,x+span/2,85,active?20:18,person.color,active);
        if(!row.read)p.heart(x+span/2+13,98,6,'#ff8292');
        p.hit(x,58,span,55,()=>choose(id),{selected:active,label:[L(person.name),L(TOPIC[row.kind]),L(status(row))].join(' · ')});
        if(active)focusRow=p.panel.controlBoxes.at(-1).name;
      }
      if(total>1)for(const direction of [-1,1]){
        const x=direction<0?0:w-span;
        p.text(direction<0?'‹':'›',x+span/2,62,{align:'center',size:31,color:champagne});
        p.hit(x,58,span,55,()=>{
          page=(page+direction+total)%total;
          choose(ids[page*PER_PAGE]);
          p.panel.view.focus(focusRow);
        },{label:L(direction<0?['上一頁','Previous']:['下一頁','Next'])});
      }
    }
    const bottom=h-74, width=w-60;
    // Measure the particular messages before placing the paper and the portrait.
    const blocks=[];
    let used=0;
    const block=(height,draw)=>{
      const at=used;
      blocks.push(y=>draw(y+at));
      used+=height;
    };
    const lines=(label,size,weight,limit=width)=>{
      p.font(size,weight);
      return wrapText(g,label,limit);
    };
    const caption=(label,color=mist,size=16,weight=500)=>{
      const text=lines(label,size,weight);
      block(20*text.length+7,y=>p.text(text.join('\n'),30,y,{size,weight,color,lineH:20}));
    };
    const action=(label,target)=>{
      block(56,y=>p.button(26,y,w-52,53,L(label),()=>close(target),{size:17,kind:'primary'}));
    };
    const bubble=(pair,mine=false)=>{
      const text=lines(L(pair),16,550,width-20);
      const bw=Math.min(width,Math.max(...text.map(l=>g.measureText(l).width))+20);
      const height=text.length*21+15;
      const x=mine?w-30-bw:30;
      block(height+10,y=>{
        const fill=mine?'#8a3e62':'#fff7ef';
        p.card(x,y,bw,height,{fill,stroke:mine?'#f1a998':'#ffe5ba',shadow:.05,r:14});
        g.fillStyle=fill;
        const corner=mine?x+bw:x, d=mine?1:-1;
        g.fill(poly([[corner-3*d,y+11],[corner+7*d,y+8],[corner-3*d,y+23]]));
        p.text(text.join('\n'),x+10,y+6,{size:16,lineH:21,weight:550,color:mine?pearl:'#262741'});
      });
    };
    const visit=(meet,label,enabled=true)=>{
      caption(whenAndWhere(L,meet),champagne,16,650);
      if(meet?.now&&enabled)action(label,'meet:'+item.girl);
    };
    if(item.kind==='evening'){
      bubble(FIRST_EVENING.message);
      caption(L(firstEveningTime(item))+' · '+L(FIRST_EVENING.venue),champagne,17,700);
      caption(L(FIRST_EVENING.task),pearl);
      const label=firstEveningAction(item);
      if(label){
        if(item.phase==='upcoming') caption(L(['可以先去做別的事，傍晚再來。','You can explore first and come back this evening.']));
        action(label,'first-evening');
      }else caption(L(item.phase==='completed'?['已赴約','Meeting complete']:['已錯過這次邀約','Meeting missed']));
    }else if(item.kind==='promise'){
      bubble(item.scene.promise);
      const {spot,meeting,needs,ready}=datePlan(s,item.girl);
      caption(L(spot.name),champagne,18,700);
      caption(L(['先去找她，再從「上回的約定」選擇赴約。','Find her and select “Our promise” to go on the date.']),pearl);
      caption(L(['消耗 20 體力和一個時段','20 energy and one time slot'])+'  ·  '+(spot.cost?'¥'+spot.cost:L(['免費','Free'])));
      if(needs.length&&meeting) caption(L(['還需要','Still needed'])+'  '+needs.map(L).join(' · '),'#ffc5be');
      visit(meeting,['去找她赴約','Go find her'],ready);
    }else{
      if(item.kind==='lap')block(94,y=>lapPhoto(g,track,30,y,width,85));
      bubble(item.lines.incoming);
      if(item.choice===null){
        caption(L(['想怎麼回她？','What will you say?']),champagne,17,650);
        item.lines.choices.forEach(({answer},choice)=>{
          const text=lines(L(answer),16,550,width-46);
          const height=Math.max(55,text.length*21+18);
          block(height+9,y=>{
            const fill=p.gradient(26,w-52,choice?'#314564':'#77405f',choice?'#222d4a':'#412e51');
            p.card(26,y,w-52,height,{fill,stroke:choice?'#92aaca':'#dfa097',shadow:.09,r:14});
            p.text('0'+(choice+1),37,y+height/2-11,{size:16,family:SERIF,weight:700,color:champagne});
            g.fillStyle='#ffe3c070';g.fillRect(64,y+11,1,height-22);
            p.text(text.join('\n'),71,y+(height-text.length*21)/2,{size:16,weight:550,lineH:21,color:pearl});
            p.hit(26,y,w-52,height,()=>reply(item,choice),{label:L(['回覆','Reply'])+' · '+L(answer)});
          });
        });
        caption(L(['她會記得你說的話。','She’ll remember your answer.']),mist,15);
      }else{
        const chosen=item.lines.choices[item.choice];
        bubble(chosen.answer,true);
        bubble(chosen.reply);
        if(item.reunited){
          caption(L(['後來見面時，她說……','When you met again…']),champagne,16,700);
          caption(L(chosen.reunion),pearl);
        }else visit(nextMeeting(s,item.girl),['當面聊聊','Meet her']);
      }
    }
    const start=strip?119:58;
    const top=bottom-used-89;
    const room=top-start;
    if(room>=96)paintProfile(g,item.girl,w/2,start,Math.min(590,room*1.72));
    p.sheet(10,top,w-20,bottom-top,{accent:lead.color,dark:true});
    if(room<96) cameo(g,item.girl,50,top+35,21,lead.color,true);
    const x=room<96?85:30;
    p.text(L(lead.name),x,top+11,{family:SERIF,size:22,weight:750,color:pearl});
    const name=L(item.kind==='after'?item.scene.name:TOPIC[item.kind])+' · '+L(['第 '+item.day+' 天','Day '+item.day]);
    p.text(name,x,top+41,{size:Math.min(15,15*(w-79-x)/p.measure(name,15,600)),color:champagne,weight:600});
    if(item.kind==='evening')stopwatch(g,w-50,top+33,19);
    else if(item.kind==='after')drawKeepsake(g,item.scene,w-80,top+4,58);
    else p.heart(w-50,top+31,12,'#ff90a1');
    starRule(p,30,top+68,width);
    for(const draw of blocks)draw(top+76);
  }

  function reply(item,choice){
    if(!sendReply(s,item.id,choice))return;
    game.save();
    game.audio.play('heart');
    repaint();
  }
  function paint(p) {
    const rows = new Map(inbox(s).map(row => [row.id, row]));
    const item = rows.get(selected);
    if (!item) return;
    const lead = HEROINES[item.girl];
    if(game.stage.layout.portrait)return pocket(p,rows,item,lead);
    const {g} = p;
    muse(p, item.girl, lead.color, 428);
    const list = ids.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
    p.text(L(['私人訊息','Messages']), 36, 111, {family:SERIF, size:25, weight:750, color:pearl});
    p.text(String(ids.length).padStart(2,'0'), 263, 117, {size:19, color:champagne, align:'right'});
    starRule(p,36,157,242);
    list.forEach((id,i) => {
      const row = rows.get(id), person = HEROINES[row.girl], y=174+i*73;
      const active = id === selected;
      const face = p.gradient(23,251,active?'#ae4e6df5':'#17243fd6',active?'#813855da':'#17243f82');
      p.card(23,y,251,66,{fill:face,stroke:active?'#ffce9d':'#efd8de4d',shadow:.08,r:16});
      cameo(g,row.girl,60,y+33,24,person.color,active);
      p.text(L(person.name),101,y+6,{size:18,weight:700,color:pearl});
      p.text(L(TOPIC[row.kind]),101,y+34,{size:16,color:active?'#ffe5be':mist});
      if(!row.read) p.heart(252,y+19,8,'#ff90a1');
      p.hit(23,y,251,66,()=>choose(id),{selected:active,label:[L(person.name),L(TOPIC[row.kind]),L(status(row))].join(' · ')});
      if (active) focusRow=p.panel.controlBoxes.at(-1).name;
    });
    if (total>1) {
      for (const [x,dir,label] of [[23,-1,['上一頁','Previous']],[182,1,['下一頁','Next']]]) {
        p.button(x,620,92,60,L(label),()=>{
          page=(page+dir+total)%total;
          choose(ids[page*PER_PAGE]);
          p.panel.view.focus(focusRow);
        },{size:17,kind:'dark'});
      }
      p.text((page+1)+' / '+total,148,639,{size:17,color:pearl,align:'center'});
    }
    p.sheet(622,119,623,566,{accent:lead.color,dark:true});
    p.text(L(lead.name),659,151,{family:SERIF,size:32,weight:750,color:pearl});
    const title = item.kind==='after' ? item.scene.name : TOPIC[item.kind];
    const caption = L(title)+'   ·   '+L(['第 '+item.day+' 天','Day '+item.day]);
    p.text(caption,660,202,{size:Math.min(18,18*451/p.measure(caption,18,600)),color:champagne,weight:600});
    if(item.kind==='lap')lapPhoto(g,track,1040,133,172,94);
    else if(item.kind==='evening')stopwatch(g,1163,179,32);
    else if (item.kind==='after') drawKeepsake(g,item.scene,1115,120,113);
    else {
      g.save();g.translate(1161,173);g.rotate(-.18);
      g.fillStyle = '#ffe2b7';g.strokeStyle = '#a3756d';g.lineWidth=1.2;
      g.fill(rrect(-26,-16,52,32,3));
      g.stroke(new Path2D('M-26 15L-6 0M26 15L6 0M-26 -14L0 4L26 -14'));
      p.heart(0,4,8,'#b34c65');g.restore();
    }
    starRule(p,659,244,543);

    const bubble = (pair, y, mine=false) => {
      const label=L(pair);
      p.font(20,550);
      const lines=wrapText(g,label,478);
      const width=Math.min(516,Math.max(...lines.map(l=>g.measureText(l).width))+38);
      const height=lines.length*27+26;
      const x=mine?1209-width:659;
      p.card(x,y,width,height,{fill:mine?'#8a3e62':'#fff7ef',stroke:mine?'#f1a998':'#ffe5ba',shadow:.05,r:17});
      g.fillStyle=mine?'#8a3e62':'#fff7ef';
      const corner=mine?x+width:x, d=mine?1:-1;
      g.fill(poly([[corner-2*d,y+13],[corner+10*d,y+11],[corner-2*d,y+28]]));
      p.text(lines.join('\n'),x+19,y+12,{size:20,lineH:27,weight:550,color:mine?pearl:'#262741'});
      return y+height+16;
    };
    const visit=(meet,label,enabled=true) => {
      starRule(p,659,556,530);
      p.text(whenAndWhere(L,meet),659,595,{size:20,maxW:meet?.now?270:516,lineH:25,color:pearl,weight:650});
      if(meet?.now&&enabled)
        p.button(940,576,266,68,L(label),()=>close('meet:'+item.girl),{kind:'primary',size:21});
    };
    if (item.kind==='evening') {
      bubble(FIRST_EVENING.message,267);
      p.text(L(firstEveningTime(item))+' · '+L(FIRST_EVENING.venue),659,432,{size:21,color:champagne,weight:700});
      p.text(L(FIRST_EVENING.task),659,476,{size:20,maxW:528,color:pearl});
      const action=firstEveningAction(item);
      if (action) {
        if(item.phase==='upcoming')p.text(L(['可以先去做別的事，傍晚再來。','You can explore first and come back this evening.']),659,526,{size:17,color:mist});
        p.button(659,575,547,70,L(action),()=>close('first-evening'),{kind:'primary',size:22});
      } else p.chip(L(item.phase==='completed'?['已赴約','Meeting complete']:['已錯過這次邀約','Meeting missed']),659,560,{size:18,h:38,color:'#565780'});
      return;
    }
    const second=bubble(item.kind==='promise'?item.scene.promise:item.lines.incoming,267);
    if (item.kind==='promise') {
      const {spot,meeting,needs,ready}=datePlan(s,item.girl);
      p.text(L(spot.name),659,387,{size:23,weight:700,color:champagne});
      p.text(L(['先去找她，再從「上回的約定」選擇赴約。','Find her and select “Our promise” to go on the date.']),659,432,{size:19,maxW:533,lineH:24,color:pearl});
      p.text(L(['消耗 20 體力和一個時段','20 energy and one time slot'])+'  ·  '+(spot.cost?'¥'+spot.cost:L(['免費','Free'])),659,488,{size:18,color:mist});
      if(needs.length&&meeting)p.text(L(['還需要','Still needed'])+'  '+needs.map(L).join(' · '),659,520,{size:17,color:'#ffc5be'});
      visit(meeting,['去找她赴約','Go find her'],ready);
      return;
    }
    if (item.choice===null) {
      p.text(L(['想怎麼回她？','What will you say?']),659,393,{size:21,color:champagne,weight:700});
      item.lines.choices.forEach(({answer},choice)=>{
        const y=445+choice*90;
        const fill=p.gradient(657,550,choice?'#314564':'#77405f',choice?'#222d4a':'#412e51');
        p.card(657,y,552,77,{fill,stroke:choice?'#92aaca':'#dfa097',shadow:.09,r:16});
        p.text('0'+(choice+1),679,y+23,{size:20,family:SERIF,weight:700,color:champagne});
        g.fillStyle='#ffe3c070';g.fillRect(721,y+18,1,41);
        p.font(19,550);
        const lines=wrapText(g,L(answer),443);
        p.text(lines.join('\n'),741,y+(77-25*lines.length)/2,{size:19,weight:550,lineH:25,color:pearl});
        p.hit(657,y,552,77,()=>reply(item,choice),{label:L(['回覆','Reply'])+' · '+L(answer)});
      });
      p.text(L(['她會記得你說的話。','She’ll remember your answer.']),659,633,{size:17,color:mist});
    } else {
      const choice=item.lines.choices[item.choice];
      const third=bubble(choice.answer,second,true);
      bubble(choice.reply,third);
      if(item.reunited) {
        p.text(L(['後來見面時，她說……','When you met again…']),659,566,{size:17,color:champagne,weight:700});
        p.text(L(choice.reunion),659,604,{size:18,maxW:540,lineH:24,color:pearl});
      } else visit(nextMeeting(s,item.girl),['當面聊聊','Meet her']);
    }
  }
  return { available: ids.length > 0, unread: () => inbox(s).filter(item => !item.read).length, open, paint };
}
