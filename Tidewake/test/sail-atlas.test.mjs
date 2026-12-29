import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { createShip } = await import('../src/view/ship.mjs');

// SHA-256 of both panels (768 × 384 RGBA) before the phase lookup.
// Each pair is ordered plain, reinforced. Even single-channel rounding
// changes at the edge of the pilot star should be detectable.
const atlases = [
  [
    '0aeb6e8ea5eeffde4dee3cbdbbb95200efaab14c3b9e43627d8fbc95985961d5',
    '29ab2efbdb946bc4dfd31922aa643afd51aadebd560411f3d0c61b07571f9453',
  ],
  [
    'b079a9c8293a2ad8652c88be66ef36e1bf973ca6715a9bb71928a5a18ec9399f',
    'b17ac9e43138568303b7b38cde5cdcbea131b3992185098c64d6d53774973915',
  ],
  [
    '68f640ddf509bbce75e8c0b07d2e0440da64a705427974a51791ae2d2caa0f11',
    'efc4809e55c9615628d0fbf6dd996d7d37d62cb1e4826cf12572e0104938066f',
  ],
  [
    '3db95a8d1bcd0300ca3dbbecb36defc73147c787001a85f123b195309b5e90f2',
    '4e7e775540417c7cc05cee0556b60e35e5edd0c130316fa3224b8eeb3d4628d7',
  ],
  [
    '9a64dd068b3d61f21b48329c8ec1e05f8e2f186c87f50ac06d686abd80b77038',
    '36426d7218772357a6301188cc588781f7cf88b7229c56f1648c9a34db2d4554',
  ],
];

test('every sail dye, enemy emblem and reinforced hem keeps its original pixels', () => {
  for (const enemy of [false, true]) {
    const ship = createShip('sloop', enemy);
    const cloth = ship.node.children.find(mesh => mesh.name === 'Running canvas');
    for (const sailId of enemy ? [0] : [0, 1, 2, 3]) {
      for (const reinforced of [false, true]) {
        ship.update(1, { sailId, mods: reinforced ? ['canvas'] : [] });
        const { width, height, data } = cloth.material.map.source;
        assert.deepEqual([width, height], [768, 384]);
        const reference = atlases[enemy ? 4 : sailId][Number(reinforced)];
        assert.equal(createHash('sha256').update(data).digest('hex'), reference,
          `enemy ${enemy}, dye ${sailId}, reinforcement ${reinforced}`);
      }
    }
  }
});
