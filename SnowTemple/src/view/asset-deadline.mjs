// The portable player supplies AbortController and timers, but not the browser
// AbortSignal.timeout/any or DOMException conveniences.
export function assetDeadline(parent, milliseconds, message) {
  const controller = new AbortController();
  const abort = () => controller.abort(parent.reason);
  if (parent?.aborted) abort();
  else parent?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => {
    const error = new Error(message);
    error.name = 'TimeoutError';
    controller.abort(error);
  }, milliseconds);
  return {
    signal: controller.signal,
    dispose() {
      clearTimeout(timer);
      parent?.removeEventListener('abort', abort);
    }
  };
}
