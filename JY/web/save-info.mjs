const saveTime = new Intl.DateTimeFormat('zh-TW', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

const englishSaveTime=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});

export function describeSaveSlot(save,scenes,roles,words) {
  const copy=(key,values,defaultZh)=>words?.text(key,values)??defaultZh;
  const english=words?.language==='en';
  if(!save?.location)return {location:copy('save.empty',{},'空槽'),detail:''};
  const place=save.location.id==='world'?copy('save.world',{},'江湖大地圖')
    : scenes.find(scene=>scene.id===save.location.id)?.name??copy('save.unknown',{},'原作場景');
  const location=save.flags?.finished?copy('save.finished',{place},'已通關 · '+place):place;
  const stamp = typeof save.savedAt === 'string' ? Date.parse(save.savedAt) : NaN;
  const party = Array.isArray(save.party) ? save.party.filter(id => Number.isInteger(id) && id >= 0) : [];
  const patches = Array.isArray(save.roleState) ? save.roleState : [];
  const names = party.map(id => patches.find(entry=>entry?.id===id)?.name || roles?.[id]?.name).filter(Boolean);
  const details = [];
  if(Number.isFinite(stamp)){const date=(english?englishSaveTime:saveTime).format(stamp);details.push(copy('save.date',{date},'儲存於 '+date));}
  if (party.length) {
    details.push(copy('save.party',{count:party.length},party.length+' 人隊伍'));
    if(names.length)details.push(names.join(english?', ':'、'));
  }
  return { location, detail: details.join(' · ') };
}
