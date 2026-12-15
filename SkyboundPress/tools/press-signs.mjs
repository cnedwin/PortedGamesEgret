// node tools/press-signs.mjs [evidence directory] in SkyboundPress.
// Uses an isolated browser canvas as the rasterizer only. No system type for the marks.
import { chromium } from 'playwright';
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { join } from 'node:path';
const evidence = process.argv[2];
const edge = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
const executablePath = process.env.PRESS_BROWSER || await access(edge).then(()=>edge,()=>undefined);

function draw() {
  const ink='#133845', ivory='#fff7de', gold='#eab864', cinnabar='#c03921';
  const random = randomFrom(1317);
  const outputs = {};
  function paint(name,w,h,fn) {
    const surface=document.createElement('canvas');
    surface.width=w;
    surface.height=h;
    const ctx=surface.getContext('2d');
    fn(ctx);
    outputs[name]=surface.toDataURL().split(',')[1];
    return surface;
  }
  function roughen(c,x,y,w,h,n) {
    c.save();
    c.globalCompositeOperation='destination-out';
    for(let i=0;i<n;i++) {
      c.globalAlpha=.2+random()*.7;
      c.fillRect(x+w*random(),y+h*random(),.22+random()**4*3,.1+random()*.72);
    }
    c.restore();
  }
  function seal(c,glyph) {
    c.save();
    c.translate(50,50);
    c.rotate(-.062);
    c.translate(-50,-50);
    c.lineJoin='round';
    c.strokeStyle=ivory;
    c.lineWidth=4;
    c.fillStyle=cinnabar;
    const stamp = new Path2D('M5 9 Q6 4 17 5L88 7Q95 6 95 15L94 90L89 94L9 95L6 89Z');
    c.stroke(stamp);
    c.fill(stamp);
    c.lineWidth=2;
    c.strokeRect(10,11,80,79);
    c.translate(14,14);
    c.scale(.72,.72);
    brush(c,glyph,ivory,1.28);
    roughen(c,-10,-10,120,120,800);
    c.restore();
  }
  const title=paint('title',1350,300,c=>{
    c.scale(3,3);
    const place=(fn)=>{
      for(const [i,glyph] of [...'云上活字'].entries()) {
        c.save();
        c.translate(3+95*i,3+[3,-1,1,-1][i]);
        c.transform(.97,-.03,-.035,.95,1,0);
        fn(glyph);
        c.restore();
      }
    };
    place(g=>brush(c,g,'#723520',1.09,'#ae7b46',5.5));
    place(g=>brush(c,g,ivory,1.09,ivory,4.2));
    const wash=c.createLinearGradient(0,5,0,88);
    wash.addColorStop(0,'#236468');
    wash.addColorStop(.45,ink);
    wash.addColorStop(1,'#0f242f');
    place(g=>brush(c,g,wash,1.12));
    roughen(c,0,0,381,98,3500);
    c.translate(378,14);
    c.scale(.72,.72);
    seal(c,'局');
  });
  const icon=paint('seal',256,256,c=>{ c.scale(2.56,2.56); seal(c,'印'); });
  if (!boards) return outputs;
  paint('proof',1500,960,c=>{
    c.fillStyle='#f2e7d1';c.fillRect(0,0,1500,960);
    c.drawImage(title,60,16,1125,250);c.drawImage(icon,1250,45,175,175);
    c.fillStyle=ink;c.fillRect(0,286,1500,674);
    const symbols = [
      'M4 37H32C47 37 50 18 35 18C23 18 25 31 33 27M16 46H40C65 46 64 19 48 17M14 28Q13 11 33 8M39 6L43 6',
      'M6 13L50 11L51 52L7 53ZM14 29L22 36L42 19',
      'M18 12V46M39 12V46',
      'M8 23A21 21 0 1 1 13 43M6 9V25H22',
      'M30 54V32L13 14M30 32L48 14M5 28L13 12L27 21M34 21L47 12L54 28',
      'M4 45L22 15L33 31L41 21L55 44ZM16 26L24 30L28 25',
      'M3 23H39C54 23 51 6 41 9M13 32H47Q58 32 57 22M8 40H29C47 40 41 57 33 52'
    ];
    for(let j=0;j<4;j++) for(let i=0;i<symbols.length;i++){
      c.save();
      c.translate(79+133*i,325+145*j);
      c.scale(1.4,1.4);
      c.lineCap='round';c.lineJoin='round';
      c.lineWidth=2;
      c.strokeStyle=[gold,ivory,gold,'#748586'][j];
      c.fillStyle=[ink,'#306961',cinnabar,'#26414a'][j];
      const frame=new Path2D('M1 9Q9 9 9 1L65 1Q65 9 73 9L73 65Q65 65 65 73L9 73Q9 65 1 65Z');
      c.fill(frame);c.stroke(frame);
      if(j===1){c.strokeStyle=gold;c.strokeRect(-3,-3,80,80);}
      c.translate(7,j===2?10:7);
      c.strokeStyle=[ivory,ivory,ivory,'#748586'][j];
      c.lineWidth=i===2?9:4.5;
      c.stroke(new Path2D(symbols[i]));
      c.restore();
    }
    for(let j=0;j<3;j++){
      c.save();
      c.translate(1255,434+j*184);
      c.scale(1,.54);
      c.strokeStyle=j===2?gold:'#43948d';
      c.lineWidth=4;
      if(j===1){
        c.fillStyle='#0b222d';c.beginPath();c.ellipse(0,0,141,125,0,0,7);c.fill();
      }
      for(let k=0;k<65;k++){
        const angle=random()*Math.PI*2,r=52+random()*117;
        c.save();c.translate(Math.sin(angle)*r,Math.cos(angle)*r);
        c.rotate(angle); c.fillStyle=[ivory,'#469b93',gold][j];
        c.fillRect(-3,-2,random()*18,2+random()*6);c.restore();
      }
      if(j===2) { c.beginPath(); c.arc(0,0,140,0,6.29);c.stroke(); }
      c.restore();
    }
  });
  return outputs;
}

const browser=await chromium.launch({executablePath,headless:true});
let page;
try {
  page=await browser.newPage();
  const source=await readFile('src/press/cuts.mjs','utf8');
  await page.addScriptTag({content:source.replaceAll('export ','')+'\nconst boards = '+Boolean(evidence)+';'});
  const files=await page.evaluate(draw);
  if(evidence) await mkdir(evidence,{recursive:true});
  for(const [name,data] of Object.entries(files)) {
    const folder = name==='proof' ? evidence : 'assets/press';
    await writeFile(join(folder,name+'.png'),Buffer.from(data,'base64'));
  }
} finally {
  try {
    await page?.close();
    if (page && !page.isClosed()) throw new Error('Still open');
  } finally {
    await browser.close();
  }
}
