import { GARMENTS } from './garments.mjs';
import { hairKey, paintSalon } from './salon.mjs';
import { collectionMasks } from './costume-masks.mjs';

// Silhouettes are in the same authoring box as the joints. The negative
// spaces between sleeves and body keep bare hands and scenery uncoloured.
// Data order is main area, trim area, main fabric midpoint, trim midpoint.
const longJeans = ['M105 367L111 343L117 317L219 293L234 328L219 636L143 651L70 632Z',
  'M110 380L118 321L121 319L114 382L106 521L110 586L109 616L105 614L103 520Z', 57, 97];
const strap = 'M218 113Q203 123 188 152L151 216L125 261L131 279L168 219L207 156Q226 128 236 118Z';
const tunic = ['M145 102Q145 117 176 123Q200 126 205 103L219 111Q227 116 237 118L264 127L276 199Q252 216 229 212L228 207L222 238L227 256L220 263L229 273L216 295Q211 292 197 299L119 317L126 288L131 278L123 274L126 261L118 254L113 250L116 246L112 241L119 231L117 219L118 211Q97 200 72 196L72 166L94 123Z '+strap,
  'M142 101Q171 142 207 103L211 110Q176 150 139 110Z M73 190L115 201L117 211L70 196Z M230 206L280 193L281 200L231 212Z M209 171L213 168L217 170L217 161L220 160L222 168L227 171L227 175H208Z',208,178];
const cardigan = ['M112 171L147 166L175 187L201 171L219 178L246 332L222 337L196 319L196 195L179 242L145 308L103 310L113 271L87 317L75 311L120 192Z',
  'M76 307L95 292L102 302L87 319Z M223 320L239 313L246 332L229 339Z M140 173L151 184L132 299L123 303Z', 165, 174];
const masks = {
  hero: { top: tunic, bottom: longJeans },
  'hero-tailored': {
    top: ['M147 95L162 116L176 143.5L193 108L197 91L206 102L252 120L273 210L269 249Q259 222 230 242L224 220L227 211L224 205L218 238L223 252L220 262L226 270Q217 297 184 315L174 294L171 319Q144 319 120 305L129 279L119 273L124 260L116 251L120 241L116 226L119 216L111 220L111 250Q83 239 72 251L71 162L93 120Z '+strap,
      'M132 103L153 91L176 141L195 92L212 105L204 132L191 122L176 147L164 122L146 134Z M70 227L107 235L103 253L70 247Z M233 222L270 221L270 243L229 243Z M173 143L178 144L177 178L172 186Z M170 214L176 210L177 296L170 298Z', 211, 194],
    bottom: ['M118 315L122 306Q149 321 171 319L174 295L184 316L200 306L226 314L233 334L219 636L143 651L70 632L104 376Z', longJeans[1], 46, 68],
  },
  qingge: {
    top: ['M158 154L173 170L188 156L215 221L157 237L144 182Z', 'M157 158L178 173L189 155L189 181L172 173L164 185Z', 191, 175],
    outer: ['M116 169L134 167L129 188L144 188L149 169L155 169L175 226L154 230L153 277L187 271L185 279L193 309L180 330L161 319L135 325L107 312L134 262L115 217Z M184 165L226 181L237 273L213 279L228 325L195 323L185 275L187 261L194 259L195 224L204 225Z',
      'M145 169L156 170L177 218L164 199L154 197Z M189 173L208 190L209 210L201 212Z M126 187L148 189L145 195L124 193Z M187 258L195 259L195 272L188 270Z', 49, 85],
    bottom: ['M106 297L177 312L220 305L238 371L91 374Z', 'M91 339L223 351L236 365L183 362L101 356Z', 50, 77],
    tie: ['M170 170L180 168L192 231L182 231Z M179 276L191 274L194 300L188 307L183 301Z', 'M171 175L181 173L182 178L172 181Z M182 288L192 284L193 289L183 293Z', 59, 116],
  },
  'qingge-festival': {
    dress: ['M144 168L184 166L204 183L205 248L198 253L149 249L147 208Z M142 248L148 258L148 270L214 264L293 568L208 573L205 554L126 559L124 577L43 571Z',
      'M161 164L194 164L198 178L162 175Z M143 246L203 245L203 250L142 251Z M61 550Q163 582 277 541L291 573H52Z', 59, 130],
  },
  linxia: {
    top: ['M147 181L158 181L198 190L219 203L220 306L155 305L133 279L151 245L140 216L149 201Z',
      'M148 182Q186 218 202 193L210 200Q176 221 148 191Z M151 193L160 199L174 285L170 298Z M211 210L215 208L214 291L205 292Z', 117, 161],
    bottom: ['M148 304L214 300L235 356L121 365L120 324L147 305Z', 'M119 331L143 327L171 350L193 351L229 339L231 348L171 359L121 342Z', 50, 190],
  },
  'linxia-pool': {
    dress: ['M150 185L162 188L181 206L205 197L220 214L206 281L218 294L184 343L173 342L164 303L153 280L145 235Z', 'M153 204L166 194L174 214L165 230L173 266L163 295L158 293L167 263L155 238Z M204 200L225 221L209 280L214 294L204 305L200 282L215 228Z', 57, 137],
  },
  wanqing: {
    top: ['M131 174L147 176L190 184L212 178L235 259L248 279L228 303L195 267L152 270L127 283L114 341L84 335L116 188Z', 'M160 173L181 187L193 174L205 187L189 200L157 182Z M86 310L119 313L114 342L91 338Z', 176, 173],
    bottom: ['M127 274L205 261L231 305L292 495L54 500L95 368L119 346Z', 'M133 267L205 261L209 274L131 281Z M61 463L262 470L274 500H47Z', 89, 137],
    beret: ['M118 137L119 83L203 78L204 120Q163 92 130 136Z', 'M120 129Q168 92 203 115L204 120Q163 92 130 136Z', 73, 115],
  },
  xinglan: {
    top: ['M141 178L172 195L198 175L196 298L138 298Z', 'M175 205L153 242L184 229L158 255L190 233L162 235Z', 47, 117],
    outer: ['M126 167L151 170L129 319L84 315L79 212L119 189L117 172Z M207 208L230 178L252 256L219 314L197 292L187 313L178 308Z', 'M111 180L151 172L133 207L115 207Z M196 212L224 197L236 207L198 239Z', 50, 91],
    bottom: ['M135 294L187 306L206 333L236 420L189 533L112 541L97 324Z', 'M124 312H170V320H124Z M97 364H142V376H97Z M181 365L223 378L218 386L181 376Z', 80, 108],
    headphones: ['M144 166L186 162L208 171L195 200L159 194Z', 'M150 175L164 178L166 191L154 189Z M190 170L203 175L193 193L185 187Z', 100, 140],
  },
  zhiwei: {
    top: ['M145 165L177 181L206 169L230 179L247 337L206 347L202 331L110 323L120 252L90 263L80 214L115 169L137 181L147 245L153 240L151 189Z',
      'M107 303Q156 316 205 301L202 322L110 324Z M114 175L104 193L135 196L139 181Z M205 326L232 324L230 343L210 345Z', 163, 155],
    bottom: ['M112 321L200 318L218 374L93 376Z', 'M97 345L170 362L211 354L213 365L139 375L88 356Z', 77, 108],
  },
  tangmi: {
    top: ['M154 170L173 181L194 180L200 259L153 257Z', 'M148 168Q168 182 192 172L195 191L148 194Z', 212, 171],
    outer: cardigan,
    bottom: ['M164 252L201 257L206 319L230 361L89 367L109 307L142 308Z', 'M156 251L199 257L200 265L153 260Z M88 340L209 354L221 369L87 358Z', 90, 154],
    bow: ['M109 97L155 99L147 138L101 158Z', 'M121 110L136 106L138 124L127 127Z', 216, 148],
  },
  'tangmi-pajama': {
    top: ['M128 167L149 166L181 187L199 170L223 179L244 332L228 336L218 319L111 307L81 317L71 300Z', 'M130 171L150 163L188 198L194 164L212 173L184 205Z M180 198L186 201L188 322L182 322Z M112 298L208 313L210 324L109 304Z', 156, 199],
    bottom: ['M117 308L208 326L181 561L148 558L144 512L124 531L105 517L138 408Z', 'M104 508L135 513L130 525L104 521Z M144 546L183 547L180 559L145 559Z', 166, 193],
  },
  bailu: {
    top: ['M112 116L139 115L209 154L230 124L254 206L235 214L224 235L146 234L189 198L209 180L202 167L164 189L144 208L91 192Z',
      'M126 113L182 134L203 149L231 124L237 140L201 157L123 118Z M106 187L150 194L144 206L104 195Z', 200, 72],
    bottom: ['M146 237L223 232L241 286L321 590L13 600L111 374L129 345Z', 'M146 234L223 232L225 248L139 254Z M26 513Q172 595 312 540L322 568L155 605L11 551Z', 51, 154],
  },
};

export function clothPath(name,id) {
  const collection=collectionMasks[name];
  return { d:(collection?.[1] ?? masks[name])?.[id]?.[0], column:collection?.[0] };
}

export function figureMask(name, id) {
  const {d,column}=clothPath(name,id);
  if (!d) return null;
  const path = new Path2D(d);
  if (column == null) return path;
  const scaled = new Path2D();
  const k = 680/887;
  scaled.addPath(path, { a:k, d:k, e:-340*column });
  return scaled;
}

export function hasDyeMask(name, id) {
  return Boolean((collectionMasks[name]?.[1] ?? masks[name])?.[id]);
}

function gradient(color, mid) {
  const [r, green, b] = color.slice(1).match(/../g).map(c => Number.parseInt(c, 16));
  return Array.from({length: 256}, (_, y) => {
    const f = y < mid ? .9 * (y - mid) / mid : .82 * (y - mid) / (255 - mid);
    return [r, green, b].map(v => Math.max(0, Math.min(255, v + f * (f < 0 ? v : 255 - v))));
  });
}

export function shade(g, path, color, mid) {
  if (!color || !path) return;
  const ramp = gradient(color, mid);
  const scratch = document.createElement('canvas');
  scratch.width = g.canvas.width; scratch.height = g.canvas.height;
  const context = scratch.getContext('2d', { willReadFrequently: true });
  context.drawImage(g.canvas, 0, 0);
  const pixels = context.getImageData(0, 0, scratch.width, scratch.height), data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const tone = Math.round(.2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]);
    data.set(ramp[tone], i);
  }
  context.putImageData(pixels, 0, 0);
  g.save();
  g.clip(new Path2D(path), 'evenodd');
  const { a, d } = g.getTransform();
  g.clearRect(0, 0, scratch.width / a, scratch.height / d);
  g.drawImage(scratch, 0, 0, scratch.width / a, scratch.height / d);
  g.restore();
}

const hex = input => /^#[0-9a-f]{3}$/i.test(input)
  ? '#' + input.slice(1).split('').map(c => c + c).join('')
  : /^#[0-9a-f]{6}$/i.test(input) ? input : null;

// One readback for the whole costume. Rasterise the drawing once per look,
// not for every swatch. Red encodes the garment, green its trim coverage.
// Clipping details against the fabric keeps stripes off the hands and neck.
const plates = new Map();
function dyePlate(name, column, pieces, width, height, transform) {
  const key = [name, width, height].join(':');
  if (plates.has(key)) return plates.get(key);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.setTransform(transform);
  g.scale(680 / 887, 680 / 887);
  g.translate(-443.5 * column, 0);
  pieces.forEach(([, [cloth, trim]], i) => {
    const shape = new Path2D(cloth);
    g.fillStyle = 'rgb(' + (i + 1) * 28 + ',0,0)';
    g.fill(shape, 'evenodd');
    if (!trim) return;
    g.save();
    g.clip(shape, 'evenodd');
    g.fillStyle = 'rgb(' + (i + 1) * 28 + ',255,0)';
    g.fill(new Path2D(trim), 'evenodd');
    g.restore();
  });
  const plate = g.getImageData(0, 0, width, height).data;
  if (plates.size >= 3) plates.delete(plates.keys().next().value);
  plates.set(key, plate);
  return plate;
}

function colourFor(slot, spec, source) {
  const piece = spec.wear[slot] ?? spec.wear.acc?.find(p => p.id === slot);
  const prior = source[slot] ?? source.acc?.find(p => p.id === slot);
  if (!piece || piece.id !== prior?.id) return [];
  const original = prior.c ?? GARMENTS[piece.id]?.c;
  return [0, 1].map(i => {
    const color = hex(piece.c?.[i]);
    return color && color !== hex(original?.[i]) ? color : null;
  });
}

function tintCollection(g, name, source, spec) {
  const [column, regions] = collectionMasks[name];
  const pieces = Object.entries(regions);
  const inks = pieces.map(([slot, [, , main, trim]]) => {
    const [body, edge] = colourFor(slot, spec, source);
    return body || edge ? [body && gradient(body, main), edge && trim && gradient(edge, trim)] : null;
  });
  if (!inks.some(Boolean)) return;
  const { width, height } = g.canvas;
  const plate = dyePlate(name, column, pieces, width, height, g.getTransform());
  const pixels = g.getImageData(0, 0, width, height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3] || !plate[i + 3]) continue;
    const ink = inks[Math.round(plate[i] / 28) - 1];
    if (!ink) continue;
    const tone = Math.round(.2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]);
    const main = ink[0]?.[tone], trim = ink[1]?.[tone];
    const amount = plate[i + 3] / 255, fraction = plate[i + 1] / 255;
    for (let c = 0; c < 3; c++) {
      const before = data[i + c];
      const fill = (main?.[c] ?? before) * (1 - fraction) + (trim?.[c] ?? before) * fraction;
      data[i + c] += amount * (fill - before);
    }
  }
  g.putImageData(pixels, 0, 0);
}

export function tintCostume(g, name, rig, source, spec) {
  if (spec.id === 'hero') paintSalon(g, hairKey(spec), name);
  if (collectionMasks[name]) return tintCollection(g, name, source, spec);
  const areas = { ...masks[name] };
  const shoes = Math.min(...rig.legs.map(l => l[5]));
  areas.shoes = ['M0 ' + shoes + 'H340V680H0Z', 'M0 ' + (rig.floor - 10) + 'H340V680H0Z', 112, 136];
  if (source.legs) {
    const length = { socks: .21, kneesocks: .55, thighhighs: .86 };
    const edge = shoes - (shoes - rig.hem) * (length[source.legs.id] ?? 1);
    areas.legs = ['M0 ' + edge + 'H340V' + shoes + 'H0Z',
      'M0 ' + edge + 'H340v5H0Z', 119, 145];
  }
  for (const [slot, mask] of Object.entries(areas)) {
    const colors = colourFor(slot, spec, source);
    for (const i of [0, 1]) {
      if (colors[i]) shade(g, mask[i], colors[i], mask[i + 2] ?? 130);
    }
  }
}
