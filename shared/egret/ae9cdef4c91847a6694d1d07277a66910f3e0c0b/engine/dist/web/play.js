// SPDX-License-Identifier: Apache-2.0
// Optional entry for a whole small game from one call: the canvas, the loop, keys and a pointer to ask each frame,
// sound effects made in code, overlap tests, timers, text, tweens, the small effects of a hit, and bars, notices,
// boxes of words and menus.
export { play, PlayText } from './play/BrowserPlay.js';
export { PlayBar, verticalPlayWords, wrapPlayWords } from './play/playWidgets.js';
export { SFX_PRESETS, isSfxRecipe, synthesizeSfx } from './play/playSfx.js';
export { MUSIC_MOODS, MUSIC_PARTS, composeMusic, musicMix } from './play/playMusic.js';
export { createPlayTouchPad, replayPlayTouchTrace } from './play/playTouchPad.js';
