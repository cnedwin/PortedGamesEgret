import { bagBounds, bagFit, paintBag } from './avatar-bags.mjs';
import { GARMENTS } from './garments.mjs';
import { metrics, CX } from './body.mjs';
import { shade, hasDyeMask, figureMask } from './avatar-dyes.mjs';
import { CLOTHES } from '../data/items.mjs';
import { capelet, print } from './capsule-garments.mjs';

const colors = piece => GARMENTS[piece.id].c.map((base, i) => piece.c?.[i] || base);
const sameColors = (a, b) => colors(a).every((color, i) => color === colors(b)[i]);

// Map a mix-and-match garment onto the corresponding fabric mask. Keep
// the source id here only: inventory and the mounted skin retain the real id.
export function fittedPalette(wear, source) {
  const fitted = { ...wear };
  for (const slot of ['top', 'outer', 'bottom', 'shoes', 'legs', 'dress']) {
    const old = source[slot], piece = wear[slot];
    if (CLOTHES[piece?.id]?.cut === 'outer') continue;
    if (old && piece && old.id !== piece.id) fitted[slot] = { id: old.id, c: colors(piece) };
  }
  if (source.outer && !wear.outer && !wear.dress && wear.top) {
    fitted.outer = { id: source.outer.id, c: colors(wear.top) };
  }
  return fitted;
}

export function mixLegwear(g, rig, wear, source) {
  if (['cargo', 'jeans', 'slacks', 'pajama-bottom'].includes(source.bottom?.id)) return;
  const upper = Math.min(...rig.legs.map(l => l[5]));
  const span = upper - rig.hem;
  if (span < 15 || wear.legs?.id === source.legs?.id) return;
  const strip = (a, b) => 'M0 ' + a + 'H340V' + b + 'H0Z';
  const [dye, piping] = wear.legs ? colors(wear.legs) : [];
  const length = { socks: .21, kneesocks: .56, thighhighs: .86, 'overknee-stockings': .78 };
  const start = dye ? upper - span * (length[wear.legs.id] ?? 1) : upper;
  if (source.legs && start > rig.hem) shade(g, strip(rig.hem, start), '#efc2a7', 103);
  if (dye) {
    shade(g, strip(start, upper), dye, source.legs ? 108 : 184);
    if (piping) shade(g, strip(start, start + 4), piping, 126);
  }
}

// The shared bind coordinates are also used for a dialogue close-up.
// Resolve each item separately so adding a pin cannot flatten an existing
// necklace, scarf or eyewear into a single unanimated attachment.
export function ornaments(name, rig, spec, source) {
  const { wear } = spec;
  const B = metrics(spec.sex);
  const [nx,ny] = rig.neck, [wx,wy] = rig.waist;
  const [ex,ey,span,angle] = rig.eyes;
  const scale = (rig.arms[1][0]-rig.arms[0][0])/(2*B.sh);
  const sy = (wy-ny)/162;
  const size = (rig.floor-rig.top)/630;
  const details = [];
  function add(piece, box, binding, draw) {
    details.push({piece, box, binding, paint(g) {
      g.save();
      draw(g,...colors(piece));
      g.restore();
    }});
  }
  const collar = g => {
    g.translate(nx,ny+5*sy);
    g.transform(scale,0,(wx-nx)/162,sy,0,0);
    g.translate(-CX,-236);
  };

  const top = CLOTHES[wear.top?.id];
  if (top?.cut === 'top' && !wear.dress) {
    const side = top.base === 'shirt';
    const x = name==='hero' ? 144 : name==='hero-tailored' ? 141 : nx+(wx-nx)*.5;
    const y = ny+(wy-ny)*.48;
    const zoom = Math.min(scale,sy)*(side ? .63 : name==='hero' ? .72 : .92);
    add(wear.top,[x-50,y-50,x+50,y+50],'torso',(g,a,b)=>{
      const path = figureMask(name,'top');
      if (path) g.clip(path,'evenodd');
      g.translate(x,y);
      g.scale(zoom,zoom);
      print(g,top,a,b);
    });
  }
  const cape = CLOTHES[wear.outer?.id];
  if (cape?.cut==='outer') {
    add(wear.outer,[nx-121,ny-21,nx+121,ny+142],'cape',(g,a,b)=>{
      g.translate(nx,ny+3);
      g.scale(scale*B.sh/52,size);
      capelet(g,cape.motif,a,b);
    });
  } else if (wear.outer && !source.outer) {
    add(wear.outer,[0,ny-29,348,wy+177],'torso',(g,a,b)=>{
      collar(g);
      GARMENTS[wear.outer.id].torso(g,B,a,b,spec);
    });
  }
  const extras = (wear.acc??[]).filter(piece=>{
    const original=source.acc?.find(item=>item.id===piece.id);
    return !original || (!hasDyeMask(name,piece.id) && !sameColors(original,piece));
  });
  const order = ['bag','neck','wrap','head','face','hair'];
  extras.sort((a,b)=>order.indexOf(CLOTHES[a.id].zone)-order.indexOf(CLOTHES[b.id].zone));
  for (const piece of extras) {
    const item = CLOTHES[piece.id], garment=GARMENTS[piece.id];
    const { zone, cut } = item;
    const head = ['face','hair','head'].includes(zone);
    const fit = zone === 'bag' ? bagFit(name, rig) : null;
    const bagScale = fit?.[0] == null ? 1.04 : size*.84;
    const box = head ? [ex-105,rig.top-32,ex+96,ny+55] :
      fit ? bagBounds(fit, bagScale) : [nx-95,ny-37,wx+103,wy+48];
    const binding = ({head:'ribbon',face:'head',hair:'ribbon',neck:'pendant',wrap:'sash',bag:'satchel'})[zone];
    add(piece,box,binding,(g,a,b)=>{
      if (fit) {
        // Preserve the shoulder contact and the authored side of each hand.
        const satchel = cut === 'pouch' ? garment.paint : ctx => {
          ctx.translate(-CX+B.hip+18,-480);
          garment.draw(ctx,B,a,b,spec,true);
        };
        paintBag(g, fit, bagScale, a, b, satchel);
        return;
      } else if (head) {
        g.translate(ex,ey);
        g.rotate(angle*Math.PI/180);
        g.scale(span/52,span/52);
        if (cut==='clip') g.translate(-55,-32);
        if (cut==='ribbon') g.translate(-51,-59);
        if (!cut) g.translate(-CX,-160);
      } else if (cut) {
        g.translate(nx+(cut==='rosette'?-scale*34:0),ny+(cut==='rosette'?49:cut==='wrap'?14:21)*size);
        g.scale(size*.85,size*.85);
      } else collar(g);
      if (cut) garment.paint(g,a,b);
      else garment.draw(g,B,a,b,spec);
    });
  }
  return details;
}
