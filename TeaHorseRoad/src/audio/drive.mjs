// Close sounds heard from the driver's seat. A single set for the lead truck,
// independent of the three-dimensional engines and running water outside.
export function createDriveAudio({ shift, plank, spray, splash }) {
  let gear, pending, held = 0, lock = 0, pitch = 0;
  let travelled = 0, board = 0, wet = false, wash = 0;
  // Vary resonance and accents without a random draw per frame.
  const tones = [0.92, 1.08, 0.99, 1.13, 0.97, 1.04];

  return function update(seconds, state, speed) {
    // Ignore gear flicker near the shift points. Briefly unload the diesel
    // when shifting up, or blip it downshifting. Neutral is silent.
    gear ??= state.gear;
    if (pending !== state.gear) {
      pending = state.gear;
      held = 0;
    }
    held += seconds;
    lock = Math.max(0, lock - seconds);
    pitch *= Math.exp(-seconds * 7);
    if (pending !== gear && held >= 0.085) {
      if (pending !== 'N' && !lock) {
        const forward = gear >= '1' && gear <= '5' && pending !== 'R';
        const up = forward && pending > gear;
        pitch = forward ? (up ? -0.14 : 0.095) : -0.055;
        shift.playbackRate = up ? 1.06 : 0.93;
        shift.play();
        lock = 0.42;
      }
      gear = pending;
    }

    // Emphasise the joint every five 45 cm boards. Integrate absolute wheel
    // travel so reversing works and a stationary truck never drums in place.
    const motion = Math.min(1, speed / 14);
    if (state.surface !== 'bridge') travelled = 0;
    else if (speed > 0.2) {
      travelled += speed * seconds;
      if (travelled >= 2.25) {
        travelled %= 2.25;
        board = (board + 1) % tones.length;
        plank.playbackRate = tones[board] + motion * 0.09;
        plank.volume = (0.11 + motion * 0.16) * (board % 2 ? 1 : 0.78);
        plank.play();
      }
    }

    // A single bow wave on entry, followed by a continuous tyre wash.
    // Hysteresis keeps moving ripples at the waterline from retriggering it.
    const immersed = state.depth > (wet ? 0.025 : 0.08);
    if (immersed && !wet && speed > 1) {
      splash.volume = 0.09 + motion * 0.15;
      splash.play();
    }
    wet = immersed;
    const target = wet ? Math.min(1, state.depth / 0.55) * motion * 0.48 : 0;
    if (target || wash) {
      wash += (target - wash) * (1 - Math.exp(-seconds * (target > wash ? 12 : 6)));
      if (wash < 0.001 && target === 0) wash = 0;
      spray.volume = wash;
      if (wash) {
        const rate = 0.74 + motion * 0.48;
        if (Math.abs(spray.playbackRate - rate) > 0.02) spray.setPlaybackRate(rate, 0.07);
        if (!spray.isPlaying) spray.play();
      } else spray.stop();
    }
    return pitch;
  };
}
