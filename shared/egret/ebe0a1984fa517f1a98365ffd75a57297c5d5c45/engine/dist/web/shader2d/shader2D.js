// SPDX-License-Identifier: Apache-2.0
// Shaders made from source: the declaration checked at once, the source read and translated a moment later, and the
// programs a frame carries. Nothing here touches a GPU: Hosts compile programs and say how it went.
import { EgretError, getErrorLanguage, recordShaderChange, reportDiagnostic } from '@egret/runtime';
import { describeShader2D, Shader2DInputError } from '../../rendering/shader2d/shaderDescription2D.js';
let compiler, compiling;
/** Loaded once; a failed load is tried again by the next shader. */
function loadCompiler() {
    return (compiling ??= import('./shaderCompiler.js').then(module => (compiler = module), (cause) => {
        compiling = undefined;
        throw cause;
    }));
}
let metal;
async function loadMetal() {
    metal = (await import('../../rendering/shader2d/shaderMsl2D.js')).printShaderMsl2D;
}
/** 106 bits of a text, in hexadecimal: names a program among those of a page, and no more than that. */
function hash(text) {
    const half = (seed) => {
        let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed;
        for (let i = 0; i < text.length; i++) {
            const c = text.charCodeAt(i);
            a = Math.imul(a ^ c, 2654435761);
            b = Math.imul(b ^ c, 1597334677);
        }
        a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
        b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
        return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
    };
    return half(0) + half(0x9e3779b9);
}
function readContent(key, read, printers) {
    const texts = new Map();
    return {
        key,
        layout: read.layout,
        inputs: read.inputs,
        text(target, part) {
            const module = read[part], print = target === 'msl' ? metal : printers[target];
            if (module === undefined || print === undefined)
                return undefined;
            const name = target + part;
            if (!texts.has(name))
                texts.set(name, Object.freeze(print(module, read.layout)));
            return texts.get(name);
        }
    };
}
function compiledContent(compiled) {
    const places = new Map(compiled.places.map(([name, type, offset, size, columns]) => [name, { type, offset, size, columns }]));
    return {
        key: compiled.key,
        layout: { slots: compiled.rowVectors, places },
        inputs: new Set(compiled.inputs),
        text: (target, part) => compiled.texts[target]?.[part]
    };
}
export class Program {
    drawing;
    replaces;
    id;
    name;
    alpha;
    appliesTint;
    rowVectors;
    usesTime;
    usesLocal;
    usesScreen;
    vertex;
    reach;
    grid;
    textures;
    failed = false;
    content;
    #source;
    constructor(source, content, drawing, replaces) {
        this.drawing = drawing;
        this.replaces = replaces;
        const { shape } = source;
        this.#source = source;
        this.content = content;
        this.id = `${content.key}-${drawing}`;
        this.name = shape.name;
        this.alpha = shape.alpha;
        this.appliesTint = shape.legacy;
        this.rowVectors = content.layout.slots;
        this.usesTime = content.inputs.has('$time');
        this.usesLocal = content.inputs.has('$localPosition');
        this.usesScreen = content.inputs.has('$screen');
        this.vertex = content.text('glsl', 'vertex') !== undefined;
        this.reach = this.vertex ? shape.reach : 0;
        this.grid = this.vertex ? shape.grid : ONE;
        this.textures = shape.textures;
        Object.preventExtensions(this);
    }
    text(target, part = 'fragment') {
        return this.content.text(target, part);
    }
    async prepare(target) {
        if (target !== 'msl' || metal !== undefined || this.content.text('msl', 'fragment') !== undefined)
            return;
        try {
            await loadMetal();
            recordShaderChange(true);
        }
        catch {
            // `text` goes on giving nothing for the language, which is what its reader asks.
        }
    }
    compiled(host) {
        this.#source.drawnBy(host);
        recordShaderChange(true);
    }
    report(_host, finding) {
        if (this.failed)
            return;
        this.failed = true;
        this.#source.refused(this, finding);
    }
}
const ONE = Object.freeze([1, 1]);
/** The program of a source now, the one before it while it is being replaced, and who has to be told of a failure. */
export class ShaderSource {
    shape;
    read;
    state = 'compiling';
    messages = Object.freeze([]);
    ready;
    #hosts = [];
    #programs = new Map();
    #contents = {};
    #failure;
    #told = new WeakSet();
    // Counts replacements, and the last one that is in use: one that is done after a later one is not used.
    #turn = 0;
    #used = 0;
    constructor(shape, read, key, compiled) {
        this.shape = shape;
        this.read = read;
        if (compiled !== undefined && compiled.format === 'egret.shader2d/1' && compiled.key === key) {
            this.#contents.upright = compiledContent(compiled);
            this.state = 'ready';
            this.ready = Promise.resolve(this.#report());
        }
        else
            this.ready = this.#start(key);
    }
    #report() {
        return Object.freeze({
            name: this.shape.name,
            state: this.state === 'failed' ? 'failed' : 'ready',
            messages: this.messages
        });
    }
    async #start(key) {
        const made = await this.#make(key, this.read);
        this.messages = made.messages;
        if (made.contents === undefined)
            this.#fail(made.messages);
        else {
            this.#contents = made.contents;
            this.state = 'ready';
        }
        recordShaderChange(true);
        return this.#report();
    }
    async #make(key, read) {
        try {
            const module = compiler ?? (await loadCompiler());
            const upright = read(module, true), 
            // The two readings of an Egret 5 source find the same mistakes.
            flipped = this.shape.legacy ? read(module, false) : undefined;
            const messages = upright.findings.length === 0 ? Object.freeze([]) : await describe(upright.findings);
            if (messages.some(one => one.severity === 'error'))
                return { messages };
            return {
                messages,
                contents: {
                    upright: readContent(`${key}${flipped === undefined ? '' : 'u'}`, upright, module.PRINTERS),
                    ...(flipped === undefined ? {} : { flipped: readContent(`${key}f`, flipped, module.PRINTERS) })
                }
            };
        }
        catch (cause) {
            return {
                messages: Object.freeze([driverMessage('fragment', 0, `The shader could not be read: ${String(cause)}`)])
            };
        }
    }
    #fail(messages) {
        this.state = 'failed';
        this.#failure = failure(this.shape.name, messages);
        this.#told = new WeakSet();
    }
    content(upright) {
        return this.shape.legacy && !upright ? this.#contents.flipped : this.#contents.upright;
    }
    program(drawing, upright) {
        const content = this.content(upright);
        if (content === undefined)
            return undefined;
        const name = drawing + (upright ? '+' : '-');
        let program = this.#programs.get(name);
        if (program === undefined)
            this.#programs.set(name, (program = new Program(this, content, drawing)));
        return program;
    }
    drawnBy(host) {
        if (!this.#hosts.some(one => one.deref() === host))
            this.#hosts.push(new WeakRef(host));
    }
    /** A driver refused a program: the words of the driver at the line of the author. */
    refused(program, finding) {
        const { part } = finding, lines = program.text(finding.target, part ?? 'fragment')?.lines ?? [];
        let line = 0;
        for (let i = Math.min(finding.line ?? 0, lines.length) - 1; i >= 0 && line === 0; i--)
            line = lines[i];
        const messages = Object.freeze([driverMessage(part, line, finding.log)]);
        // A program that was to replace the one in use is judged by `replace`.
        if (![...this.#programs.values()].includes(program)) {
            this.#refusals.set(program, messages);
            return;
        }
        this.messages = messages;
        this.#fail(messages);
        recordShaderChange(true);
    }
    #refusals = new WeakMap();
    seen(engine) {
        const cause = this.#failure;
        if (cause === undefined || this.#told.has(engine))
            return;
        this.#told.add(engine);
        // A frame is being captured: the application is told after it.
        queueMicrotask(() => reportDiagnostic(diagnostic => engine.report(diagnostic), {
            code: 'SHADER2D_COMPILE_FAILED',
            phase: 'graphics',
            severity: 'warning',
            cause
        }));
    }
    async replace(key, read) {
        const turn = ++this.#turn, { name } = this.shape;
        await this.ready;
        const made = await this.#make(key, read);
        const refuse = (messages) => Object.freeze({ name, state: 'failed', messages });
        if (made.contents === undefined) {
            // Without a program to keep, the shader is as wrong as it was, for the new reason.
            if (this.#contents.upright === undefined && turn === this.#turn) {
                this.messages = made.messages;
                this.#fail(made.messages);
                recordShaderChange(true);
            }
            return refuse(made.messages);
        }
        const contents = made.contents, programs = new Map();
        for (const [place, old] of this.#programs)
            programs.set(place, new Program(this, place.endsWith('+') ? contents.upright : (contents.flipped ?? contents.upright), old.drawing, old.id));
        const next = [...programs.values()];
        for (const one of this.#hosts) {
            const host = one.deref();
            if (host?.prepareShaders2D !== undefined && next.length > 0)
                await host.prepareShaders2D(next).catch(() => undefined);
        }
        const bad = next.find(program => program.failed);
        if (bad !== undefined)
            return refuse(this.#refusals.get(bad) ?? Object.freeze([]));
        if (turn > this.#used) {
            this.#used = turn;
            this.#programs = programs;
            this.#contents = contents;
            this.#failure = undefined;
            this.messages = made.messages;
            this.state = 'ready';
            this.ready = Promise.resolve(this.#report());
            recordShaderChange(true);
        }
        return Object.freeze({ name, state: 'ready', messages: made.messages });
    }
}
function driverMessage(part, line, text) {
    return Object.freeze({
        severity: 'error',
        code: 'DRIVER',
        ...(part && { part }),
        line,
        column: 0,
        length: 0,
        text,
        fix: ''
    });
}
/** The findings in the language of `setErrorLanguage`; their sentences are loaded with the first finding. */
async function describe(findings) {
    const { describeShaderDiagnostic2D } = await import('../../rendering/shader2d/shaderDiagnosticText2D.js');
    const language = getErrorLanguage();
    return Object.freeze(findings.map(one => {
        const { message, fix } = describeShaderDiagnostic2D(one, language);
        const { severity, code, stage: part, line, column, length } = one;
        return Object.freeze({ severity, code, part, line, column, length, text: message, fix });
    }));
}
function failure(name, messages) {
    const first = messages.find(one => one.severity === 'error') ?? messages[0];
    const text = first === undefined
        ? ''
        : `${first.part ?? 'shader'}:${first.line}:${first.column}: ${first.text} ${first.fix}`.trim();
    return new EgretError('SHADER2D_COMPILE_FAILED', { cause: new SyntaxError(`${name} ${text}`) });
}
/** What the source and its declarations are, as one text: programs of the same text are one program. */
function keyOf(shader) {
    return hash(JSON.stringify([
        1,
        shader.alpha,
        shader.fragment ?? null,
        shader.vertex ?? null,
        [...shader.uniforms].map(([name, { type }]) => [name, type]),
        [...shader.textures],
        shader.reach,
        shader.grid
    ]));
}
export function legacyKey(vertex, fragment) {
    return hash(JSON.stringify([1, 'egret5', vertex, fragment]));
}
/** Runs a check of the shader language and gives its refusal the shape of the engine's errors. */
export function admitted(run) {
    try {
        return run();
    }
    catch (cause) {
        if (cause instanceof Shader2DInputError)
            throw new EgretError(cause.code, { cause });
        throw cause;
    }
}
export function refuseInput(field, rule) {
    throw new EgretError('SHADER2D_INPUT_INVALID', {
        cause: new Shader2DInputError('SHADER2D_INPUT_INVALID', field, rule)
    });
}
const insides = new WeakMap();
export function insideOf(shader) {
    return ((typeof shader === 'object' && shader !== null ? insides.get(shader) : undefined) ??
        refuseInput('shader', 'must be made by createShader2D'));
}
/** Declarations as `createShader2D` takes them, with `compiled` taken off and a vertex function held to its reach. */
function describeOptions(options) {
    if (typeof options !== 'object' || options === null)
        refuseInput('shader', 'must be a plain object');
    const { compiled, ...input } = options;
    const description = admitted(() => describeShader2D(input));
    if (description.vertex !== undefined && input.reach === undefined)
        refuseInput('reach', 'must say how far customVertex moves a corner at most, in units of the object');
    return [description, compiled];
}
/**
 * Makes a shader from `customFragment` and `customVertex` functions. Declarations are checked now and refused with an
 * EgretError. The source is read a moment later: `ready` and `messages` say what is wrong with it, and objects are
 * drawn without the shader until it can be used.
 */
export function createShader2D(options) {
    const [description, compiled] = describeOptions(options);
    const { name, alpha, reach, grid } = description;
    const source = new ShaderSource({
        name,
        alpha,
        reach,
        grid,
        legacy: false,
        textures: Object.freeze([...description.textures].map(([name, texture]) => Object.freeze({ name, ...texture })))
    }, module => module.readShaderSource(description), keyOf(description), compiled);
    const shader = Object.freeze({
        name,
        uniforms: Object.freeze(Object.fromEntries(description.uniforms)),
        get state() {
            return source.state;
        },
        get messages() {
            return source.messages;
        },
        get ready() {
            return source.ready;
        },
        replaceSource(next) {
            const { compiled: _old, fragment: _fragment, vertex: _vertex, ...declared } = options;
            const changed = admitted(() => describeShader2D({ ...declared, ...next }));
            return source.replace(keyOf(changed), module => module.readShaderSource(changed));
        }
    });
    insides.set(shader, { description, source });
    return shader;
}
/**
 * Translates a shader ahead for `createShader2D({ ..., compiled })`, for build tools. A source with a mistake is
 * refused with SHADER2D_COMPILE_FAILED.
 */
export async function compileShader2D(options) {
    const [description] = describeOptions(options);
    const module = await loadCompiler();
    if (metal === undefined)
        await loadMetal();
    const read = module.readShaderSource(description);
    if (read.fragment === undefined)
        throw failure(description.name, await describe(read.findings));
    const content = readContent(keyOf(description), read, module.PRINTERS);
    const text = (target) => {
        const vertex = content.text(target, 'vertex');
        return { fragment: content.text(target, 'fragment'), ...(vertex === undefined ? {} : { vertex }) };
    };
    return {
        format: 'egret.shader2d/1',
        key: content.key,
        rowVectors: read.layout.slots,
        places: [...read.layout.places].map(([name, { type, offset, size, columns }]) => [
            name,
            type,
            offset,
            size,
            columns
        ]),
        inputs: [...read.inputs],
        texts: { glsl: text('glsl'), wgsl: text('wgsl'), msl: text('msl') }
    };
}
