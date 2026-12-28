/** Live layer handles a Host admits, and placements in one frame. */
export const MAX_LAYER_HANDLES = 512;
/** Pixels on each side of a layer's target. */
export const MAX_LAYER_EXTENT = 2048;
/** RGBA8 bytes of every live target, including pending and pinned superseded revisions. */
export const MAX_LAYER_BYTES = 32 * 1024 * 1024;
/**
 * Applies the logical-to-physical clipping and RGB bounds of a placement's effect. Undefined when the effect changes
 * nothing or lies outside the frame. `refuse` throws the Host's own refusal.
 */
export function readSharedLayerEffect2D(enableEffects, pixelRatio, input, frameWidth, frameHeight, refuse) {
    if (!enableEffects || !input || typeof input !== 'object')
        refuse();
    const { bounds, multiply, add } = input;
    if (!bounds || typeof bounds !== 'object')
        refuse();
    const { x, y, width, height } = bounds;
    if (typeof x !== 'number' ||
        typeof y !== 'number' ||
        typeof width !== 'number' ||
        typeof height !== 'number' ||
        width <= 0 ||
        height <= 0)
        refuse();
    const left = x * pixelRatio, top = y * pixelRatio, right = (x + width) * pixelRatio, bottom = (y + height) * pixelRatio;
    if (![left, top, right, bottom].every(value => Number.isFinite(value) && Math.abs(value) <= 8388608) ||
        right <= left ||
        bottom <= top)
        refuse();
    const scale = multiply === undefined ? undefined : readLayerColor(multiply, 4, refuse);
    const emission = add === undefined ? undefined : readLayerColor(add, 1, refuse);
    if ((!scale || scale.every(value => value === 1)) && (!emission || emission.every(value => value === 0)))
        return undefined;
    // Ceil-sized backing buffers can contain centers beyond the logical frame.
    const clippedLeft = Math.max(0, left), clippedTop = Math.max(0, top);
    const clippedRight = Math.min(frameWidth * pixelRatio, right), clippedBottom = Math.min(frameHeight * pixelRatio, bottom);
    if (clippedRight <= clippedLeft || clippedBottom <= clippedTop)
        return undefined;
    return {
        left: clippedLeft,
        top: clippedTop,
        right: clippedRight,
        bottom: clippedBottom,
        scale: scale ?? [1, 1, 1],
        emission: emission ?? [0, 0, 0]
    };
}
function readLayerColor(input, max, refuse) {
    if (!Array.isArray(input) || input.length !== 3)
        refuse();
    const rgb = [input[0], input[1], input[2]];
    if (!rgb.every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max))
        refuse();
    return rgb;
}
/** Converts one verified revision's placement after the Host's lifecycle checks. `refuse` throws the Host's own refusal. */
export function readSharedLayerPlacement2D(revision, x, y, width, height, ratio, light, refuse) {
    if (typeof x !== 'number' ||
        typeof y !== 'number' ||
        typeof width !== 'number' ||
        typeof height !== 'number' ||
        width <= 0 ||
        height <= 0)
        refuse();
    const physicalX = x * ratio, physicalY = y * ratio, physicalWidth = width * ratio, physicalHeight = height * ratio;
    if (![physicalX, physicalY, physicalWidth, physicalHeight, physicalX + physicalWidth, physicalY + physicalHeight].every(value => Number.isFinite(value) && Math.abs(value) <= 8388608))
        refuse();
    const visibleLight = light &&
        light.left < physicalX + physicalWidth &&
        light.right > physicalX &&
        light.top < physicalY + physicalHeight &&
        light.bottom > physicalY
        ? light
        : undefined;
    return {
        revision,
        x: physicalX,
        y: physicalY,
        width: physicalWidth,
        height: physicalHeight,
        effect: visibleLight
    };
}
/**
 * Whether a frame may be baked into a layer: transparent clear, whole pixel sides, and only rectangles and images
 * drawn source-over without effects, nor custom shaders that read the time or the place on the screen; `budget` when
 * its target would pass the side or byte limits; `reading` when the source of a custom shader was still being read as the
 * frame was captured, for the layer would keep the picture without it.
 */
export function sharedLayerBakeRefusal2D(frame, residentBytes, target = false) {
    if (frame.clearAlpha !== 0 ||
        !Number.isInteger(frame.width) ||
        !Number.isInteger(frame.height) ||
        // A layer is kept while time goes on, and is shown at another place of the screen.
        frame.shaders?.some(shader => shader.usesTime || shader.usesScreen) === true ||
        (!target &&
            frame.commands.some(command => command.kind === 'barrier'
                ? command.effect !== undefined
                : command.kind === 'mesh' || frame.materials[command.materialIndex]?.blend !== 'normal')))
        return 'invalid';
    if (frame.width > MAX_LAYER_EXTENT ||
        frame.height > MAX_LAYER_EXTENT ||
        residentBytes + frame.width * frame.height * 4 > MAX_LAYER_BYTES)
        return 'budget';
    if (frame.shadersReading === true)
        return 'reading';
    return undefined;
}
/** How often a layer waits for shaders that frames of the stage are trying: half a second. */
const LAYER_SHADER_WAITS = 30;
/**
 * Draws the picture of a layer until every custom shader of it is in it. After a loss that one of several shaders may
 * have caused, a frame is drawn with one of them at a time and without the others. The stage is drawn again soon; a
 * layer would keep the picture without them.
 */
export async function writeWithAllShaders(port) {
    for (let waits = 0, least = Infinity;;) {
        const before = port.heldBack(), written = port.write(), held = port.heldBack() - before;
        await written;
        if (held === 0)
            return;
        if (held < least)
            least = held;
        else if (++waits > LAYER_SHADER_WAITS)
            throw port.notReady();
        else
            await port.wait();
    }
}
