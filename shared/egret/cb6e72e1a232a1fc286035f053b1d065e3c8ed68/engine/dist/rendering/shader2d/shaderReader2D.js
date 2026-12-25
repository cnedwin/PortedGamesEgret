// SPDX-License-Identifier: Apache-2.0
// Reader and type checker of the 2D shader language: a subset of GLSL ES 3.00, and the GLSL ES 1.00 fragment shaders
// of an Egret 5 CustomFilter, into one checked tree. Top-level names are collected first and a function is read when
// it is first called, so callees are always complete, recursion is seen at the call, and a function that takes a
// picture is read once for each picture it is given: WGSL and Metal cannot pass on a choice of picture.
import { SHADER_ALIASES_2D, SHADER_BUILTINS_2D, SHADER_LIBRARY_2D, SHADER_OTHER_WORDS_2D, SHADER_REFUSED_FUNCTIONS_2D } from './shaderBuiltins2D.js';
import { SHADER_LIMITS_2D, SHADER_WARNINGS_2D } from './shaderDiagnostics2D.js';
import { preprocessShader2D, readShaderTokens2D, ShaderFailure2D } from './shaderTokens2D.js';
import { arrayLength2D, elementType2D, SHADER_ENTRY_2D, SHADER_TYPES_2D, vectorType2D, zeroValue2D } from './shaderTree2D.js';
import { evaluateShader2D, SHADER_ARITHMETIC_2D } from './shaderValues2D.js';
const PRECEDENCE = {
    '||': 1,
    '^^': 2,
    '&&': 3,
    '|': 4,
    '^': 5,
    '&': 6,
    '==': 7,
    '!=': 7,
    '<': 8,
    '>': 8,
    '<=': 8,
    '>=': 8,
    '<<': 9,
    '>>': 9,
    '+': 10,
    '-': 10,
    '*': 11,
    '/': 11,
    '%': 11
};
const QUALIFIERS = new Set('const uniform varying attribute in out inout invariant flat smooth centroid'.split(' '));
const PRECISIONS = new Set(['highp', 'mediump', 'lowp']);
/** Words of GLSL that start something this language leaves out, with their entry in the fix table. */
const REFUSED_WORDS = { struct: 'struct', switch: 'switch', do: 'do' };
const REFUSED_TYPES = /^([iu]?sampler\w+|mat[234]x[234])$/;
const KEYWORDS = new Set([
    ...QUALIFIERS,
    ...PRECISIONS,
    ...Object.keys(REFUSED_WORDS),
    ...'if else for while return break continue discard precision true false layout'.split(' ')
]);
/** Words GLSL ES 1.00 leaves free for names. */
const LATER_WORDS = new Set(['smooth', 'centroid', 'layout']);
/** What the engine gives a source under a fixed name. */
const ENGINE = {
    source: ['sampler2D', 'both'],
    screen: ['sampler2D', 'both'],
    time: ['float', 'both'],
    pixelSize: ['vec2', 'both'],
    localPosition: ['vec2', 'fragment'],
    screenUv: ['vec2', 'fragment']
};
const START = { kind: 'e', text: '', line: 1, column: 1, row: 1, spaced: false };
const isAssignment = (text) => /^([-+*/%&|^]|<<|>>)?=$/.test(text);
/** The entry of a table under a name an author wrote, which may be `constructor` or another word every object knows. */
const entry = (table, name) => Object.hasOwn(table, name) ? table[name] : undefined;
const none = [];
const literal = (type, value, line) => ({
    kind: 'literal',
    type,
    value,
    line
});
const infoOf = (type) => SHADER_TYPES_2D[type] ?? ['v', 0, 0];
/** Whether every way through these statements leaves the function, or with `loops` at least the round of a loop. */
function ends(list, loops) {
    const last = list[list.length - 1];
    if (!last)
        return false;
    if (last.kind === 'block')
        return ends(last.body, loops);
    if (last.kind === 'if')
        return ends(last.then, loops) && ends(last.otherwise, loops);
    return (last.kind === 'return' || last.kind === 'discard' || (loops && (last.kind === 'break' || last.kind === 'continue')));
}
/** The least and greatest value of a whole number, when loops and constants fix them. */
function rangeOf(e) {
    if (e.kind === 'literal')
        return e.value.length === 1 ? [e.value[0], e.value[0]] : undefined;
    if (e.kind === 'variable')
        return e.variable.range;
    if (e.kind === 'construct' && e.args.length === 1 && e.type === 'int') {
        const from = rangeOf(e.args[0]);
        return from && [Math.trunc(from[0]), Math.trunc(from[1])];
    }
    if (e.kind !== 'binary' || !'+-*'.includes(e.name))
        return undefined;
    const a = rangeOf(e.args[0]), b = rangeOf(e.args[1]);
    if (!a || !b)
        return undefined;
    const run = SHADER_ARITHMETIC_2D[e.name];
    const all = a.flatMap(x => b.map(y => Number(run(x, y))));
    return [Math.min(...all), Math.max(...all)];
}
/** Reads one stage. Nothing is thrown for the author's mistakes: they are findings. */
export function readShader2D(options) {
    const { stage, parameters } = options;
    const legacy = options.dialect === 'egret5';
    const findings = [];
    const functions = new Map();
    const library = new Map();
    const globals = [];
    const attributes = new Map();
    const varyings = new Map();
    const declared = new Map();
    /** Functions whose effect reaches past their own parameters. */
    const spreading = new Set();
    const order = [];
    const heights = new WeakMap();
    const root = { names: new Map() };
    let tokens = [];
    let at = 0, names = 0, depth = 0, stack = 0, copies = 0;
    // What is being read: the function, its scopes, how often this place runs and how many branches surround it.
    let scopes = [root];
    let inLibrary = false;
    let current;
    let weight = 1, branches = 0, loops = 0, breaks = 0, leaves = 0;
    const peek = () => tokens[at];
    const next = () => {
        const token = tokens[at];
        if (token.kind !== 'e')
            at++;
        return token;
    };
    const is = (text) => peek().text === text && peek().kind !== 'e';
    const accept = (text) => is(text) && !!next();
    function fail(code, token, words = [], hint) {
        throw new ShaderFailure2D(code, token, words, hint);
    }
    function report(failure) {
        if (!(failure instanceof ShaderFailure2D))
            throw failure;
        const { code, token, words, hint } = failure;
        // Counted apart, so that a row of warnings never hides the error that leaves a statement out.
        const severity = SHADER_WARNINGS_2D.has(code) ? 'warning' : 'error';
        if (findings.filter(one => one.severity === severity).length < SHADER_LIMITS_2D.diagnostics &&
            !findings.some(one => one.code === code && one.line === token.line && one.column === token.column))
            findings.push({
                code,
                severity,
                stage,
                line: token.line,
                column: token.column,
                length: Math.max(1, token.text.length),
                words,
                ...(hint === undefined ? {} : { hint })
            });
    }
    const warn = (code, token, words) => report(new ShaderFailure2D(code, token, words));
    function expect(text) {
        const last = tokens[at - 1];
        const token = next();
        if (token.kind !== 'e' && token.text === text)
            return token;
        if (isAssignment(token.text) || token.text === '++' || token.text === '--')
            fail('ASSIGN_IN_EXPRESSION', token, [token.text]);
        // The mistake is where the line ends, not at the first word of the next one.
        if (text === ';' && last && token.line > last.line)
            fail('UNEXPECTED', last, ['";"', token.text || 'end'], 'line');
        return fail('UNEXPECTED', token, [`"${text}"`, token.text || 'end']);
    }
    function nested(run) {
        if (++depth > SHADER_LIMITS_2D.nesting || ++stack > SHADER_LIMITS_2D.depth * 2) {
            depth--;
            fail('TOO_COMPLEX', peek(), [String(SHADER_LIMITS_2D.nesting)], 'nesting');
        }
        try {
            return run();
        }
        finally {
            depth--;
            stack--;
        }
    }
    function scoped(run) {
        const outer = scopes;
        scopes = [...outer, { names: new Map() }];
        try {
            return run();
        }
        finally {
            scopes = outer;
        }
    }
    /** Goes on after the statement or definition that starts here, whatever it holds. */
    function skip() {
        let round = 0, curly = 0;
        for (;; at++) {
            const { kind, text } = peek();
            if (kind === 'e' || (text === '}' && curly === 0))
                return;
            if (text === '(')
                round++;
            else if (text === ')')
                round--;
            else if (text === '{')
                curly++;
            else if ((text === '}' && --curly === 0) || (text === ';' && curly === 0 && round <= 0)) {
                at++;
                if (!is('else'))
                    return;
            }
        }
    }
    // ---- names and types
    function variable(name, type, mode = '', global = false) {
        const clean = name.replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 24);
        return {
            name: `${stage === 'vertex' ? 'y' : 'x'}${++names}${clean && `_${clean}`}`,
            type,
            mode,
            global,
            read: false,
            written: false
        };
    }
    function use(of) {
        return token => {
            of.read = true;
            if (of.global)
                current.globals.add(of);
            return { kind: 'variable', type: of.type, variable: of, line: token.line };
        };
    }
    function input(name, type, line) {
        if (type !== 'sampler2D')
            current.inputs.add(name);
        return { kind: 'input', type, name, line };
    }
    function define(token, lookup) {
        const { names: here } = scopes[scopes.length - 1];
        if (here.has(token.text))
            fail('REDEFINED', token, [token.text]);
        here.set(token.text, lookup);
    }
    const isKeyword = (text) => KEYWORDS.has(text) && !(legacy && LATER_WORDS.has(text));
    const isType = (text) => !!entry(SHADER_TYPES_2D, text) && !(legacy && /^u(int|vec\d)$/.test(text));
    function newName() {
        const token = next();
        if (token.kind !== 'i' || isKeyword(token.text) || isType(token.text) || token.text.startsWith('gl_'))
            fail('UNEXPECTED', token, ['a name', token.text || 'end']);
        return token;
    }
    function wholeConstant() {
        const token = peek();
        const e = expression();
        if (e.kind !== 'literal' || !/^u?int$/.test(e.type))
            return fail('NOT_CONSTANT', token);
        return e.value[0];
    }
    /** The type with the array length that may stand here; `count` fills an empty pair of brackets. */
    function sized(type, count, open = false) {
        const token = peek();
        if (!accept('['))
            return type;
        if (open && !type.includes('[') && accept(']'))
            return `${type}[]`;
        if (type.includes('['))
            fail('UNSUPPORTED', token, ['[][]'], 'arrays');
        const length = is(']') && count !== undefined ? count : wholeConstant();
        expect(']');
        if (length < 1 || length > SHADER_LIMITS_2D.array)
            fail('ARRAY_LENGTH', token, [String(SHADER_LIMITS_2D.array)]);
        return sized(`${type}[${length}]`);
    }
    /** Fails for a word that stands where a type belongs, naming the type it is a slip of. */
    function noType(token) {
        const { text } = token;
        const small = text.toLowerCase();
        const meant = entry(SHADER_OTHER_WORDS_2D, text) ?? (isType(small) ? small : undefined);
        return meant
            ? fail('UNKNOWN_NAME', token, [text, meant], 'alias')
            : fail('UNEXPECTED', token, ['a type', text || 'end'], isKeyword(text) ? undefined : 'types');
    }
    function typeName() {
        while (PRECISIONS.has(peek().text))
            next();
        const token = next();
        const refused = entry(REFUSED_WORDS, token.text);
        if (refused)
            fail('UNSUPPORTED', token, [token.text], refused);
        if (REFUSED_TYPES.test(token.text) && !isType(token.text))
            fail('UNSUPPORTED', token, [token.text], token.text.startsWith('mat') ? 'type' : 'sampler');
        if (token.kind !== 'i' || !isType(token.text))
            noType(token);
        return token.text;
    }
    // ---- expressions
    /** Fails because `got` stands where `want` belongs. */
    function mismatch(want, got, token) {
        const a = infoOf(want), b = infoOf(got);
        if (b[0] === 's')
            fail('SAMPLER_USE', token, [legacy ? 'texture2D' : 'texture']);
        if (a[0] === 'f' && (b[0] === 'i' || b[0] === 'u') && a[1] === b[1])
            fail('INT_FOR_FLOAT', token);
        const hint = a[0] === 'f' && b[0] === 'f' && a[2] === 1 && b[2] === 1;
        return fail('TYPE_MISMATCH', token, [want, got], !hint ? undefined : b[1] === 1 ? 'spread' : a[1] < b[1] ? 'part' : 'fill');
    }
    function plain(e, token) {
        if (e.kind === 'call' && e.callee.effects)
            fail('CALL_POSITION', token, [sourceName(e.callee)]);
        return e;
    }
    const sourceName = (of) => of.name.replace(/^[xy]\d+_?/, '') || of.name;
    /** Notes how deep an expression is. Drivers and printers walk it by calling themselves, so there is an end to it. */
    function grown(node, args, token) {
        const height = 1 + Math.max(0, ...args.map(arg => heights.get(arg) ?? 0));
        if (height > SHADER_LIMITS_2D.depth)
            fail('TOO_COMPLEX', token, [String(SHADER_LIMITS_2D.depth)], 'nesting');
        heights.set(node, height);
        return node;
    }
    /** Makes a node, or the constant it stands for. */
    function make(kind, type, args, token, name = '') {
        for (const arg of args)
            plain(arg, token);
        const node = { kind, type, args, name, line: token.line };
        if (args.every(arg => arg.kind === 'literal')) {
            const value = evaluateShader2D(node);
            if (value?.some(x => !Number.isFinite(x)))
                fail('NOT_FINITE', token);
            if (value)
                return literal(type, value, token.line);
        }
        // WGSL refuses these constants even when the other side is not one.
        const right = args[1];
        if (kind === 'binary' && right?.kind === 'literal' && infoOf(type)[0] !== 'f') {
            if ((name === '/' || name === '%') && right.value.includes(0))
                fail('NOT_FINITE', token);
            if (/^(<<|>>)$/.test(name) && right.value.some(x => x < 0 || x > 31))
                fail('INDEX', token, [String(right.value[0]), '0-31']);
        }
        return grown(node, args, token);
    }
    function convert(e, base, token) {
        const [from, size] = infoOf(e.type);
        return from === base ? e : make('construct', vectorType2D(base, size), [e], token);
    }
    /** Widens one number to a vector. */
    function widen(e, size, token) {
        const [base, own] = infoOf(e.type);
        return own === size ? e : make('construct', vectorType2D(base, size), [e], token);
    }
    function swizzle(e, letters, token) {
        const [base, size, columns] = infoOf(e.type);
        const set = ['xyzw', 'rgba', 'stpq'].find(names => [...letters].every(letter => names.includes(letter)));
        const places = set ? [...letters].map(letter => set.indexOf(letter)) : [];
        if (!set || size < 2 || columns > 1 || letters.length > 4 || places.some(place => place >= size))
            return fail('SWIZZLE', token, [letters, e.type]);
        const name = places.map(place => 'xyzw'[place]).join('');
        if (e.kind === 'swizzle')
            return swizzle(e.args[0], places.map(place => e.name[place]).join(''), token);
        return name === 'xyzw'.slice(0, size) ? e : make('swizzle', vectorType2D(base, name.length), [e], token, name);
    }
    function index(e, place, token) {
        const length = arrayLength2D(e.type);
        const [base, size, columns] = infoOf(e.type);
        const bound = length || (columns > 1 ? columns : size);
        if (bound < 2 && !length)
            fail('OPERATOR', token, ['[]', e.type, place.type]);
        if (place.type !== 'int' && place.type !== 'uint')
            mismatch('int', place.type, token);
        const range = rangeOf(place);
        const type = length ? elementType2D(e.type) : vectorType2D(base, columns > 1 ? size : 1);
        if (range && (range[0] < 0 || range[1] >= bound))
            fail('INDEX', token, [String(range[0] < 0 ? range[0] : range[1]), e.type]);
        if (place.kind === 'literal') {
            const known = e.kind === 'variable' ? e.variable.value : undefined;
            if (known?.kind === 'construct')
                return known.args[place.value[0]];
        }
        // Outside an array Metal and native GLES read other memory, so an index only the GPU knows is held inside.
        const safe = range
            ? place
            : make('builtin', place.type, [place, literal(place.type, [0], token.line), literal(place.type, [bound - 1], token.line)], token, 'clamp');
        return make('index', type, [e, safe], token);
    }
    function binary(name, a, b, token) {
        const [ab, an, ac] = infoOf(a.type), [bb, bn, bc] = infoOf(b.type);
        const bad = (hint) => fail('OPERATOR', token, [name, a.type, b.type], hint);
        if (name === '&&' || name === '||' || name === '^^') {
            if (a.type !== 'bool' || b.type !== 'bool')
                mismatch('bool', a.type === 'bool' ? b.type : a.type, token);
            return make('binary', 'bool', [a, b], token, name);
        }
        const shift = name === '<<' || name === '>>';
        if (an === 0 || bn === 0)
            bad();
        if (ab !== bb && !(shift && ab !== 'f' && bb !== 'f' && ab !== 'b' && bb !== 'b')) {
            if ((ab === 'f' && bb === 'i') || (ab === 'i' && bb === 'f'))
                fail('INT_FOR_FLOAT', token);
            bad(ab === 'b' && a.kind === 'binary' && /^[<>]=?$/.test(name) ? 'chain' : undefined);
        }
        if (name === '==' || name === '!=') {
            if (a.type !== b.type || ac > 1)
                bad();
            return make('binary', 'bool', [a, b], token, name);
        }
        if (ab === 'b')
            bad(name === '&' || name === '|' ? 'logic' : undefined);
        if ('<=>='.includes(name) && !shift) {
            if (an > 1 || bn > 1)
                bad('compare');
            return make('binary', 'bool', [a, b], token, name);
        }
        const bits = !'+-*/'.includes(name);
        if (bits && ab === 'f')
            bad(name === '%' ? 'mod' : undefined);
        if (ac > 1 || bc > 1) {
            if (name === '*') {
                if (an === 1 || bn === 1 || a.type === b.type)
                    return make('binary', an > bn ? a.type : bn > an ? b.type : a.type, [a, b], token, name);
                if (an !== bn)
                    bad();
                return make('binary', ac > 1 ? b.type : a.type, [a, b], token, name);
            }
            if (name === '/' && bn === 1)
                return binary('*', a, binary('/', literal('float', [1], token.line), b, token), token);
            if (a.type !== b.type || name === '/')
                bad('matrix');
            return make('binary', a.type, [a, b], token, name);
        }
        if (an !== bn && an !== 1 && bn !== 1)
            bad();
        if (shift && bn > an)
            bad();
        const size = Math.max(an, bn);
        return make('binary', vectorType2D(ab, size), bits ? [widen(a, size, token), widen(b, size, token)] : [a, b], token, name);
    }
    function construct(type, args, token) {
        const bad = () => fail('CONSTRUCTOR', token, [type, args.map(arg => arg.type).join(', ')]);
        const length = arrayLength2D(type);
        if (length) {
            const element = elementType2D(type);
            if (args.length !== length)
                bad();
            for (const arg of args)
                if (arg.type !== element)
                    mismatch(element, arg.type, token);
            return make('construct', type, args, token);
        }
        const [base, size, columns] = infoOf(type);
        const only = args[0];
        if (!only || size === 0 || args.some(arg => infoOf(arg.type)[1] === 0))
            return bad();
        const parts = (e) => {
            const [, own, wide] = infoOf(e.type);
            if (wide > 1)
                return bad();
            const same = convert(e, base, token);
            return own === 1 ? [same] : [...'xyzw'.slice(0, own)].map(letter => swizzle(same, letter, token));
        };
        if (columns > 1) {
            const zero = literal('float', [0], token.line), one = literal('float', [1], token.line);
            const column = vectorType2D('f', size);
            const build = (cell) => make('construct', type, Array.from({ length: size }, (_, c) => make('construct', column, Array.from({ length: size }, (_, r) => cell(c, r)), token)), token);
            const [, own, wide] = infoOf(only.type);
            if (args.length === 1 && wide > 1) {
                const at = (c) => index(only, literal('int', [c], token.line), token);
                return own === size
                    ? only
                    : build((c, r) => (c < own && r < own ? swizzle(at(c), 'xyzw'[r], token) : c === r ? one : zero));
            }
            if (args.length === 1 && own === 1) {
                const [number] = parts(only);
                return build((c, r) => (c === r ? number : zero));
            }
            if (args.length === size && args.every(arg => arg.type === column))
                return make('construct', type, args, token);
            const cells = args.flatMap(parts);
            return cells.length === size * size ? build((c, r) => cells[c * size + r]) : bad();
        }
        if (args.length === 1) {
            const [, own, wide] = infoOf(only.type);
            if (wide > 1 || (own > 1 && own < size))
                return bad();
            const cut = own > size ? swizzle(only, 'xyzw'.slice(0, size), token) : only;
            return widen(convert(cut, base, token), size, token);
        }
        let filled = 0;
        const row = args.map(arg => {
            const [, own, wide] = infoOf(arg.type);
            if (wide > 1 || filled >= size)
                return bad();
            const cut = filled + own > size ? swizzle(arg, 'xyzw'.slice(0, size - filled), token) : arg;
            filled += own;
            return convert(cut, base, token);
        });
        return filled < size ? bad() : make('construct', type, row, token);
    }
    function builtin(name, args, token) {
        const types = args.map(arg => infoOf(arg.type));
        const size = Math.max(0, ...types.map(type => type[1]));
        const base = types[0]?.[0] ?? 'v';
        const fits = (letter, [b, n, columns]) => {
            const number = b === 'f' || b === 'i' || b === 'u';
            if (letter === 'M')
                return columns > 1;
            if (columns > 1 || n === 0)
                return false;
            if (letter === 'f')
                return b === 'f' && n === 1;
            if (letter === '3')
                return b === 'f' && n === 3;
            if (letter === 's')
                return b === 'f' && (n === 1 || n === size);
            if (letter === 'm')
                return b === base && (n === 1 || n === size);
            if (n !== size)
                return false;
            if (letter === 'g')
                return b === 'f';
            if (letter === 'n')
                return number && b === base;
            if (letter === 'v')
                return b === 'f' && n > 1;
            if (letter === 'e')
                return number && b === base && n > 1;
            return letter === 'B' ? b === 'b' && n === 1 : letter === b && (b !== 'b' || n > 1);
        };
        const signature = SHADER_BUILTINS_2D.get(name).find(one => one.length === args.length + 1 &&
            types.every((type, i) => fits(one[i + 1], type)) &&
            // Every matrix and vector of a matrix function has the same size, and only its first letter may be one.
            (!one.includes('M') || types.every(type => type[1] === size)));
        if (!signature) {
            const float = types.some(type => type[0] === 'f') || SHADER_BUILTINS_2D.get(name).some(one => one.includes('g'));
            if (float && types.some(type => type[0] === 'i'))
                fail('INT_FOR_FLOAT', token);
            return fail('ARGUMENTS', token, [name, args.map(arg => arg.type).join(', '), args.find(arg => infoOf(arg.type)[1] === size)?.type ?? ''], types.every(type => type[0] === 'f' && (type[1] === 1 || type[1] === size)) && size > 1 ? 'widen' : undefined);
        }
        const wide = args.map((arg, i) => ('sm'.includes(signature[i + 1]) ? widen(arg, size, token) : arg));
        const [a, b] = wide;
        if (name.startsWith('dFd') || name === 'fwidth') {
            if (stage === 'vertex')
                fail('STAGE', token, [name]);
            if (branches > 0)
                warn('DERIVATIVE_BRANCH', token, [name]);
            current.derivatives = true;
            // Down is positive here, as it is for every other coordinate an author sees; Egret 5 had it upwards.
            if (legacy && name === 'dFdy')
                return make('unary', a.type, [make('builtin', a.type, wide, token, name)], token, '-');
        }
        // Functions of one number that the printed languages only have for vectors.
        if (size === 1) {
            if (name === 'length')
                return builtin('abs', wide, token);
            if (name === 'distance')
                return builtin('abs', [binary('-', a, b, token)], token);
            if (name === 'dot')
                return binary('*', a, b, token);
            if (name === 'normalize')
                return builtin('sign', wide, token);
        }
        // The compiler of WGSL works this one out and stops.
        if (name === 'normalize' && a.kind === 'literal' && a.value.every(x => x === 0))
            fail('NOT_FINITE', token);
        if (name === 'sign' && base !== 'f') {
            if (base === 'u')
                fail('ARGUMENTS', token, [name, a.type]);
            return builtin('clamp', [a, literal('int', [-1], token.line), literal('int', [1], token.line)], token);
        }
        if (name === 'abs' && base === 'u')
            fail('ARGUMENTS', token, [name, a.type]);
        const high = wide[2];
        if (name === 'clamp' &&
            b?.kind === 'literal' &&
            high?.kind === 'literal' &&
            b.value.some((x, i) => x > high.value[i]))
            fail('ARGUMENTS', token, [name, `${b.value[0]} > ${high.value[0]}`], 'order');
        const letter = signature[0];
        const result = letter === 'f'
            ? 'float'
            : letter === 'B'
                ? 'bool'
                : letter === 'M'
                    ? `mat${size}`
                    : letter === 'n'
                        ? a.type
                        : vectorType2D('biu'.includes(letter) ? letter : 'f', size);
        const rising = a?.kind === 'literal' && b?.kind === 'literal' && a.value.every((x, i) => x < b.value[i]);
        const lower = name === 'matrixCompMult' ||
            name === 'outerProduct' ||
            name === 'inverse' ||
            // Constants are folded instead.
            ((name === 'mod' || (name === 'smoothstep' && !rising)) && wide.some(arg => arg.kind !== 'literal'));
        if (!lower) {
            return make('builtin', result, wide, token, signature === 'gggb' ? 'select' : name === 'atan' && b ? 'atan2' : name);
        }
        if (name === 'inverse' && size === 4)
            fail('UNSUPPORTED', token, ['inverse(mat4)'], 'inverse');
        return own(name === 'inverse' ? name + size : name, result, wide, token, size);
    }
    /** Calls a function of the library, which is read like the author's own. */
    function own(name, type, args, token, size) {
        const key = `${name}${type}`;
        let source = library.get(key);
        if (!source) {
            const text = SHADER_LIBRARY_2D[name].replace(/\bT\b/g, type).replace(/N\b/g, String(size));
            const list = readShaderTokens2D(text).map(part => ({ ...part, line: token.line, column: token.column }));
            source = header(list);
            library.set(key, source);
        }
        return call(source, args, token);
    }
    /** Reads the head of a library function from its own tokens. */
    function header(list) {
        const saved = [tokens, at];
        tokens = list;
        at = 0;
        const type = typeName();
        const source = functionHead(type, newName(), true);
        [tokens, at] = saved;
        return source;
    }
    function sample(name, args, token) {
        const [picture, uv] = args;
        if (picture?.type !== 'sampler2D' || picture.kind !== 'input')
            return fail('SAMPLER_USE', token, [name]);
        if (!uv || args.length > (legacy ? 3 : 2))
            return fail('ARGUMENTS', token, [name, args.map(arg => arg.type).join(', ')], legacy ? undefined : 'texture');
        if (uv.type !== 'vec2')
            mismatch('vec2', uv.type, token);
        if (stage === 'vertex')
            fail('STAGE', token, [name]);
        current.inputs.add(picture.name);
        current.samples += weight;
        const place = options.flipped ? own('flip', 'vec2', [uv], token, 2) : plain(uv, token);
        const taken = {
            kind: 'sample',
            type: 'vec4',
            name: picture.name.slice(1),
            args: [place],
            line: token.line
        };
        return grown(taken, taken.args, token);
    }
    function call(source, args, token) {
        const made = instance(source, args, token);
        for (const [i, arg] of args.entries()) {
            plain(arg, token);
            const { mode } = source.params[i];
            if (mode === 'out' || mode === 'inout')
                target(arg, token);
        }
        current.calls.add(made);
        current.rounds += weight * made.rounds;
        current.samples += weight * made.samples;
        limitRounds(token);
        if (spreading.has(made))
            spread();
        if (made.derivatives) {
            if (branches > 0)
                warn('DERIVATIVE_BRANCH', token, [source.name.text]);
            current.derivatives = true;
        }
        const given = args.filter(arg => arg.type !== 'sampler2D');
        return grown({ kind: 'call', type: made.type, callee: made, args: given, line: token.line }, given, token);
    }
    function limitRounds(token) {
        if (current.rounds > SHADER_LIMITS_2D.rounds)
            fail('LOOP_TOTAL', token, [String(SHADER_LIMITS_2D.rounds)]);
    }
    function spread() {
        current.effects = true;
        spreading.add(current);
    }
    function apply(token, args) {
        const name = token.text;
        // The library means the built-in functions, whatever an author defines under their names.
        const mine = inLibrary ? undefined : functions.get(name);
        const exact = mine?.find(one => one.params.length === args.length && one.params.every((param, i) => param.type === args[i].type));
        if (exact)
            return call(exact, args, token);
        if (legacy ? /^texture2D(Lod(EXT)?)?$/.test(name) : name === 'texture')
            return sample(name, args, token);
        const picture = args.findIndex(arg => arg.type === 'sampler2D');
        const refused = entry(SHADER_REFUSED_FUNCTIONS_2D, name);
        if (!mine && refused)
            fail('UNSUPPORTED', token, [name], refused);
        if (picture >= 0 && !mine)
            fail('SAMPLER_USE', token, [legacy ? 'texture2D' : 'texture']);
        if (SHADER_BUILTINS_2D.has(name))
            return builtin(name, args, token);
        if (!mine) {
            const other = entry(SHADER_OTHER_WORDS_2D, name);
            return fail('UNKNOWN_FUNCTION', token, other ? [name, other] : [name], other && 'alias');
        }
        const near = mine.find(one => one.params.length === args.length);
        const wrong = near?.params.findIndex((param, i) => param.type !== args[i].type) ?? -1;
        if (near && infoOf(near.params[wrong].type)[0] === 'f' && infoOf(args[wrong].type)[0] === 'i')
            fail('INT_FOR_FLOAT', token);
        return fail('ARGUMENTS', token, [name, args.map(arg => arg.type).join(', ')], 'none');
    }
    function callArguments() {
        const args = [];
        expect('(');
        if (is('void') && tokens[at + 1]?.text === ')')
            next();
        if (!is(')'))
            do
                args.push(expression());
            while (accept(','));
        expect(')');
        return args;
    }
    function numberOf(token) {
        const { text, line } = token;
        const whole = /^(0[xX][\da-fA-F]+|\d+)([uU]?)$/.exec(text);
        if (whole) {
            const value = /^0\d/.test(whole[1]) ? parseInt(whole[1], 8) : Number(whole[1]);
            if (!(value <= 0xffffffff) || /^0\d*[89]/.test(text) || (whole[2] && legacy))
                fail('NUMBER', token, [text]);
            return whole[2] ? literal('uint', [value], line) : literal('int', [value | 0], line);
        }
        if (!/^(\d+\.\d*|\.\d+|\d+(?=[eE]))([eE][+-]?\d+)?[fF]?$/.test(text))
            fail('NUMBER', token, [text], 'INT_FOR_FLOAT');
        const value = Math.fround(parseFloat(text));
        if (!Number.isFinite(value))
            fail('NOT_FINITE', token);
        return literal('float', [value], line);
    }
    function primary() {
        const token = next();
        const { text } = token;
        if (token.kind === 'n')
            return numberOf(token);
        if (text === '(') {
            const e = expression();
            expect(')');
            return e;
        }
        if (token.kind !== 'i')
            return fail('UNEXPECTED', token, ['a value', text || 'end']);
        if (text === 'true' || text === 'false')
            return literal('bool', [text === 'true' ? 1 : 0], token.line);
        if (isType(text)) {
            // float[](...) takes its length from the values, which are counted before they are read.
            const array = is('[');
            const type = array ? sized(text, countArguments()) : text;
            if (!is('('))
                expect('(');
            return construct(type, callArguments(), token);
        }
        if (is('('))
            return apply(token, callArguments());
        for (let i = scopes.length - 1; i >= 0; i--) {
            const found = scopes[i].names.get(text);
            if (found)
                return found(token);
        }
        if (isKeyword(text))
            fail('UNEXPECTED', token, ['a value', text]);
        if (REFUSED_TYPES.test(text))
            fail('UNSUPPORTED', token, [text], text.startsWith('mat') ? 'type' : 'sampler');
        if (text === 'gl_FragColor' || text.startsWith('gl_FragData'))
            fail('UNSUPPORTED', token, [text], legacy ? 'legacy' : 'output');
        if (text === 'gl_FragCoord' && legacy)
            fail('UNSUPPORTED', token, [text], 'coordinate');
        const alias = entry(SHADER_ALIASES_2D, text);
        if (alias && !legacy)
            fail('UNKNOWN_NAME', token, [text, alias], 'alias');
        if (text.startsWith('gl_'))
            fail('UNSUPPORTED', token, [text], 'depth');
        return fail('UNKNOWN_NAME', token, [text], text === 'uv' || text === 'color' ? 'uv' : undefined);
    }
    function countArguments() {
        let i = at + 2, round = 0, count = 1;
        if (tokens[at + 1]?.text !== ']')
            return 0;
        for (; tokens[i].kind !== 'e'; i++) {
            const { text } = tokens[i];
            if (text === '(' || text === '[')
                round++;
            else if ((text === ')' || text === ']') && --round === 0)
                break;
            else if (text === ',' && round === 1)
                count++;
        }
        return count;
    }
    function unary() {
        const token = peek();
        const { text } = token;
        if (token.kind === 'p' && '+-!~'.includes(text)) {
            next();
            const e = nested(unary);
            const [base, , columns] = infoOf(e.type);
            if (text === '!' && e.type !== 'bool')
                mismatch('bool', e.type, token);
            if (text !== '!' && (base === 'v' || base === 's' || base === 'b' || (text === '~' && base === 'f')))
                fail('OPERATOR', token, [text, e.type, e.type]);
            if (text === '+')
                return plain(e, token);
            // WGSL has no minus in front of a matrix.
            if (columns > 1)
                return binary('*', e, literal('float', [-1], token.line), token);
            // Nor one in front of an unsigned number.
            if (text === '-' && base === 'u')
                return binary('-', zeroValue2D(e.type, token.line), e, token);
            return make('unary', e.type, [e], token, text);
        }
        if (text === '++' || text === '--')
            fail('ASSIGN_IN_EXPRESSION', token, [text]);
        let e = primary();
        for (;;) {
            const dot = peek();
            if (accept('[')) {
                const place = expression();
                expect(']');
                e = index(plain(e, dot), plain(place, dot), dot);
            }
            else if (accept('.')) {
                const name = next();
                const length = arrayLength2D(e.type);
                if (length && name.text === 'length' && accept('(')) {
                    expect(')');
                    e = literal('int', [length], name.line);
                }
                else
                    e = swizzle(e, name.text, name);
            }
            else
                return e;
        }
    }
    function binaryFrom(level) {
        let a = unary();
        for (let count = 0;;) {
            const token = peek();
            const own = token.kind === 'p' ? (PRECEDENCE[token.text] ?? 0) : 0;
            if (own === 0 || own < level)
                return a;
            // A long row of terms is as deep for a driver as as many brackets.
            if (++count > SHADER_LIMITS_2D.nesting * 2)
                fail('TOO_COMPLEX', token, [String(SHADER_LIMITS_2D.nesting * 2)], 'nesting');
            next();
            a = binary(token.text, a, binaryFrom(own + 1), token);
        }
    }
    function expression() {
        return nested(() => {
            const condition = binaryFrom(1);
            const token = peek();
            if (!accept('?'))
                return condition;
            if (condition.type !== 'bool')
                mismatch('bool', condition.type, token);
            const a = expression();
            const colon = expect(':');
            const b = expression();
            if (a.type !== b.type)
                mismatch(a.type, b.type, colon);
            if (infoOf(a.type)[1] === 0)
                fail('OPERATOR', token, ['?:', a.type, b.type]);
            return make('choose', a.type, [condition, a, b], token);
        });
    }
    // ---- statements
    /** Checks that an expression can be written and notes who is written. */
    function target(e, token) {
        let base = e;
        if (e.kind === 'swizzle' && new Set(e.name).size < e.name.length)
            fail('NOT_ASSIGNABLE', token, [e.name]);
        while (base.kind === 'swizzle' || base.kind === 'index') {
            const inner = base.args[0];
            if (base.kind === 'index' && inner.kind === 'swizzle')
                fail('NOT_ASSIGNABLE', token, [`.${inner.name}[]`]);
            base = inner;
        }
        if (base.kind !== 'variable') {
            const word = base.kind === 'input' ? base.name.replace('$', '') : base.type;
            return fail('NOT_ASSIGNABLE', token, [word]);
        }
        const { variable: of } = base;
        const shown = of.name.replace(/^[xy]\d+_?/, '');
        if (of.mode === 'const')
            fail('NOT_ASSIGNABLE', token, [shown]);
        if (of.range)
            fail('LOOP_VARIABLE', token, [shown]);
        of.written = true;
        if (of.global)
            spread();
    }
    function assign(to, into) {
        const token = next();
        target(to, token);
        let value = expression();
        if (isAssignment(peek().text))
            value = assign(value, into);
        if (token.text !== '=')
            value = binary(token.text.slice(0, -1), to, value, token);
        if (value.type !== to.type)
            mismatch(to.type, value.type, token);
        into.push({ kind: 'assign', target: to, value, line: token.line });
        return to;
    }
    /** Assignments, steps and calls, separated by commas. */
    function simple(into) {
        do {
            const token = peek();
            const ahead = accept('++') || accept('--');
            const e = ahead ? unary() : expression();
            const step = ahead ? token : peek();
            if (step.text === '++' || step.text === '--') {
                if (!ahead)
                    next();
                target(e, step);
                const [base] = infoOf(e.type);
                const one = literal(vectorType2D(base, 1), [1], step.line);
                into.push({ kind: 'assign', target: e, value: binary(step.text[0], e, one, step), line: step.line });
            }
            else if (isAssignment(step.text))
                assign(e, into);
            // A value nobody takes needs no code, unless the call does something.
            else if (e.kind === 'call' && e.callee.effects)
                into.push({ kind: 'call', value: e, line: token.line });
        } while (accept(','));
    }
    /** The value after `=`, of exactly this type. */
    function valueOf(type, token) {
        if (is('{'))
            fail('UNEXPECTED', peek(), [`${type}(...)`, '{']);
        const e = expression();
        if (type.endsWith('[]') ? type !== `${elementType2D(e.type)}[]` || !arrayLength2D(e.type) : e.type !== type)
            mismatch(type, e.type, token);
        return e;
    }
    const isConstant = (e) => e.kind === 'literal' || (e.kind === 'construct' && arrayLength2D(e.type) > 0 && e.args.every(isConstant));
    const startsDeclaration = () => {
        const { text } = peek();
        if (text === 'const' || PRECISIONS.has(text) || entry(REFUSED_WORDS, text))
            return true;
        const after = tokens[at + 1];
        if (REFUSED_TYPES.test(text) && after?.kind === 'i')
            return true;
        if (!isType(text))
            return false;
        if (after?.text !== '[')
            return after?.kind === 'i';
        // `float[3] name` declares, `float[3](...)` is a value.
        let i = at + 2;
        while (tokens[i].kind !== 'e' && tokens[i].text !== ']')
            i++;
        return tokens[i + 1]?.kind === 'i';
    };
    /** Declares the names after a type; `into` receives their values in order. */
    function declarations(type, constant, global, into) {
        do {
            const token = newName();
            const [base] = infoOf(elementType2D(type));
            if (base === 'v' || base === 's')
                fail(base === 's' ? 'SAMPLER_USE' : 'UNEXPECTED', token, base === 's' ? ['texture'] : ['a type', type]);
            let full = type;
            let value;
            let failure;
            try {
                full = sized(type, undefined, true);
                if (accept('='))
                    value = valueOf(full, token);
                else if (full.endsWith('[]'))
                    expect('=');
                else if (constant)
                    expect('=');
                if (value)
                    full = value.type;
            }
            catch (error) {
                // The name still exists with its type, so that one mistake is not reported again at every use.
                failure = error;
            }
            if (constant && value?.kind === 'literal') {
                const known = value;
                define(token, use => ({ ...known, line: use.line }));
                continue;
            }
            const made = variable(token.text, full, constant ? 'const' : '', global);
            if (constant && value && isConstant(value))
                made.value = value;
            define(token, use(made));
            if (failure)
                throw failure;
            if (global)
                globals.push(made);
            if (!global || !made.value)
                into.push(global
                    ? {
                        kind: 'assign',
                        target: { kind: 'variable', type: full, variable: made, line: token.line },
                        value: value ?? zeroValue2D(full, token.line),
                        line: token.line
                    }
                    : { kind: 'declare', variable: made, value: value ?? zeroValue2D(full, token.line), line: token.line });
        } while (accept(','));
    }
    function declaration(into) {
        const constant = accept('const');
        declarations(sized(typeName(), undefined, true), constant, false, into);
    }
    function condition() {
        const token = peek();
        const e = plain(expression(), token);
        if (is('='))
            fail('ASSIGN_IN_EXPRESSION', peek(), ['='], 'equal');
        return e.type === 'bool' ? e : mismatch('bool', e.type, token);
    }
    function guarded(into, run) {
        const from = at;
        const list = [];
        try {
            run(list);
            into.push(...list);
        }
        catch (error) {
            report(error);
            at = from;
            skip();
        }
    }
    /** The statements up to the closing bracket. Those after a return are checked and left out. */
    function statements() {
        return nested(() => {
            const into = [];
            while (!is('}')) {
                if (peek().kind === 'e')
                    fail('UNEXPECTED', peek(), ['"}"', 'end']);
                const over = ends(into, true) ? [] : into;
                guarded(over, statement);
            }
            return into;
        });
    }
    function body() {
        return scoped(() => {
            const list = [];
            if (is('}') || peek().kind === 'e')
                fail('UNEXPECTED', peek(), ['a statement', peek().text || 'end']);
            guarded(list, into => nested(() => statement(into)));
            return list.length === 1 && list[0].kind === 'block' ? [...list[0].body] : list;
        });
    }
    function statement(into) {
        const token = peek();
        const { line } = token;
        if (accept(';'))
            return;
        if (accept('{')) {
            const list = scoped(statements);
            expect('}');
            into.push({ kind: 'block', body: list, line });
            return;
        }
        switch (token.text) {
            case 'if': {
                next();
                expect('(');
                const test = condition();
                expect(')');
                branches++;
                try {
                    const then = body();
                    into.push({ kind: 'if', condition: test, then, otherwise: accept('else') ? body() : [], line });
                }
                finally {
                    branches--;
                }
                return;
            }
            case 'for':
            case 'while':
                loop(into);
                return;
            case 'return': {
                next();
                leaves++;
                const { type } = current;
                if (type === 'void')
                    into.push({ kind: 'return', line });
                else
                    into.push({ kind: 'return', value: valueOf(type, is(';') ? expect('a value') : peek()), line });
                expect(';');
                return;
            }
            case 'break':
            case 'continue':
            case 'discard':
                next();
                if (token.text === 'discard') {
                    if (stage === 'vertex')
                        fail('STAGE', token, ['discard']);
                    leaves++;
                    spread();
                }
                else if (loops === 0)
                    fail('UNEXPECTED', token, ['a loop', token.text]);
                else if (token.text === 'break')
                    breaks++;
                into.push({ kind: token.text, line });
                expect(';');
                return;
            case 'precision':
                precision();
                return;
        }
        if (startsDeclaration())
            declaration(into);
        else if (token.kind === 'i' && tokens[at + 1].kind === 'i')
            noType(token);
        else
            simple(into);
        expect(';');
    }
    function precision() {
        next();
        const token = next();
        if (!PRECISIONS.has(token.text))
            fail('UNEXPECTED', token, ['highp', token.text]);
        if (legacy && token.text !== 'highp')
            warn('LOW_PRECISION', token, [token.text]);
        typeName();
        expect(';');
    }
    /** The values a loop counts through, when its head alone says them. */
    function countLoop(start, test, step, token) {
        const [first] = start, [move] = step;
        if (start.length !== 1 || step.length !== 1 || first.kind !== 'declare' || move.kind !== 'assign')
            return;
        const { variable: of, value } = first;
        if (move.target.kind !== 'variable' || move.target.variable !== of || value.kind !== 'literal')
            return;
        if (test?.kind !== 'binary' || value.value.length !== 1)
            return;
        const reads = (e) => e.kind === 'variable' && e.variable === of;
        const by = move.value;
        if (by.kind !== 'binary' || !reads(by.args[0]) || by.args[1].kind !== 'literal')
            return;
        const known = (x) => (one) => (one === of ? [x] : undefined);
        let x = value.value[0], times = 0;
        const range = [x, x];
        // `i < 8 && more` runs at most as often as its known half says.
        let open = false;
        const goes = (e) => {
            if (e.kind === 'binary' && e.name === '&&') {
                const a = goes(e.args[0]), b = goes(e.args[1]);
                return a === false || b === false ? false : (a ?? b);
            }
            const value = evaluateShader2D(e, known(x));
            open ||= !value;
            return value && value[0] !== 0;
        };
        for (;;) {
            const go = goes(test);
            if (go === undefined)
                return;
            if (!go)
                return { of, times, range };
            range[0] = Math.min(range[0], x);
            range[1] = Math.max(range[1], x);
            if (++times > SHADER_LIMITS_2D.loop && open)
                return;
            if (times > SHADER_LIMITS_2D.loop)
                fail('LOOP_LIMIT', token, [String(SHADER_LIMITS_2D.loop)], 'LOOP_TOTAL');
            const moved = evaluateShader2D(by, known(x));
            if (!moved)
                return;
            x = moved[0];
        }
    }
    function loop(into) {
        const token = next();
        const { line } = token;
        const saved = [weight, breaks, branches];
        scoped(() => {
            const start = [], step = [];
            let test;
            expect('(');
            if (token.text === 'while')
                test = condition();
            else {
                if (!is(';'))
                    (startsDeclaration() ? declaration : simple)(start);
                expect(';');
                if (!is(';'))
                    test = condition();
                expect(';');
                if (!is(')')) {
                    simple(step);
                    // Every printed step is one expression, which a call that changes variables is not everywhere.
                    if (step.some(one => (one.kind === 'call' || one.kind === 'assign') && one.value.kind === 'call'))
                        fail('CALL_POSITION', token, ['for']);
                }
            }
            expect(')');
            const counted = countLoop(start, test, step, token);
            if (counted)
                counted.of.range = counted.range;
            else
                branches++;
            loops++;
            breaks = 0;
            const left = leaves;
            try {
                weight *= Math.max(1, counted ? counted.times : SHADER_LIMITS_2D.loop);
                current.rounds += weight;
                limitRounds(token);
                let list = body();
                const endless = !test || (test.kind === 'literal' && test.value[0] === 1);
                if (endless && breaks === 0 && leaves === left)
                    fail('LOOP_FOREVER', token);
                if (!counted) {
                    // An end that only the GPU knows gets a second one, so no input can hang the device.
                    const guard = variable('rounds', 'int');
                    const read = { kind: 'variable', type: 'int', variable: guard, line };
                    const one = literal('int', [1], line), most = literal('int', [SHADER_LIMITS_2D.loop], line);
                    into.push({ kind: 'declare', variable: guard, value: literal('int', [0], line), line });
                    list = [
                        {
                            kind: 'if',
                            condition: binary('>=', read, most, token),
                            then: [{ kind: 'break', line }],
                            otherwise: [],
                            line
                        },
                        { kind: 'assign', target: read, value: binary('+', read, one, token), line },
                        ...list
                    ];
                }
                into.push({ kind: 'loop', start, condition: test ?? literal('bool', [1], line), step, body: list, line });
            }
            finally {
                loops--;
                if (counted)
                    counted.of.range = undefined;
                [weight, breaks, branches] = saved;
            }
        });
    }
    // ---- functions and the top level
    /** Reads parameters and steps over the body. Gives nothing for a prototype. */
    function functionHead(type, name, library = false) {
        const params = [];
        expect('(');
        if (is('void') && tokens[at + 1]?.text === ')')
            next();
        if (!is(')'))
            do {
                const constant = accept('const');
                const mode = is('in') || is('out') || is('inout') ? next().text : 'in';
                const token = peek();
                const own = sized(typeName());
                if (infoOf(own)[0] === 'v' && !own.includes('['))
                    fail('UNEXPECTED', token, ['a type', own]);
                const named = peek().kind === 'i' ? newName().text : '';
                params.push({ name: named, type: sized(own), mode: constant ? 'const' : mode });
            } while (accept(','));
        expect(')');
        if (accept(';'))
            return undefined;
        expect('{');
        const start = at;
        for (let open = 1; open > 0;) {
            const token = next();
            if (token.kind === 'e')
                fail('UNEXPECTED', token, ['"}"', 'end']);
            open += token.text === '{' ? 1 : token.text === '}' ? -1 : 0;
        }
        return { name, type, params, tokens, start, library, made: new Map() };
    }
    function builder(name, type, params, line) {
        return {
            name,
            type,
            params,
            line,
            body: [],
            effects: false,
            derivatives: false,
            rounds: 0,
            samples: 0,
            calls: new Set(),
            globals: new Set(),
            inputs: new Set()
        };
    }
    /** The function for these arguments, read now if this is the first call with these pictures. */
    function instance(source, args, token, exact) {
        const key = args.map(arg => (arg.type === 'sampler2D' && arg.kind === 'input' ? arg.name : '')).join();
        const ready = source.made.get(key);
        if (ready)
            return ready;
        if (ready === null)
            fail('RECURSION', token, [source.name.text]);
        if (++copies > SHADER_LIMITS_2D.functions)
            fail('TOO_COMPLEX', token, [String(SHADER_LIMITS_2D.functions)], 'tokens');
        source.made.set(key, null);
        const saved = { tokens, at, scopes, current, inLibrary, weight, branches, loops, breaks, leaves, depth };
        scopes = [root, { names: new Map() }];
        const params = [];
        for (const [i, param] of source.params.entries()) {
            const given = args[i];
            if (param.type === 'sampler2D' && given)
                scopes[1].names.set(param.name, () => given);
            else {
                const made = variable(param.name, param.type, param.mode);
                if (param.name) {
                    if (scopes[1].names.has(param.name))
                        report(new ShaderFailure2D('REDEFINED', source.name, [param.name]));
                    scopes[1].names.set(param.name, use(made));
                }
                params.push(made);
            }
        }
        const made = builder(exact ?? variable(source.name.text, '').name, source.type, params, source.name.line);
        ({ tokens, start: at, library: inLibrary } = source);
        current = made;
        [weight, branches, loops, breaks, leaves, depth] = [1, 0, 0, 0, 0, 0];
        try {
            made.body = statements();
            if (made.type !== 'void' && !ends(made.body, false) && !findings.some(one => one.severity === 'error'))
                report(new ShaderFailure2D('MISSING_RETURN', source.name, [source.name.text]));
        }
        catch (error) {
            report(error);
        }
        finally {
            ({ tokens, at, scopes, current, inLibrary, weight, branches, loops, breaks, leaves, depth } = saved);
        }
        if (params.some(param => param.mode === 'out' || param.mode === 'inout'))
            made.effects = true;
        order.push(made);
        source.made.set(key, made);
        return made;
    }
    function uniforms(type) {
        do {
            const token = newName();
            const full = sized(type);
            const name = token.text;
            if (!legacy) {
                // Repeating a declared parameter or an input of the engine is harmless; anything else would have no value.
                const list = type === 'sampler2D' ? 'textures' : 'uniforms';
                const known = options.textures.includes(name) ? 'sampler2D' : parameters.get(name);
                if ((known ?? entry(ENGINE, name)?.[0]) !== full)
                    fail('DECLARE_PARAMETER', token, [name, list], 'declaration');
                continue;
            }
            if (type === 'sampler2D') {
                // Egret 5 never noticed a uniform its shader declares and does not use.
                define(token, use => name === 'uSampler' ? input('$source', 'sampler2D', use.line) : fail('LEGACY_SAMPLER', token, [name]));
            }
            else if (name === 'projectionVector')
                attribute(token, type);
            else if (name === 'uTextureSize' && full === 'vec2')
                define(token, use => binary('/', literal('float', [1], use.line), input('$pixelSize', 'vec2', use.line), use));
            else {
                const [base] = infoOf(full);
                if (base === 'v' || base === 'u') {
                    define(token, () => fail('LEGACY_UNIFORM', token, [name, full]));
                    continue;
                }
                if ((parameters.get(name) ?? full) !== full)
                    fail('REDEFINED', token, [name]);
                parameters.set(name, full);
                define(token, use => input(name, full, use.line));
            }
        } while (accept(','));
        expect(';');
    }
    function attribute(token, type) {
        const made = variable(token.text, type, 'const', true);
        attributes.set(token.text, made);
        define(token, use(made));
    }
    function external(start) {
        const token = peek();
        if (accept(';'))
            return;
        if (token.text === 'precision')
            return precision();
        if (token.text === 'layout')
            fail('UNSUPPORTED', token, ['layout'], 'declaration');
        let kind = '';
        while (QUALIFIERS.has(peek().text) || PRECISIONS.has(peek().text)) {
            const { text } = next();
            if ('const uniform varying attribute in out inout'.split(' ').includes(text))
                kind = text;
        }
        if (kind === 'invariant')
            return;
        const type = sized(typeName(), undefined, true);
        if (kind === 'uniform')
            return uniforms(type);
        if (kind !== '' && kind !== 'const') {
            if (!legacy || (kind !== 'varying' && !(kind === 'attribute' && stage === 'vertex')))
                fail('UNSUPPORTED', token, [kind], 'declaration');
            do {
                const name = newName();
                if (kind === 'attribute')
                    attribute(name, type);
                else {
                    const made = variable(name.text, type, stage === 'vertex' ? '' : 'const', true);
                    varyings.set(name.text, made);
                    declared.set(name.text, name);
                    define(name, use(made));
                }
            } while (accept(','));
            expect(';');
            return;
        }
        const name = peek();
        if (kind === '' && tokens[at + 1]?.text === '(') {
            const source = functionHead(type, newName());
            if (!source)
                return;
            const same = functions.get(name.text) ?? [];
            if (same.some(one => one.params.map(p => p.type).join() === source.params.map(p => p.type).join()))
                fail('REDEFINED', name, [name.text]);
            if (infoOf(type)[0] === 's')
                fail('SAMPLER_USE', name, ['texture']);
            functions.set(name.text, [...same, source]);
            return;
        }
        declarations(type, kind === 'const', true, start);
        expect(';');
    }
    /** The engine's inputs and the declared parameters. */
    function prepare() {
        const engine = (name, type, stages) => {
            root.names.set(name, token => stages === 'both' || stages === stage ? input(`$${name}`, type, token.line) : fail('STAGE', token, [name]));
        };
        if (legacy)
            return;
        for (const [name, [type, stages]] of Object.entries(ENGINE))
            engine(name, type, stages);
        for (const [name, type] of parameters)
            root.names.set(name, token => input(name, type, token.line));
        for (const [i, name] of options.textures.entries())
            root.names.set(name, token => ({ kind: 'input', type: 'sampler2D', name: `$texture${i}`, line: token.line }));
        // An author's top-level names may not repeat these; parameters and locals may hide them.
    }
    let output;
    /** The function that sets globals up, runs the author's and gives the result to the template. */
    function wrap(main, start, setup) {
        const { line } = main;
        const params = stage === 'vertex'
            ? [variable('position', 'vec2', 'in'), variable('uv', 'vec2', 'in')]
            : [variable('color', 'vec4', 'in'), variable('uv', 'vec2', 'in')];
        const outer = setup;
        outer.params = params;
        outer.type = stage === 'vertex' ? 'vec2' : 'vec4';
        const read = (of) => ({
            kind: 'variable',
            type: of.type,
            variable: of,
            line
        });
        const list = [...start];
        const set = (of, value) => {
            outer.globals.add(of);
            list.push({ kind: 'assign', target: read(of), value, line });
        };
        current = outer;
        outer.calls.add(main);
        const invoke = {
            kind: 'call',
            type: main.type,
            callee: main,
            args: legacy ? none : params.map(read),
            line
        };
        if (output) {
            const token = tokens[0];
            const uv = read(params[1]);
            const place = options.flipped ? own('flip', 'vec2', [uv], token, 2) : uv;
            const tint = (type) => type === 'vec4'
                ? input('$tint', 'vec4', line)
                : swizzle(input('$tint', 'vec4', line), 'xyz'.slice(0, infoOf(type)[1]), token);
            const { vertex } = options;
            const changed = [...varyings].filter(([name]) => typeof vertex?.varyings.get(name)?.from === 'object');
            if (vertex && changed.length > 0) {
                for (const [name, of] of vertex.attributes)
                    set(of, name === 'aTextureCoord'
                        ? place
                        : name === 'aColor'
                            ? tint(of.type)
                            : literal(of.type, new Array(infoOf(of.type)[1]).fill(1), line));
                list.push(...vertex.body);
                for (const of of vertex.globals)
                    outer.globals.add(of);
                for (const name of vertex.inputs)
                    outer.inputs.add(name);
            }
            for (const [name, of] of varyings) {
                const known = vertex
                    ? vertex.varyings.get(name)
                    : name === 'vTextureCoord'
                        ? { type: 'vec2', from: 'uv' }
                        : name === 'vColor'
                            ? { type: 'vec4', from: 'tint' }
                            : undefined;
                if (!known || known.type !== of.type) {
                    // GL links a varying nobody writes as long as nobody reads it.
                    if (of.read)
                        report(new ShaderFailure2D('LEGACY_VARYING', declared.get(name), [name]));
                    continue;
                }
                const { from } = known;
                set(of, from === 'uv'
                    ? place
                    : from === 'tint'
                        ? tint(of.type)
                        : from === 'tintX'
                            ? swizzle(input('$tint', 'vec4', line), 'xxxx', token)
                            : read(from));
            }
            list.push({ kind: 'call', value: invoke, line }, { kind: 'return', value: read(output), line });
            outer.globals.add(output);
        }
        else
            list.push({ kind: 'return', value: invoke, line });
        outer.body = list;
        order.push(outer);
        return outer;
    }
    try {
        if (options.source.length > SHADER_LIMITS_2D.source)
            fail('SOURCE_TOO_LONG', START, [String(SHADER_LIMITS_2D.source)]);
        tokens = preprocessShader2D(readShaderTokens2D(options.source), legacy ? 100 : 300, [
            'GL_OES_standard_derivatives'
        ]);
        prepare();
        const setup = builder(SHADER_ENTRY_2D[stage], 'void', [], 1);
        current = setup;
        const start = [];
        if (legacy) {
            const name = stage === 'vertex' ? 'gl_Position' : 'gl_FragColor';
            output = variable(name.slice(3), 'vec4', '', true);
            root.names.set(name, use(output));
            globals.push(output);
            start.push({
                kind: 'assign',
                target: { kind: 'variable', type: 'vec4', variable: output, line: 1 },
                value: zeroValue2D('vec4', 1),
                line: 1
            });
        }
        while (peek().kind !== 'e') {
            guarded(start, external);
            if (is('}')) {
                report(new ShaderFailure2D('UNEXPECTED', peek(), ['a declaration', '}']));
                at++;
            }
        }
        const wanted = legacy ? 'main' : stage === 'vertex' ? 'customVertex' : 'customFragment';
        const shape = legacy ? ['void', ''] : stage === 'vertex' ? ['vec2', 'vec2,vec2'] : ['vec4', 'vec4,vec2'];
        const main = functions
            .get(wanted)
            ?.find(one => one.type === shape[0] &&
            one.params.map(param => param.type).join() === shape[1] &&
            one.params.every(param => param.mode === 'in' || param.mode === 'const'));
        if (!main) {
            if (!findings.some(one => one.severity === 'error')) {
                const token = (functions.get(wanted) ?? functions.get('main') ?? functions.get('mainImage'))?.[0]?.name;
                fail('ENTRY', token ?? tokens[0], [`${shape[0]} ${wanted}(${shape[1].replace(',', ', ')})`], legacy ? 'legacy' : stage === 'vertex' ? 'vertex' : 'main');
            }
        }
        else {
            // Globals that need values, and every Egret 5 source, are set up by a function around the author's.
            const wrapped = legacy || start.length > 0;
            const read = instance(main, none, main.name, wrapped ? undefined : SHADER_ENTRY_2D[stage]);
            let entry = read;
            if (legacy && stage === 'vertex')
                return {
                    findings,
                    legacy: {
                        main: { ...read, body: [...start, ...read.body] },
                        attributes,
                        varyings,
                        globals,
                        inputs: read.inputs
                    }
                };
            if (wrapped)
                entry = wrap(read, start, setup);
            // A function nobody calls is still read, so its mistakes are found while it is being written.
            for (const list of functions.values())
                for (const one of list)
                    if (one.made.size === 0)
                        instance(one, one.params.map((param) => ({ kind: 'input', type: param.type, name: '$source', line: 1 })), one.name);
            const reached = new Set();
            const visit = (one) => {
                if (reached.has(one))
                    return;
                reached.add(one);
                one.calls.forEach(visit);
            };
            visit(entry);
            const list = order.filter(one => reached.has(one));
            const rounds = entry.rounds + (wrapped ? read.rounds : 0), samples = entry.samples + (wrapped ? read.samples : 0);
            if (samples > SHADER_LIMITS_2D.samples)
                warn('MANY_SAMPLES', main.name, [String(samples)]);
            if (!findings.some(one => one.severity === 'error')) {
                const used = new Set(list.flatMap(one => [...one.globals]));
                return {
                    findings,
                    module: {
                        stage,
                        functions: list,
                        globals: [...new Set([...globals, ...used])].filter(one => used.has(one)),
                        inputs: new Set(list.flatMap(one => [...one.inputs])),
                        readsColor: !legacy && stage === 'fragment' && read.params[0].read,
                        rounds,
                        samples
                    }
                };
            }
        }
    }
    catch (error) {
        // The limits keep the reader far from the end of the stack; a runtime with a small one still gets a finding.
        report(error instanceof RangeError
            ? new ShaderFailure2D('TOO_COMPLEX', tokens[at] ?? START, [String(SHADER_LIMITS_2D.nesting)], 'nesting')
            : error);
    }
    return { findings };
}
