// Shared colours for the field radius, picker and upgrade sheet.
export const TOWER_INK = {
  crossbow:  { light:0x83f5d3, face:0x29ba9e, shade:0x14786f, selected:0x185749 },
  trebuchet: { light:0xcab1ff, face:0x9778dd, shade:0x6146a2, selected:0x4d3967 },
  fire:      { light:0xff916a, face:0xf95731, shade:0xbf2d22, selected:0x74372b },
  gong:      { light:0xffd375, face:0xe99723, shade:0xab5a18, selected:0x704c23 }
};

// Fixed stage units, independent of DPR. Reserve the rest of the card for
// the longest caption in either language, even on short landscape screens.
export const crestWidth = (w,h) => Math.floor(Math.min(w * .27, h * .74));
export const TITLE_CREST = 36;

// The whole drawing fits in [-24,24] in each axis. Mirror the paired leaves,
// eaves and tassels so the silhouettes stay crisp at small sizes.
export function drawCrest(g, kind, x, y, size) {
  const { light, face, shade } = TOWER_INK[kind];
  const k = size / 48, brass = 0xffda83, white = 0xfff3c4, ink = 0x112626;
  function facet(color, points, side = 1) {
    g.beginFill(color).moveTo(x+side*points[0]*k,y+points[1]*k);
    for (let i=2;i<points.length;i+=2) g.lineTo(x+side*points[i]*k,y+points[i+1]*k);
    g.endFill();
  }
  function disc(color, a, b, r) {
    g.beginFill(color).drawCircle(x+a*k,y+b*k,r*k).endFill();
  }
  function beam(color, a, b, w, h) {
    g.beginFill(color).drawRect(x+a*k,y+b*k,w*k,h*k).endFill();
  }
  if (kind==='crossbow') {
    beam(ink,-12,-6,24,25);
    for (const d of [-1,1]) {
      facet(d<0?light:face,[0,-21, 9,-13, 17,-10, 22,-13, 18,-5, 0,-6],d);
      facet(shade,[0,-17, 12,-9, 0,-10],d);
      facet(brass,[0,-8, 17,-7, 22,-13, 18,-5, 0,-5],d);
      facet(light,[9,-4, 13,-4, 13,16, 9,16],d);
      facet(face,[0,8, 15,5, 23,0, 19,8, 11,12, 0,11],d);
      facet(light,[0,8, 15,5, 23,0, 16,8, 0,10],d);
    }
    beam(brass,-1,0,2,16);
    facet(white,[0,-5, 5,3, 0,1, -5,3]);
    beam(shade,-15,15,30,5);
    beam(brass,-16,15,32,2);
    disc(brass,0,-20,2);
  } else if (kind==='trebuchet') {
    beam(brass,10,-20,2,25);
    facet(face,[12,-19, 22,-16, 19,-12, 22,-9, 12,-12]);
    facet(light,[12,-19, 22,-16, 19,-14, 12,-16]);
    facet(shade,[-19,20, -15,4, 15,4, 19,20]);
    facet(face,[-18,19, -15,5, 0,5, 0,19]);
    facet(brass,[-19,2, 19,2, 15,7, -15,7]);
    facet(light,[-16,2, -10,-12, -3,-18, 5,-13, 11,2]);
    facet(face,[-11,2, -4,-14, 5,-13, 11,2]);
    facet(shade,[-5,2, 3,-9, 11,2]);
    for (const d of [-1,1]) {
      facet(light,[6,3, 6,-3, 10,-3, 10,0, 15,0, 15,-4, 20,-4, 20,3],d);
      facet(white,[0,8, 6,15, 9,12, 14,18, 8,16, 5,18, 0,12],d);
    }
    beam(brass,-20,19,40,2);
  } else if (kind==='fire') {
    facet(face,[0,13, -10,2, -10,-9, -6,-5, 1,-23, 4,-13, 8,-9, 10,2]);
    facet(brass,[0,13, -7,3, -2,-6, -1,-2, 3,-11, 7,1]);
    facet(white,[0,11, -3,3, 1,-2, 3,5]);
    for (const d of [-1,1]) {
      facet(shade,[0,18, 8,6, 23,2, 18,14],d);
      facet(light,[0,18, 8,10, 23,2, 16,12],d);
      facet(face,[0,16, 6,4, 17,-5, 13,9],d);
      facet(light,[0,16, 6,4, 17,-5, 8,5],d);
    }
    facet(face,[-6,13, 0,6, 6,13, 0,18]);
    beam(brass,-11,18,22,3);
    disc(brass,-12,-15,1.7);
    disc(white,12,-11,1.4);
  } else {
    for (const d of [-1,1]) {
      facet(face,[15,-14, 18,-14, 19,17, 15,17],d);
      facet(light,[0,-20, 7,-15, 17,-15, 21,-20, 22,-12, 0,-12],d);
      facet(white,[5,-13, 8,-13, 9,-5, 7,-5],d);
      facet(shade,[12,16, 20,16, 22,20, 12,20],d);
      facet(0xff7845,[21,-11, 23,-9, 23,1, 20,-2],d);
    }
    disc(shade,0,4,13);
    disc(light,0,3,13);
    disc(face,0,3,10.5);
    disc(shade,0,3,7.5);
    disc(brass,0,3,6);
    disc(0xc63a23,0,3,4);
    disc(white,-1,1,1.3);
  }
}
