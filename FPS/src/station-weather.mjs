// Rain is a translation plus a diagonal scale. Egret initializes the rest of
// each instance to identity. Publish all 420 changes as one matrix revision.
export const RAIN_DROPS = 420;
const WIDTH = 24, HEIGHT = 13;
const streaks = Array.from({ length: RAIN_DROPS }, (_, i) => ({
  x: ((i * 7919) % 1000) / 1000 * WIDTH,
  z: ((i * 104729) % 1000) / 1000 * WIDTH,
  phase: ((i * 31337) % 1000) / 1000 * HEIGHT,
  speed: 11 + (i % 7),
}));
const wrap = (v, center) => center + ((((v - center) % WIDTH) + WIDTH * 1.5) % WIDTH) - WIDTH / 2;

export function updateRainStream(rain, position, time, game) {
  const data = rain.instanceMatrices, cx = position[0], cy = position[1], cz = position[2];
  for (let i = 0; i < RAIN_DROPS; i++) {
    const j = i * 16, drop = streaks[i];
    const x = wrap(drop.x, cx), z = wrap(drop.z, cz);
    const y = cy - 4 + HEIGHT - ((time * drop.speed + drop.phase) % HEIGHT);
    const hidden = y < 0.2 || game.isIndoors(x, z);
    data[j] = data[j + 10] = hidden ? 0.0001 : 0.005;
    data[j + 5] = hidden ? 0.0001 : 0.6;
    data[j + 12] = x;
    data[j + 13] = y;
    data[j + 14] = z;
  }
  rain.count = RAIN_DROPS;
  rain.instanceVersion++;
}
