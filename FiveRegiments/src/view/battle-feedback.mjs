// Presentation only. No simulation fields or game RNG are changed by an impact.
const profiles = {
  yulin:    { tint:[1,.78,.44], hold:.026, weight:.95, pitch:1.00, edge:.81, strength:.76 },
  tiger:    { tint:[1,.62,.48], hold:.019, weight:.78, pitch:1.11, edge:.85, strength:.76 },
  vanguard: { tint:[1,.56,.27], hold:.041, weight:1.26,pitch:.82, edge:.73, strength:.88 },
  plume:    { tint:[.58,.83,1], hold:.032, weight:1.13,pitch:.91, edge:.90, strength:.72 },
  archer:   { tint:[.55,1,.84], hold:.017, weight:.69, pitch:1.17,edge:.74, strength:.67 }
};

export const regimentAccent = regiment => profiles[regiment] ?? profiles.yulin;

// A single exchange can emit chip damage, a block, a break and the ensuing
// damage. Use every amount in the HUD, but only one physical impact.
export function contactFeedback(e, events) {
  if (e.type !== 'hit' || e.quiet || e.poison) return false;
  if (!e.graze) return true;
  return !events.some(other => other.type === 'block' && other.who === e.who &&
    other.by === e.by && other.line === e.line && other.actionId === e.actionId);
}

export function impactWeight(regiment, e) {
  const {hold,weight,pitch}=regimentAccent(regiment);
  const strength = e.broke ? 1 : e.heavy ?? 0;
  const emphasis = e.glance ? .54 : e.graze ? .66 : e.skill ? 1.14 : e.crit ? 1.1 : 1;
  return {
    hold: Math.min(.056, hold*emphasis + strength*.016),
    punch: (e.arrow ? .79 : weight)*emphasis,
    rate: (e.arrow ? 1 : pitch) - strength*.08,
    recoil: Math.min(1,Math.max(strength, e.skill?.38:e.crit?.28:0, (weight-.75)*.44)*emphasis)
  };
}

// A single voice for the local fighter. Only spent stamina can trigger
// breathing. Alternating the short and long pause keeps it off the foot beat.
export function createExertion() {
  let until = 0, inhale = false;
  return (hero, now) => {
    if (!hero?.alive || hero.mounted || hero.st >= hero.maxSt * .43) {
      until = 0;
      inhale = false;
      return;
    }
    if (now < until) return;
    const effort = Math.max(0, 1 - hero.st/(hero.maxSt*.43));
    until = now + (inhale ? .41 : .88) + (1-effort)*.32;
    const voice = {cue:inhale?'breathIn':'breathOut', volume:(inhale?.28:.44)*effort,
      rate:(inhale?1.22:.95) * (hero.r.armour==='heavy'?.94:1.04)};
    inhale = !inhale;
    return voice;
  };
}

export function accentVoice(e, place, heroId) {
  if (e.by !== heroId && e.who !== heroId) return;
  if (e.type==='break' || e.type==='deflect') {
    const enclosed = place==='county' || place==='palace';
    return {cue:enclosed?'resonanceCourt':'resonanceField',
      volume:e.type==='break'?.48:.39, rate:e.type==='break'?.82:1.23};
  }
  if (e.type==='hit' && !e.quiet && !e.broke && !e.poison && !e.graze && !e.glance &&
      (e.crit || e.heavy>.5 || e.skill)) {
    return {cue:'resonanceField',volume:e.crit?.33:.24,rate:e.arrow?1.25:.92};
  }
}

export function groundVoice(place) {
  if (place==='snow') return 'snowStep';
  if (place==='palace' || place==='bamboo') return 'stoneStep';
  if (place==='peach') return 'leafStep';
}

// A broken guard produces block, break and damage in the same simulation
// tick. Only the break needs a particle burst. The HUD still shows damage.
export function visualContact(e, events) {
  if (e.type === 'hit' && !contactFeedback(e,events)) return false;
  if (e.type !== 'block' && !(e.type === 'hit' && e.broke)) return true;
  return !events.some(x => x.type === 'break' && x.by === e.by && x.who === e.who &&
    (x.actionId == null || x.actionId === e.actionId));
}

// Balance in the listener's horizontal plane. A personal hit stays at full
// level even when its source (e.g. a ranged attacker) is across the field.
const whoosh = { yulin:'sabreAir', tiger:'tigerAir', vanguard:'axeAir', plume:'plumeAir', archer:'knifeAir' };
const silent = () => {};
// Different contact colours without touching simulation RNG. The action
// identifier also keeps a simultaneous echo tuned to the same strike.
const tuning = [.971,1.033,.956,1.008,1.047,.987,1.021];
export function eventSound(sound, e, game, yaw = 0) {
  if (!sound || !game?.hero) return silent;
  const listener = game.hero, personal = e.who === listener.id;
  const sourceId = personal && e.by ? e.by : e.who;
  const source = sourceId === listener.id ? listener : game.men.find(m => m.id === sourceId);
  // A true contact point resolves a left/right guard even when the rival
  // is locked squarely in front. Area events carry only a floor location.
  const x = e.point?.[0] ?? e.at?.[0] ?? source?.x ?? listener.x;
  const z = e.point?.[2] ?? e.at?.[e.at.length-1] ?? source?.z ?? listener.z;
  const dx = x-listener.x, dz = z-listener.z, distance = Math.hypot(dx,dz);
  const lateral = -Math.cos(yaw)*dx + Math.sin(yaw)*dz;
  // Ease through the centre at close range. Never hard-pan an off-screen cue.
  const pan = Math.abs(lateral) > .10 ? .66*lateral/Math.hypot(distance,e.point ? .64 : 1.1) : 0;
  const level = personal || e.by === listener.id ? 1 : 1/(1+.12*Math.max(0,distance-2.4));
  const swing = e.type === 'swingRelease' && whoosh[source?.regiment];
  const cadence = e.type === 'won' ? 'victory' : e.type === 'lost' ? 'defeat' : null;
  return (name, {volume=1, rate=1}={}) => {
    if (cadence && name === 'gong') return sound.play(cadence, {volume,pan:0});
    if (swing && (name === 'swing' || name === 'heavy')) {
      name = swing;
      rate *= 1-.13*(e.heavy ?? 0);
    }
    if (e.actionId != null && (e.type==='deflect'||e.type==='hit'||e.type==='break'))
      rate *= tuning[e.actionId % tuning.length] ?? 1;
    sound.play(name, {volume:volume*level,rate,pan});
  };
}
