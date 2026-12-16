import { RESIDENTS } from './i18n.mjs';

// Index each language independently. The album order depends on the player's choices.
const memories = new Map([['zh', new Map()], ['en', new Map()]]);
for (const resident of RESIDENTS) {
  for (const chapter of resident.chapters) {
    for (const reply of chapter.replies) {
      for (const [language, entries] of memories) {
        const [, gift, , memory] = reply[language];
        entries.set(gift, memory);
      }
    }
  }
}

export function memoryOf(gift, language = 'zh') {
  return memories.get(language)?.get(gift) ?? '';
}
