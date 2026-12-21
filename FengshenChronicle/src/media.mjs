// Retry only the failed asset. A second failure belongs to the title's
// recovery screen (art) or the non-blocking effects loader (sound).
export async function readMedia(read) {
  try {
    return await read();
  } catch {
    await new Promise(resolve => setTimeout(resolve, 250));
    return read();
  }
}

export function decodeArt(url) {
  return readMedia(async () => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  });
}
