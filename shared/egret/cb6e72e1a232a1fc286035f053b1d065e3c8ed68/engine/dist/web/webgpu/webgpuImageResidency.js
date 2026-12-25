/**
 * The texture format of a shared page for each source format. Each is sRGB, so the GPU decodes what the page holds,
 * premultiplied sRGB codes or blocks of them, into linear light as the shaders read it.
 */
const SHARED_PAGE_FORMATS = {
    rgba8unorm: 'rgba8unorm-srgb',
    'astc-4x4': 'astc-4x4-unorm-srgb',
    bc7: 'bc7-rgba-unorm-srgb',
    'etc2-rgba8': 'etc2-rgba8unorm-srgb'
};
/** The texture format a shared Host keeps a page of this source in. */
export function sharedWebGPUPageFormat(image, encoding = 'page') {
    if (encoding === 'data' && image.format === 'rgba8unorm')
        return 'rgba8unorm';
    return SHARED_PAGE_FORMATS[image.format];
}
