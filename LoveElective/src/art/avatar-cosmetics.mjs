import { tones, cleanFinish } from './avatar-finishes.mjs';
import { rgba, mix, ellipse } from './draw.mjs';
import { portraits, portraitLayout } from './living-landmarks.mjs';

// Ear lobe and mouth landmarks in the full-length artwork. A turned face
// exposes one ear, which can change sides even within the same wardrobe.
export const fullFace = {
  hero:[151,80,177,70], 'hero-tailored':[151,77,175,70],
  'hero-hoodie':[164,81,190,78], 'hero-blazer':[171,81,196,78],
  'hero-pool':[170,77,196,73], 'hero-lounge':[137,77,163,73],
  'hero-pajama':[146,77,172,73], 'hero-sport':[119,77,145,73],
  qingge:[184,134,157,144], 'qingge-festival':[184,134,157,144],
  'qingge-casual':[198,83,173,97],
  linxia:[163,155,198,151], 'linxia-pool':[163,154,198,150],
  'linxia-casual':[145,94,178,90], 'linxia-date':[153,104,187,98],
  wanqing:[189,147,169,155], 'wanqing-casual':[134,103,164,97], 'wanqing-date':[178,91,148,101],
  xinglan:[182,133,158,143], 'xinglan-casual':[225,76,200,86], 'xinglan-date':[144,81,120,94],
  zhiwei:[185,141,164,152], 'zhiwei-casual':[146,84,177,95], 'zhiwei-date':[181,85,208,95],
  tangmi:[154,154,177,145], 'tangmi-casual':[143,96,176,94], 'tangmi-date':[154,88,189,89],
  'tangmi-pajama':[153,154,176,145],
  bailu:[155,79,182,72], 'bailu-casual':[122,83,153,84],
  'bailu-date':[147,83,177,85], 'bailu-lounge':[137,83,166,86],
};
export const portraitEar = {
  hero:[231,167], 'hero-accessories':[231,163], 'hero-blazer':[190,162],
  'hero-hoodie':[213,161], 'hero-pool':[224,165], 'hero-lounge':[223,165],
  'hero-sport':[221,165], 'hero-pajama':[227,165], 'hero-tailored':[232,165],
  qingge:[304,160], 'qingge-casual':[230,178], 'qingge-date':[223,178],
  linxia:[247,187], 'linxia-casual':[256,212], 'linxia-date':[256,215], 'linxia-pool':[254,231],
  wanqing:[312,185], 'wanqing-casual':[253,203], 'wanqing-date':[241,208],
  xinglan:[304,164], 'xinglan-casual':[298,152], 'xinglan-date':[311,155],
  zhiwei:[312,184], 'zhiwei-casual':[218,186], 'zhiwei-date':[210,187],
  tangmi:[237,220], 'tangmi-casual':[212,218], 'tangmi-date':[221,220], 'tangmi-pajama':[210,217],
  bailu:[232,187], 'bailu-casual':[240,182], 'bailu-date':[239,181],
  'bailu-lounge':[221,194], 'bailu-stargazing':[225,197],
};

function halo(g,x,y,w,h,c,opacity) {
  g.save();
  g.translate(x,y);
  g.scale(w,h);
  const falloff = g.createRadialGradient(0,0,0,0,0,1);
  falloff.addColorStop(0,rgba(c,opacity));
  falloff.addColorStop(.48,rgba(c,opacity*.64));
  falloff.addColorStop(1,rgba(c,0));
  g.fillStyle = falloff;
  g.fillRect(-1,-1,2,2);
  g.restore();
}

export function studArt(g, type, x, y, scale) {
  if (type === 'none') return;
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  const ink = g.createLinearGradient(-5,0,5,2);
  for (const [u,c] of [[0,'#ae6531'],[.35,'#fff6c5'],[.67,'#d29651'],[1,'#fff5cb']]) ink.addColorStop(u,c);
  const gem = (shape,fill) => {
    g.strokeStyle = '#4a2939a3';
    g.lineWidth = 2.3; g.stroke(shape);
    g.fillStyle = fill; g.fill(shape);
    g.strokeStyle = ink; g.lineWidth = 1.1; g.stroke(shape);
  };
  gem(ellipse(0,0,3.2,3.2),type === 'onyx' ? '#2b2137' : ink);
  if (type !== 'onyx') {
    g.beginPath(); g.moveTo(0,2); g.lineTo(0,13);
    g.strokeStyle = '#6d3e40'; g.lineWidth = 2.3; g.stroke();
    g.strokeStyle = ink; g.lineWidth = 1.2; g.stroke();
  }
  if (type === 'star') {
    gem(new Path2D('M0 5L2 12L8 14L2 16L0 24L-2 16L-8 14L-2 12Z'),ink);
    gem(ellipse(0,14,2.5,2.5),'#efddeb');
  } else if (type === 'drop') {
    const blue = g.createLinearGradient(0,9,0,24);
    blue.addColorStop(0,'#003f64'); blue.addColorStop(.64,'#198dac'); blue.addColorStop(1,'#bbf9ef');
    gem(new Path2D('M0 6L5 17L0 25L-5 17Z'),blue);
    g.fillStyle='#ebffffd0'; g.fill(new Path2D('M0 10L-3 17L-1 18Z'));
  } else if (type === 'pearl') {
    const nacre = g.createRadialGradient(-2,11,.4,0,14,6);
    nacre.addColorStop(0,'#fffdf8'); nacre.addColorStop(.58,'#ffe8d6'); nacre.addColorStop(.92,'#bc8a98');
    gem(ellipse(0,14,5.2,5.5),nacre);
  } else gem(new Path2D('M0 1L5 7L0 13L-5 7Z'),'#372d47');
  g.fillStyle='#fffde8'; g.fill(ellipse(-.9,-.9,1.05,.91));
  g.fill(ellipse(-1,type==='onyx'?6:13,1.15,.94));
  g.restore();
}

// The paint is applied once to the texture, before the facial mesh deforms.
// Source-atop preserves the alpha of thin strands and the silhouette.
function powder(g,id,[a,b,mouth],tone) {
  if (tone === 'bare') return;
  const [,blush,highlight,dark] = tones[tone];
  const angle = Math.atan2(b[1]-a[1],b[0]-a[0]);
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = id.startsWith('hero') ? .47 : .79;
  for (const [index,[x,y,r]] of [a,b].entries()) {
    g.save(); g.translate(x,y); g.rotate(angle);
    if (index === 0) g.scale(-1,1);
    g.scale(r/15,r/15);
    halo(g,3,13,19,9,blush,.34);
    halo(g,8,-7,15,7,dark,.26);
    halo(g,4,7,10,2.1,highlight,.52);
    g.fillStyle = '#fffcd69a';
    g.fill(ellipse(5.5,8.5,.95,.63));
    g.fill(ellipse(8.5,8,.48,.45));
    g.restore();
  }
  const [mx,my,width,opening] = mouth;
  g.translate(mx,my);
  g.rotate(angle);
  g.scale(width/22,width/22);
  const lip = opening>6 ? 4.5 : 1.4;
  halo(g,0,lip,13,5,blush,.45);
  halo(g,-1,lip-1,7.9,2.9,mix(dark,blush,.6),.54);
  halo(g,1.7,lip+1.2,4.7,1.3,'#fff3e1',.75);
  g.restore();
}

export function figureFinish(g,name,rig,selected) {
  const finish=cleanFinish(selected);
  if (!finish) return;
  const [ex,ey,mx,my] = fullFace[name], [x,y,span,angle] = rig.eyes;
  const theta = angle*Math.PI/180;
  const eyes = [-1,1].map(side => [x+side*span*Math.cos(theta)/2,y+side*span*Math.sin(theta)/2,span*.27]);
  powder(g,name,[...eyes,[mx,my,span*.41,0]],finish.tone);
  studArt(g,finish.stud,ex,ey,span/48);
}

export function portraitFinish(art, selected) {
  const finish = cleanFinish(selected);
  const name = portraitLayout(art);
  if (!finish || !portraitEar[name]) return art;
  const paint = image => {
    const canvas = document.createElement('canvas');
    const w = canvas.width = image.naturalWidth || image.width;
    const h = canvas.height = image.naturalHeight || image.height;
    const g = canvas.getContext('2d');
    g.drawImage(image,0,0);
    const k = Math.min(512/w,552/h);
    g.scale(1/k,1/k);
    g.translate(w*k/2-260,h*k-600);
    powder(g,name,portraits[name],finish.tone);
    studArt(g,finish.stud,...portraitEar[name],1.05);
    return canvas;
  };
  return { ...art, image: paint(art.image), ...(art.underFrames && {underFrames:paint(art.underFrames)}) };
}
