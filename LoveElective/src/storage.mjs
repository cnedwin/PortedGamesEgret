/** Storage may be unavailable even when accessing the localStorage property. */
export function readStorage(key) {
  try {
    const value = globalThis.localStorage.getItem(key);
    return typeof value === 'string' ? value : null;
  } catch {
    return null;
  }
}

/** A successful return confirms the exact serialized value is readable now. */
export function writeStorage(key, value) {
  if (typeof value !== 'string') return false;
  try {
    const storage = globalThis.localStorage;
    storage.setItem(key, value);
    return storage.getItem(key) === value;
  } catch {
    return false;
  }
}

/** Keep valid fields independently. The caller supplies locale and sound defaults. */
export function readPreferences(key) {
  const result = {};
  try {
    const prefs = JSON.parse(readStorage(key) ?? 'null');
    if (!prefs || typeof prefs !== 'object' || Array.isArray(prefs)) return result;
    const lang = typeof prefs.lang === 'string' && /^(zh|en)(?:[-_][a-z0-9]+)*$/i.exec(prefs.lang);
    if (lang) result.lang = lang[1].toLowerCase();
    if (typeof prefs.muted === 'boolean') result.muted = prefs.muted;
  } catch {
    // A partial preference record must not prevent opening the title or loading a term.
  }
  return result;
}
