// Game sound cues shared by the web and packaged scene.
export const SCENES = {
  title: ['title', 'wind'],
  road: ['road', 'wind'],
  yard: ['yard', 'embers'],
  gate: ['road', 'temple'],
  relay: ['relay', 'embers'],
  reeds: ['reeds', 'wind'],
  pass: ['pass', 'wind'],
  boss1: ['boss1', 'temple'],
  boss2: ['boss2', 'temple'],
  end: ['end', 'temple']
};
const DEEDS = {
  swing: ['weapon-ready', 0.115],
  guardUp: ['weapon-ready', 0.25],
  deflect: ['deflect', 0.43, 2],
  block: ['block', 0.64, 2],
  parry: ['parry', 0.76, 3],
  guardBreak: ['guard-break', 0.70, 3],
  shieldBreak: ['shield-break', 0.62, 2],
  postureBreak: ['posture-break', 0.75, 3],
  interrupt: ['interrupt', 0.42, 2],
  dodge: ['dodge', 0.32],
  slip: ['slip', 0.58, 2],
  glideStart: ['glide', 0.50],
  fall: ['fall', 0.63, 3],
  bodyLand: ['body-land', 0.67, 3],
  riposte: ['riposte', 0.49, 2],
  riposteHit: ['riposte-thrust', 0.43, 2],
  starsStart: ['stars-ready', 0.44],
  stars: ['stars', 0.52, 2],
  starHit: ['star-hit', 0.36],
  cutArrow: ['cut-arrow', 0.51, 2],
  rain: ['rain', 0.55, 2],
  burst: ['burst', 0.74, 3],
  death: ['death', 0.34],
  drinkStart: ['drink-start', 0.35],
  drink: ['drink', 0.42],
  rest: ['rest', 0.56],
  revive: ['revive', 0.57, 2],
  party: ['party', 0.53, 2],
  alert: ['alert', 0.27],
  rise: ['rise', 0.41]
};
const SWINGS = ['swing-short', 'swing-wide', 'swing-heavy'];
export const MIN_GAP = {
  alert: 0.18, dropLand: 0.075, pickup: 0.09, spear: 0.095, footstep: 0.095, starHit: 0.045,
  'hit-light': 0.048, 'hit-heavy': 0.048, 'hit-riposte': 0.048, 'rain-contact': 0.16
};
export const UI = { start: 0.58, open: 0.41, close: 0.40, select: 0.36, confirm: 0.58, back: 0.40 };

export function forEvent(event, alternate) {
  switch (event.type) {
    case 'slash': return [SWINGS[event.cut] ?? SWINGS[0], event.hit ? 0.23 : 0.37];
    case 'hit':
      // Each falling spear has its own voice. Give the volley one body accent
      // per cluster and let the burst own the downbeat even on a crowd hit.
      if (event.source === 'rain') return event.heavy ? null : ['hit-light', 0.28, 2];
      if (event.source === 'riposte') return ['hit-riposte', 0.74, 3];
      return event.heavy ? ['hit-heavy', 0.65, 2] : ['hit-light', 0.47, 2];
    case 'hurt': return event.heavy ? ['hurt-heavy', 0.72, 3] : ['hurt-light', 0.60, 2];
    case 'death':
      return event.kind === 'lu' ? ['death', 0.24, 2] : DEEDS.death;
    case 'windup':
      if (event.move?.unblockable) return ['warn-danger', 0.64, 3];
      return event.kind === 'bow' ? ['warn-arrow', 0.36] : ['warn-guard', 0.32];
    case 'strike':
      if (event.move?.name === 'fire') return ['strike-fire', 0.60, 2];
      if (event.move?.shape === 'disc') return ['strike-earth', 0.65, 2];
      if (event.kind === 'bow') return ['strike-arrow', 0.44];
      if (event.kind === 'shield') return ['strike-shield', 0.51];
      return ['strike-blade', event.kind === 'lu' ? 0.59 : 0.45];
    case 'dropLand':
    case 'pickup': {
      const kind = event.kind === 'page' ? 'paper' : ['coin', 'silver'].includes(event.kind) ? 'metal' : 'bottle';
      return event.type === 'pickup' ? ['pick-' + kind, 0.42] : ['drop-' + kind, 0.26];
    }
    case 'spear': return ['spear-' + alternate, 0.33];
    case 'footstep': return ['step-' + (event.surface === 'stone' ? 'stone' : 'snow') + '-' + alternate, 0.18];
    case 'cine': return event.id === 'rage' ? ['rage', 0.76, 3] : null;
    case 'stage': return event.stage === 'gate' ? ['gate', 0.64, 2] : null;
    default: return DEEDS[event.type];
  }
}
