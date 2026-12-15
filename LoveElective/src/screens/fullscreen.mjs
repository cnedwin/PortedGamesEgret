/** Fullscreen respects the orientation the player is holding. */
export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    // The usual view remains playable when the host refuses fullscreen.
  }
}
