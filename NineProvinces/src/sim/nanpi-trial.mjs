import { createGame, advance } from './world.mjs';
import { fieldOf, muster, siegeCouncil, waitForSiegeReinforcement } from './military.mjs';

export const NANPI_TRIAL = {
  id: 'nanpi-sunset',
  title: { zh: '夕照南皮', en: 'Nanpi at sunset' },
};

export function createNanpiTrial() {
  const state = createGame({ faction: 'liubei', seed: 184 });
  const place = { node: 'nanpi' };
  const approach = { armies: { column: { cameFrom: 'pingyuan' } } };
  const factions = ['liubei', 'yuanshao'];
  const unit = (side, general, kind, troops, formation) => ({
    side, general, unit: kind, troops, formation, faction: factions[side],
    deputies: [], morale: 85, training: 60,
  });
  const setup = {
    id: NANPI_TRIAL.id,
    presentation: NANPI_TRIAL.id,
    place,
    kind: 'siege',
    special: null,
    seed: 311,
    wall: state.nodes.nanpi.wall,
    factions,
    ...fieldOf(approach, place, ['column']),
    units: [
      unit(0, 'guanyu', 'spear', 7500, 'fishscale'),
      unit(0, 'huangzhong', 'archer', 5400, 'geese'),
      unit(0, null, 'ram', 3500, 'square'),
      unit(1, 'qianzhao', 'sword', 5500, 'square'),
      unit(1, 'yuanshao', 'archer', 5200, 'geese'),
    ],
  };
  // This detached state supplies normal officer and technology lookups. It is never saved.
  return { state, setup };
}

// Run a detached example through the same march, council and supply rules.
// No trial unit, save slot or live campaign participates in this calculation.
export function pingyuanPreview(losses) {
  const s = createGame({seed:1, faction:'liubei', branch:'liubei'});
  const town = s.nodes.pingyuan;
  const report = { losses, troops:town.troops, grain:s.factions.liubei.grain };
  const send = (commander,troops) => muster(s,s.player,'pingyuan',{commander,troops,target:'nanpi'});
  const vanguard = send('guanyu',5000);
  if (!vanguard.ok) return report;
  const lead = s.armies[vanguard.army];
  for (let i=0;i<40 && !lead.besieging;i++) if (!advance(s)) return report;
  if (!lead.besieging) return report;
  for (let i=0;i<8;i++) if (!advance(s)) return report;
  const support = send('zhangfei',2000);
  if (!support.ok) return report;
  const relief = s.armies[support.army];
  const meeting = () => s.inbox.find(m=>m.kind==='battle' && m.setup.place.node==='nanpi')?.setup;
  for (let i=0;i<20 && !meeting();i++) if (!advance(s)) return report;
  const setup = meeting();
  if (!setup) return report;
  const council = siegeCouncil(s, setup);
  const incoming = council?.incoming.find(a=>a.armyId===relief.id && a.reachable);
  if (!incoming) return report;
  const before = lead.grain + relief.grain;
  if (!waitForSiegeReinforcement(s,setup,[relief.id]).ok) return report;
  for (let i=0;i<incoming.etaDays;i++) if (!advance(s)) return report;
  if (!meeting()) return report;
  return { ...report, ready:council.total.troops, reinforcement:incoming.troops,
    garrison:incoming.originGarrison, days:incoming.etaDays, cost:Math.round(before-lead.grain-relief.grain) };
}
