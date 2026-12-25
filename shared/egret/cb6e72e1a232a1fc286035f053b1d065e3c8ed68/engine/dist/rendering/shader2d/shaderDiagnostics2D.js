// SPDX-License-Identifier: Apache-2.0
// What a 2D shader source is refused or warned for, as data: a stable code, the place in the author's own text and
// the words that fill the message. The sentences live in shaderDiagnosticText2D, so a caller that only needs the
// codes does not carry them.
/** The codes that do not stop a shader. */
export const SHADER_WARNINGS_2D = new Set([
    'DERIVATIVE_BRANCH',
    'MANY_SAMPLES',
    'LOW_PRECISION'
]);
/** The limits of the language, one place for the checker, its messages and the documents. */
export const SHADER_LIMITS_2D = Object.freeze({
    /** Characters in one source. */
    source: 32768,
    /** Tokens after macros are expanded. */
    tokens: 16384,
    /** Expressions and blocks inside one another. */
    nesting: 48,
    /** Operations inside one another in one expression, brackets or not. */
    depth: 192,
    /** Functions in one source, including the copies made for each picture passed to a function. */
    functions: 128,
    /** Elements of one array. */
    array: 256,
    /** Rounds of one loop. A loop whose end is only known while drawing stops there. */
    loop: 256,
    /** Loop rounds of one pixel in the worst case, functions included. */
    rounds: 4096,
    /** Pictures read by one pixel in the worst case before a warning. */
    samples: 64,
    /** Parameter slots of four numbers. */
    slots: 16,
    /** Extra pictures. */
    textures: 4,
    /** Findings reported for one source. */
    diagnostics: 32
});
