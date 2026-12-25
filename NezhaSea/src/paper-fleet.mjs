// Small cut-paper silhouettes for software WebGL. Preserve the poses and
// identifying features without sampling a tiny copy of a large texture.
const navy = 0x102436, pearl = 0xffedbc;
export function softwareRenderer(game) {
  if (game.browser.backend !== 'webgl2') return false;
  const gl = game.canvas.getContext('webgl2');
  if (!gl) return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  return /swiftshader|llvmpipe|softpipe|lavapipe|software rasterizer|microsoft basic render/i.test(renderer);
}

function draw(g, kind, s, density) {
  const poly = (color, ...p) => {
    g.beginFill(color).moveTo(p[0]*density, p[1]*density);
    for (let i=2; i<p.length; i+=2) g.lineTo(p[i]*density, p[i+1]*density);
    g.lineTo(p[0]*density, p[1]*density).endFill();
  };
  const circle = (color,x,y,r) => g.beginFill(color).drawCircle(x*density,y*density,r*density).endFill();
  const eye = (x,y) => { circle(navy,x,y,2.8); circle(pearl,x+0.8,y-0.6,1.35); };
  if (kind === 'shrimp') {
    poly(0x48a09c,-12,-4,-27,-8+s*2,-22,0,-24,10+s*2,-10,5);
    poly(0x368490,-17,-7,-3,-14,11,-10,24,-2,6,10,-13,7);
    poly(0x8ae1bd,-17,-7,-3,-14,11,-10,23,-2,4,2,-13,-2);
    poly(0xbef1d6,6,4,18,1,13,5,2,7);
    poly(0x236273,-4,-13,-9,-4,-6,6,-6,-4);
    poly(0xeed396,12,-6,20,-17,30,-15,21,-14);
    eye(12,-5);
  } else if (kind === 'crab') {
    for (const side of [-1,1]) {
      const h = side*(13+s*2);
      poly(0xb34c45,-12,h,-23,h+side*4,-14,side*6,11,side*6,19,h-2*side,10,h);
      poly(0xee795c,10,h,15,h-7,27,h-6,21,h,28,h+3,19,h+7,12,h+6);
      poly(0xffc283,13,h,17,h-5,24,h-5,18,h-2);
    }
    poly(0x993954,-18,-4,-12,-11,6,-14,16,-8,16,8,6,14,-12,11,-18,4);
    poly(0xea8763,-17,-5,-9,-12,6,-13,16,-6,8,4,-8,6);
    poly(0xffcf97,-11,-6,-3,-10,4,-9,-6,-5);
    eye(11,-5);eye(11,5);
  } else if (kind === 'jelly') {
    for(let i=-2;i<=2;i++){
      const x=i*6, y=23-Math.abs(i)*2, dx=(i%2 ? 1 : -1)*s*3;
      poly(i%2?0x9dc9fd:0xc0aff3,x-2,1,x+2,1,x+dx+1,12,x,y,x+dx-2,12);
    }
    poly(0x817dd6,-22,1,-17,-12,-7,-19,6,-20,17,-13,22,2,13,8,5,4,-5,8,-13,5);
    poly(0xc7cbff,-21,-1,-14,-15,1,-21,14,-16,21,-1,11,-4,1,0,-13,-3);
    poly(0xf6ffff,-14,-7,-7,-16,3,-17,-6,-12);
    circle(0x95faff,-8,-5,2.2);circle(0xffffff,9,-10,1.7);
  } else if (kind === 'shark') {
    poly(0x45739c,-17,-3,-30,-12+s*3,-27,0,-31,12+s*3,-17,6);
    poly(0x365887,-20,-4,-6,-10,-4,-20,7,-10,22,-6,29,2,10,13,-13,9);
    poly(0x80b9d8,-18,-4,-5,-11,14,-9,28,-1,6,3,-12,0);
    poly(0xd0eced,-8,4,27,1,17,10,4,12);
    poly(navy,10,2,25,2,20,6);
    eye(18,-4);
  } else if (kind === 'puffer') {
    for(let i=0;i<10;i++){
      const t=i*Math.PI/5+s*0.09,x= Math.cos(t),y=Math.sin(t);
      poly(0xcfd174,14*x+5*y,14*y-5*x,24*x,24*y,14*x-5*y,14*y+5*x);
    }
    circle(0x9ca552,0,0,17);circle(0xe2cc71,1,-2,14);circle(0xf7e4ac,2,6,10);
    circle(0x8c9045,-7,-8,2.5);circle(0x8c9045,-11,-1,2);
    eye(7,-6);circle(0xd98b58,13,4,3);
  } else {
    poly(0x6aceb3,-20,10,2,6,24,2+s*2,22,11,3,15);
    poly(0xc59992,-15,9,-18,-4,-6,-22,10,-12,20,-6,16,10);
    poly(0xffdeb1,-15,4,-13,-8,-6,-21,-1,-13,-6,-6,-3,2,9,5,11,-4,3,-6,0,-1,4,0,4,-3,8,-1,6,2,0,2,-3,-5,1,-10,11,-9,16,-3,13,6,4,9);
    eye(19,5);
  }
}

export function paperActor(game, layer, kind, density) {
  const node = game.sprite(undefined, layer);
  const poses = [-1,1].map(s => game.sprite(g => draw(g, kind, s, density), node));
  poses[1].visible = false;
  let current = 0;
  return { node, frame(index) {
    const next = index % 2;
    if (next === current) return;
    poses[current].visible = false;
    poses[next].visible = true;
    current = next;
  } };
}
