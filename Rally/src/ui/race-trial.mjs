// All words are put on the race's existing bitmap page during startup.
import { GOLD, MINT, PAPER } from './race-art.mjs';

export const TRIAL_TEXT={
  zh:{mode:'计时赛',sector:'赛段',best:'最佳用时',gap:'对比纪录',last:'上段用时',apex:'完美切弯',seconds:'秒'},
  en:{mode:'Time trial',sector:'Sector',best:'Best',gap:'vs best',last:'Last split',apex:'Apexes',seconds:'s'}
};

/** The gap is cumulative at the last timing line. A minus sign means faster. */
export function gapLabel(delta,lang){
  const ticks=Math.round(Math.abs(delta)*100);
  const prefix=ticks===0?'':delta<0?'-':'+';
  return prefix+(ticks/100).toFixed(2)+TRIAL_TEXT[lang].seconds;
}

/** Redraw text only when crossing a timing line, scoring a corner or changing
 * language. The main race clock remains the only continuous time readout. */
export function createTrialReadout({group,root,panel,font,clock}){
  const node=group(root),plate=panel(node);
  const caption=font.label(node,'',GOLD),value=font.label(node,'',PAPER);
  let locale,lastValue,lastType,lastTotal;
  node.visible=false;
  return {
    node,caption,value,
    layout(x,y,w,h){
      node.x=x;node.y=y;plate.rect(0,0,w,h);
      caption.rect(6,4,w-12,h*.38,15);
      value.rect(6,h*.4,w-12,h*.51,21);
    },
    update(data,lang){
      const label=TRIAL_TEXT[lang];
      const type=Number.isFinite(data.delta)?'gap':data.lastSplit?'last':data.previousBest>0?'best':'apex';
      const n=type==='gap'?data.delta:type==='last'?data.lastSplit.time:type==='best'?data.previousBest:data.apexCount;
      if(lastType===type&&locale===lang&&lastValue===n&&lastTotal===data.apexTotal)return;
      locale=lang;lastValue=n;lastType=type;lastTotal=data.apexTotal;
      caption.setText(label[type]);
      value.setText(type==='gap'?gapLabel(n,lang):type==='apex'?n+'/'+data.apexTotal:clock(n));
      value.setColor(type!=='gap'||Math.abs(n)<.005?PAPER:n<0?MINT:0xff9871);
    }
  };
}
