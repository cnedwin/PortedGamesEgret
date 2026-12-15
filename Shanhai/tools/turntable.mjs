// Offline art review. Render a local GLB through the same World3D backend as gameplay.
import {serve,launch} from '../../tools/lib/browser.mjs';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {chromium} from 'playwright';
const path=resolve(process.argv[2]), output=resolve(process.argv[3]);
await mkdir(output,{recursive:true});
const body=await readFile(path),host=await serve();
let browser;
try{
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--use-angle=metal']}):await launch();
  const page=await browser.newPage({viewport:{width:960,height:1040}});
  page.on('pageerror',e=>console.error(e.message));
  await page.route('**/review.glb',r=>r.fulfill({body,contentType:'model/gltf-binary'}));
  await page.route('**/review.html',async r=>r.fulfill({contentType:'text/html',body:
    '<style>body{background:#122030;margin:0}canvas{display:block}</style><script type="importmap">'+await readFile('vendor/importmap.json','utf8')+'</script><canvas></canvas>'}));
  await page.goto(host.url+'Shanhai/review.html');
  const info=await page.evaluate(async()=>{
    const E=await import('@egret/engine/world3d'), W=await import('@egret/engine/webgl2/world3d');
    const renderer=await W.createWebGL2Renderer3D({canvas:document.querySelector('canvas'),antialias:true,toneMapping:'none'});
    renderer.setSize(960,1040,1);
    const scene=new E.Scene3D(), camera=E.createPerspectiveCamera3D({near:.02,far:60,aspect:960/1040,fov:29});
    scene.background=[.027,.046,.065];
    scene.addChild(E.createHemisphereLight3D({color:0xcdddff,groundColor:0xb79997,intensity:1.14}));
    for(const [x,y,z,color,intensity] of [[3,5,5,0xffe3b9,1.6],[-3,2,-4,0x93ceff,2.8],[-4,2,1,0xcdefff,.48]]){
      const k=scene.addChild(E.createDirectionalLight3D({color,intensity}));
      k.setPosition(x,y,z);k.lookAt(0,1,0);
    }
    const asset=await W.loadGltfFromUrl3D('./review.glb');
    const base=scene.addChild(new E.Object3D()),model=base.addChild(new E.Object3D());
    model.addChild(asset.scene);scene.updateWorldMatrices();
    const min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];
    let count=0,faces=0;
    asset.scene.traverse(n=>{
      if(!(n instanceof E.Mesh3D))return;
      const m=n.matrixWorld, pos=n.geometry.getAttribute('position').data;
      count++;faces+=n.geometry.drawCount/3;
      for(let i=0;i<pos.length;i+=3)for(let j=0;j<3;j++){
        const v=m[j]*pos[i]+m[j+4]*pos[i+1]+m[j+8]*pos[i+2]+m[j+12];
        min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v);
      }
    });
    const scale=2/(max[1]-min[1]);
    model.setScale(scale);model.setPosition(-(min[0]+max[0])*.5*scale,-min[1]*scale,-(min[2]+max[2])*.5*scale);
    window.pose=(angle,close)=>{base.setRotation(0,angle-Math.PI/2,0); const y=close?1.7:1;
      camera.setPosition(0,y+.08,close?1.36:4.38);camera.lookAt(0,y,0);renderer.render(scene,camera)};
    window.pose(0,false);
    return {min,max,faces,count};
  });
  console.log(info);
  for(const [name,angle,close] of [['front',0],['side',Math.PI/2],['back',Math.PI],['face',.22,true]]){
    await page.evaluate(([a,c])=>window.pose(a,c),[angle,!!close]);
    await page.screenshot({path:join(output,name+'.png')});
  }
}finally{await browser?.close();await host.close()}
