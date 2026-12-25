import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { createSharedWebGL2Host } = await import('@egret/engine/webgl2');

const completion = 0x91b1;

function fixture(extension) {
  let ready = false, regionBytes;
  const calls = [], probes = [];
  let attributes;
  const canvas = {
    width: 8, height: 8,
    getContext(_kind, options) { attributes = options; return context; },
    addEventListener() {},
    removeEventListener() {}
  };
  const context = new Proxy({
    canvas,
    getContextAttributes: () => attributes,
    getParameter: param => param === 3386 ? [8192, 8192] : param === 35380 ? 256 : 16384,
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    getFramebufferAttachmentParameter: (_target, attachment, param) =>
      param === 33296 ? (attachment === 36064 ? 35904 : 9729) : param === 33297 ? 35863 : 8,
    checkFramebufferStatus: () => 36053,
    getUniformBlockIndex: (_program, name) => name === 'RegionWindow' ? 1 : 0,
    getActiveUniformBlockParameter: (_program, index) => index === 1 ? regionBytes : 128,
    getUniformIndices: (_program, names) => names.map((_, index) => index),
    getActiveUniforms: (_program, indices) => indices.map(index => index * 16),
    getExtension(name) {
      // Engine 7.5 probes compressed page formats before linking. Model
      // a device without them and still reject unexpected extension names.
      if (probes.length < 3) {
        assert.equal(name, ['WEBGL_compressed_texture_astc', 'EXT_texture_compression_bptc',
          'WEBGL_compressed_texture_etc'][probes.length]);
        probes.push(name);
        return null;
      }
      assert.equal(name, 'KHR_parallel_shader_compile');
      return extension ? { COMPLETION_STATUS_KHR: completion } : null;
    },
    // Reflect the actual std140 uvec4 array requested by the public host.
    shaderSource(shader, source) {
      const match = /uvec4\s+regions\[(\d+)\]/.exec(source);
      if (match) regionBytes = Number(match[1]) * 16;
    },
    createShader: () => ({}),
    createProgram: () => ({}),
    createFramebuffer: () => ({}),
    createTexture: () => ({}),
    createVertexArray: () => ({}),
    deleteShader: () => calls.push('deleteShader'),
    deleteProgram: () => calls.push('deleteProgram'),
    getError: () => 0,
    isContextLost: () => false,
    linkProgram: () => calls.push('link'),
    getShaderParameter() { calls.push('compileStatus'); return true; },
    getProgramParameter(program, param) {
      calls.push(param === completion ? 'completion' : 'linkStatus');
      return param === completion ? ready : true;
    }
  }, { get: (target, key) => target[key] ?? (() => {}) });
  return { calls, probes, canvas, complete() { ready = true; } };
}

test('the public host submits every link before polling and validates only completed programs', async () => {
  const { canvas, calls, probes, complete } = fixture(true);
  const host = createSharedWebGL2Host({ canvas, enableEffects: true });
  try {
    const pending = host.start();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(probes.length, 3);
    assert.deepEqual(calls.slice(0, 8), Array(8).fill('link'));
    assert.ok(calls.slice(8).length >= 8 && calls.slice(8).every(call => call === 'completion'));
    complete();
    await pending;
    assert.equal(calls.filter(call => call === 'linkStatus').length, 8);
    assert.equal(calls.filter(call => call === 'deleteShader').length, 16);
  } finally {
    await host.close();
  }
});

test('closing a pending host retires the generation before another GL query', async () => {
  const { canvas, calls } = fixture(true);
  const host = createSharedWebGL2Host({ canvas, enableEffects: true });
  const rejected = assert.rejects(host.start(), { code: 'WEBGL2_CLOSED' });
  await new Promise(resolve => setTimeout(resolve, 0));
  const issued = calls.filter(call => call === 'completion').length;
  assert.ok(issued >= 8);
  await host.close();
  await rejected;
  assert.equal(calls.filter(call => call === 'completion').length, issued);
  assert.equal(calls.filter(call => call === 'deleteShader').length, 16);
  assert.equal(calls.filter(call => call === 'deleteProgram').length, 8);
});

test('a context without KHR retains the original serial compile and link checks', async () => {
  const { canvas, calls } = fixture(false);
  const host = createSharedWebGL2Host({ canvas, enableEffects: true });
  try {
    await host.start();
    const one = ['compileStatus', 'compileStatus', 'link', 'linkStatus', 'deleteShader', 'deleteShader'];
    assert.deepEqual(calls, Array(8).fill(one).flat());
  } finally {
    await host.close();
  }
});

test('the no-KHR host yields between links and keeps one readiness barrier', async () => {
  const { canvas, calls } = fixture(false);
  const host = createSharedWebGL2Host({ canvas, enableEffects: true });
  try {
    const ready = host.start();
    assert.equal(host.whenReady(), ready);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(host.getSessionStatus().state, 'starting');
    assert.equal(calls.filter(call => call === 'link').length, 1);
    await ready;
    assert.equal(calls.filter(call => call === 'link').length, 8);
    assert.equal(host.getSessionStatus().state, 'ready');
  } finally {
    await host.close();
  }
});

test('closing a host while KHR is pending retires the generation without link status queries', async () => {
  const { canvas, calls } = fixture(true);
  const host = createSharedWebGL2Host({ canvas, enableEffects: true });
  const ready = host.start();
  const rejected = assert.rejects(ready, { code: 'WEBGL2_CLOSED' });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(calls.filter(call => call === 'link').length, 8);
  assert(calls.includes('completion'));
  await host.close();
  await rejected;
  assert(!calls.includes('linkStatus'));
  assert.equal(calls.filter(call => call === 'deleteShader').length, 16);
  assert.equal(calls.filter(call => call === 'deleteProgram').length, 8);
});
