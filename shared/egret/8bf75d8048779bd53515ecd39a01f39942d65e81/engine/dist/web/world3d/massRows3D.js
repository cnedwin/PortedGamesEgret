// SPDX-License-Identifier: Apache-2.0
// The rows of masses of instances on the GPU. Those of every instance are uploaded once and then row by row as they
// change; those a view picked one by one are written again for each view, right before the commands that read them are
// handed in.
import { MASS_ROW_BYTES_3D, MASS_ROW_WORDS_3D } from '../../rendering/world3d/massCull3D.js';
import { massSource3D } from '../../rendering/world3d/massSource3D.js';
// GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
const USAGE = 0x80 | 0x8;
const edited = new Uint32Array(64);
export class MassRows3D {
    #entries = new Map();
    #memory;
    constructor(memory) {
        this.#memory = memory;
    }
    /** The buffer that holds the rows of this frame's ranges, brought up to date. */
    buffer(device, mesh, frame, picked) {
        let entry = this.#entries.get(mesh);
        if (!entry)
            this.#entries.set(mesh, (entry = {
                rows: undefined,
                rowsVersion: -1,
                picked: undefined,
                pickedRows: 0,
                pickedVersion: -1,
                lastFrame: frame
            }));
        entry.lastFrame = frame;
        return picked ? this.#pickedRows(device, mesh, entry) : this.#allRows(device, mesh, entry);
    }
    #allRows(device, mesh, entry) {
        const source = massSource3D(mesh), { rows, rowsVersion } = source;
        if (entry.rows && entry.rowsVersion === rowsVersion)
            return entry.rows;
        const changes = entry.rows ? source.edits(entry.rowsVersion, edited) : -1, buffer = (entry.rows ??= this.#memory.buffer(device, 'instances', { size: rows.byteLength, usage: USAGE }));
        if (changes < 0)
            device.queue.writeBuffer(buffer, 0, rows.buffer, rows.byteOffset, rows.byteLength);
        else
            for (let i = 0; i < changes; i++) {
                const offset = edited[i] * MASS_ROW_BYTES_3D;
                device.queue.writeBuffer(buffer, offset, rows.buffer, rows.byteOffset + offset, MASS_ROW_BYTES_3D);
            }
        entry.rowsVersion = rowsVersion;
        return buffer;
    }
    #pickedRows(device, mesh, entry) {
        const { rows, used, version } = massSource3D(mesh).picked;
        if (entry.picked && entry.pickedVersion === version)
            return entry.picked;
        if (!entry.picked || entry.pickedRows < used) {
            const room = rows.length / MASS_ROW_WORDS_3D;
            this.#memory.destroy(entry.picked);
            entry.picked = this.#memory.buffer(device, 'instances', { size: room * MASS_ROW_BYTES_3D, usage: USAGE });
            entry.pickedRows = room;
        }
        device.queue.writeBuffer(entry.picked, 0, rows.buffer, rows.byteOffset, used * MASS_ROW_BYTES_3D);
        entry.pickedVersion = version;
        return entry.picked;
    }
    /** Release what no frame has drawn from since `frame`. */
    retire(frame) {
        for (const [mesh, entry] of this.#entries) {
            if (entry.lastFrame >= frame)
                continue;
            this.#memory.destroy(entry.rows);
            this.#memory.destroy(entry.picked);
            this.#entries.delete(mesh);
        }
    }
    /** The device is gone, and its buffers with it. */
    forgetDevice() {
        this.#entries.clear();
    }
}
