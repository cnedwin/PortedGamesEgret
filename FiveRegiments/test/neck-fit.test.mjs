// Check the visible sculpt after skinning. Looking only at the head joint
// would pass even if the whole face were attached much too high.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import '../vendor/node-register.mjs';
const { Scene3D, loadGltf3D } = await import('@egret/engine/world3d');
const { createFigure } = await import('../src/view/figure.mjs');
const { createHorse } = await import('../src/view/horse.mjs');
const { createFight } = await import('../src/sim/fight.mjs');
const { createMotion } = await import('../src/view/motion.mjs');
const read = path => readFileSync(new URL('../assets/' + path, import.meta.url));
const model = (role,tier) => loadGltf3D(read('characters/'+role+'-'+tier+'.glb'),{
  decodeImage:async()=>({width:1,height:1,data:new Uint8Array(4)})
});

function landmarks(mesh) {
  const attribute = name => mesh.geometry.getAttribute(name).data;
  const uv=attribute('uv'), xyz=attribute('position'), joints=attribute('joints'), weights=attribute('weights');
  // Portrait atlas centre of the underside of the chin and the top of
  // the skull. Select the highest centre-front robe seam for the collar.
  function find(u,v,group) {
    let index=-1;
    for(let i=0;i<uv.length/2;i++) {
      if(Math.abs(uv[2*i]-u)>.00003 || Math.abs(uv[2*i+1]-v)>.00003)continue;
      if(group && !mesh.skeleton.bones[joints[i*4]].name.startsWith(group))continue;
      if(index<0 || xyz[3*i+1]>xyz[3*index+1])index=i;
    }
    assert(index>=0,'missing landmark in the character atlas');
    return index;
  }
  const chin=find(.25,.043/4), crown=find(.25,(2-.043)/4), collar=find(.75,(2-.043)/4,'neck_');
  return frame=>{
    mesh.skeleton.update(frame);
    const m=mesh.skeleton.boneMatrices;
    const y=i=>{
      const [x,y,z]=xyz.subarray(i*3,i*3+3);
      let sum=0;
      for(let k=i*4;k<i*4+4;k++){
        const j=16*joints[k];
        sum+=weights[k]*(x*m[j+1]+y*m[j+5]+z*m[j+9]+m[j+13]);
      }
      return sum;
    };
    return {chin:y(chin),height:y(crown)-y(chin),collar:y(collar)};
  };
}

for(const tier of ['high','mid','low'])test(tier+' preview fits the jaw to the shoulders and collar on all five skins', async t=>{
  const world=new Scene3D();
  for(const role of ['tiger','archer','yulin','vanguard','plume']){
    const game=createFight({hero:{regiment:role},foes:[]}),man=game.hero;
    const data=read('motion/'+role+'.bin');
    const motion=createMotion(JSON.parse(read('motion/'+role+'.json')),data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
    const body=await model(role,tier), steed=man.horse?await model('horse',tier):null;
    const horse=steed&&createHorse({body:steed,world});
    const fig=createFigure({regiment:role,world,body,motion});
    try{
      let sample;
      body.scene.traverse(mesh=>{if(mesh.skeleton) sample=landmarks(mesh)});
      const shoulder=side=>fig.rig.bone('upperarm_'+side).localToWorld([0,0,0],[0,0,0])[1];
      for(let i=0;i<90;i++){
        horse?.update(man.horse,1/60);
        fig.update(man,game,1/60,{preview:true,seat:horse?.seat(),previewTime:i/60});
        if(i!==29&&i!==59&&i!==89)continue;
        fig.holder.updateWorldMatrices(true);
        const {chin,height,collar}=sample(i+1);
        const rise=(chin-(shoulder('l')+shoulder('r'))/2)/height, gap=(chin-collar)/height;
        // Project-specific guardrails based on reviewed front and profile
        // captures. These bounds do not prescribe proportions for other rigs.
        const note=role+' frame '+(i+1)+' shoulder '+rise.toFixed(3)+' collar '+gap.toFixed(3);
        assert(height>0 && rise>.48 && rise<.82,note);
        assert(gap>.11 && gap<.24,note);
        if(i===59)t.diagnostic(note);
      }
    }finally{fig.dispose();horse?.dispose();steed?.dispose()}
  }
});
