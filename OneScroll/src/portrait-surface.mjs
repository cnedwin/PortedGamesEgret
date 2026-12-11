// Bind-pose cross sections from the underside of the chin to the hairline.
// Each row holds height, half-width, cheek plane, profile, bridge and alae.
export const portraitRings = [
  [1.317,.0002,.13,.1302,0,0], [1.324,.05,.099,.166,0,0],
  [1.337,.084,.079,.186,0,0], [1.357,.114,.055,.196,0,0],
  [1.375,.131,.041,.197,0,0], [1.387,.142,.034,.203,0,0],
  [1.397,.151,.03,.207,0,0], [1.41,.16,.026,.209,.002,0],
  [1.423,.169,.023,.209,.009,.006], [1.43,.174,.021,.207,.023,.012],
  [1.438,.179,.02,.208,.033,.012], [1.446,.183,.019,.209,.03,.005],
  [1.462,.19,.018,.21,.021,0], [1.481,.194,.017,.21,.014,0],
  [1.505,.196,.016,.21,.008,0], [1.534,.199,.014,.212,.004,0],
  [1.567,.202,.011,.211,0,0], [1.606,.201,.007,.202,0,0],
  [1.648,.183,.002,.173,0,0], [1.703,.127,0,.121,0,0],
];

function section(y) {
  const upper = portraitRings.findIndex(row => row[0] >= y);
  const hi = portraitRings[upper], lo = portraitRings[Math.max(0, upper-1)];
  const t = (y-lo[0]) / (hi[0]-lo[0] || 1);
  return i => lo[i] + (hi[i]-lo[i])*t;
}
export const faceWidth = y => section(y)(1);
export const bell = x => Math.exp(-x*x);

// Bend the mandibular line up toward the ear, keeping the central chin and
// the registration of the lip strokes on the middle of the face unchanged.
export function jawRise(side,y) {
  const t=Math.max(0,Math.min(1,(1.435-y)/.088));
  const chin=Math.max(0,Math.min(1,(y-1.317)/.02));
  return .015*side**4*t*t*(3-2*t)*chin;
}

export function faceDepth(x,y) {
  const value=section(y);
  const cheek = Math.sqrt(Math.max(0,1-(x/value(1))**2));
  const nose = value(4)*bell(x/.016) + value(5)*bell((Math.abs(x)-.021)/.01);
  // Broaden the malar plane beside the nose, then recede into the eye
  // socket. Fade the change in lip profile before it crosses the cheek.
  const malar=.007*bell((Math.abs(x)-.115)/.055)*bell((y-1.458)/.036);
  const socket=.004*bell((Math.abs(x)-.083)/.046)*bell((y-1.498)/.023);
  const mouth=.005*bell((y-1.399)/.016)*(1-bell(x/.05));
  return value(2)+(value(3)-value(2)+malar-socket-mouth)*cheek+nose;
}

// Tangential distance and height from the concha. The helix sweeps back
// at the top and tapers into an attached lobe at its lower end.
export const earOutline = [
  [.004,.042],[.018,.04],[.027,.033],[.03,.022],[.028,.008],
  [.024,-.007],[.018,-.022],[.012,-.034],[.001,-.04],[-.009,-.038],
  [-.016,-.029],[-.018,-.016],[-.022,-.004],[-.024,.013],[-.02,.027],[-.01,.037],
];
export function earPoint(side,u,v,depth) {
  const y=1.472+v;
  const rise=v/.042, rim=Math.min(1,Math.max(0,1+u/.016));
  const root=faceWidth(y)-.005-.003*rise*rise+.009*Math.max(0,rise);
  return [side*(root+.46*u+.888*depth+.005*rim),y,.04-.888*u+.46*depth];
}
