// Type-check the layout without loading the packer or either backend during browser selection.
const pages = 8;
const minima = {
    maxTextureDimension2D: 1,
    maxBufferSize: 1,
    maxVertexBuffers: 1,
    maxVertexAttributes: 5,
    maxVertexBufferArrayStride: 52,
    maxColorAttachments: 1,
    maxColorAttachmentBytesPerSample: 4,
    maxBindGroups: 2,
    maxBindingsPerBindGroup: 2 + pages,
    maxSampledTexturesPerShaderStage: pages,
    maxSamplersPerShaderStage: 1,
    maxUniformBuffersPerShaderStage: 2,
    maxUniformBufferBindingSize: 16368,
    maxBindGroupsPlusVertexBuffers: 3,
    maxInterStageShaderVariables: 8
};
const keys = Object.keys(minima);
/** Read each driver getter once. The Host checks for cancellation after each read, including during recovery. */
export function readWebGPULimits(limits, gate, reject) {
    const captured = {};
    for (const key of keys) {
        let value;
        try {
            value = limits[key];
        }
        catch (cause) {
            throw new TypeError('Cannot read device limit ' + key, { cause });
        }
        gate?.();
        if (!Number.isSafeInteger(value) || value <= 0) {
            const error = new TypeError('Device limit ' + key + ' must be a positive safe integer');
            if (reject)
                reject(error);
            throw error;
        }
        captured[key] = value;
    }
    return captured;
}
/** Positive limits are checked separately so a non-recovering Host first registers its device generation. */
export function insufficientWebGPULimit(captured) {
    for (const key of keys) {
        if (captured[key] < minima[key])
            return new TypeError('Device limit ' + key + ' must be at least ' + minima[key]);
    }
    return undefined;
}
