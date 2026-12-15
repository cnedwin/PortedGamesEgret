import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import '../vendor/node-register.mjs';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { CONTACT_TRACKS } from '../src/sim/contact-tracks.mjs';
import { OPEN, CLOSE } from '../src/sim/precision.mjs';
import { createMotion } from '../src/view/motion.mjs';
import { dot, len, sub } from '../src/view/rig.mjs';
const { Scene3D, loadGltf3D } = await import('@egret/engine/world3d');
const { createFigure } = await import('../src/view/figure.mjs');

const directions = ['R','UR','O','UL','L','DL','T','DR'];
const read = path => readFileSync(new URL('../assets/' + path, import.meta.url));
const height = { yulin:1.80, tiger:1.77, vanguard:1.88, plume:1.8, archer:1.76 };

async function actor(regiment) {
  const body = await loadGltf3D(read('characters/' + regiment + '-high.glb'), {
    decodeImage: async () => ({ data: new Uint8Array(4), width:1, height:1 })
  });
  const bytes = read('motion/' + regiment + '.bin');
  const motion = createMotion(JSON.parse(read('motion/' + regiment + '.json')),
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  return createFigure({ regiment, body, motion, world:new Scene3D(), height:height[regiment] });
}

function duel(regiment, distance) {
  const game = createFight({
    hero:{regiment,at:[0,0],mounted:false},
    foes:[{regiment:'tiger',at:[0,distance]}],precision:true
  });
  Object.assign(game.hero, { knife:regiment==='archer', face:0 });
  return game;
}

function swing(direction, tick, release) {
  const line = direction.at(-1);
  return { face:0, line, meleeLine:line, meleeDirection:direction,
    meleeRelease:true, meleeDown:tick===0, meleeUp:tick===release };
}

test('all forty foot tracks cover the full sweep and produce a single contact at a reachable distance', () => {
  const distances = { yulin:1.75, tiger:1.65, vanguard:2.22, plume:2.67, archer:1.28 };
  for (const [role, reach] of Object.entries(distances)) for (const direction of directions) {
    const track = CONTACT_TRACKS[role][direction];
    const label = role + ' ' + direction;
    assert.ok(track[0][0] <= OPEN*1000 && track.at(-1)[0] >= CLOSE*1000, label);
    assert.ok(track.every((p,i) => p.every(Number.isFinite) && (!i || p[0]>track[i-1][0])), label);
    assert.ok(Math.abs(track.find(p=>p[0]===2000)[4]) <= 120, label + ' centred');
    for (const distance of [1.12, reach, 3.6]) {
      const game = duel(role, distance);
      const events = [];
      for(let i=0;i<80;i++) events.push(...step(game,{hero:swing(direction,i,1)}));
      const hits = events.filter(e=>e.type==='hit');
      assert.equal(hits.length, distance===3.6 ? 0 : 1, label+' at '+distance);
      if(hits.length) {
        assert.equal(hits[0].direction,direction);
        assert.ok(hits[0].point.every(Number.isFinite));
      } else assert.equal(events.filter(e=>e.type==='whiff').length,1,label);
    }
  }
});

for (const role of Object.keys(height)) test(role+' stays grounded with distinct preparations, guard poses and constrained hands', async t => {
  const game = duel(role, 9), man=game.hero;
  const figure=await actor(role);
  t.after(()=>figure.dispose());
  const {rig}=figure;
  const at=bone=>Array.from(rig.bone(bone).getWorldPosition());
  const advance=(hero={})=>{
    step(game,{hero});
    figure.update(man,game,TICK);
    figure.holder.updateWorldMatrices(true);
  };
  for(let i=0;i<25;i++)advance();
  const prop=figure.held[man.knife?man.r.offhand:man.r.weapon];
  const error=(side,point)=>len(sub(
    prop.node.localToWorld([0,0,0],point),
    rig.bone('hand_'+side).localToWorld([0,0,0],rig.hands[side].grip)));
  const poses=[], guards=[];
  for(const direction of directions) {
    const label=role+' '+direction;
    const feet=[at('ball_l'),at('ball_r')];
    let right=at('hand_r'),left=at('hand_l'),crossed=false;
    for(let i=0;i<95;i++) {
      advance(swing(direction,i,25));
      if(!i) assert.ok(len(sub(at('hand_r'),right))>.008, label+' first frame');
      if(i===24) {
        const tip=figure.blade()[1];
        for (const other of poses) assert.ok(len(sub(other,tip))>.24,label+' indistinct load');
        poses.push(tip);
      }
      const crossing=man.act?.struck&&man.act.t===man.act.strikeAt;
      if(crossing) {
        const tip=figure.blade()[1];
        const centre=CONTACT_TRACKS[role][direction].find(p=>p[0]===2000);
        // A held pose can seat a wrist slightly differently than a tap.
        assert.ok(Math.abs(tip[0])<.12 && Math.abs(tip[2]-centre[6]*.001)<.05,label+' centred');
        crossed=true;
      }
      assert.ok(error('r',prop.grip??[0,0,0])<.004,label+' right grip');
      if(prop.second) {
        if(role==='plume'&&direction==='T') {
          if(crossing) assert.ok(error('l',prop.second)>.16,label+' free hand');
        } else assert.ok(error('l',prop.second)<.004,label+' second grip');
      }
      assert.ok(len(sub(right,at('hand_r')))<.22 && len(sub(left,at('hand_l')))<.22,label+' wrist continuity');
      assert.ok(len(sub(feet[0],at('ball_l')))<.008 && len(sub(feet[1],at('ball_r')))<.008,label+' planted feet');
      right=at('hand_r');left=at('hand_l');
    }
    assert.ok(crossed&&!man.act,label+' complete');
  }
  for(const direction of directions) {
    const line=direction.at(-1);
    for(let i=0;i<25;i++)advance({guard:true,guardDirection:direction,line,guardLine:line});
    const hand=at(role==='yulin'?'hand_l':'hand_r');
    for(const other of guards) assert.ok(len(sub(hand,other))>.09,direction+' indistinct guard');
    guards.push(hand);
  }
});

for (const role of ['yulin','tiger','vanguard','plume','archer']) {
  test(role+' transfers weight through turns, walk stops and run stops', async t => {
    const game = duel(role, 9), man = game.hero;
    const figure = await actor(role);
    t.after(() => figure.dispose());
    let angle = 0;
    const feet = () => ['ball_l','ball_r'].map(b => Array.from(figure.rig.bone(b).getWorldPosition()));
    const travel = (frames, speed=0, angularStep=0) => {
      let peak = 0, prior = feet();
      const support = [0,0];
      for (let i=0; i<frames; i++) {
        angle += angularStep;
        const move = [Math.sin(angle) * speed / man.r.speed, Math.cos(angle) * speed / man.r.speed];
        step(game,{ hero: { face:angle, move } });
        figure.update(man,game,TICK);
        figure.holder.updateWorldMatrices(true);
        const next = feet(), delta = next.map((foot, j) => len(sub(foot,prior[j])));
        peak = Math.max(peak, ...delta);
        if (angularStep) {
          assert.ok(Math.abs(Math.min(next[0][1], next[1][1]) - .022) < .005, 'no supporting foot');
          for (const side of [0,1]) {
            if (delta[side] < .003 && next[1-side][1] > .038) support[side]++;
          }
        }
        prior = next;
      }
      return { peak, support };
    };
    travel(35);
    const pivot = travel(25,0,.08);
    assert.ok(pivot.support.every(n => n>=4), 'each foot gets a stationary support phase');
    assert.ok(pivot.peak < .060);
    travel(25);
    travel(66,1.33);
    const stop = travel(24);
    travel(45,3.2);
    const brake = travel(26);
    assert.ok(stop.peak < .080, 'walk stop snapped to idle');
    assert.ok(brake.peak < .110, 'run stop snapped to idle');
    for (const toe of feet()) assert.ok(Math.abs(toe[1]-.022)<.004);
  });
}

// Use the same conservative rig clearance probe on all eight tracks. A
// warning means proximity to a bone centre, not a mesh intersection.
for (const [role,budget] of [['vanguard',12],['plume',22]]) {
  test(role+' keeps long props clear of the collar through transitions', async t => {
    const game = duel(role,9), man = game.hero;
    const figure = await actor(role);
    t.after(() => figure.dispose());
    const model = figure.held[man.r.weapon];
    const advance = hero => {
      step(game,{hero});
      figure.update(man,game,TICK);
      figure.holder.updateWorldMatrices(true);
    };
    for(let i=0; i<25; i++) advance({face:0});
    let warnings = 0;
    for (const dir of directions) for (let i=0; i<95; i++) {
      advance(swing(dir,i,25));
      const origin = model.node.localToWorld([0,0,0],[0,model.butt,0]);
      const segment = sub(figure.blade()[1], origin);
      const near = ['spine_01','spine_03','spine_05','neck_01','head'].some(bone => {
        const centre = sub(figure.rig.bone(bone).getWorldPosition(), origin);
        if (bone==='head') centre[1] += .05;
        const u = Math.max(0, Math.min(1,dot(centre,segment)/dot(segment,segment)));
        return len(sub(centre, segment.map(x=>x*u))) < (bone.startsWith('spine') ? .165 : .115);
      });
      if(near) warnings++;
    }
    t.diagnostic(warnings+' proximity flags in 760 samples');
    assert.ok(warnings<=budget);
  });
}
