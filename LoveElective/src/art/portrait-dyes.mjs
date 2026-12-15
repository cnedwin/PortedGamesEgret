import { HERO, HEROINES } from '../data/cast.mjs';

// Hand-traced fabric islands. Coordinates use a common 306-wide art board
// (height follows the source aspect ratio). Keep faces, books, accessories
// and foreground hands clear. Channel two is only present on a visible trim.
const cloth = {
  hero: ['top', 197,
    'M52 158L121 136Q166 201 209 144L220 147L94 343L68 336L77 280L16 250Z M240 157L269 177L292 265L230 282L221 392L91 418L104 365Z',
    'M124 137Q165 198 208 143L214 148Q170 212 120 142Z'],
  qingge: ['outer', 51,
    'M62 166L89 161L79 199L114 209L107 162L130 155L148 168L174 227L174 254L125 271L121 312L99 329L67 309L43 269Z M190 166L259 188L270 266L275 346L241 358L260 441L205 446L196 347L185 342L184 316L210 310L215 226Z M81 347L112 348L118 360L166 352L132 440L53 427Z',
    'M183 164L196 192L209 234L204 245L185 202Z M106 163L121 163L170 220L161 230L126 193Z'],
  linxia: ['top', 62,
    'M73 241L106 212Q111 253 166 212L180 226L181 316Q145 298 76 310Z',
    'M115 218Q124 240 171 207L174 215Q126 249 112 224Z M145 306L157 230L161 228L150 307Z'],
  wanqing: ['top', 185,
    'M95 175L130 190L115 220L151 237L120 308L126 368L57 374L58 333L44 302L68 248Z M252 200L275 228L290 355L239 406L149 351L155 315L238 319L258 242Z',
    'M71 257L103 212L129 221L102 276Z M146 316L190 316L177 365L147 349Z'],
  xinglan: ['outer', 47,
    'M29 271L75 251L79 223L102 191L128 170L146 237L126 456L23 455L14 374L3 349Z M202 271L278 227L295 268L281 260L302 355L272 420L250 457L223 454L194 441L179 390Z',
    'M94 194L132 216L125 253L95 232Z M227 270L282 220L288 247L254 261Z'],
  zhiwei: ['top', 183,
    'M63 162L96 172L117 197L143 196L159 206L195 199L213 166L234 172L261 191L274 242L186 252L139 345L181 352L204 361L215 454L56 454L32 402L11 318L45 210Z M246 344L282 263L296 331L254 412L209 381L222 370Z',
    'M150 209L163 216L163 325L159 339L155 247Z M191 210L196 201L201 253L196 253Z'],
  tangmi: ['outer', 186,
    'M86 175L109 199L91 262L127 282L124 345L111 443L44 428L58 376L24 371L12 323L38 272Z M210 183L244 187L271 217L296 356L267 399L239 401L234 445L207 393L192 379L204 327L261 323L251 263L212 252Z',
    'M91 262L123 278L116 303L85 282Z M195 340L220 341L209 385L186 384Z'],
  bailu: ['top', 44,
    'M74 182L114 181L152 222L178 242L192 243L199 298L150 303L190 358L165 376L159 451L71 441L78 397L46 351L57 280Z M191 182L243 196L251 229L226 236L210 252L185 243Z M266 281L301 362L265 414L232 410L234 374L249 337Z',
    'M87 177L127 183L164 220L142 223Z M202 226L228 204L229 211L202 232Z'],
  'qingge-casual': ['top', 201,
    'M79 203L125 194L137 240L152 333L154 347L147 197L160 196L174 202L227 210L246 217L275 292L272 316L295 371L296 438L261 447L245 357L209 354L177 365L190 417L149 452L116 439L91 359L78 297L64 251Z',
    'M163 172L172 175L179 200L166 200Z M122 166L126 168L124 190L118 190Z'],
  'linxia-casual': ['outer', 156,
    'M42 221L112 155L151 132L175 160L201 178L195 309L133 299L126 268L145 190L102 242L112 264L67 287L35 254Z M212 143L247 155L274 219L283 309L258 327L250 196Z',
    'M43 226L119 150L133 148L57 239L68 273L55 274Z M259 313L278 307L279 316L259 323Z'],
  'wanqing-casual': ['outer', 124,
    'M113 155L147 160L176 200L194 224L184 316L192 352L157 373L149 385L85 385L106 258L89 228Z M223 172L254 167L286 272L298 333L282 355L265 350L261 301L250 240Z',
    'M159 155L197 212L186 311L176 315L185 216L151 164Z'],
  'xinglan-casual': ['top', 37,
    'M100 139L151 181L174 198L227 150L257 158L303 298L283 361L246 371L246 345L241 329L219 334L202 350L198 369L237 379L221 389L147 390L57 398L57 370L81 337L69 316L45 319L29 344L49 369L18 347L6 279L43 208Z',
    'M122 184L127 180L111 284L108 285Z M192 191L199 186L194 290L187 289Z'],
  'zhiwei-casual': ['outer', 64,
    'M70 163L93 156L148 185L171 221L177 266L135 275L79 245L70 214Z M84 307L138 309L164 301L155 378L78 390L66 366Z M201 180L224 196L246 239L255 310L258 380L221 383L215 325L224 293Z',
    'M61 192L101 200L137 248L169 265L163 312L114 307L81 286Z M229 232L261 228L273 272L256 288L224 288Z'],
  'tangmi-casual': ['dress', 195,
    'M128 282L190 273L240 299L261 321L232 367L121 373L110 339Z M117 397L179 389L216 451L103 455Z M223 389L253 398L290 455L265 456Z',
    'M122 369L173 355L191 351L256 368L259 402L227 389L249 448L219 455L195 391L181 389L124 397Z'],
  'bailu-casual': ['top', 149,
    'M103 180L138 193L151 293L193 281L197 214L235 196L254 238L252 296L287 345L256 368L219 332L181 344L202 368L178 381L119 348L99 283Z',
    'M104 183L115 178L119 187L108 195Z'],
  'qingge-date': ['dress', 47,
    'M118 181L137 178L147 227L159 246L149 184L191 208L252 273L223 382L181 431L110 366L105 271Z M67 325L118 320L139 364L93 411L75 458L40 433Z M223 367L268 316L298 368L261 372Z',
    'M119 168L174 190L170 222L154 197L110 185Z'],
  'linxia-date': ['dress', 206,
    'M151 263Q165 225 190 228L230 243L279 231L299 263L270 327L263 356L301 452L97 452L112 415L161 315Z',
    'M155 294L232 281L280 303L230 289L214 306L208 305L218 289L156 305Z M178 231L229 241L273 234L238 254L225 249Z'],
  'wanqing-date': ['dress', 150,
    'M158 193L227 199L229 244L214 253L208 328L243 345L254 386L107 386L142 331L134 294Z',
    'M149 262L209 263L211 274L153 275Z M167 278L189 278L169 341L159 364Z'],
  'xinglan-date': ['outer', 45,
    'M61 214L82 174L118 187L100 253L117 307L79 321L25 309L28 247Z M223 145L300 188L281 290L241 367L273 455L201 455L187 387L101 373L106 318L155 312Z',
    'M203 190L252 234L191 281L245 233Z M83 193L145 195L110 219L127 195Z'],
  'zhiwei-date': ['top', 202,
    'M64 177L96 171L163 213L205 170L231 216L223 270L254 324L226 333L211 321L216 289L122 300L97 321L70 338L44 274Z',
    'M74 156L142 177L173 189L204 160L212 167L172 204L126 190Z M109 318L139 321L119 346L103 345Z'],
  'tangmi-date': ['dress', 101,
    'M49 231L108 239L150 270L168 312L198 312L173 249L201 214L248 211L299 295L281 345L302 399L273 457L55 457L44 381L20 321Z',
    'M106 237L165 244L203 230L229 281L195 265L208 306L189 302L169 258L155 308L134 306L149 257L126 269Z'],
  'bailu-date': ['dress', 49,
    'M97 172L154 142L174 155L200 194L215 174L233 164L273 215L260 285L229 286L222 315L254 399L97 399L132 329L111 302L82 244Z',
    'M157 146L176 167L208 192L188 185Z M204 285L218 289L215 315L201 315Z'],
};

/** Match only the illustrated garment. For instance, dyeing shoes under a
 * dress must not recolour a character's blouse or the book in her hands. */
export function garmentDyes(name, spec) {
  const profile = cloth[name];
  if (!profile) return [];
  const slot = profile[0];
  const preset = name.split('-')[1] ?? 'uniform';
  const expected = spec.id === 'hero' ? HERO.wear : HEROINES[spec.id]?.outfits[preset];
  const garment = spec.wear?.[slot];
  if (!garment || garment.id !== expected?.[slot]?.id) return [];
  return [0, 1].map(channel => {
    const value = garment.c?.[channel];
    return typeof value === 'string' && value !== expected[slot].c?.[channel] ? value : null;
  });
}

function fabricMask(g, name, width) {
  const [, , main, trim] = cloth[name];
  g.scale(width / 306, width / 306);
  g.fillStyle = '#f00';
  g.fill(new Path2D(main));
  g.fillStyle = '#0f0';
  g.fill(new Path2D(trim));
}

const fabricMidtones = {
  'linxia-pool': [62, 145],
  'tangmi-pajama': [115, 190],
  'bailu-lounge': [135, 173],
  'bailu-stargazing': [142],
};

export function portraitDyes(name, colors) {
  return fabricMidtones[name]?.map((_, i) => typeof colors?.[i] === 'string' ? colors[i] : null) ?? [];
}

function raster(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: true });
}

function colorRamp(color, midtone) {
  if (!color) return null;
  const sample = raster(1, 1);
  sample.fillStyle = color;
  sample.fillRect(0, 0, 1, 1);
  const rgb = sample.getImageData(0, 0, 1, 1).data.subarray(0, 3);
  return Array.from({ length: 256 }, (_, lum) => {
    const shade = lum < midtone ? .86 * (lum - midtone) / midtone : .78 * (lum - midtone) / (255 - midtone);
    return rgb.map(channel => channel + shade * (shade < 0 ? channel : 255 - channel));
  });
}

/** Recolour hair in linear luminance order and keep the original glints. */
export function tintHair(g, contours, color) {
  const { width, height } = g.canvas;
  const painted = raster(width, height);
  const pixels = g.getImageData(0, 0, width, height);
  const ramp = colorRamp(color, 58);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const rgb = pixels.data;
    const lum = Math.round(.2126 * rgb[i] + .7152 * rgb[i + 1] + .0722 * rgb[i + 2]);
    rgb.set(ramp[lum], i);
  }
  painted.putImageData(pixels, 0, 0);
  // Opposite winding between overlapping fringe and crown contours must
  // not cut a hole in the dye. Reuse the original shaded source each pass.
  for (const clip of contours) {
    g.save();
    g.clip(clip);
    g.clearRect(0, 0, width, height);
    g.drawImage(painted.canvas, 0, 0);
    g.restore();
  }
}

// The mask stores separate soft coverage for fabric and piping. Only those
// areas change, and the original painted shadows and highlights stay visible.
export function paintDyedPortrait(name, image, mask, colors) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const artwork = raster(width, height);
  const coverage = raster(width, height);
  artwork.drawImage(image, 0, 0);
  if (mask) coverage.drawImage(mask, 0, 0, width, height);
  else fabricMask(coverage, name, width);
  const pixels = artwork.getImageData(0, 0, width, height);
  const areas = coverage.getImageData(0, 0, width, height).data;
  const tones = fabricMidtones[name] ?? [cloth[name][1], 135];
  const [fabric, trim] = tones.map((tone, i) => colorRamp(colors[i], tone));
  const rgba = pixels.data;
  for (let i = 0; i < rgba.length; i += 4) {
    const body = fabric ? areas[i] / 255 : 0;
    const edge = trim ? areas[i + 1] / 255 : 0;
    if ((!body && !edge) || !rgba[i + 3]) continue;
    const lum = Math.round(.2126 * rgba[i] + .7152 * rgba[i + 1] + .0722 * rgba[i + 2]);
    const base = fabric?.[lum];
    const piping = trim?.[lum];
    for (let c = 0; c < 3; c++) {
      const before = rgba[i + c];
      const dyed = base ? before + body * (base[c] - before) : before;
      rgba[i + c] = piping ? dyed + edge * (piping[c] - dyed) : dyed;
    }
  }
  artwork.putImageData(pixels, 0, 0);
  return artwork.canvas;
}
