// SPDX-License-Identifier: Apache-2.0
/** DOM-free parts a game builds on: named input actions, versioned saves, repeatable random numbers, sound cues, asset bundles and a table of words in each language. */
export { createInputActions, describeInputBinding } from './input/inputActions.js';
export { createMemorySaveStorage, createSaveStore } from './kit/saveStore.js';
export { shapeOf } from './kit/saveShape.js';
export { createRandom, hashSeed } from './kit/random.js';
export { createAudioCues, encodeWav } from './audio/audioCues.js';
export { ASSET_BUNDLE_HEADER_BYTES, assetBundleCheck, planAssetBundleRanges, readAssetBundleHeader, readAssetBundleIndex, sliceAssetBundle, writeAssetBundle } from './assets/assetBundle.js';
export { QUALITY_TIERS, pickQualityFiles, pickQualityVariant, runHeadless } from './kit/gameRun.js';
export { createTextTable, pickLanguage } from './kit/textTable.js';
