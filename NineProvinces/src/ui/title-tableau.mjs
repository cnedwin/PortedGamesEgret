// The opening scroll occupies an Egret display layer. Never stretch the print:
// preserve the commander's eye line while leaving room for the menu.
import {Bitmap} from '@egret/engine';
import {gameAssetUrl} from '../launch-paths.mjs';
import {ruleOfGold,skyWash} from './lacquer.mjs';

export function titleCrop(w,h){
  const aspect=1672/941,portrait=h>w;
  const scale=Math.max(w/aspect,portrait?h*.67:h);
  const width=scale*aspect, height=scale;
  return {width,height,x:Math.min(0,Math.max(w-width,w*(portrait?.63:.655)-width*.66)),
    y:Math.min(0,Math.max(h-height,h*.299-height*.27))};
}

export function createTableau(game,app){
  const layer=game.sprite(undefined,game.ui);
  layer.touchEnabled=false;layer.touchChildren=false;
  const veil=game.sprite(undefined,layer);
  const motes=game.sprite(undefined,layer);
  const cinder=[];
  for(let i=0;i<18;i++){
    const spark=game.sprite(g=>{
      const a=i%4===1?1.5:1;
      g.beginFill(0xff5e1d,.14).drawCircle(0,0,a*3.4).endFill();
      g.beginFill(0xffb354,.83).drawCircle(0,0,a).endFill();
    },motes);
    cinder.push(spark);
  }
  let covered=false;
  let gone=false,print=null,texture=null,clock=0,key=null;
  function layout(){
    if(gone)return;
    const {width:w,height:h,x,y}=game.screen;
    const portrait=game.orientation==='portrait';
    const stamp=[x,y,w,h,portrait,!!print].join('/');
    if(key===stamp)return;key=stamp;
    layer.x=x;layer.y=y;
    const g=veil.graphics;g.clear();
    const crop=titleCrop(w,h);
    const ground=layer.graphics;ground.clear();
    if(print){
      ground.beginFill(0x0d0c0c).drawRect(0,0,w,h).endFill();
      Object.assign(print,crop);
    }else skyWash(g,w,h,portrait);
    const ink=0x090c0f;
    const stops=portrait?[[0,0],[.28,.02],[.42,.49],[.58,.97],[.66,1],[1,1]]:[[0,.68],[.2,.52],[.31,.29],[.51,0],[1,0]];
    g.beginLinearGradientFill(0,0,portrait?0:w,portrait?h:0,stops.map(([offset,alpha])=>({offset,color:ink,alpha}))).drawRect(0,0,w,h).endFill();
    if(portrait)g.beginLinearGradientFill(0,h*.66,0,h,[{offset:0,color:0x3f1d16,alpha:0},{offset:1,color:0x532319,alpha:.41}]).drawRect(0,h*.66,w,h*.34).endFill();
    if(!portrait)g.beginLinearGradientFill(0,h*.74,0,h,[{offset:0,color:ink,alpha:0},{offset:1,color:ink,alpha:.48}]).drawRect(0,h*.74,w,h*.26).endFill();
    ruleOfGold(g,22,h-15,w-44);
    game.invalidate?.();
  }
  function tick(dt){
    if(gone)return;
    if(!print||app.calm?.()||app.dialogOpen||app.lab){motes.visible=false;return;}
    motes.visible=true;clock+=dt;
    const {width:w,height:h}=game.screen;
    for(let i=0;i<cinder.length;i++){
      const t=(clock*(.064+(i%7)*.011)+(i*.618)%1)%1;
      const sprite=cinder[i],lane=(i*23%31)/31;
      sprite.x=w*(.33+.65*lane-.083*t)+Math.sin(t*6+i)*10;
      sprite.y=h*(.92-.54*t-.17*lane);
      sprite.alpha=Math.sin(t*Math.PI)*(.57+.3*Math.sin(t*15+i));
    }
  }
  const offFrame=app.map?.onFrame?.(tick),offLayout=app.uiHost?.addLayout(layout);
  layout();motes.visible=false;
  const ready=game.browser.loadTexture(gameAssetUrl('banner.webp').href).then(lease=>{
    if(gone){lease.release();return;}
    texture=lease;print=new Bitmap(lease);
    // Retain the session and the current selection. Only the render subtree
    // behind this opaque plate is suspended. Input and asset updates continue.
    if(app.map?.scene?.visible){covered=true;app.map.scene.visible=false;}
    layer.addChildAt(print,0);
    layout();
  },()=>{/* The real Luoyang vista remains available on network failure. */});
  return {ready,layout,get loaded(){return !!print},close(){
    if(gone)return;
    gone=true;offLayout?.();offFrame?.();
    if(covered)app.map.scene.visible=true;
    print?.dispose();texture?.release();layer.dispose();
  }};
}
