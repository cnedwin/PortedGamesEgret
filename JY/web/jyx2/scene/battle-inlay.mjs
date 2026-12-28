import { Wash } from '../effects/dream-brush.mjs';
import { washBatch } from '../effects/dream-world.mjs';

// The same depth buffer as shoes, hems, trees and walls. One indexed draw
// across the whole selectable region. Only selection changes dirty the buffer.
const corners = [[-1,-1],[1,-1],[1,1],[-1,1]];
const neighbours = [[0,-1],[1,0],[0,1],[-1,0]];
const key = ({x,y}) => x + 256*y;
const same = (a,b) => a && b && a.x === b.x && a.y === b.y;
const palette = (jade,snow) => jade
  ? snow ? [0x278c88,0x0c5756,0x073a42] : [0x33cab4,0xa9f9dd,0x122b29]
  : snow ? [0xe68856,0x8f3017,0x531408] : [0xe97342,0xffbf7d,0x451c0d];

export function createInlay(scene, snow) {
  const wash = new Wash();
  let layer, previous, lastCursor, lastPreview;
  function patch(x,z,r,tint,opacity) {
    const i = wash.vertices;
    for (const [a,b] of corners) wash.vertex(x+a*r,.021,z+b*r,tint,opacity);
    wash.tri(i,i+1,i+2); wash.tri(i,i+2,i+3);
  }
  function edge(x,z,n,r,width,ink,alpha,start=0,end=1) {
    const [a,b] = corners[n], [dx,dz] = neighbours[n];
    const along = (t,d) => wash.vertex(x+r*(a+2*t*-dz)-dx*d,.022,
      z+r*(b+2*t*dx)-dz*d,ink,alpha);
    const i = along(start,0);
    along(end,0); along(end,width); along(start,width);
    wash.tri(i,i+1,i+2); wash.tri(i,i+2,i+3);
  }
  function region(cells, jade, strong) {
    if (!cells?.length) return;
    const occupied = new Set(cells.map(key));
    const [tint,light,shade] = palette(jade,snow);
    for (const cell of cells) {
      const {x,y:z} = cell;
      patch(x,z,.487,tint,strong ? .29 : snow ? .14 : .105);
      for (let i=0; i<4; i++) {
        const [dx,dz] = neighbours[i];
        if (occupied.has(key(cell)+dx+dz*256)) {
          if (i<2) edge(x,z,i,.512,.024,light,.45,.09,.91);
        } else {
          edge(x,z,i,.5,.056,shade,snow?.21:.53);
          edge(x,z,i,.485,strong?.041:.028,light,strong?.98:.87);
          edge(x,z,i,.444,.058,tint,.22);
        }
      }
    }
  }
  function accent({x,y:z},tint) {
    for(let i=0;i<4;i++) {
      for(const [a,b] of [[0,.23],[.77,1]]) {
        edge(x,z,i,.485,.084,0x372417,.96,a,b);
        edge(x,z,i,.47,.052,tint,1,a,b);
      }
    }
  }
  function draw(state,cursor,preview) {
    const selection = state.canAct && state.result===null && state.selection;
    if (!selection) {
      previous = lastCursor = lastPreview = undefined;
      if (layer) layer.mesh.visible=false;
      return false;
    }
    if (selection===previous && lastPreview===preview && (same(cursor,lastCursor) || !cursor && !lastCursor)) return false;
    previous=selection; lastPreview=preview; lastCursor=cursor && {x:cursor.x,y:cursor.y};
    wash.reset();
    const jade = ['move','medicine','detox','status'].includes(selection.type);
    region(selection.cells,jade,false);
    if (preview) {
      if (selection.type==='move') {
        const path=preview.path??[];
        region(path,true,true);
        for (const cell of path) patch(cell.x,cell.y,.065,snow?0x073a42:0xffe5a4,.96);
      } else region(preview.cells,jade,true);
      for (const role of preview.targets??[]) if (!same(role,cursor)) accent(role,role.side===state.turn?.side?0x9ff5da:0xffaf76);
      if(cursor) accent(cursor,0xffdf88);
    }
    if (!layer && wash.count) {
      layer=washBatch(scene,wash,false);
      layer.mesh.name='Tactical inlay';
      layer.mesh.renderOrder=-1;
    }
    layer?.update();
    return true;
  }
  return { draw, dispose(){ layer?.dispose(); }, get triangles(){return layer?.mesh.visible ? wash.count/3 : 0;} };
}
