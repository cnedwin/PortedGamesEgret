// Starlit phone stationery. The art, labels and focus targets share one design space.
import { paintPhoneSky } from './campus-art.mjs';
import { paintPortrait, paintProfile } from './character-art.mjs';
import { star, rgba, ellipse, rrect } from './draw.mjs';
import { SERIF } from '../engine/ui.mjs';

export const pearl = '#fff6eb', champagne = '#f9cea2', mist = '#ced9f5';

const symbols = {
  girls: 'M12 21C8 18 1 13 1 7Q4 -1 12 6Q19 -1 23 7C23 13 16 18 12 21Z',
  quests: 'M6 4H3V22H21V4H18 M8 2H16V6H8Z M7 13L11 17L17 10',
  bag: 'M4 8H20L22 22H2Z M8 10V6C8 0 16 0 16 6V10',
  me: 'M7 7A5 5 0 1 0 17 7A5 5 0 1 0 7 7 M2 22C3 11 21 11 22 22',
  system: 'M2 6H6M12 6H22M2 18H12M18 18H22M6 6A3 3 0 1 0 12 6A3 3 0 1 0 6 6M12 18A3 3 0 1 0 18 18A3 3 0 1 0 12 18',
  letter: 'M1 5H23V20H1Z M2 6L12 14L22 6M1 20L8 11M23 20L16 11',
  after: 'M5 10C-3 -1 12 -1 12 5C12 -1 27 -1 19 10L12 18Z M5 22H19',
  social: 'M2 6H22V22H2ZM7 2V8M17 2V8M2 11H22M7 16H10M14 16H17',
  messages: 'M6 3H18Q23 3 23 9V13Q23 18 18 18H11L5 22V18Q1 18 1 13V9Q1 3 6 3Z M7 10H7.5M12 10H12.5M17 10H17.5',
};
function glint(g,x,y,r) {
  g.fillStyle = '#ffdfb2';
  g.fill(star(x,y,r,r*.22,4));
}

export function journalSky(p, image) {
  const { g } = p;
  paintPhoneSky(g, image);
  const haze = g.createLinearGradient(0,0,0,720);
  haze.addColorStop(0,'#0b142dea');
  haze.addColorStop(.24,'#11153616');
  haze.addColorStop(.64,'#21143918');
  haze.addColorStop(1,'#0a122daf');
  g.fillStyle=haze;
  g.fillRect(0,0,1280,720);
  if (image) return;
  g.fillStyle=p.gradient(0,426,'#101733d6','#11214900');
  g.fillRect(0,0,426,720);
}

export function journalHeader(p, game, tabs, current, switchTo, close, counts) {
  const {g} = p, {L} = game;
  g.save();
  g.fillStyle = p.gradient(0,1280,'#131c37c9','#11172e96');
  g.fillRect(0,0,1280,83);
  g.fillStyle = p.gradient(0,1280,'#ffdfac42','#ffe6d17a');
  g.fillRect(0,82,1280,1);
  g.lineWidth=1.3;
  g.strokeStyle=champagne;
  g.beginPath();
  g.ellipse(51,40,16,16,0,0,Math.PI*2);
  g.stroke();
  g.beginPath();
  g.ellipse(51,40,29,7,-.58,0,Math.PI*2);
  g.stroke();
  glint(g,51,40,11);glint(g,69,22,5);
  p.text(L(['心動手帳','My journal']),90,12,{size:23,family:SERIF,weight:750,color:pearl});
  p.text('DAY   '+String(game.state.day).padStart(2,'0'),91,47,{size:14,weight:650,color:champagne});
  const width = 914/tabs.length;
  tabs.forEach(([id,caption],i)=>{
    const x = 221+width*i, cx = x+width/2, on = current === id;
    if (on) {
      const shine=g.createLinearGradient(0,0,0,83);
      shine.addColorStop(0,'#faced200');shine.addColorStop(1,'#faced237');
      g.fillStyle=shine;g.fillRect(x+3,0,width-6,82);
      g.fillStyle=champagne;g.fillRect(x+9,80,width-18,2);
      glint(g,cx,81,6);
    }
    g.save();
    g.translate(cx-12,12);g.strokeStyle=on?champagne:mist;
    g.lineWidth=1.8;g.lineJoin='round';g.lineCap='round';
    g.stroke(new Path2D(symbols[id]));
    g.restore();
    p.text(L(caption),cx,43,{size:18,align:'center',weight:on?750:550,color:on?'#ffdda9':pearl});
    p.hit(x+3,4,width-6,74,()=>switchTo(id),{label:L(caption),selected:on});
    if (counts[id]) p.chip(String(counts[id]),cx+17,10,{size:14,h:22,padX:7,color:'#bd4165'});
  });
  p.button(1159,14,98,54,L(['關閉','Close']),close,{size:18,kind:'ghost',r:18});
  g.restore();
}

/** Circular face crops remain separate from miniature figures or a player's outfit. */
export function cameo(g,id,cx,cy,r,accent,active) {
  const ring = ellipse(cx,cy,r,r);
  g.save();
  g.clip(ring);g.fillStyle=active?'#ffe7d0':'#ece4eb';g.fill(ring);
  paintPortrait(g,id,cx-r,cy-r,r*2,r*2);
  g.restore();
  g.strokeStyle=active?'#ffdaaa':accent;g.lineWidth=active?2.4:1.3;g.stroke(ring);
  if(active) {
    g.lineWidth=1;g.strokeStyle='#fff1ccb8';
    g.stroke(ellipse(cx,cy,r+4,r+4));
    glint(g,cx+r+3,cy,6);
  }
}

/** Keep the skyline, halo and portrait in the same frame for letters and contacts. */
export function muse(p,id,accent,cx=431) {
  const g=p.g;
  g.save();
  const light=g.createRadialGradient(cx,324,20,cx,324,319);
  light.addColorStop(0,rgba(accent,.53));light.addColorStop(.62,'#f4a2b829');light.addColorStop(1,'#ffb38600');
  g.fillStyle=light;g.fillRect(cx-320,84,640,600);
  g.lineWidth=1;g.strokeStyle='#ffdfaa82';
  for (const r of [207,213]) g.stroke(ellipse(cx,359,r,r));
  for (const [dx,dy,r] of [[-119,-169,9],[158,-134,7],[188,88,6],[-208,-16,4],[-146,147,5]]) glint(g,cx+dx,359+dy,r);
  paintProfile(g,id,cx,101,704);
  const shade=g.createLinearGradient(0,549,0,720);
  shade.addColorStop(0,'#10183100');shade.addColorStop(1,'#101831e8');
  g.fillStyle=shade;g.fillRect(0,549,1280,171);
  g.restore();
}

export function starRule(p,x,y,width) {
  p.g.fillStyle=p.gradient(x,width,'#ffdbafad','#ffdbaf1a');
  p.g.fillRect(x,y,width,1);
  glint(p.g,x,y,5);
}
