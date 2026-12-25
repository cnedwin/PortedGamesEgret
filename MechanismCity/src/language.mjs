// Language belongs to the launch URL. Both editions share a single, unchanged save.
export const english = /^en\b/i.test(new URLSearchParams(globalThis.location?.search).get('lang'));
export const locale = english ? 'en' : 'zh';
export const tr = (zh, en) => english ? en : zh;

export function changeLanguage() {
  const next = new URL(location.href);
  next.searchParams.set('lang', english ? 'zh' : 'en');
  next.searchParams.delete('screen');
  next.searchParams.delete('level');
  location.assign(next.href);
}

// Keep a whole word on each side of the break. The two native labels also
// constrain the width in pixels so the result works across system fonts.
export function dialogueBreak(line) {
  if (line.length <= 46) return line.length;
  const centre = line.length / 2;
  return [...line.matchAll(/ /g)].reduce((best, { index }) =>
    Math.abs(index - centre) < Math.abs(best - centre) ? index : best, line.length);
}

export const enGoals = {
  l01: ['Clean Arc', 'Clear the ledge and land an iron shot in the lock.'],
  l02: ['Gentle Push', 'Push the wooden block into the slot.'],
  l03: ['Cut and Drop', 'Cut the rope so the stone lands on the lock.'],
  l04: ['Flying Timber', 'Launch the block off the seesaw into the high lock.'],
  l05: ['Breakaway', 'Smash the crate and roll the stone into the slot.'],
  l06: ['Spring Shot', 'Bounce an iron shot off the spring into the lock.'],
  l07: ['Open Sesame', 'Weigh down the plate with wood, then hit the lock.'],
  l08: ['Double Play', 'One iron shot cuts the rope and flips the block. Open both locks.'],
  l09: ['Thunderclap', 'Blast the rope with a thunder shot. Let the stone do the rest.'],
  l10: ['Timber Lift', 'Fling the block onto the plate to lift the gate, then hit the lock.'],
  l11: ['Heavy Lifting', 'Use a heavy shot to push the block up via the spring.'],
  l12: ['Chain of Wonders', 'One blast cuts the rope and flips the block onto the plate. Open both locks.']
};
export const enClues = {
  l01: 'Pull farther for more speed. Aim over the stone ledge.',
  l02: 'This lock needs wood. Slide the block down into the slot.',
  l03: 'Clip the rope above the stone. Gravity will do the rest.',
  l04: 'Strike the raised end to launch the block on the other side.',
  l05: 'Break the crate supporting the stone so it can roll downhill.',
  l06: 'The beam blocks the top. Bounce a shot off the spring below.',
  l07: 'Hold the plate down with wood to clear a path for your next shot.',
  l08: 'One lock needs stone, the other wood. Trace both paths.',
  l09: 'A thunder shot bursts on impact. Aim near the rope and crates.',
  l10: 'Cut the rope first. Which end will the falling stone strike?',
  l11: 'Push the block onto the spring with a heavy shot.',
  l12: 'Drop the upper stone onto the seesaw. Watch the gate and plate.'
};

export const enNames = { qiao: 'Qiao', master: 'Grandmaster', tube: 'Speaking Tube' };
export const enLines = [
  ['Sealed tight… Grandpa said only a Mohist bow could open a Mohist lock.',
   'An old voice echoes in the tube. “A direct hit will spring the lock.”',
   'Pull back to draw the bow. Let go to fire. Aim true, and one shot will do.'],
  ['Everything in this workshop moves. That lock wants wood. Send it some.',
   'A little push… and the block should slide right in.'],
  ['The stone hangs by a thread. The lock sits right under it.',
   'A bolt will cut that rope. Aim for the rope, not the stone.'],
  ['Push one end of the seesaw down and the other end will fling its load.',
   'So if I hit the raised end, the wood should fly up to the ledge.'],
  ['The Middle Ward. Thirty years of still water. Even the crates have rotted.',
   'Just a tap will shatter a rotten crate. What happens to the stone on top?'],
  ['A beam over the lock… I can’t get a shot through from above.',
   'Try the spring below. Bounce a shot up under the beam.'],
  ['Put some weight on the plate and the gate rises.',
   'One shot for the gate, another for the lock.'],
  ['Two locks. One takes stone, the other wood.',
   'I could take two shots… or could I open both at once?'],
  ['The Inner Ward. Thunder shots stored here can blast through rope and wood.',
   'Grandpa left one in my quiver. Better make it count.'],
  ['Cut the rope. The stone tips the seesaw. Wood hits the plate. Up goes the gate.',
   'Like links in a chain. First the rope, then the lock.'],
  ['The lock is at the very top of the tower. My block is all the way down here.',
   'A heavy shot will move the block. Let the spring carry it up.'],
  ['Two locks guard the Heart. Drop the stone first, then reach past the gate.',
   'Thirty years. Today we open it.']
];
export const enEnding = [
  'Click. Listen… The Heart is turning again.',
  'One by one the gates rise. Water sings all the way down to the valley.',
  'Grandpa, the city is open.',
  'A machine is meant to serve its people. The city is yours now, Qiao.'
];
export const enIntro = [
  'Thirty years ago, the Mohists sealed their city.',
  'Its mechanical Heart jammed. The gates locked. The valley ran dry.',
  'The old master left bronze speaking tubes throughout the city.',
  'He waited for someone who could wield a mechanical bow.',
  'Mechanism City'
];
