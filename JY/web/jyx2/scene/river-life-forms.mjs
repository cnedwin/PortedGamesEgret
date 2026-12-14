import { colorFromHex } from '@egret/engine/world3d';

// The bill faces +Z. Only the flight surfaces carry a nonzero joint.
// Keep the paintings in linear light, including the fine copper edges.
function form() {
  const points = [], indices = [];
  function point(x, y, z, tone, joint = 0, alpha = 1) {
    const rgb = colorFromHex([], tone);
    return points.push({ x, y, z, joint, alpha, r: rgb[0], g: rgb[1], b: rgb[2] }) - 1;
  }
  function face(a, b, c, d) {
    indices.push(a, b, c);
    if (d !== undefined) indices.push(a, c, d);
  }
  // Elliptical sections carry separate crown, cheek and belly washes.
  function body(sections, n = 8) {
    let last;
    for (const [z, y, w, h, crown, cheek, belly] of sections) {
      const base = points.length;
      for (let j = 0; j < n; j++) {
        const a = 2 * Math.PI * j / n, c = Math.cos(a);
        point(w * Math.sin(a), y + h * c, z, c > .6 ? crown : c < -.4 ? belly : cheek);
        const next = (j + 1) % n;
        if (last !== undefined) face(last + j, base + j, base + next, last + next);
      }
      last = base;
    }
    for (let i = 2; i < n; i++) {
      face(0, i - 1, i);
      face(last, last + i, last + i - 1);
    }
  }
  return { points, indices, point, face, body };
}

const ink = 0x17232f, indigo = 0x263749, bronze = 0xc68b50, silk = 0xffedbd;
const brocades = [
  [0x226679, 0x52c6c4, 0xbbffeb, 0xf88945],
  [0xa14c2b, 0xffae49, 0xffed98, 0xb93125],
  [0x667e94, 0xffe5b4, 0xfffdea, 0xe76532],
];

// Each lobe is a fan of pleated cells. The narrow veins, interrupted
// lunules and notched hem are all part of the membrane, with no decals.
export function swallowtail(palette, fine) {
  const mesh = form(), { point, face, body } = mesh;
  const [shade, field, light, spot] = brocades[palette];
  body([
    [-.51, -.053, .017, .017, bronze, ink, ink],
    [-.22, -.022, .048, .045, shade, ink, ink],
    [.025, 0, .074, .085, bronze, indigo, ink],
    [.145, .026, .054, .064, indigo, ink, bronze],
    [.206, .043, .024, .034, bronze, ink, ink],
  ], 6);
  for (const side of [-1, 1]) {
    function lobe(outer, fore) {
      const rootZ = fore ? .058 : -.043;
      const hub = point(side * .034, fore ? .031 : -.009, rootZ, ink, 1);
      const bands = fine ? [.25, .54, .72, .79, .875, .93, 1] : [.33, .71, .84, 1];
      let prev;
      for (let j = 0; j < outer.length; j++) {
        const [u, v] = outer[j], edge = j === 0 || j === outer.length - 1;
        const vein = !(j % 2), eye = !fore && (j === 3 || j === 7);
        const row = [];
        const dyes = fine
          ? [shade, vein ? field : light, vein ? shade : field, indigo,
            vein ? ink : eye ? spot : silk, ink, vein ? ink : bronze]
          : [shade, light, eye ? spot : field, ink];
        for (let k = 0; k < bands.length; k++) {
          const t = bands[k] + (vein && k < 2 ? -.046 : 0);
          const x = .034 + t * (u - .034), z = rootZ + t * (v - rootZ);
          const y = (fore ? .031 : -.009) + (.068 + (vein ? -.012 : .008)) * Math.sin(t * Math.PI)
            + .048 * z - .036 * t ** 3;
          const dye = edge ? (fore && j === 0 ? bronze : ink) : dyes[k];
          const a = point(side * x, y, z, dye, fore ? 1 : 2, k === 1 ? .88 : .98);
          row.push(a);
          if (prev) {
            if (k) face(prev[k - 1], prev[k], a, row[k - 1]);
            else face(hub, prev[0], a);
          }
        }
        prev = row;
      }
    }
    lobe([[.72,.019],[.77,-.18],[.68,-.24],[.676,-.39],[.59,-.41],
      [.584,-.532],[.502,-.547],[.412,-.674],[.319,-.617],[.191,-.59],[.087,-.41]], false);
    // The streamer is sewn to two consecutive vertices on the hindwing hem.
    const a = mesh.points.length - (fine ? 29 : 17), b = a + (fine ? 7 : 4);
    const stem = point(side * .493, -.068, -.748, ink, 2);
    const tip = point(side * .51, -.047, -.91, spot, 2);
    face(a, b, stem);
    face(stem, b, tip);
    lobe([[.28,.349],[.522,.532],[.773,.636],[.927,.641],[1,.557],
      [.982,.409],[.921,.331],[.916,.184],[.846,.106],[.804,-.019],[.626,-.146]], true);
    if (fine) {
      const root = point(side * .026, .059, .158, ink);
      const l = point(side * .089, .102, .296, ink), r = point(side * .106, .108, .296, ink);
      const end = point(side * .194, .123, .39, ink);
      face(root, l, r);
      face(l, end, r);
      face(point(side * .145, .12, .36, ink), point(side * .179, .113, .336, bronze),
        point(side * .221, .138, .414, silk));
    }
  }
  return mesh;
}

const porcelain = 0xfffaf0, mist = 0xc1d7d6, slate = 0x759299, cinnabar = 0xb4492d;

// A folded S neck, trailing ochre feet and two loose nape plumes distinguish
// the river egret from the shorter, deeply forked barn swallow.
function plumage(mesh, egret) {
  const { point, face, body } = mesh;
  body(egret ? [
    [-.46,.024,.023,.016,mist,slate,slate],[-.22,.005,.11,.083,porcelain,mist,slate],
    [-.038,.004,.147,.136,porcelain,porcelain,slate],[.142,0,.126,.142,silk,mist,slate],
    [.247,-.008,.084,.098,porcelain,mist,slate],[.303,.034,.044,.058,silk,mist,slate],
  ] : [
    [-.425,.004,.032,.03,mist,indigo,ink],[-.292,.008,.076,.06,silk,indigo,ink],
    [-.233,.009,.105,.078,0x467288,indigo,mist],[-.058,0,.142,.124,indigo,ink,silk],
    [.107,-.004,.134,.122,0x416376,ink,porcelain],[.205,.02,.101,.099,indigo,ink,cinnabar],
    [.286,.04,.098,.095,0x3b5965,ink,cinnabar],[.355,.024,.052,.05,cinnabar,ink,bronze],
    [.454,.014,.005,.006,bronze,ink,ink],
  ]);
  if (egret) {
    // Sweep a tube through the throat bend in the sagittal plane.
    const neck = [[.219,-.055,.074],[.302,.014,.062],[.268,.099,.05],[.203,.145,.041],
      [.229,.205,.044],[.344,.214,.072],[.418,.197,.047],[.614,.165,.004]];
    for (let j = 0; j < neck.length; j++) {
      const [z,y,r] = neck[j], before = neck[Math.max(0,j-1)], after = neck[Math.min(neck.length-1,j+1)];
      const a = Math.atan2(after[1]-before[1],after[0]-before[0]);
      const first = mesh.points.length;
      for (let i = 0; i < 6; i++) {
        const u = i*Math.PI/3, h = r*Math.cos(u);
        point(r*Math.sin(u), y+Math.cos(a)*h, z-Math.sin(a)*h,
          j >= 6 ? (i < 2 ? 0xf6b548 : i === 3 ? ink : 0xb76325) : h > 0 ? porcelain : mist);
        const b = first+i, c = first+(i+1)%6;
        if (j) face(b-6,b,c,c-6);
      }
    }
  }
  for (const s of [-1,1]) {
    const x = s * (egret ? .067 : .098), z = egret ? .358 : .292, y = egret ? .223 : .059;
    face(point(x,y+.014,z-.024,ink),point(x,y+.01,z+.021,ink),
      point(x,y-.02,z,ink),point(x,y-.006,z-.02,ink));
    face(point(x*1.013,y+.011,z-.008,silk),point(x*1.013,y+.007,z+.007,silk),
      point(x*1.013,y-.005,z-.003,bronze));
    if (egret) {
      face(point(s*.023,.252,.329,porcelain),point(s*.043,.231,.322,mist),
        point(s*.054,.218,.075+s*.04,porcelain));
      const knee = point(s*.05,-.044,-.42,ink), heel = point(s*.07,-.039,-.618,ink);
      face(point(s*.023,-.079,-.128,slate),point(s*.077,-.068,-.14,ink),knee);
      face(knee,point(s*.073,-.031,-.344,slate),heel,point(s*.046,-.059,-.48,ink));
      face(heel,point(s*.051,-.04,-.592,bronze),point(s*.083,-.067,-.727,0xeaa849));
    } else {
      const root = point(s*.063,.029,-.268,indigo), fork = point(s*.064,.018,-.454,ink);
      const outer = point(s*.193,.067,-.604,indigo);
      face(root,point(0,.013,-.398,mist),fork);
      face(root,fork,point(s*.145,.046,-.538,silk),outer);
      face(fork,outer,point(s*.261,.131,-.888,ink));
    }
  }
}

export function riverBird(egret) {
  const mesh = form(), { point, face } = mesh;
  plumage(mesh, egret);
  // Leading quill, arched coverts, secondary band and a scalloped edge.
  // Rows coincide with the armature, including the wrist at station two.
  const rows = egret
    ? [[.08,.14,-.20],[.30,.159,-.284],[.57,.221,-.252],[.789,.139,-.219],[.91,.046,-.105]]
    : [[.08,.147,-.185],[.30,.182,-.174],[.57,.258,-.071],[.789,.118,-.104],[.91,.007,-.183]];
  const down = egret ? mist : 0x325568;
  for (const s of [-1,1]) {
    const edge = [];
    for (let i = 0; i < rows.length; i++) {
      const [x,lead,trail] = rows[i];
      const k = point(s*x,.006,lead,egret ? silk : bronze,i);
      point(s*x,.046,.78*lead+.22*trail,egret ? porcelain : 0x182838,i);
      point(s*x,.06,.43*lead+.57*trail,egret ? porcelain : down,i);
      point(s*x,.019,.24*lead+.76*trail,egret ? mist : indigo,i);
      edge.push(point(s*x,-.019,trail,egret ? slate : ink,i));
      if (!i) continue;
      for (let j = k; j < k+4; j++) face(j-5,j,j+1,j-4);
      const last = rows[i-1], count = egret ? 3 : 2;
      for (let f = 0; f < count; f++) {
        const t = f/count, u = (f+1)/count;
        const pin = q => point(s*(last[0]+q*(x-last[0])), -.013, last[2]+q*(trail-last[2])+.023,
          egret ? mist : indigo,i-1+q);
        const tip = point(s*(last[0]+u*(x-last[0])+.021),-.033,
          trail*u+last[2]*(1-u)-(egret ? .105 : .048),egret ? (f%2 ? mist : porcelain) : ink,i);
        face(pin(t),pin(u),tip);
      }
    }
    const start = mesh.points.length;
    const fingers = egret ? [[.984,.011],[1,-.093],[.98,-.195],[.925,-.275],[.853,-.329]]
      : [[1,-.184],[1.023,-.293],[.934,-.271]];
    const end = edge[4];
    for (let j = 0; j < fingers.length; j++) {
      const [x,z] = fingers[j];
      const tip = point(s*x,-.052+.013*j,z,egret ? (j%2 ? mist : porcelain) : ink,5);
      const a = end-4+j;
      face(a,j === 4 ? edge[3] : a+1,tip);
      if (j) face(a,start+j-1,tip);
    }
    if (!egret) face(end-1,end,start+2);
  }
  return mesh;
}
