// After getContext('webgpu') the canvas can no longer host WebGL2. play()
// removes its failed surface, so a second play creates the required new one.
export async function openGraphics(play, options) {
  try {
    return await play(options);
  } catch (error) {
    const cause = error?.code === 'ENGINE_START_FAILED' ? error.cause : error;
    if (options.backend === 'webgl2' || !cause?.code?.startsWith?.('WEBGPU_')) throw error;
    return play({ ...options, backend: 'webgl2' });
  }
}

// The engine owns transient loss and restoration. Follow its readiness promise
// even in an idle county where no frame would report a failed restoration.
export function observeDevice(current, recover) {
  let waiting = false, switching = false;
  function inspect() {
    const browser = current();
    if (browser?.backend !== 'webgpu') return false;
    if (switching) return true;
    const { state, generationFailure } = browser.host.getSessionStatus();
    if (state !== 'lost' && state !== 'restoring' && state !== 'failed') return false;
    const code = generationFailure?.code;
    if (code === 'WEBGPU_CLOSE_UNSAFE' || code?.startsWith('WEBGPU_RECOVERY_')) {
      switching = true;
      recover();
      return true;
    }
    if (state !== 'restoring' && code !== 'WEBGPU_DEVICE_LOST') return false;
    if (!waiting) {
      waiting = true;
      browser.host.whenReady().then(
        () => { waiting = false; },
        () => {
          if (current()?.host === browser.host) inspect();
          waiting = false;
        }
      );
    }
    return true;
  }
  return inspect;
}

export function resumeSlot(value, slots) {
  const index = slots.findIndex((_, i) => String(i) === value);
  return slots[index]?.data.county ? index : null;
}
