import { readFile } from 'node:fs/promises';
import { createGroupStore, groupFile, checkGroup, parseHostedIndex } from '../browser/group-store.mjs';

const data = new URL('../data/', import.meta.url);

export async function openHostedStore({ onRead, memoryLimit } = {}) {
  const index = await parseHostedIndex(await readFile(new URL('full-game.json', data)));
  return createGroupStore(index, async group => {
    const file = groupFile(group.name, group);
    const bytes = await readFile(new URL('groups/' + file, data));
    if (!await checkGroup(bytes, group)) throw Error('Invalid data group ' + file);
    onRead?.(group.name, bytes.byteLength);
    return bytes;
  }, { memoryLimit });
}
