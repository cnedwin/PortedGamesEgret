// A movable accelerator stop. Releasing the pedal always takes it out of the loop.
// The governor blends in just enough engine braking to hold a descent, never reverse.
export function pacePedal() {
  let target = 0;
  return {
    get target() { return target; },
    clear() { target = 0; },
    apply(input, speed) {
      if (!input.holdSpeed || !input.throttle || input.brake || input.handbrake || speed < -0.2) {
        target = 0;
        return input;
      }
      if (!target) target = Math.max(16, Math.min(60, Math.round(speed * 3.6)));
      const error = target / 3.6 - speed;
      return {
        ...input,
        throttle: Math.min(input.throttle, Math.max(0, 0.09 + 0.9 * error)),
        brake: Math.min(0.42, Math.max(0, (-error - 0.21) * 0.46))
      };
    }
  };
}
