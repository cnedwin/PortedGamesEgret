/** One line for each feature; a renderer makes its own of each. */
export const RENDER_FEATURES_3D = [];
const STAGES = ['before', 'depth', 'opaque', 'transparent'];
/** Runs a renderer's features and is the context they are given. */
export class RenderFeatureRunner3D {
    metrics;
    depthFormat;
    #all = RENDER_FEATURES_3D.map(make => make()).sort((a, b) => a.order - b.order);
    #running = {
        before: [],
        depth: [],
        opaque: [],
        transparent: []
    };
    device;
    encoder;
    scene;
    camera;
    list;
    view = 'main';
    width = 1;
    height = 1;
    colorFormat = 'rgba16float';
    samples = 1;
    color;
    depth;
    /** What the features of this view drew so far. */
    drawCalls = 0;
    triangles = 0;
    #attachment;
    #depthAttachment;
    #place;
    constructor(metrics, depthFormat) {
        this.metrics = metrics;
        this.depthFormat = depthFormat;
    }
    /** False in a renderer without features: it asks nothing else of this object. */
    get any() {
        return this.#all.length > 0;
    }
    /** Ask the features about this view. */
    start(device, encoder, scene, camera, list, view, width, height, colorFormat, samples, report) {
        this.device = device;
        this.encoder = encoder;
        this.scene = scene;
        this.camera = camera;
        this.list = list;
        this.view = view;
        this.width = width;
        this.height = height;
        this.colorFormat = colorFormat;
        this.samples = samples;
        this.drawCalls = this.triangles = 0;
        this.detach();
        for (const stage of STAGES)
            this.#running[stage].length = 0;
        if (view === 'main')
            report.begin();
        for (const feature of this.#all)
            if (feature.active(scene, camera, view)) {
                this.#running[feature.stage].push(feature);
                if (view === 'main')
                    report.set(feature.key, 'active');
            }
        if (view === 'main')
            report.end();
    }
    wants(stage) {
        return this.#running[stage].length > 0;
    }
    /** Say what the scene is drawn into, and what of it can be read. `place` sets the view's rectangle on a pass. */
    attach(attachment, depthAttachment, color, depth, place) {
        this.#attachment = attachment;
        this.#depthAttachment = depthAttachment;
        this.color = color;
        this.depth = depth;
        this.#place = place;
    }
    detach() {
        this.#attachment = undefined;
        this.#depthAttachment = undefined;
        this.#place = undefined;
        this.color = this.depth = undefined;
    }
    run(stage) {
        for (const feature of this.#running[stage])
            feature.record(this);
    }
    beginScenePass(label, readDepth) {
        const pass = this.beginPass(label, {
            colorAttachments: [{ ...this.#attachment, loadOp: 'load' }],
            depthStencilAttachment: readDepth
                ? { view: this.#depthAttachment, depthReadOnly: true }
                : { view: this.#depthAttachment, depthLoadOp: 'load', depthStoreOp: 'store' }
        }, this.width, this.height);
        this.#place(pass);
        return pass;
    }
    beginPass(label, descriptor, width, height) {
        return this.metrics.begin(this.encoder, descriptor, 'feature', width, height, 'feature', undefined, label);
    }
    endPass(pass, draws = 1, triangles = 0) {
        this.metrics.record(triangles, draws);
        this.drawCalls += draws;
        this.triangles += triangles;
        this.metrics.end(pass);
    }
    beginCompute(label) {
        return this.metrics.beginCompute(this.encoder, label);
    }
    endCompute(pass) {
        this.metrics.endCompute(pass);
    }
    forgetDevice() {
        for (const feature of this.#all)
            feature.forgetDevice();
    }
    dispose() {
        for (const feature of this.#all)
            feature.dispose();
    }
}
