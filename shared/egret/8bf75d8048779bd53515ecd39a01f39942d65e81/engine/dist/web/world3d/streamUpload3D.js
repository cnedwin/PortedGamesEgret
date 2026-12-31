// SPDX-License-Identifier: Apache-2.0
// The two ways a streamed chain is filled on the device. WebGPU copies the levels it holds already; WebGL2 cannot copy
// block-compressed levels, so there every level of a replacement comes from the file again.
import { World3DError } from '../../rendering/world3d/core3D.js';
import { BLOCK_BYTES_3D } from '../../rendering/world3d/Texture3D.js';
function blockBytes(texture) {
    return BLOCK_BYTES_3D[texture.format];
}
/** Rows of blocks as the upload calls take them: whole blocks, and texels where a small level ends inside a block. */
function region(texture, level, row, rows) {
    const width = Math.max(1, texture.width >> level), height = Math.max(1, texture.height >> level);
    return { width, columns: Math.ceil(width / 4), top: row * 4, height: Math.min(height - row * 4, rows * 4) };
}
const USAGE = 1 | 2 | 4; // COPY_SRC, COPY_DST and TEXTURE_BINDING
/** Streamed uploads of a WebGPU renderer. */
export function streamBackendWebGPU3D(port) {
    return {
        copies: true,
        streams: texture => port.format(texture) !== undefined &&
            Math.max(texture.width, texture.height) <= port.device().limits.maxTextureDimension2D,
        begin(texture, first, present, kept) {
            const device = port.device(), memory = port.memory(), width = texture.width >> first, height = texture.height >> first;
            let state = 'pending', refused = false;
            const checks = [];
            device.pushErrorScope('validation');
            device.pushErrorScope('out-of-memory');
            let chain;
            try {
                chain = memory.prepare(() => {
                    const made = memory.texture(device, 'textures', {
                        size: [width, height],
                        format: port.format(texture),
                        mipLevelCount: texture.levelCount - first,
                        usage: USAGE
                    });
                    const encoder = device.createCommandEncoder();
                    for (let level = Math.max(kept, first); level < texture.levelCount; level++) {
                        const part = region(texture, level, 0, Infinity);
                        encoder.copyTextureToTexture({ texture: port.present(texture), mipLevel: level - present }, { texture: made, mipLevel: level - first }, [part.columns * 4, Math.ceil(part.height / 4) * 4]);
                    }
                    device.queue.submit([encoder.finish()]);
                    return made;
                });
            }
            finally {
                for (let i = 0; i < 2; i++)
                    checks.push(device.popErrorScope().then(error => {
                        refused ||= error !== null;
                    }));
            }
            return {
                write(level, data, row, rows) {
                    const part = region(texture, first + level, row, rows);
                    device.queue.writeTexture({ texture: chain, mipLevel: level, origin: [0, part.top] }, data.buffer, {
                        offset: data.byteOffset + row * part.columns * blockBytes(texture),
                        bytesPerRow: part.columns * blockBytes(texture),
                        rowsPerImage: rows
                    }, [part.columns * 4, rows * 4]);
                },
                seal() {
                    checks.push(device.queue.onSubmittedWorkDone());
                    void Promise.all(checks).then(() => {
                        state = refused ? 'failed' : 'ready';
                    }, () => {
                        state = 'failed';
                    });
                },
                poll: () => (refused ? 'failed' : state),
                finish(commit) {
                    // WebGPU keeps the backing of a destroyed texture until the work that reads it is done.
                    if (commit) {
                        const previous = port.present(texture);
                        port.replace(texture, chain);
                        memory.destroy(previous);
                    }
                    else
                        memory.destroy(chain);
                }
            };
        }
    };
}
/** Streamed uploads of a WebGL2 renderer. */
export function streamBackendWebGL23D(port) {
    const { gl } = port;
    return {
        copies: false,
        streams: texture => port.format(texture) !== undefined && Math.max(texture.width, texture.height) <= port.maxEdge,
        begin(texture, first) {
            const chain = gl.createTexture(), format = port.format(texture);
            if (!chain)
                throw new World3DError('WORLD3D_RESOURCE_FAILED', 'streamed texture');
            const bind = () => {
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, chain);
            };
            bind();
            gl.texStorage2D(gl.TEXTURE_2D, texture.levelCount - first, format, texture.width >> first, texture.height >> first);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, texture.levelCount - first - 1);
            port.sample(texture);
            let fence = null;
            return {
                write(level, data, row, rows) {
                    const part = region(texture, first + level, row, rows), rowBytes = part.columns * blockBytes(texture);
                    bind();
                    gl.compressedTexSubImage2D(gl.TEXTURE_2D, level, 0, part.top, part.width, part.height, format, data, row * rowBytes, rows * rowBytes);
                },
                seal() {
                    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
                    gl.flush();
                },
                poll() {
                    if (!fence || gl.isContextLost())
                        return 'failed';
                    const status = gl.clientWaitSync(fence, 0, 0);
                    if (status === gl.TIMEOUT_EXPIRED)
                        return 'pending';
                    return status === gl.WAIT_FAILED ? 'failed' : 'ready';
                },
                finish(commit) {
                    if (fence)
                        gl.deleteSync(fence);
                    if (commit)
                        port.replace(texture, chain);
                    else
                        gl.deleteTexture(chain);
                }
            };
        }
    };
}
