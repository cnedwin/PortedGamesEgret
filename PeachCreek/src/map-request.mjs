// Only data crosses the worker boundary. Resolve captions and ownership while
// the requesting county, its language and the related menus still agree.
import { LAYOUT } from './paint.mjs';

export function mapRequest(context, input) {
  const { state, season, night, weather, labels, planning, scenic, building, wardState, wardOpen } = input;
  const { width, height } = context.canvas;
  const { a, b, c, d, e, f } = context.getTransform();
  return {
    width, height, transform: [a, b, c, d, e, f],
    input: {
      state: typeof structuredClone === 'function' ? structuredClone(state) : JSON.parse(JSON.stringify(state)),
      building: new Set(building), season, night, weather, planning, scenic
    },
    access: LAYOUT.wards.map((_, i) => wardState?.(i) ?? (wardOpen(i) ? 'owned' : 'locked')),
    wards: LAYOUT.wards.map((_, i) => scenic ? '' : labels.ward(i)),
    sides: LAYOUT.gates.map((_, i) => scenic ? '' : labels.side?.(i)),
    yamen: scenic ? '' : labels.yamen?.()
  };
}

export function mapInput(request) {
  return {
    ...request.input,
    wardState: i => request.access[i],
    labels: {
      ward: i => request.wards[i], side: i => request.sides[i], yamen: () => request.yamen
    }
  };
}
