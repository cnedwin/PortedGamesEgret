// Game-facing IDs stay stable across locale changes and personal records.
export const COURSES = [
  { id: 'jiangnan', zh: '江南烟雨', en: 'Misty Jiangnan', sky: 'after-rain' },
  { id: 'qiantang', zh: '钱塘灯潮', en: 'Tidal Lights', sky: 'tide' },
  { id: 'longjing', zh: '龙井秋山', en: 'Tea Hills', sky: 'harvest' },
];
export const courseById=id=>COURSES.find(c=>c.id===id) ?? COURSES[0];
