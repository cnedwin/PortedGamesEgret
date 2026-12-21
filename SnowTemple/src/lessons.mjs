// Small reminders at the moment a mechanic becomes relevant. No extra rules or combat pauses.
// The later ones wait for a quiet moment: asked while another reminder is still up (`busy`), they keep
// for the next occasion.
const LATER = {
  dodge: ['lunge', '闪避后立刻出枪，是一记追身长刺。'],
  glideStart: ['sweep', '踏雪时出枪，回身横扫。'],
  drink: ['wine', '酒意十秒：出枪更重，挨打也更疼。'],
  ignite: ['fire', '把人打进火里，他会烧起来。'],
  arrowStuck: ['cover', '草垛、石头和车能挡箭。']
};

export function createLessons({ structured = false } = {}) {
  const seen = new Set();
  return (event, counterAvailable = true, busy = false) => {
    if (event.type === 'riposte') seen.add('counter');
    let id, text, action = null;
    if (event.type === 'stage' && event.stage === 'yard') {
      id = 'guard'; action = 'guard'; text = '看准抬手，快挨打时格挡可弹反。';
    } else if ((event.type === 'block' || event.type === 'parry') && counterAvailable) {
      id = 'counter'; action = 'attack'; text = '金环亮起，出枪接回马枪。';
    } else if (event.type === 'guardBreak') {
      id = 'stamina'; text = '拉开距离，松开格挡恢复气力。';
    } else if (event.type === 'stage' && event.stage === 'boss') {
      id = 'boss'; action = 'dodge'; text = '斜纹不可挡，闪避离开预警范围。';
    } else if (event.type === 'slash' && event.cut === 2 && !event.form) {
      if (busy) return null;
      id = 'charge'; text = '出枪后按住不放，下一枪蓄成重劈。';
    } else if (LATER[event.type]) {
      if (busy) return null;
      [id, text] = LATER[event.type];
    }
    if (!id || seen.has(id)) return null;
    seen.add(id);
    return structured ? { text, action } : text;
  };
}

// Independent of the combat clock. A refreshed counter extends the same
// opening. A broken guard or interrupted window is not a missed input.
export function createCounterCoach() {
  let open=false, misses=0, phase='watch', start=0;
  return {
    get phase(){return phase;},
    get misses(){return misses;},
    skip(){phase='done';open=false;},
    event(e,available) {
      if(phase==='done')return;
      if(e.type==='riposte'){phase='mastered';open=false;misses=0;return;}
      if(phase==='mastered')return;
      if(e.type==='guardBreak'||e.type==='hurt'||e.type==='fall'){open=false;return;}
      if((e.type==='block'||e.type==='parry')&&available){
        open=true;
        if(phase==='armed'||phase==='show')phase='key';
      }
    },
    step(game,busy){
      if(open&&!game.hero.counter){
        open=false;
        if(phase==='key')phase='done';
        else if(++misses===2)phase='waiting';
      }
      if(phase==='waiting'&&!open&&!busy&&!game.cine&&!game.over&&!game.choice&&
        !['dead','hurt','cut','riposte'].includes(game.hero.state)&&
        !game.shots.some(s=>s.from==='foe')&&
        !game.foes.some(f=>f.state==='windup'||f.state==='strike')){
        phase='show';start=game.time;
      }
      if(phase==='show'&&game.time-start>=3.6)phase='armed';
      return phase;
    },
    elapsed(now){return now-start;}
  };
}
