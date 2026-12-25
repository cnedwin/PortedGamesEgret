// Content keys belong to the battle rules. The compact lines fit the hand
// while the reward, inspection and accessibility views use the full effect.
export const elements = { fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water', wood: 'Wood' };
export const bosses = {
  shanjiao: { name: 'Ape', encounter: 'I · Forest', entrance: 'Forest Guardian', cue: 'Lunge' },
  chijiao: { name: 'Drake', encounter: 'II · Bridge', entrance: 'Scarlet Drake', cue: 'Surge' },
  hundun: { name: 'Chaos', encounter: 'III · Nexus', entrance: 'Heart of Chaos', cue: 'Stomp' },
};
export const moves = {
  扑击:'Pounce', 抓挠:'Claw', 咆哮:'Roar',
  翻浪:'Wave', 毒涎:'Venom', 卷浪:'Torrent',
  碾压:'Crush', 凝甲:'Armour', 崩解:'Ruin',
};
export const bonds = {
  swordShield:'Riposte', samadhi:'Trance', echo:'Echo', chainBody:'Cascade', starlane:'Orbit',
};
export const guide = [
  ['Match tiles', 'Drag or tap two neighbours. Match 3 to clear, 4 for a line, 5 for a rainbow or an L for a bomb.'],
  ['Cast a card', ''],
  ['Plan ahead', 'A swap costs one move. No moves or playable cards left? Auto-pass ends your turn. Tap it to toggle.'],
  ['Link elements', 'Cast in order for +50% damage on the next card. Wood → Fire → Earth → Metal → Water → Wood.'],
];
const spell = (name, text, ...lines) => ({ name, text, lines });
export const spells = {
  'fire-spark': spell('Ember', 'Deal 70 damage.', '70 damage'),
  'fire-slash': spell('Flare', 'Deal 130 damage. Turn the left column to Fire.', '130 damage', 'Fire on left'),
  'fire-spread': spell('Blaze', 'Deal 190 damage, plus 30 per chain this turn.', '190 damage', '+30 / chain'),
  'fire-pierce': spell('Lance', 'Deal 140 damage through shields.', '140 damage', 'Piercing'),
  'fire-seed': spell('Spark', 'Draw one card. Turn 4 random tiles to Fire.', 'Draw 1', '4 Fire tiles'),
  'fire-ult': spell('Inferno', 'Deal 420 damage. Clear a row and a column.', '420 damage', 'Clear cross'),
  'earth-wall': spell('Crag', 'Gain 90 shield.', '90 shield'),
  'earth-bulwark': spell('Bastion', 'Gain 170 shield. Draw one card.', '170 shield', 'Draw 1'),
  'earth-rebound': spell('Recoil', 'Deal damage equal to 70% of your shield.', '70% shield', 'as damage'),
  'earth-slab': spell('Strata', 'Gain 60 shield. Turn the bottom row to Earth.', '60 shield', 'Earth below'),
  'earth-landslide': spell('Quake', 'Deal 170 damage. Gain 90 shield. Clear the bottom row.', '170 hit +90', 'Clear base'),
  'earth-ult': spell('Summit', 'Gain 320 shield. Deal 90% of your shield as damage.', '320 shield', '90% as hit'),
  'metal-edge': spell('Edge', 'Deal 60 damage through shields.', '60 damage', 'Piercing'),
  'metal-break': spell('Cleave', 'Deal 140 damage through shields.', '140 damage', 'Piercing'),
  'metal-rain': spell('Volley', 'Deal 90 damage twice.', '2 × 90 hit'),
  'metal-sever': spell('Sever', 'Clear a column. Deal 100 damage through shields.', 'Clear 1 col.', 'Pierce 100'),
  'metal-hone': spell('Hone', 'Your next attack card deals ×1.6 damage. Draw one card.', '×1.6 attack', 'Draw 1'),
  'metal-ult': spell('Comet', 'Deal 300 damage through shields. Clear two columns.', 'Pierce 300', 'Clear 2 cols'),
  'water-chill': spell('Frost', 'Delay the next attack by 2 moves.', 'Delay 2'),
  'water-divert': spell('Flow', 'Turn 7 random tiles to Water.', '7 Water tiles'),
  'water-tide': spell('Tide', 'Clear the two bottom rows. Water fills the gaps.', 'Clear 2 rows', 'Water falls'),
  'water-freeze': spell('Ice', 'Delay the next attack by 4 moves. Draw one card.', 'Delay 4', 'Draw 1'),
  'water-mirror': spell('Mirror', 'Draw two cards. Turn 10 random tiles to Water.', 'Draw 2', '10 Water'),
  'water-ult': spell('Abyss', 'Turn all tiles to Water. Delay the next attack by 5 moves.', 'All Water', 'Delay 5'),
  'wood-sprout': spell('Bloom', 'Heal 110 HP.', 'Heal 110'),
  'wood-thorn': spell('Thorns', 'Poison deals 40 damage each turn for 3 turns.', 'Poison', '40 × 3'),
  'wood-vine': spell('Vines', 'Deal 90 damage. Poison for 60 each turn for 3 turns.', '90 damage', 'Poison 60×3'),
  'wood-renew': spell('Renew', 'Heal 45 HP each turn. Turn 5 random tiles to Wood.', '45 HP / turn', '5 Wood tiles'),
  'wood-spring': spell('Spring', 'Heal 200 HP. Poison for 70 each turn for 3 turns.', 'Heal 200', 'Poison 70×3'),
  'wood-ult': spell('Eternal', 'Heal 320 HP. Gain 200 shield. Poison for 90 each turn for 4 turns.', '320 HP +200', 'Poison 90×4'),
};

export function englishCard(card) {
  return { ...card, ...spells[card.id] };
}
