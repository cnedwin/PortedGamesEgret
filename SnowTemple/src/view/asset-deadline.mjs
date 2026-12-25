// The portable player supplies AbortController and timers, but not the browser
// AbortSignal.timeout/any or DOMException conveniences.
// First bytes can queue behind the scene pack. Once flowing, only a gap in
// delivery should cost a character its model. Keep one timer per request.
export function assetDeadline(parent, milliseconds, message, firstByteMs = milliseconds, recoveryIdleMs) {
  const controller = new AbortController();
  let disposed = false;
  const expire = () => {
    const error = new Error(message);
    error.name = 'TimeoutError';
    controller.abort(error);
  };
  let timer = setTimeout(expire, recoveryIdleMs ?? firstByteMs);
  const abort = () => {
    clearTimeout(timer);
    controller.abort(parent.reason);
  };
  if (parent?.aborted) abort();
  else parent?.addEventListener('abort', abort, { once: true });
  return {
    signal: controller.signal,
    progress() {
      if (disposed || controller.signal.aborted) return;
      clearTimeout(timer);
      timer = setTimeout(expire, recoveryIdleMs ?? milliseconds);
    },
    // Network recovery never extends the decoder's own timeout.
    received() {
      if (!recoveryIdleMs || disposed || controller.signal.aborted) return;
      clearTimeout(timer);
      timer = setTimeout(expire, milliseconds);
    },
    dispose() {
      disposed = true;
      clearTimeout(timer);
      parent?.removeEventListener('abort', abort);
    }
  };
}
