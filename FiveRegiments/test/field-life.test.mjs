import assert from 'node:assert/strict';
import {test} from 'node:test';
import '../vendor/node-register.mjs';
import {planExpedition} from '../src/sim/expedition.mjs';
import {previewFrame} from '../src/view/menu-framing.mjs';

const {Object3D, Scene3D, createPerspectiveCamera3D, projectToViewport3D, createStandardMaterial3D, Texture3D} = await import('@egret/engine/world3d');
const {fieldWeather} = await import('../src/view/field-weather.mjs');
const {describePlace,PLACE_LOOK} = await import('../src/view/stage.mjs');

function field(name,quality='high'){
  const {layout,look}=describePlace(name);
  const scene=new Scene3D(), root=new Object3D(), owned=[];
  scene.addChild(root);
  const map = new Texture3D({width:1,height:1,data:new Uint8Array(4)});
  const ground=createStandardMaterial3D({map});
  const update=fieldWeather({scene, root, name, quality, look, layout, owned, ground, banners:[],
    sun:{intensity:3},hemi:{intensity:.6}});
  function release(){
    assert.equal(owned.length,new Set(owned).size);
    for(const resource of owned)resource.dispose();
    ground.dispose();map.dispose();
  }
  return {release,root,update};
}

test('title uses the wide frame for a closer view and keeps both flanks in sight as the camera travels',()=>{
  const screen={x:0,y:0,width:1280,height:720}, panel={x:12,y:42,width:390,height:636};
  for(const clock of [0,21,63]) {
    const {from,to}=previewFrame({screen,panel,clock});
    const camera=createPerspectiveCamera3D({fov:52,aspect:16/9,near:.08,far:600});
    camera.setPosition(...from);camera.lookAt(...to);
    camera.updateViewMatrices();
    const p=(x,y,z)=>projectToViewport3D(camera,[x,y,z],1280,720);
    assert(p(0,0,.5).y-p(0,1.88,.5).y>190,'centre soldier fills more than a quarter of the display');
    for(const [x,y,z] of [[-4.28,.97,.25],[4.19,1.1,.24],[2.33,2.1,1.07],[3.34,3.94,.4]]){
      const point=p(x,y,z);
      assert(point.x>panel.x+panel.width && point.x<1280 && point.y>0 && point.y<720,JSON.stringify(point));
    }
  }
});

test('a single, disposable field detail batch moves outside the combat area even on the title, then freezes with reduced motion',()=>{
  for (const name of Object.keys(PLACE_LOOK))for(const quality of ['high','medium','low']) {
    const {root,update,release}=field(name,quality);
    try {
      const detail=root.getObjectByName('field-life');
      assert.ok(detail,name+' lacks a living skyline');
      const stream=detail.geometry.getAttribute('position');
      const before=stream.data.slice();
      update(.17,null,null,false);
      assert.ok(detail.visible);
      assert.notDeepEqual(stream.data,before);
      const pose=stream.data.slice(), version=stream.version;
      update(1,{},null,true);
      assert.equal(stream.version,version);
      assert.deepEqual(pose,stream.data);
      update(.57,{},null,false);
      assert.notDeepEqual(pose,stream.data);
      assert.ok(detail.geometry.drawCount<3*(quality==='low'?3000:6500));
      assert.ok(stream.data.every(Number.isFinite));
      for(let i=0;i<stream.data.length;i+=3)
        assert.ok(Math.hypot(stream.data[i],stream.data[i+2])>PLACE_LOOK[name].radius-0.01||stream.data[i+1]>5.5,name);
    } finally {release();}
  }
});

test('active expedition boundary coincides with the simulation and clears on completion, hunt or menu',()=>{
  const [relay,hold,hunt]=planExpedition({campaign:'frontier'});
  for (const stage of [relay,hold]){
    const {root,update,release}=field(stage.place);
    try{
      const game={mission:{...stage.mission,lit:0,held:0},hero:{x:0,z:12},exit:{x:0,z:-18,r:2.5}};
      assert.ok(!root.getObjectByName('mission-ring')?.visible);
      for (const [x,z,r] of stage===relay?[[-3.7,4,2.25],[3.6,-3,2.25],[-3.1,-10.6,2.25]]:[[0,-1,5.4]]) {
        update(.1,game,null,true);
        const ring=root.getObjectByName('mission-ring');
        assert.ok(ring?.visible,'show just the active zone');
        assert.ok(Math.abs(ring.position[0]-x)<1e-5&&Math.abs(ring.position[2]-z)<1e-5);
        assert.ok(ring.position[1]>.016&&ring.position[1]<.06,'above the road and below the boots');
        const xyz=ring.geometry.getAttribute('position').data, radii=[];
        for(let i=0;i<xyz.length;i+=3) radii.push(Math.hypot(xyz[i]*ring.scale[0],xyz[i+2]*ring.scale[2]));
        assert.ok(Math.min(...radii)<r && Math.max(...radii)>r);
        assert.ok(radii.every(value=>Math.abs(value-r)<.8));
        assert.ok(!ring.castShadow && !ring.material.depthWrite);
        game.mission.lit++;
      }
      for(const game of [{mission:{complete:true}}, {mission:hunt.mission}, null]){
        update(.01,game,null,false);
        assert.ok(!root.getObjectByName('mission-ring').visible);
      }
    }finally{release();}
  }
});

test('the distant slopes have continuous textured coverage around the full horizon with room for the real sky',async()=>{
  const {horizonDetail}=await import('../src/view/environment-detail.mjs');
  for(const name of Object.keys(PLACE_LOOK))for(const tier of ['low','high']) {
    const {positions,uvs,panorama}=horizonDetail(name,tier);
    assert.equal(uvs?.length,positions.length*2/3,'mountain faces need slope detail');
    assert.ok(uvs.every(value=>value>=0&&value<=1));
    const {data,width,height}=panorama;
    assert.equal(data.length,width*height*4);
    assert.ok(data.length <= (tier==='low'?1024:4096)*640*4);
    const base=new Set(), silhouette=new Set();
    for(let x=0;x<width;x++){
      let first=-1;
      for(let y=height-1;y>=0;y--){
        const i=4*(x+y*width);
        if(data[i+3]){base.add(data[i]);first=y;break;}
      }
      assert.notEqual(first,-1,'a cut through the mountains');
      silhouette.add(first);
    }
    assert.ok(base.size>12,'texture includes local relief');
    assert.ok(silhouette.size>20,'flat skyline');
  }
});

test('the county menu has fill light and a muted foreground while the match keeps its own lighting',()=>{
  const root=new Object3D(),owned=[];
  const {layout,look}=describePlace('county');
  const map=new Texture3D({width:1,height:1,data:new Uint8Array(4)});
  const ground=createStandardMaterial3D({map});
  const update=fieldWeather({scene:new Scene3D(),root,name:'county',look,layout,owned,quality:'high',ground,
    banners:[],sun:{intensity:3},hemi:{intensity:.6}});
  try{
    update(.2,null,null,false);
    const fill=root.getObjectByName('lineup-fill');
    assert.ok(fill?.visible && fill.intensity>0);
    assert.ok(fill.position[2]>1 && fill.position[1]>1 && fill.position[1]<4);
    assert.ok(!fill.castShadow);
    update(.1,{},null,false);
    assert.ok(!fill.visible);
    update(.2,null,null,true);
    assert.ok(fill.visible);
  }finally{for(const resource of owned)resource.dispose();ground.dispose();map.dispose();}
});

test('ridges retain crag detail in depth and softer edges against the sky',async()=>{
  const {horizonDetail}=await import('../src/view/environment-detail.mjs');
  for(const name of ['snow','pass','peach','citadel']){
    const {data,width,height}=horizonDetail(name,'high').panorama;
    const h=height/3;
    let vertical=0,horizontal=0,edge=0;
    for(let x=1;x<width;x++)for(let y=2;y<h-2;y++){
      const j=4*(x+y*width);
      if(!data[j+3])continue;
      if(!data[j+4*width+3]){
        if(data[j+4*width]+data[j+4*width+1]+data[j+4*width+2]>0)edge++;
        continue;
      }
      if(y<h*.22||!data[j-1])continue;
      horizontal+=Math.abs(data[j]-data[j-4]);
      vertical+=Math.abs(data[j]-data[j+4*width]);
    }
    assert.ok(edge>width*.94,'pad mask colours to prevent a black silhouette fringe');
    assert.ok(vertical>horizontal*.46,'light should describe slopes, not vertical streaks');
  }
});

test('the snow fort and the pass keep the authored pine trunks with separate needle and frost coverage',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {Mesh3D,loadGltf3D}=await import('@egret/engine/world3d');
  const {pineGrove}=await import('../src/view/field-art.mjs');
  assert.equal(typeof pineGrove,'function');
  for(const tier of ['high','mid','low']){
    const model=await loadGltf3D(await readFile(new URL('../assets/props/pine-'+tier+'.glb',import.meta.url)),
      {decodeImage:async()=>({width:1,height:1,data:new Uint8Array(4)})});
    try{
      const tones=[];
      for(const name of ['pass','snow']){
        const root=new Object3D(),owned=[];
        const grove=pineGrove(root, name, tier, owned);
        const holder=new Object3D(),clone=model.scene.clone();
        holder.addChild(clone);root.addChild(holder);
        holder.setPosition(13,0,-31);
        const trunks=[];
        clone.traverse(mesh=>{if(mesh instanceof Mesh3D)trunks.push(mesh);});
        const cached=trunks[0].geometry,original=cached.drawCount;
        grove.plant(clone,holder);
        grove.finish();
        assert.equal(cached.drawCount,original);
        const trunk=trunks[0].geometry,xyz=trunk.getAttribute('position').data;
        assert.ok(trunk.drawCount<original && trunk.drawCount>0);
        for(const i of trunk.index.data)assert.ok(Math.hypot(xyz[3*i],xyz[3*i+2])<.38);
        const crowns=root.getObjectByName('pine-boughs');
        assert.ok(crowns && crowns.material.alphaMode==='mask');
        const points=crowns.geometry.getAttribute('position').data;
        assert.ok(points.every(Number.isFinite));
        for(let j=0;j<points.length;j+=3){
          assert.ok(Math.hypot(points[j]-13,points[j+2]+31)<4);
          assert.ok(points[j+1]>.3 && points[j+1]<12.4);
        }
        const tex=crowns.material.map.source.data;
        let n=0,total=0;
        for(let i=0;i<tex.length;i+=4)if(tex[i+3]){
          n++;total+=tex[i]+tex[i+1]+tex[i+2];
        }
        assert.ok(4*n<tex.length*.82 && 4*n>tex.length*.18);
        tones.push(total/n);
        for(const resource of owned)resource.dispose();
        assert.ok(!cached.isDisposed);
      }
      assert.ok(tones[1]>tones[0]+60,'snow belongs on northern boughs only');
    }finally{model.dispose();}
  }
});

test('drifting atmosphere has feathered edges, never writes depth or intercepts the combat plane',()=>{
  for(const name of Object.keys(PLACE_LOOK)){
    const {release,root,update}=field(name);
    try{
      const mist=root.getObjectByName('field-drift');
      assert.ok(mist,name);
      assert.ok(!mist.material.depthWrite&&!mist.castShadow);
      const {width,height,data}=mist.material.map.source;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(!x||!y||x===width-1||y===height-1)
        assert.equal(data[4*(x+y*width)+3],0);
      const stream=mist.geometry.getAttribute('position');
      const before=stream.data.slice();
      update(.3,null,null,false);
      assert.notDeepEqual(stream.data,before);
      const paused=stream.version;
      update(.3,{},null,true);
      assert.equal(stream.version,paused);
      assert.ok(stream.data.every(Number.isFinite));
      assert.ok(mist.geometry.drawCount<=3*160);
    }finally{release();}
  }
});

test('winter pines do not sprout through the north wall, towers or middle of the gatehouse',()=>{
  const {layout}=describePlace('snow');
  for(const {x,z} of layout.filter(item=>item.prop==='pine'&&item.z<0)){
    assert.ok(Math.abs(z+29.4)>4 && Math.abs(x)>4,'allow room for the complete pine crown');
    for(const tower of layout.filter(item=>item.prop==='watchtower'||item.prop==='beacon'))
      assert.ok(Math.hypot(tower.x-x,tower.z-z)>5);
  }
});

test('the march has irregular verge detail, kept below the boots on its marked path',async()=>{
  const {groundCover}=await import('../src/view/field-art.mjs');
  for (const name of ['pass','depot','citadel']) {
    const {layout,route}=describePlace(name);
    const cover={positions:[],indices:[],colors:[]};
    groundCover(cover,name,layout,'high');
    const sides=new Set();
    for(let i=0;i<cover.positions.length;i+=3){
      const [x,y,z]=cover.positions.slice(i,i+3);
      if(Math.abs(z)>16)continue;
      if(Math.abs(x)<route.pathWidth*.49)assert.ok(y<.034,'tall detail on road');
      if(Math.abs(Math.abs(x)-route.pathWidth*.5)<1)sides.add(Math.sign(x));
    }
    assert.equal(sides.size,2,'weathering and foot traffic on both sides of '+name);
  }
});

test('dusk, night watch and dawn grade their own panorama without changing alpha or hiding cloud detail',async()=>{
  const {gradePanorama}=await import('../src/view/environment-detail.mjs');
  assert.equal(typeof gradePanorama,'function');
  const sky=(name)=>{
    const image={width:2,height:12,data:Uint8Array.from({length:96},(_,i)=>i%4===3?145:i%8<4?202:228)};
    gradePanorama(image,name);
    for(let j=0;j<image.data.length;j+=8){
      assert.equal(image.data[j+3],145);
      assert.ok(image.data[j+4]>image.data[j]);
    }
    return image.data;
  };
  const blue=sky('citadel'),sunset=sky('palace'),dawn=sky('county');
  assert.ok(blue[32]<sunset[32] && blue[34]>blue[32]);
  assert.ok(sunset[40]>sunset[42] && dawn[40]>dawn[42]);
  assert.ok(sky('snow')[40]<sky('snow')[42]);
});

test('backlit court fights retain a soft light on the player without another shadow cascade',()=>{
  for (const name of ['palace','citadel']){
    const {root,update,release}=field(name);
    try{
      update(1/60,{},null,false);
      const light=root.getObjectByName('court-fill');
      assert.ok(light?.visible && light.intensity>0);
      assert.ok(!light.castShadow && light.position[2]>0);
    }finally{release();}
  }
});
