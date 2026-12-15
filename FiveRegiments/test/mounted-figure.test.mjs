import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { createMotion } from '../src/view/motion.mjs';
import { dot, len, sub, unit } from '../src/view/rig.mjs';

const root = new URL('../', import.meta.url);
const imports = JSON.parse(readFileSync(new URL('vendor/importmap.json', root), 'utf8')).imports;
const hook = registerHooks({
  resolve(specifier, context, next) {
    return next(imports[specifier] ? new URL(imports[specifier], root).href : specifier, context);
  }
});
const [{ Scene3D, loadGltf3D }, { createFigure }, { createHorse }] = await Promise.all([
  import('@egret/engine/world3d'), import('../src/view/figure.mjs'), import('../src/view/horse.mjs')
]);
hook.deregister();

const asset = (path) => readFileSync(new URL('assets/' + path, root));
const loadBody = (name) => loadGltf3D(asset('characters/' + name + '-low.glb'), {
  decodeImage: async () => ({ data: new Uint8Array(4), width: 1, height: 1 })
});

async function mountedFixture() {
  const [body, horseBody] = await Promise.all([loadBody('plume'), loadBody('horse')]);
  const bin = asset('motion/plume.bin');
  const motion = createMotion(JSON.parse(asset('motion/plume.json')), bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
  const world = new Scene3D();
  const figure = createFigure({ regiment: 'plume', world, motion, body });
  const horse = createHorse({ world, body: horseBody });
  return {
    figure, horse,
    dispose() {
      figure.dispose();
      horse.dispose();
      horseBody.dispose();
    }
  };
}

test('a mounted rider turns through the rear seam without snapping his shoulders or head', async () => {
  const { figure, horse, dispose } = await mountedFixture();
  try {
    const game = createFight({ hero: { regiment: 'plume' }, foes: [{ regiment: 'tiger' }] });
    const man = game.hero;
    const point = (name) => figure.rig.bone(name).localToWorld([0, 0, 0], [0, 0, 0]);
    function pose(horseYaw, aimYaw) {
      man.face = aimYaw;
      man.horse.face = horseYaw;
      horse.update(man.horse, TICK);
      const seat = horse.seat();
      figure.update(man, game, TICK, { seat });
      figure.holder.updateWorldMatrices(true);
      return { seat: seat.at, shoulder: unit(sub(point('upperarm_l'), point('upperarm_r'))), head: point('head'), hand: point('hand_r') };
    }

    for (let i = 0; i < 30; i++) pose(Math.PI - 0.01, 0);
    const before = pose(Math.PI - 0.01, 0);
    const after = pose(-Math.PI + 0.01, 0);
    assert.ok(len(sub(before.seat, after.seat)) < 0.005, 'the saddle had no position jump');
    assert.ok(dot(before.shoulder, after.shoulder) > Math.cos(0.1), 'the shoulder line snapped across the rear-facing seam');
    assert.ok(len(sub(before.head, after.head)) < 0.04, 'the head jumped across the saddle');
    assert.ok(len(sub(before.hand, after.hand)) < 0.04, 'the weapon hand jumped across the saddle');

    const forward = pose(0, 0);
    const aimed = pose(0, 0.95);
    assert.ok(dot(forward.shoulder, aimed.shoulder) < Math.cos(0.6), 'forward-sector steering still turns the upper body');
  } finally {
    dispose();
  }
});

test('mounted right melee stays outboard while turning and rejoins the attack direction on release', async () => {
  const { figure, horse, dispose } = await mountedFixture();
  try {
    const game = createFight({ hero: { regiment: 'plume', at: [0, 0] }, foes: [{ regiment: 'tiger', at: [6.75, 7.5] }] });
    const man = game.hero;
    man.face = man.horse.face = 0;
    const reins = { throttle: 0.9, turn: 0.18 };
    const tick = (input = {}) => {
      const events = step(game, { hero: { face: 0, ...input } });
      horse.update(man.horse, TICK);
      figure.update(man, game, TICK, { seat: horse.seat() });
      return events;
    };
    for (let i = 0; i < 67; i++) tick();
    for (let i = 0; i < 21; i++) tick({ reins });
    const gesture = (i) => ({ reins, face: Math.min(0.72, i * 0.041), line: 'R', meleeLine: 'R', meleeRelease: true,
      meleeDown: i === 0, meleeUp: i === 29 });
    const angleFrom = (heading) => {
      const [base, tip] = figure.blade();
      const [x, , z] = sub(tip, base);
      return Math.atan2(x * Math.cos(heading) - z * Math.sin(heading), x * Math.sin(heading) + z * Math.cos(heading));
    };
    const checkGrip = () => {
      const weapon = figure.held.ji;
      const support = weapon.node.localToWorld([0, 0, 0], weapon.second);
      const palm = figure.rig.bone('hand_l').localToWorld([0, 0, 0], figure.rig.hands.l.grip);
      assert.ok(len(sub(palm, support)) < 0.005, 'support palm stays on the actual haft');
    };
    const events = [];
    for (let i = 0; i < 29; i++) events.push(...tick(gesture(i)));
    assert.ok(man.act.awaitingRelease && !man.act.struck);
    assert.equal(man.act.t, man.act.prepCap);
    assert.ok(!events.some(e => e.type === 'swing' || e.type === 'hit'));
    assert.ok(angleFrom(man.horse.face) < -1.2, 'right wind-up extends toward the side of the horse');
    checkGrip();

    for (let i = 29; i < 50 && !man.act.struck; i++) events.push(...tick(gesture(i)));
    assert.ok(man.act.struck && !man.act.awaitingRelease);
    assert.equal(events.filter(e => e.type === 'swing' && e.who === man.id).length, 1);
    assert.ok(Math.abs(angleFrom(man.face)) < 0.22, 'strike follows the selected attack direction');
    checkGrip();
  } finally {
    dispose();
  }
});

test('Bull Charge carries the rendered rider from the saddle onto his side and back up', async () => {
  const { figure, horse, dispose } = await mountedFixture();
  try {
    const game = createFight({ hero: { regiment: 'plume', at: [0, 3.5] },
      foes: [{ regiment: 'yulin', skills: ['bull', 'charge'], at: [0, 0] }], seed: 3,
      place: { radius: 20, posts: [] } });
    const man = game.hero;
    const point = name => Array.from(figure.rig.bone(name).localToWorld([0, 0, 0], [0, 0, 0]));
    const tracked = ['head', 'pelvis', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'calf_l', 'calf_r', 'ball_l', 'ball_r'];
    let previousHip, impact = -1, frame = 0, maxHipStep = 0, gotUp = false;
    for (; frame < 150; frame++) {
      const events = step(game, { hero: { mount: frame === 25 }, foe0: { skill: frame === 0 ? 0 : -1 } });
      for (const e of events) {
        if (e.type === 'thrown') impact = frame;
        if (e.type === 'hit' && e.who === man.id) figure.struck(e.heavy ?? 0, 0);
      }
      horse.update(man.horse, TICK);
      figure.update(man, game, TICK, { seat: horse.seat() });
      const hip = point('pelvis');
      if (impact >= 0) {
        const age = (frame - impact) * TICK;
        if (age < 0.4) maxHipStep = Math.max(maxHipStep, len(sub(hip, previousHip)));
        if (age < 1.55) {
          assert.equal(man.mounted, false);
          assert.ok(tracked.every(name => point(name)[1] >= -0.02), 'the rendered joints clear the floor');
        }
        if (age > 0.48 && age < 0.95) assert.ok(point('head')[1] < 0.68, 'the rider has actually landed');
        if (age > 1.5 && point('head')[1] > 1.35) gotUp = true;
      }
      previousHip = hip;
    }
    assert.ok(impact >= 0, 'actual Bull Charge knocked a living rider off his horse');
    assert.ok(maxHipStep < 0.32, `the saddle-to-ground pose jumped ${maxHipStep.toFixed(3)}m in one frame`);
    assert.ok(gotUp, 'the rider visibly gets up when he can move again');
  } finally {
    dispose();
  }
});

test('mounted poses keep both boots outside the saddle and the long prop clear of the chest', async () => {
  const {figure,horse,dispose} = await mountedFixture();
  try {
    const game=createFight({hero:{regiment:'plume',at:[0,0]},foes:[{regiment:'tiger',at:[25,32]}]});
    const man=game.hero;
    const at=name=>Array.from(figure.rig.bone(name).getWorldPosition());
    const held=figure.held.ji;
    man.face=man.horse.face=0;
    for(let i=0;i<180;i++) {
      step(game,{hero:{face:i>95?1.15*Math.sin(i*.09):0,reins:{throttle:i<45?0:1},sprint:i>72}});
      horse.update(man.horse,TICK);
      figure.update(man,game,TICK,{seat:horse.seat()});
      figure.holder.updateWorldMatrices(true);
      if(i<12) continue;
      assert.ok(man.mounted);
      for(const [side,sign] of [['l',1],['r',-1]]) {
        const lateral=[Math.cos(man.horse.face),0,-Math.sin(man.horse.face)];
        const spread=joint=>sign*dot(sub(at(joint+'_'+side),at('pelvis')),lateral);
        assert.ok(spread('calf')>.32,'knees at the sides of the saddle');
        assert.ok(spread('foot')>.38,'boots visible outside the horse');
        assert.ok(at('foot_'+side)[1]<at('calf_'+side)[1]-.25,'knees above boots');
      }
      const butt=held.node.localToWorld([0,0,0],[0,held.butt,0]);
      const axis=unit(sub(figure.blade()[1],butt));
      for(const joint of ['spine_03','spine_05','neck_01']) {
        const p=sub(at(joint),butt);
        const d=Math.max(0,Math.min(held.length-held.butt,dot(axis,p)));
        assert.ok(len(sub(p,axis.map(x=>x*d)))>.205,joint+' clearance at '+i);
      }
    }
  } finally { dispose(); }
});

test('both wrists follow the forearm through gallop, release, recovery and dismount', async () => {
  const {figure, horse, dispose} = await mountedFixture();
  try {
    const game = createFight({hero:{regiment:'plume',at:[0,0]}, foes:[{regiment:'tiger',at:[35,40]}],
      precision:true, place:{radius:100,posts:[]}, seed:42});
    const man = game.hero;
    man.face = man.horse.face = 0;
    man.rage = man.rageMax;
    const at = name => Array.from(figure.rig.bone(name).getWorldPosition());
    const peaks = {r:0,l:0};
    let skillFrames = 0, worstStep = 0, jointTurn = 0;
    const last = {};
    for(let frame=1;frame<=450;frame++) {
      const run = frame>37 && frame<=340;
      step(game,{hero:{face:0,move:run?[0,1]:[0,0],reins:{throttle:run?1:0},
        sprint:run, art:frame===130, mount:frame===380}});
      horse.update(man.horse,TICK);
      figure.update(man,game,TICK,{seat:horse.seat()});
      figure.holder.updateWorldMatrices(true);
      if (man.act?.kind==='lance') skillFrames++;
      if (frame===142) assert.equal(man.act?.kind,'lance');
      const prop=figure.held.ji;
      for(const side of ['r','l']) {
        const wrist=at('hand_'+side);
        const arm=unit(sub(wrist,at('lowerarm_'+side)));
        const hand=unit(sub(at('middle_01_'+side),wrist));
        const angle=Math.acos(Math.min(1,Math.max(-1,dot(arm,hand))))*180/Math.PI;
        peaks[side]=Math.max(peaks[side],angle);
        // Looking only at the knuckle direction misses a twisted, pinched cuff.
        const joint='hand_'+side;
        const bind=figure.rig.restLocal[joint];
        const q=figure.rig.bone(joint).quaternion;
        const cosine=Math.abs(bind.reduce((sum,v,k)=>sum+v*q[k],0));
        jointTurn=Math.max(jointTurn,2*Math.acos(Math.min(1,cosine))*180/Math.PI);
        if (last[side]) worstStep=Math.max(worstStep,len(sub(wrist,last[side])));
        last[side]=wrist;
        if (side==='l' && (frame>=130 && frame<=350)) continue;
        const anchor=prop.node.localToWorld([0,0,0],side==='r'?[0,0,0]:prop.second);
        const palm=figure.rig.bone('hand_'+side).localToWorld([0,0,0],figure.rig.hands[side].grip);
        assert.ok(len(sub(palm,anchor))<.004,side+' grip slipped at frame '+frame);
      }
    }
    assert.ok(skillFrames>60 && !man.mounted);
    assert.ok(peaks.r<55 && peaks.l<55,'peak wrist bends '+JSON.stringify(peaks));
    assert.ok(jointTurn<60,'wrist turn relative to the cuff '+jointTurn);
    assert.ok(worstStep<.32,'sudden wrist displacement '+worstStep);
  } finally { dispose(); }
});

test('the near elbow clears the chest strap while turning after dismount', async () => {
  const {figure, horse, dispose} = await mountedFixture();
  try {
    const game=createFight({hero:{regiment:'plume',at:[0,0]},foes:[{regiment:'archer',at:[20,25]}],
      precision:true,place:{radius:100,posts:[]},seed:42});
    const man=game.hero;
    man.face=man.horse.face=0;
    const at=name=>figure.rig.toBody(figure.rig.world(name).t);
    let clearance=Infinity;
    for(let frame=1;frame<=161;frame++){
      const run=frame>82&&frame<=109;
      step(game,{hero:{face:0,mount:frame===1,move:run?[0,1]:[0,0],sprint:run,line:'R',
        meleeLine:'R',meleeDirection:'R',meleeRelease:true,meleeDown:frame===138,meleeUp:frame===151}});
      horse.update(man.horse,TICK);
      figure.update(man,game,TICK,{seat:horse.seat()});
      if(frame<152) continue;
      assert.ok(!man.mounted && man.act?.kind==='swing');
      const r=at('upperarm_r'), l=at('upperarm_l'), e=at('lowerarm_r');
      const side=unit(sub(r,l));
      // A sleeve crossing more than 6 cm inside the shoulder line clips
      // the diagonal trim in the near-side camera.
      clearance=Math.min(clearance,dot(side,sub(e,r)));
    }
    assert.ok(clearance>-.06,'elbow inside the chest strap '+clearance);
  } finally { dispose(); }
});

test('the standing rider keeps the face readable from straight ahead', async () => {
  const {figure, dispose} = await mountedFixture();
  try {
    const game = createFight({hero:{regiment:'plume',mounted:false,at:[0,0]},
      foes:[{regiment:'tiger',at:[20,25]}], precision:true});
    game.hero.face = 0;
    const at = node => Array.from(node.getWorldPosition());
    let margin = Infinity;
    for (let frame=0;frame<120;frame++) {
      step(game,{hero:{face:0}});
      figure.update(game.hero,game,TICK);
      if(frame<45) continue;
      figure.holder.updateWorldMatrices(true);
      const head = at(figure.rig.bone('head'));
      const grip = at(figure.held.ji.node);
      const line = sub(figure.blade()[1],grip);
      for (const height of [.02, .065]) {
        const t = (head[1]+height-grip[1])/line[1];
        margin = Math.min(margin, Math.abs(grip[0]+line[0]*t-head[0]));
      }
    }
    assert.ok(margin>.10,'prop across face, horizontal clearance '+margin);
  } finally { dispose(); }
});
