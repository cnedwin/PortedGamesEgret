import { parseBitmapFont } from '@egret/engine/bitmapfont';
import { copyImageData2DPixels, createAssetRef, createAssetType, createImageData2D, createTexture, isTexture } from '@egret/engine';
/** What did not come is asked for three times more: the network of a phone may be gone for a moment. */
async function again(ask, more = 3) {
    try {
        return await ask();
    }
    catch (error) {
        if (more === 0)
            throw error;
        return again(ask, more - 1);
    }
}
const PAGE = 1024, SMALL = 256, AT_ONCE = 16;
let pages = 0;
/** Puts small pictures on shared pages, in rows from the highest to the lowest, two pixels apart. */
async function share({ assets }, art) {
    const sizeOf = (name) => art.get(name).value, small = [...art.keys()].filter(name => sizeOf(name).compressedImageData === null && sizeOf(name).width <= SMALL && sizeOf(name).height <= SMALL), parts = new Map();
    small.sort((a, b) => sizeOf(b).height - sizeOf(a).height);
    while (small.length > 1) {
        const places = [];
        let x = 0, y = 0, row = 0;
        for (const name of small) {
            const { width, height } = sizeOf(name);
            if (x + width > PAGE)
                [x, y, row] = [0, y + row + 2, 0];
            if (y + height > PAGE * 2)
                break;
            places.push({ name, x, y });
            x += width + 2;
            row = Math.max(row, height);
        }
        const pixels = new Uint8Array(PAGE * (y + row) * 4);
        for (const { name, x, y } of places) {
            const { imageData, width, height } = sizeOf(name), from = copyImageData2DPixels(imageData);
            for (let r = 0; r < height; r++)
                pixels.set(from.subarray(r * width * 4, (r + 1) * width * 4), ((y + r) * PAGE + x) * 4);
        }
        const page = createImageData2D({ width: PAGE, height: y + row, pixels });
        for (const { name, x, y } of places)
            parts.set(name, createTexture(page, { x, y, width: sizeOf(name).width, height: sizeOf(name).height }));
        small.splice(0, places.length);
    }
    if (parts.size === 0)
        return;
    const type = createAssetType(`skin-pictures-${++pages}`, isTexture);
    assets.register(type, { load: async ({ id }) => parts.get(id), dispose: part => part.dispose() });
    try {
        await Promise.all([...parts.keys()].map(async (name) => {
            const alone = art.get(name);
            art.set(name, await assets.acquire(createAssetRef(type, name)));
            alone.release();
        }));
    }
    finally {
        assets.unregister(type);
    }
}
/** Pictures and fonts of one game, by name; each is loaded once. */
export class Pictures {
    #browser;
    #engine;
    #urlOf;
    #given;
    #art = new Map();
    #fonts = new Map();
    #coming = new Map();
    /** False while a row is given an item only to be measured: there may be thousands, each with pictures of its own. */
    wanted = true;
    /** How many are being loaded, and those that wait for one of them to end. */
    #loading = 0;
    #waiting = [];
    constructor(browser, engine, urlOf, fonts = {}) {
        this.#browser = browser;
        this.#engine = engine;
        this.#urlOf = urlOf;
        this.#given = fonts;
    }
    urlOf(kind, name) {
        const url = this.#urlOf(name);
        if (url === undefined)
            throw new Error(`The interface has no ${kind} called ${name}.`);
        return url;
    }
    async fetch(name, url = this.urlOf('picture', name)) {
        // A few at a time: the engine refuses those that are more than may wait.
        if (this.#loading < AT_ONCE)
            this.#loading++;
        else
            await new Promise(go => this.#waiting.push(go));
        try {
            return await this.#browser.loadTexture(url);
        }
        catch (cause) {
            throw new Error(`The picture ${name} could not be loaded from ${url}.`, { cause });
        }
        finally {
            const next = this.#waiting.shift();
            if (next === undefined)
                this.#loading--;
            else
                next();
        }
    }
    /** A picture that has been loaded. */
    art(name) {
        return this.#art.get(name);
    }
    /** A font that has been loaded. */
    glyphs(name) {
        return this.#fonts.get(name);
    }
    /**
     * Loads pictures that are not there yet. Those of one call share pages. Where some cannot be loaded, the others are
     * there. `came` is called for each picture that is there, or will not be.
     */
    async load(names, came = () => { }) {
        const all = [...new Set(names)], fresh = all.filter(name => !this.#art.has(name) && !this.#coming.has(name)), waited = all.filter(name => !fresh.includes(name)).map(async (name) => (await this.#coming.get(name), came()));
        if (fresh.length > 0) {
            const work = (async () => {
                const art = new Map(), failed = [];
                await Promise.all(fresh.map(async (name) => {
                    try {
                        art.set(name, await again(() => this.fetch(name)));
                    }
                    catch (error) {
                        failed.push(error);
                    }
                    finally {
                        came();
                    }
                }));
                if (art.size > 1)
                    await share(this.#engine, art);
                for (const [name, one] of art)
                    this.#art.set(name, one);
                if (failed.length === 1)
                    throw failed[0];
                if (failed.length > 1)
                    throw new AggregateError(failed, failed.map(error => error.message).join(' '));
            })().finally(() => {
                for (const name of fresh)
                    this.#coming.delete(name);
            });
            for (const name of fresh)
                this.#coming.set(name, work);
            waited.push(work);
        }
        await Promise.all(waited);
    }
    /**
     * Loads bitmap fonts: those whose data the interface was given, and else BMFont files, or the frame lists of older Egret
     * versions, with their pictures beside them. `came` is called for each font that is there.
     */
    async loadFonts(names, came = () => { }) {
        await Promise.all([...new Set(names)].map(async (name) => {
            const key = `font ${name}`;
            if (!this.#fonts.has(name))
                await (this.#coming.get(key) ?? this.loadFont(name, key));
            came();
        }));
    }
    loadFont(name, key) {
        const work = again(async () => {
            const given = this.#given[name];
            if (given !== undefined) {
                const { picture, data } = given;
                this.#fonts.set(name, {
                    font: parseBitmapFont(typeof data === 'string' ? data : JSON.stringify(data)),
                    art: await this.fetch(picture)
                });
                return;
            }
            const url = this.urlOf('font', name), response = await fetch(url);
            if (!response.ok)
                throw new Error(`The font ${name} is not at ${url}: the server answers ${response.status}.`);
            const font = parseBitmapFont(await response.text());
            this.#fonts.set(name, { font, art: await this.fetch(font.pages[0], url.replace(/[^/]*$/, font.pages[0])) });
        }).finally(() => this.#coming.delete(key));
        this.#coming.set(key, work);
        return work;
    }
}
