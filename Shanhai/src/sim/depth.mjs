// Players choose the storm at the altar. Kills, XP, item level and damage
// never influence the encounter. Earlier runs without a depth count as I.
export const depthLimit=s=>Math.min(3,1+(s.profile.clears??0));
export const depths=[
  null,
  {harm:.15,loss:.10,gold:2,tier:2},
  {harm:.22,loss:.18,gold:2.5,tier:3},
  {harm:.30,loss:.25,gold:3,tier:4},
];
export const stormRule=s=>depths[s.depth??1];
