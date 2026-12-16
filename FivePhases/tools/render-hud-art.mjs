// Original brush lettering, cloud scrolls and fittings for Five Phases.
// Rasterize the paths once. The game draws ordinary Egret images and live UI text.
// Run with Node from the repository checkout, with Playwright installed.
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const gold = 'url(#gold)';
const colours = ['#895020', '#e6ac54', '#fff1ad', '#ba7731', '#edb663', '#fff8c4', '#a6672b'];
const gradient = (id, stops, vertical=false) =>
  `<linearGradient id="${id}" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">` +
    stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('') +
  '</linearGradient>';
const defs = `<defs>
  ${gradient('gold',colours)}
  ${gradient('leaf',['#b36528','#efb861','#fff7cd','#ffe6a8','#df9d43','#ffe39a'],true)}
  ${gradient('ink',['#213c39','#122723','#0a1718','#102220'],true)}
  <radialGradient id="light"><stop stop-color="#ffe3a4"/><stop offset="1" stop-color="#ffb527" stop-opacity="0"/></radialGradient>
  <radialGradient id="vignette"><stop offset=".35" stop-color="#030a0b" stop-opacity="0"/><stop offset="1" stop-color="#030a0b" stop-opacity=".63"/></radialGradient>
  <pattern id="weave" width="26" height="20" patternUnits="userSpaceOnUse">
    <path d="M0 0L13 10 26 0M0 10L13 20 26 10M0 -10L13 0 26 -10" fill="none" stroke="#ffcf8d" stroke-width="1.1" opacity=".27"/>
  </pattern>
</defs>`;
const path = (d,fill=gold,stroke='none',width=1,opacity=1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"/>`;
const place = (x,y,sx,sy,body) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${body}</g>`;
const mirrorX = (w,body) => body + place(w,0,-1,1,body);
const mirrorY = (h,body) => body + place(0,h,1,-1,body);
const gleam = (x,y,w,h,k=1) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="url(#light)" opacity="${k}"/>`;
const gem = path('M-11 0L0 -11 11 0 0 11Z','#251916','#fbd587',1.6) +
  path('M-7 0L0 -7 7 0 0 7Z','#b34020') + path('M-7 0L0 -7 7 0 0 1Z','#ffcb74');
const cloud = path(
  'M0 0L44 -2Q28 -10 37 -18Q46 -25 54 -20C69 -48 101 -27 85 -12Q72 -2 65 -14Q65 -24 76 -20Q68 -19 71 -14Q75 -11 80 -15C92 -27 63 -37 57 -14Q46 -22 41 -15Q38 -6 53 -7Q57 -1 76 -4L115 0Z',
  '#eab864') + path('M19 6H88Q97 6 95 12Q90 18 85 12Q92 14 90 10Z','#bd8742');
const corner = path('M0 37V0H37L30 5H5V30ZM10 10H23V23H10ZM24 10H35L24 21ZM10 24V35L21 24Z',gold) +
  path('M12 12H20V20H12Z','#773e1d') +
  path('M37 12H77L90 7M12 37V75L7 86','none','#cb954b',1.8);
const chamfer = (w,h,m,b) => `M${m+b} ${m}H${w-m-b}L${w-m} ${m+b}V${h-m-b}L${w-m-b} ${h-m}H${m+b}L${m} ${h-m-b}V${m+b}Z`;

// A continuous translucent face keeps Egret's bound panel colours readable underneath.
function fitting(w,h,type) {
  const large = type==='plaque', card = type==='card', seal = type==='seal';
  const b = large?17:card?10:seal?14:16, ring = chamfer(w,h,3,b);
  let art = path(ring,large?'url(#ink)':'none','#120e0a',5);
  if(!large) art += mirrorX(w,mirrorY(h,path(`M0 0H${b+4}L0 ${b+4}Z`,'#0a1415')));
  art += path(ring,'url(#weave)','none',1,card?.16:.31);
  art += path(ring,'url(#vignette)','none',1,card?.54:.87);
  art += path(ring,'none',gold,3.3,card?.7:1);
  art += path(chamfer(w,h,8,b-4),'none','#ffd891',1.2,.75);
  art += mirrorY(h,path(`M${b+8} 6H${w-b-8}L${w-b-16} 9H${b+16}Z`,'#ffcb76','none',1,.5));
  if (card) {
    art += mirrorX(w,path('M5 16L16 5H33L17 10 10 17 5 54Z','#ffd787')+
      path('M8 75H40L48 79H8Z','#dfb779','none',1,.5));
    art += path(`M8 79H${w-8}V${h-34}H8Z`,'#070f14','none',1,.52);
  } else if (large) {
    art += mirrorX(w,mirrorY(h,place(8,8,.52,.52,corner)));
    art += mirrorX(w,place(20,h-21,.44,.44,`<g opacity=".16">${cloud}</g>`));
  } else if(seal) {
    art += mirrorY(h,place(w/2,9,.68,.68,gem));
  } else {
    art += mirrorX(w,
      place(21,h/2,.82,.82,gem) +
      path(`M34 ${h/2}l12 -7 -5 7 5 7Z`,'#e8b46b') +
      place(8,h-17,.67,.67,`<g opacity=".28">${cloud}</g>`));
    art += mirrorY(h,gleam(w/2,8,w*.38,8,.65));
  }
  return art;
}

// The large sheet uses fixed-height ends and a solid centre, so the number
// of rows and paragraph heights can change without stretching the ornaments.
function lintel() {
  return path('M0 114V18H47L65 0H201L218 16H462L479 0H615L633 18H680V114Z','url(#ink)') +
    path('M0 114V18H47L65 0H201L218 16H462L479 0H615L633 18H680V114Z','url(#weave)','none',1,.3) +
    mirrorX(680,
      path('M2 114V19H47L65 2H201L218 18H341M11 114V28H52L70 11H196L213 27H341','none',gold,3) +
      place(10,27,.92,.92,corner) + place(61,87,.88,.88,`<g opacity=".54">${cloud}</g>`) +
      path('M205 30L219 37H288L308 31H225Z',gold)) +
    gleam(340,22,119,18,.48) + place(340,22,1.38,1.38,gem);
}
function divider() {
  return mirrorX(540,
    path('M0 21L192 19 212 14 242 21 212 27 190 23Z',gold)+
    path('M160 16L208 9 235 13 258 4 240 17 208 12Z',gold)+
    path('M94 25L164 28 181 24 168 31Z',gold)+
    place(247,21,.43,.43,gem)) + gleam(270,21,100,14,.65) + place(270,21,1.22,1.22,gem);
}

// Four brush characters drawn directly on a 140-unit grid. No system font in the mark.
const strokes = [
  // 五
  ['M13 27Q51 24 90 12L109 16 99 21 30 36 37 33 22 35Z',
   'M53 26L73 21 66 37 42 106 35 109 29 106 48 51Z',
   'M17 65L69 51 83 47 101 56 96 65 80 99 65 103 75 61 26 72Z',
   'M-6 114L21 109Q75 94 106 93L132 102 115 104 121 107Q59 101 14 123L-1 120 29 112Z'],
  // 行
  ['M37 1L54 6 47 16Q22 36 -1 39L19 26 10 29 28 15Z',
   'M35 33L53 33Q42 59 -10 79L7 65 -5 71Q28 47 35 33Z',
   'M26 58L37 53 39 71 28 122 20 135 15 121 17 111 18 116Z',
   'M60 24L102 9 118 14 109 19 73 31Z',
   'M42 56L113 39 135 44 123 49 92 54 68 59 53 64Z',
   'M88 51L107 49Q93 117 82 131L73 138 48 108 68 116 73 112Z'],
  // 牌
  ['M39 4L52 6 39 31 31 32Z','M7 25L22 29 12 72Q8 99 -15 119Q-1 88 1 58Z',
   'M15 38L44 30 50 34 43 40 14 47Z',
   'M13 63L32 57 42 62 30 123 22 132 18 122 26 68 9 73Z',
   'M85 1L104 5 78 22 70 21Z',
   'M54 23L65 25 57 69 49 73 45 61Z',
   'M58 22L104 12 120 18 104 63 95 69 92 61 102 24 61 31Z',
   'M56 42L87 33 103 35 95 40 54 49Z',
   'M55 60L96 50 99 56 53 68Z',
   'M79 22L91 23 84 48Q76 77 39 88L52 76 45 79Q73 62 79 22Z',
   'M89 66L105 68 94 121 87 135 81 126Z',
   'M41 91L103 76 117 76 132 82 103 85 52 98Z'],
  // 阵
  ['M4 24L20 26 12 85 1 134 -4 125 -5 115Z',
   'M11 23L37 12 55 19 32 55Q54 78 21 96L11 79 22 82Q37 75 23 57L31 27 11 34Z',
   'M45 35L108 17 124 23 107 28 51 42Z',
   'M80 1L96 6 88 22 60 65 105 51 119 55 59 76 42 72 49 60Z',
   'M82 43L99 46 90 86 81 127 72 138 68 126 70 112 70 118Z',
   'M32 94Q79 80 121 74L143 81 124 83 94 86 54 98 42 101Z'],
];
function title() {
  const word = strokes.map((parts,index)=>place(36+index*134,[26,16,23,16][index],1,1,
    parts.map(d=>path(d,'url(#leaf)','#ffd785',.85)).join(''))).join('');
  const shadow = strokes.map((parts,index)=>place(36+index*134,[26,16,23,16][index]+5,1,1,
    parts.map(d=>path(d,'#6d2912','#130f09',4)).join(''))).join('');
  const sparks = Array.from({length:56},(_,i)=>{
    const x=20+(197*i)%560, y=23+(i*73)%137, r=1+(i%6)*.26;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffdd84" opacity=".62"/>`;
  }).join('');
  return gleam(300,96,283,81,.24) + sparks + shadow + word +
    path('M31 156 Q94 121 165 132 M162 140L179 82M313 111L360 98M524 44L560 35','none','#fff5af',1.4) +
    gleam(118,123,57,4) + gleam(377,100,47,3) + gleam(518,39,29,4);
}
function energyTray() {
  const edge='M3 68L18 52H43L66 28H79L97 10H203L221 28H234L257 52H282L297 68V195L281 211H242L215 281H85L58 211H19L3 195Z';
  return path(edge,'url(#ink)',gold,2.6,.94) +
    path(edge,'url(#weave)','none',1,.2) +
    mirrorX(300,
      path('M11 84V70L22 59H49L79 30H90M11 178V191L24 203H62L80 226M27 131H129L149 128','none','#c89853',1.7)+
      place(63,44,.62,.62,gem)+place(44,227,.72,.72,gem)) +
    path('M150 68V183','none','#936d48',1.8) + place(150,131,.54,.54,gem);
}
const assets = [
  ['meridian',300,286,energyTray()],
  ['lettering',600,180,title()],
  ['lintel',680,114,lintel()],
  ['sill',680,114,place(0,114,1,-1,lintel())],
  ['filigree',540,42,divider()],
  ['slip',134,172,fitting(134,172,'card')],
  ['edict',202,386,fitting(202,386,'plaque')],
  ['tablet',346,204,fitting(346,204,'plaque')],
  ['vital',328,86,fitting(328,86,'plaque')],
  ['action',352,96,fitting(352,96,'action')],
  ['choice',228,90,fitting(228,90,'action')],
  ['seal',90,90,fitting(90,90,'seal')],
];
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {});
try {
  const page = await browser.newPage();
  for (const [name,width,height,art] of assets) {
    const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${defs}${art}</svg>`;
    const webp = await page.evaluate(async svg=>{
      const image=new Image();
      image.src='data:image/svg+xml;base64,'+btoa(svg);
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=image.width;
      canvas.height=image.height;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(image,0,0);
      return canvas.toDataURL('image/webp',.96).split(',')[1];
    },source);
    await writeFile(new URL('../assets/art/ui/'+name+'.webp',import.meta.url),Buffer.from(webp,'base64'));
  }
} finally {
  await browser.close();
}
