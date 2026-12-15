// Native static terrain illustration. Detached graphics are authored in board
// coordinates, then baked once by the engine into an ordinary bitmap texture.
// The temporary native drawing scope never joins the live stage.
import {Sprite} from '@egret/runtime';
import {BOARD,boardPoint,terrainLift} from './battle-board-layout.mjs';
export const TERRAIN_COLOURS={plain:0xbeac81,grass:0xa2aa76,road:0xd9bd81,forest:0x718568,hill:0xa99470,mountain:0x858176,river:0x76a7a2,water:0x4c8588,marsh:0x849b7a,wall:0xaa9f88,gate:0x9d7b53,town:0xc2b290,camp:0xb5a078,ship:0x7f8d7c};
function polygon(g,points,fill,stroke=null,width=.7){
  g.lineStyle(stroke==null?0:width,stroke??0);
  if(fill!=null)g.beginFill(fill);
  points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  g.lineTo(...points[0]);if(fill!=null)g.endFill();g.lineStyle(0);
}
function hex(g,x,y,color,stroke=0x665d43){polygon(g,Array.from({length:6},(_,i)=>{const t=(i*60-30)*Math.PI/180;return [x+19.05*Math.cos(t),y+19.05*Math.sin(t)]}),color,stroke);}
function tri(g,x,y,w,h,color){polygon(g,[[x-w,y],[x,y-h],[x+w,y]],color);}
function line(g,points,color,width=1,alpha=1){g.lineStyle(width,color,alpha);points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineStyle(0);}
function rect(g,x,y,w,h,color,stroke=null){g.lineStyle(stroke==null?0:.7,stroke??0);g.beginFill(color).drawRect(x,y,w,h).endFill();g.lineStyle(0);}
function drawTile(g,tile,p,thumbnail){
  const x=p.x,y=p.y-(thumbnail?0:terrainLift(tile));
  if(!thumbnail)hex(g,x,p.y+3,0x555540,0x555540);
  hex(g,x,y,TERRAIN_COLOURS[tile]??TERRAIN_COLOURS.plain);
  if(thumbnail)return;
  line(g,[[x-10,y-3],[x-6,y-3]],0x5f6249,1,.35);line(g,[[x+8,y+5],[x+12,y+5]],0x5f6249,1,.35);
  if(tile==='forest')for(const [dx,dy]of [[-8,5],[7,7],[0,-1]]){tri(g,x+dx,y+dy,6,16,0x365847);tri(g,x+dx,y+dy-5,5,14,0x6b865a);}
  else if(tile==='hill'||tile==='mountain'){tri(g,x-6,y+9,10,tile==='hill'?12:25,0x65716b);tri(g,x+8,y+9,9,tile==='hill'?8:17,0x889287);}
  else if(tile==='water'||tile==='river'||tile==='ship')line(g,[[x-12,y],[x-4,y-2],[x+4,y],[x+11,y-2]],0xd9eadb,1,.5);
  else if(tile==='wall'||tile==='gate'){rect(g,x-13,y-5,26,10,0xbfb69d,0x5c615a);for(let i=-10;i<=10;i+=6)rect(g,x+i,y-9,4,4,0xbfb69d);}
  else if(tile==='camp')tri(g,x,y+8,12,17,0xe0c18b);
  else if(tile==='town'){rect(g,x-11,y-3,22,12,0xe1c9a0);tri(g,x,y-3,13,10,0x476361);}
}
const tails=new WeakMap();
/** One finite native bake at a time; canceled queued previews never allocate. */
export function bakeBoardTexture(game,tiles,options={}){
  const previous=tails.get(game)??Promise.resolve();
  const operation=previous.then(()=>bakeNow(game,tiles,options));
  const tail=operation.catch(()=>{});
  tails.set(game,tail);
  void tail.then(()=>{if(tails.get(game)===tail)tails.delete(game);});
  return operation;
}
async function bakeNow(game,tiles,{density=1.5,thumbnail=false,units=[],signal}={}){
  if(signal?.aborted)return null;
  const scope=game.engine.createScope();
  try{
    const root=scope.use(new Sprite());
    rect(root.graphics,0,0,BOARD.width,BOARD.height,0x4b5744);
    // Keep each native tessellation independently bounded, preserving the
    // original back-to-front tile draw order across rows.
    let row;
    for(let at=0;at<tiles.length;at++){
      if(at%BOARD.cols===0){row=scope.use(new Sprite());root.addChild(row);}
      drawTile(row.graphics,tiles[at],boardPoint(at),thumbnail);
    }
    if(thumbnail&&units.length){
      const markers=scope.use(new Sprite());root.addChild(markers);const g=markers.graphics;
      for(const u of units){const p=boardPoint(u.pos);g.lineStyle(3,0xffe9b5).beginFill(u.side?0x9d543e:0x51768c).drawCircle(p.x,p.y,12).endFill();}
      g.lineStyle(0);
    }
    return await game.browser.textureFromStaticGraphics(root,{width:BOARD.width,height:BOARD.height,density,signal});
  }catch(error){if(signal?.aborted)return null;throw error;}
  finally{await scope.dispose();}
}
