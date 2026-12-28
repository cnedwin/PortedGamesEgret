// Signature weapons use the grip and silhouette that match the character's model.
const blades = new Map([
  [1, { length: .83, width: .057, curve: .13, fitting: 0x9b926f, grip: 0x48382c }],
  [3, { length: .87, width: .033, fitting: 0xa8b5bd, grip: 0x332b27 }],
  [6, { length: .94, width: .040, fitting: 0xc8b36e, grip: 0x4d4641 }],
  [7, { length: .73, width: .041, fitting: 0x99928a, grip: 0x3d2822 }],
  [19, { length: .83, width: .047, fitting: 0xbda06c, grip: 0x3b2e29 }],
  [24, { length: .73, width: .031, fitting: 0x8f9780, grip: 0x454437 }],
  [29, { length: .73, width: .057, curve: .11, fitting: 0xa89368, grip: 0x594027 }],
  [35, { length: .87, width: .039, fitting: 0xc2ab7d, grip: 0x39322c }],
  [36, { length: .69, width: .035, fitting: 0xbb9362, grip: 0x53352a }],
  [43, { length: .89, width: .036, fitting: 0xa0b5c4, grip: 0x414b50 }],
  [51, { length: .79, width: .042, fitting: 0xc5a871, grip: 0x332f40 }],
  [54, { length: .82, width: .036, curve: .07, fitting: 0xc39e4f, grip: 0x50442a }],
  [58, { length: 1.02, width: .072, fitting: 0x807762, grip: 0x343438, hand: 'left', dark: true }],
  [59, { length: .72, width: .031, fitting: 0xadaa9c, grip: 0x88898e }],
  [68, { length: .76, width: .043, fitting: 0xa79d78, grip: 0x504038 }],
]);
const swordSchoolHeads = new Set([76, 77, 78, 81, 82, 83, 84, 85, 86, 90, 95]);
const schoolSword = { length: .72, width: .030, fitting: 0x9b977b, grip: 0x463d37 };

// A portrayal's id and a combatant's id use different namespaces for
// school troops. Never infer equipment from a translated display name.
export function weaponDesign(role) {
  if (!role) return;
  if (role.key?.startsWith('actors/troop-')) return swordSchoolHeads.has(role.id) ? schoolSword : undefined;
  return blades.get(role.id) ?? (role.id >= 81 && swordSchoolHeads.has(role.headId) ? schoolSword : undefined);
}
