// SPDX-License-Identifier: Apache-2.0
// How far the outline and the shadow of a text reach past the ink of its letters. The canvas that draws a text and the
// game that measures one as it is made both ask here, so a text has the size it will be drawn at.
/**
 * The reach of an outline and of a shadow. The shadow is the outlined letters moved by its offset and spread by its
 * blur: three deviations of a Gaussian whose deviation is half the blur.
 */
export function inkReach(strokeWidth = 0, shadow = {}) {
    const { offsetX = 0, offsetY = 0, blur = 0 } = shadow, spread = blur * 1.5;
    return {
        left: strokeWidth + Math.max(0, spread - offsetX),
        top: strokeWidth + Math.max(0, spread - offsetY),
        right: strokeWidth + Math.max(0, spread + offsetX),
        bottom: strokeWidth + Math.max(0, spread + offsetY)
    };
}
