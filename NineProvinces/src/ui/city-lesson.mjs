// A lesson points at existing commands; only the player can spend money or
// resume time. Reloading reads the same works queue and completion log.
import { workQuote } from '../sim/world.mjs';
import { pair } from './text.mjs';
import { t } from '../i18n.mjs';

const p=(zh,en)=>pair([zh,en]);

export function cityLesson(app,id,section) {
  const {state:s, firstMonth:guide}=app, city=s.nodes[id];
  if (!guide || guide.dismissed || s.over || s.day>=guide.day+30 || city.owner!==s.player) return null;
  if (section!=='overview' && section!=='works') return null;
  if (city.work) {
    const {kind,left}=city.work;
    return {
      step:2, action:'clock',
      label:app.paused?p('2/3 · 继续推演','2/3 · Resume'):p('2/3 · 暂停推演','2/3 · Pause'),
      detail:t('workBusyDetail',{kind:t(kind),days:left})+p('。时间推进才会施工，完工后查看政令。','. Advance time to build. Check Orders once finished.'),
    };
  }
  const finished=s.log.find(entry=>entry.key==='logWorkDone' && entry.values?.place===id && entry.day>=guide.day);
  if (finished) return {
    step:3, action:'orders', label:p('3/3 · 查看政令','3/3 · Orders'),
    detail:t(finished.values.kind)+p('已完工。查看守军和武将，先寻访人才，再决定是否出征。',' completed. Check your garrison and search for officers before marching.'),
  };
  const available=['farm','market','wall','office'].filter(kind=>{
    const quote=workQuote(s,id,kind);
    return !quote.full && s.factions[s.player].coin>=quote.coin;
  });
  if (!available.length) return {
    step:1, action:'orders', label:p('先查看政令','Check orders'),
    detail:p('本城暂无能负担的工程，先查看守军与寻访人选。','No affordable upgrades here. Review troops and officers first.'),
  };
  return {
    step:1, action:'works', kind:available[0],
    label:p('1/3 · 选择营建','1/3 · Choose works'),
    detail:p('农田增粮，市场增金。选一项，核对花费和工期后再投资。','Fields yield grain, markets yield coin. Review cost and days before investing.'),
  };
}
