import { PLACE_BY_ID, RESOURCE_NAMES } from '../data/places.mjs';
import { journeyView } from '../core/journey.mjs';
import { DATA_TERMS } from './locale-data.mjs';
import { COLORS as C, button, col, text } from './native-kit.mjs';

// Each decision takes its cue from the local industry or river crossing.
const scenes = {
  ferry: ['风急停渡，岸上挤满了赶集的乡亲。', '摆渡送客', '护送货船', 'Gales have stopped the ferries. The market crowd is stranded.', 'Ferry villagers', 'Escort cargo'],
  iron: ['山道断了车轴，铁匠铺只余一炉炭火。', '先修客车', '代铸农具', 'A wagon axle has snapped. The forge has fuel for one job.', 'Mend the axle', 'Forge tools'],
  herb: ['药铺将要打烊，郎中还在等山里的新药。', '登门送药', '采药入市', 'The clinic is closing. The doctor still needs fresh herbs.', 'Bring medicine', 'Sell herbs'],
  gold: ['大集散场，钱庄门外有人丢了盘缠。', '帮寻失主', '押运银箱', 'The market closes. Someone has lost a purse by the bank.', 'Find its owner', 'Guard bullion'],
  stone: ['骤雨冲垮石阶，山上还有一队归客。', '连夜铺路', '运石下山', 'Rain has washed away the steps. Travellers wait uphill.', 'Lay new steps', 'Haul stone'],
  wood: ['夜雨压断了客栈屋脊，木排正要启程。', '留木修屋', '随排贩木', 'Rain broke the inn roof. The timber raft is about to leave.', 'Repair the inn', 'Trade timber'],
};
const place = (id, en) => {
  const name = PLACE_BY_ID[id].name;
  return en ? DATA_TERMS[name] : name;
};
const item = (id,en) => en ? DATA_TERMS[RESOURCE_NAMES[id]] : RESOURCE_NAMES[id];
const line = (s,lines=1,extra={}) => text(s,{lines,height:lines*22,size:15,color:C.ink,...extra});
const act = (name,label,data={},kind='paper',height=46) =>
  button(label,'journey-'+name,data,{kind,height,size:15,lines:height>48?2:1});
const heading = (v,en) => en ? 'Wayfarer  ·  '+v.stamps.length+'/'+v.total+' seals' : '江湖行帖　印记 '+v.stamps.length+' / '+v.total;
function gains(g,en){
  return [[g.silver,'银','silver'],[g.grain,'粮','grain'],[g.renown,'威望','renown'],
    ...Object.entries(g.res).map(([k,n])=>[n,item(k,en),item(k,en)])]
    .filter(([n])=>n).map(([n,zh,eng])=>en?'+'+n+' '+eng:zh+' +'+n).join('  ') || (en?'Renown at maximum':'威望已满');
}
export function journeyLink({world,ui}){
  const v=journeyView(world);
  if(!v)return [];
  const en=ui.language==='en';
  const next=v.phase==='travel'?place(v.target,en):v.phase==='done'?(en?'Settled':'已交帖'):(en?'Choose a road':'择路出行');
  return [act('open', (en?'Wayfarer  ·  ':'江湖行帖　')+next)];
}
export function journeyRows(ctx){
  const {world,ui}=ctx,v=journeyView(world),en=ui.language==='en';
  if(!v)return [];
  if(!ui.journeyOpen)return journeyLink(ctx);
  const rows=[act('fold',heading(v,en)+(en?'   −':'　收起'),{},'scene')];
  if(v.phase==='offer'){
    rows.push(line(en?'From '+place(v.home,en)+'. Choose a road. The second seeks new seals.':'从'+place(v.home,en)+'出发，第二条路优先寻新印。交帖后下季从终点续行。',3));
    for(const road of v.routes){
      rows.push(act('take',road.slice(1).map(id=>place(id,en)).join(' → '),
        {season:v.season,home:v.home,end:road[3],via:road.slice(1,3).join('/')},'primary',en?62:46));
    }
  }else if(v.phase==='travel'){
    if(v.target!==ui.mapPlace){
      rows.push(act('open',(en?'Go to ':'下一驿　')+place(v.target,en),{},'primary'));
    }else{
      const scene=scenes[v.options[0].story];
      rows.push(line((en?'Post ':'第 ')+(v.step+1)+(en?' / 3':' / 3 驿')+'　'+place(v.target,en),1,{bold:true,color:C.vermillion}));
      rows.push(line(scene[en?3:0],en?3:2));
      for (const opt of v.options) {
        const aid=opt.key==='aid';
        const sub=aid?(en?'2 renown':'威望 +2'):(en?'30 silver, 2 '+item(opt.item,en):'银 +30　'+item(opt.item,en)+' +2');
        const label=scene[(en?3:0)+(aid?1:2)]+'  ·  '+sub;
        rows.push(act('visit',label,{season:v.season,step:v.step,target:v.target,choice:opt.key},aid?'primary':'paper',en?58:46));
      }
      rows.push(line(en?'On delivery, three favours add 2 renown, three trades add 50 silver. Mixing both adds 6 grain.':'交帖时结算。三次行义另得威望 2，三次经商另得银 50，兼而有之另得粮 6。',en?4:3,{size:14,color:C.muted}));
    }
  }else{
    rows.push(line(en?'Delivered  ·  '+place(v.road[3],true):'行帖已交　'+place(v.road[3],false),1,{bold:true,color:C.jade}));
    rows.push(line(gains(v.receipt,en),en?3:2));
    if(v.receipt.milestone)rows.push(line(en?'Five seals! Up to 5 bonus renown.':'又集齐五枚印记！额外威望最多 5，封顶 1000。',2,{color:C.vermillion}));
  }
  rows.push(line(en?'New roads in '+v.days+' days':'距换帖 '+v.days+' 日　每集五印另得威望 5',1,{size:14,color:C.muted}));
  return [col(rows,{name:'journey-card',height:rows.reduce((h,r)=>h+r.height+5,11),padding:8,gap:5,color:C.foam??C.wash,border:{color:C.edge,width:1}})];
}
