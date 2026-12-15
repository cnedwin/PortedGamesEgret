// Keep the six main boughs at the same levels as the near trees. The
// shoulder ring disappears first, then the inner branches merge into a
// pointed trunk. Snow rests on the upper faces, leaving dark undersides.
const foliage = {
  'tree-broad': { foot:[.504,.51], tones:[0x203e39,0x395e47,0x708657,0xaaa968], crowns:[
    [-.61,.98,.26,.52,.41,.266],[.55,.97,.38,.56,.37,.25],[-.36,1.09,-.53,.57,.41,.32],
    [-.05,1.23,.624,.47,.39,.251],[.422,1.26,-.46,.54,.43,.26],[.08,1.42,.015,.673,.608,.307]] },
  'tree-slim': { foot:[.509,.539], tones:[0x522e31,0x933632,0xc35635,0xe18247], crowns:[
    [-.664,.968,-.37,.43,.26,.225],[.556,1.06,.408,.49,.286,.24],[-.405,1.29,.57,.53,.32,.28],
    [.527,1.479,-.56,.5,.38,.256],[-.397,1.56,-.43,.427,.34,.234],[-.132,1.846,.1,.53,.48,.288]] },
  'tree-tall': { foot:[.388,.394], tones:[0x1c3534,0x294e48,0x486b57,0x81936a], crowns:[
    [-.123,.936,.917,.562,.376,.203],[.807,1.294,.502,.565,.41,.207],[-.374,1.513,-.346,.593,.366,.233],
    [.066,1.805,.654,.585,.37,.186],[.67,2.076,-.587,.514,.388,.23],[.524,2.476,-.23,.742,.613,.267]] },
};
const bark = 0x78563f, root = 0x463c37;
const turn = Math.PI * 2;

function tree(b, name, far) {
  const snow = name === 'snow-pine';
  const { foot, tones, crowns } = foliage[snow ? 'tree-tall' : name];
  const pine = name === 'tree-tall' || snow;
  const [x, y, z] = crowns[5];
  const trunk = pine ? .23 : .025;
  b.lathe(4, [[0,0,0,.112,.112,root],[trunk,.63,.04,.075,.075,bark],[snow ? .312 : x,y,z,0,0,0x99754a]]);
  for (const [i, [cx,cy,cz,w,d,h]] of crowns.entries()) {
    const u = snow && i === 5 ? .312 : cx, v = cy - (snow ? .104 : 0);
    const [shade, rim, lit, tip] = snow ? [0x273f46,0x56716e,0xc9dcdf,0xf8f7ec]
      : name === 'tree-slim' && i === 0 ? foliage['tree-tall'].tones : tones;
    if (i < 5) {
      const joint = [trunk,v * .65,.04];
      b.face([joint[0]-.044,joint[1],joint[2]], [joint[0]+.044,joint[1],joint[2]], [u,v,cz], null, bark);
      if (!far) b.face([trunk,v*.65,0],[trunk,v*.65,.085],[u,v,cz],null,root,bark);
    }
    const lower = [u,v-h*.66,cz,0,0,shade];
    const spread = [u,v,cz,w,d,rim], crest = [u-.07*w,v+h,cz+.1*d,0,0,tip];
    const collar = [u,v+h*.52,cz,w*.67,d*.71,lit];
    b.lathe(4, far ? [lower,spread,crest] : [lower,spread,collar,crest], i*.79);
  }
  return foot;
}

function palm(b, far) {
  const head = [.078,1.71,-.032];
  b.lathe(4, [[0,0,0,.109,.109,root],[-.12,.74,.071,.065,.065,bark],[...head,.069,.069,0x947343]]);
  const n = far ? 6 : 10;
  for (let k = 0; k < n; k++) {
    const i = far ? [0,1,3,4,6,8][k] : k;
    const high = i >= 6;
    const a = (high ? .37+i*turn/4 : i*turn/6)+.094*Math.sin(4.3*i);
    const c = Math.cos(a), s = Math.sin(a), r = (high ? .496 : .758)+.071*Math.sin(2*i);
    const rise = (high ? .576 : .313)+.075*Math.sin(3*i), fall = (high ? .223 : .628)+.103*Math.cos(4*i);
    const p = (t,w) => [head[0]+r*t*c-w*s, head[1]+rise*t*(2-t)-fall*t*t-.31*Math.abs(w), head[2]+r*t*s+w*c];
    for (const side of [-1,1]) {
      const edge = p(.49,side*.14), centre = p(.46,0);
      b.face(head, edge, centre, null, 0x436340, 0x96a257);
      if (far) b.face(centre,edge,p(1,0),null,0x7b9047);
      else b.face(centre,edge,p(.79,side*.105),p(1,0),0x638548,high ? 0xafb364 : 0x8c9d4e);
    }
  }
  return [.494,.471];
}

function bare(b, far) {
  const heel = [-.062,.41,-.052], fork = [.112,.773,-.099], joint = [.033,1.021,.002];
  b.lathe(4,[[0,0,0,.096,.096,root],[...heel,.067,.067,bark],[...fork,.051,.051,bark],
    [...joint,.045,.045,0x956843],[.456,1.74,-.041,0,0,0xad8259]]);
  const branches = [
    [heel,[-.471,.895,.092],[-.602,1.41,.202]],
    [heel,[-.471,.895,.092],[-.721,1.104,.009]],
    [joint,[-.123,1.286,.078],[-.206,1.751,.14]],
    [fork,[.563,1.113,-.292],[.749,1.222,-.342]],
    [fork,[.563,1.113,-.292],[.662,1.387,-.24]],
    [[.23,1.304,.064],[.428,1.39,.168],[.61,1.602,.195]],
    [[.292,1.59,-.017],[.241,1.687,-.136],[.278,1.845,-.254]],
  ];
  for (const [base,mid,end] of branches) {
    b.lathe(3, [[...base,.034,.034,bark],...(far ? [] : [[...mid,.023,.023,0x956843]]),[...end,0,0,0xac835d]]);
  }
  return [.517,.647];
}

// A single tapered fold replaces the divided blade. Keep the original
// root, tip and leaning stem head, particularly on six-tile reed beds.
function leaf(b, far, x, z, angle, r, h, w) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const p = (t, f, y) => [x+c*r*t-s*w*f,h*y,z+s*r*t+c*w*f];
  const a = p(0,-.48,0), d = p(0,.48,0), tip = p(1,.43,1);
  if (far) b.face(a,d,tip,null,0x536337,0xc0bd6b);
  else b.face(a,d,p(.34,.56,.66),tip,0x526334,0xb0b75c);
}

function stalk(b, x, z, a, tip, w) {
  const u = w*Math.cos(a), v = w*Math.sin(a);
  b.face([x-u,0,z-v],[x+u,0,z+v],tip,null,0x4c5c35,0x919b5a);
}

function grass(b, name, far) {
  if (name === 'brush') {
    for (let i = 0; i < 8; i++) {
      const a = 2.4*i+.26;
      leaf(b,far,.044*Math.cos(a),.039*Math.sin(a),a,.062+.013*i,i%2 ? .119 : .235,.033+.004*(i%3));
    }
    stalk(b,.018,.009,1.18,[.086,.236,.028],.012);
    b.face([.086,.236,.028],[.094,.281,.016],[.133,.305,.035],null,0x978653,0xe5c797);
    return;
  }
  if (name === 'reeds') {
    for (const [x,z,a,h] of [[-2.36,-.507,.82,.81],[-.71,2.399,.21,1],[.327,-2.529,.62,.88],[2.153,.616,-.3,.97]]) {
      leaf(b,far,x,z,a+.48,.776,h*.287,.164);
      leaf(b,far,x,z,a+3.03,.599,h*.219,.143);
      const head = [x+.166,h*.325,z+.093];
      stalk(b,x,z,a+1.47,head,.034);
      b.face(head,[head[0]+.04,h*.401,head[2]-.042],[head[0]+.11,h*.48,head[2]+.035],null,0x9b874f,0xe2cd88);
    }
    return;
  }
  const yellow = name === 'flowers-yellow';
  const petals = yellow ? 0xda9d33 : 0xb95846;
  const clump = yellow ? [[-.154,-.293,.264,.082],[.144,-.02,.272,.093],[-.047,.274,.18,.079]]
    : [[-.117,.018,.24,.073],[.037,-.083,.286,.069],[.099,.084,.185,.062]];
  for (const [i,[x,z,h,r]] of clump.entries()) {
    const a = i*2.4+(yellow ? 1 : .34), u = x*.69, v = z*.72;
    leaf(b,far,u,v,a,.119,.109,.061);
    leaf(b,far,u,v,a+2.8,.099,.148,.044);
    stalk(b,u,v,a+.7,[x,h,z],.014);
    const rim = [];
    for (let j = 0; j < 4; j++) {
      const t = j*Math.PI/2+a, radius = r*(1.07+.1*Math.cos(2*j));
      rim.push(b.vertex([x+radius*Math.cos(t),h+r*(.47+.21*Math.sin(t+a)),z+radius*Math.sin(t)],petals));
    }
    if (far) {
      b.tri(rim[0],rim[2],rim[1]);
      b.tri(rim[0],rim[3],rim[2]);
    } else b.join(rim,[b.vertex([x,h,z],yellow ? 0xffcf51 : 0xf6a355)]);
  }
}

function rock(b, peak, far) {
  const spurs = peak ? [[0,0,2.104,1.135,1.109,.231,-.129],[-.391,.327,1.521,.405,.369,-.625,.447],
    [.431,.329,1.032,.414,.441,.583,.329],[-.328,-.455,1.19,.443,.38,-.409,-.691]]
    : [[0,0,.718,1,.673,-.427,-.091],[.453,.128,.563,.43,.42,.551,.28]];
  const n = far ? 5 : peak ? 10 : 5;
  for (const [k,[x,z,h,w,d,cx,cz]] of spurs.entries()) {
    let low;
    for (const t of far ? [0,.6] : [0,.25,.55,.78,.92]) {
      const ring = [];
      for (let j = 0; j < n; j++) {
        const a = turn*j/n+k*.48+t*.11, rib = Math.sin(a*3.74+t*3.43);
        const r = (1-t*(peak ? .91 : .69))*(1+.095*rib);
        const p = [x+(cx-x)*t+w*r*Math.cos(a),h*t*(1+.05*Math.sin(j*3.7+k)),z+(cz-z)*t+d*r*Math.sin(a)];
        const tone = !t ? 0x47534a : rib > .61 ? 0x8b8c7b : rib < -.57 ? 0x415056 : t > .7 ? 0x778069 : 0x697173;
        ring.push(b.vertex(p,tone));
      }
      if (low) b.join(low,ring);
      low = ring;
    }
    b.join(low,[b.vertex([cx,h,cz],0xb9ae98)]);
  }
}

export function buildDistantWild(b, name, far) {
  if (Object.hasOwn(foliage, name) || name === 'snow-pine') return tree(b,name,far);
  if (name === 'palm') return palm(b,far);
  if (name === 'bare') return bare(b,far);
  if (name === 'mountain' || name === 'stone') return rock(b,name === 'mountain',far);
  return grass(b,name,far);
}
