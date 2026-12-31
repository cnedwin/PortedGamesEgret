import { requirePositive3D } from '../../rendering/world3d/core3D.js';
import { srgbToLinear } from '../../rendering/world3d/math3D.js';
/**
 * Runs a bake a little in every frame until it is done, and resolves with what it made. Without frames, as in a
 * hidden tab, it waits.
 */
export function bakeInBackground3D(task, options = {}) {
    const milliseconds = requirePositive3D(options.milliseconds ?? 1.6, 'bake milliseconds'), { signal, onProgress } = options, now = () => performance.now();
    return new Promise((resolve, reject) => {
        const stop = () => {
            task.cancel();
            reject(signal.reason);
        };
        if (signal?.aborted)
            return stop();
        let frame = 0;
        const abort = () => {
            cancelAnimationFrame(frame);
            stop();
        };
        const work = () => {
            try {
                const done = task.step(milliseconds, now);
                onProgress?.(task.progress);
                if (!done) {
                    // The callback above may have stopped it.
                    if (!signal?.aborted)
                        frame = requestAnimationFrame(work);
                    return;
                }
            }
            catch (error) {
                signal?.removeEventListener('abort', abort);
                reject(error);
                return;
            }
            signal?.removeEventListener('abort', abort);
            resolve(task.result);
        };
        signal?.addEventListener('abort', abort, { once: true });
        frame = requestAnimationFrame(work);
    });
}
const EDGE = 16;
let paper;
const seen = new WeakMap();
/** The mean linear colour of a picture the browser decoded, or undefined for one that a page may not read. */
function meanOfPicture(texture) {
    const known = seen.get(texture);
    if (known && known.version === texture.version)
        return known.mean;
    let mean;
    try {
        if (paper === undefined) {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = EDGE;
            paper = canvas.getContext('2d', { willReadFrequently: true });
        }
        if (paper) {
            paper.clearRect(0, 0, EDGE, EDGE);
            paper.drawImage(texture.source, 0, 0, EDGE, EDGE);
            const { data } = paper.getImageData(0, 0, EDGE, EDGE), sum = [0, 0, 0];
            let weight = 0;
            for (let i = 0; i < data.length; i += 4) {
                const alpha = data[i + 3];
                weight += alpha;
                for (let c = 0; c < 3; c++) {
                    const value = data[i + c] / 255;
                    sum[c] += alpha * (texture.colorSpace === 'srgb' ? srgbToLinear(value) : value);
                }
            }
            if (weight > 0)
                mean = sum.map(value => value / weight);
        }
    }
    catch {
        // Not a picture a canvas can draw, or one from another site: the bake then goes by the material's colour alone.
    }
    seen.set(texture, { version: texture.version, mean });
    return mean;
}
/**
 * The colour a material sends light back in, when its map is a picture the browser decoded. A bake cannot see into
 * those by itself and takes them for white; pass this as its `albedo` option.
 */
export function pictureAlbedo3D(material) {
    const { map, color } = material;
    if (!map || map.isDisposed || 'data' in map.source || 'levels' in map.source)
        return undefined;
    return meanOfPicture(map)?.map((value, c) => value * color[c]);
}
