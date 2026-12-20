// The same page cannot recover from these restrictions by retrying a download.
class PreparationBlocked extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

export function requirePackSupport(host = globalThis) {
  if (!host.isSecureContext) throw new PreparationBlocked('https');
  // In privacy-restricted browsers a property getter itself can throw.
  let service, storage;
  try { service = host.navigator?.serviceWorker?.register; } catch { /* unavailable */ }
  if (typeof service !== 'function') throw new PreparationBlocked('service');
  try { storage = host.indexedDB?.open; } catch { /* unavailable */ }
  if (typeof storage !== 'function') throw new PreparationBlocked('storage');
}

// A present API may still deny access. Keep network, archive and timeout errors retryable.
export async function withPackAccess(reason, operation) {
  try {
    return await operation();
  } catch (error) {
    if (error?.name === 'SecurityError' || error?.name === 'NotAllowedError') throw new PreparationBlocked(reason);
    throw error;
  }
}

/** One browser data-preparation job. The UI can stay interactive while it runs. */
export function createPreparationController({ prepare, changed = () => {} }) {
  if (typeof prepare !== 'function') throw new TypeError('A preparation function is required.');
  let running;
  let state = Object.freeze({ phase: 'idle' });
  const update = next => {
    state = Object.freeze({ ...next });
    changed(state);
  };
  return {
    get state() { return state; },
    get pending() { return Boolean(running); },
    cancel() { running?.abort(); },
    async start(source) {
      if (running) return false;
      const job = new AbortController();
      const { signal } = job;
      running = job;
      const report = progress => {
        if (running === job && !signal.aborted) update(progress);
      };
      report({ phase: source ? 'reading' : 'checking' });
      try {
        const result = await prepare({ source, signal, report });
        signal.throwIfAborted();
        update({ phase: 'ready', ratio: 1 });
        return result;
      } catch (error) {
        if (signal.aborted) update({ phase: 'cancelled' });
        else if (error instanceof PreparationBlocked) update({ phase: 'error', blocked: error.reason });
        else update({ phase: 'error', error: error instanceof Error ? error.message : String(error) });
        // Stop any parallel pack download when worker registration fails.
        job.abort();
        return false;
      } finally {
        if (running === job) running = undefined;
      }
    }
  };
}
