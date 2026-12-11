// SPDX-License-Identifier: Apache-2.0
// The shared session is a narrow host adapter entry, not a default Engine API.
export { createPlayViewSession } from './gameViewSession.js';
export { pointerTapActivation, semanticTapActivation, directViewActivation, viewTapActivation } from './gameViewActivation.js';
export { rectanglePolygon, polygonBounds, intersectClipPolygons, clippedDisplayRect } from './gameViewGeometry.js';
export { createPlayViewScrolls } from './gameViewScroll.js';
