// All three segments start on the very same AAC frame. The short cue can
// start offline. Recover the longer phrase with just its missing bytes.
import { opening, tail } from './opening-cues.mjs';

export function cueBytes(data) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(data);
  const raw = atob(data), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export async function extendIntro(url, load = fetch) {
  const first = cueBytes(opening['strait-intro']).subarray(tail.start);
  const header = cueBytes(tail.header);
  const start = header.length + first.length;
  const response = await load(url, { headers: { Range: 'bytes=' + start + '-' }, priority: 'high' });
  // Static hosts without byte ranges return the complete, playable file.
  if (response.status === 200) return response.arrayBuffer();
  if (response.status !== 206 ||
    response.headers.get('Content-Range') !== 'bytes ' + start + '-' + (tail.size - 1) + '/' + tail.size)
    throw Error('Unexpected score range');
  const end = new Uint8Array(await response.arrayBuffer());
  if (start + end.length !== tail.size) throw Error('Incomplete score');
  const bytes = new Uint8Array(tail.size);
  bytes.set(header);
  bytes.set(first, header.length);
  bytes.set(end, start);
  return bytes.buffer;
}
