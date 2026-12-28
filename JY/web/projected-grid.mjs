// Pure presentation of injected board geometry. No board rules or event content.
function rgba(value){const n=String(value).replace('#','');return {color:Number.parseInt(n.slice(0,6),16),alpha:n.length===8?Number.parseInt(n.slice(6,8),16)/255:1};}
const pointsKey=list=>(list??[]).map(({x,y,side})=>[x,y,side]).join(';');
export function createProjectedGrid(graphics,{width,height,project,root,scale=1,groundSeals=false,snow=false}){
 let previous='';
 const point=({x,y})=>{const [px,py]=project(x,y);return [root.x+px*root.scaleX,root.y+py*root.scaleY]};
 const stroke=(hex,w)=>{const {color,alpha}=rgba(hex);graphics.lineStyle(w,color,alpha,{caps:'round',joints:'round'});};
 function polygon(points,hex,w,fill){stroke(hex,w);if(fill){const {color,alpha}=rgba(fill);graphics.beginFill(color,alpha);}graphics.moveTo(...points[0]);for(const p of points.slice(1))graphics.lineTo(...p);graphics.lineTo(...points[0]);if(fill)graphics.endFill();graphics.lineStyle(0);}
 function path(points,hex,w){stroke(hex,w);graphics.moveTo(...points[0]);for(const p of points.slice(1))graphics.lineTo(...p);graphics.lineStyle(0);}
 return {
  draw(state,cursor,preview,lens={x:0,y:0,width,height}){
   const live=(state.roles??[state.turn]).filter(role=>role&&!role.dead&&role.hp!==0);
   const key=JSON.stringify([lens,pointsKey(live),state.result,state.canAct,state.selection?.type,root.x,root.y,root.scaleX,root.scaleY,pointsKey(state.selection?.cells),pointsKey(preview?.path),pointsKey(preview?.cells),pointsKey(preview?.targets),cursor?.x,cursor?.y,state.turn?.id,state.turn?.x,state.turn?.y,state.turn?.side,state.turn?.dead]);
   if(previous===key)return false;previous=key;graphics.clear();if(state.result!==null)return true;
   const cells=state.canAct?state.selection?.cells??[]:[],rx=18*scale*root.scaleX,ry=9*scale*root.scaleY, moving=state.selection?.type==='move';
   const within=(x,y)=>x>=lens.x-rx&&x<=lens.x+lens.width+rx&&y>=lens.y-ry&&y<=lens.y+lens.height+ry;
   function diamond(cell,colour,fill,w=1){if(!cell)return;const [x,y]=point(cell);if(!within(x,y))return;polygon([[x,y-ry+1],[x+rx-2,y],[x,y+ry-1],[x-rx+2,y]],colour,w,fill);}
   // The player's side uses a continuous seal. Opponents use broken arcs
   // so the bases still differ in monochrome, even below a target marker.
   function base(role) {
     const [x,y]=point(role);
     if(!within(x,y))return;
     const a=rx*.65,b=ry*.58;
     for(const [ink,w] of [['#1d1919e0',3.7],[role.side===0?'#84ead2':'#ff956f',1.8]]){
       if(role.side===0) {
         stroke(ink,w);graphics.drawEllipse(x-a,y-b,a*2,b*2);graphics.lineStyle(0);
       } else {
         for(let i=0;i<8;i++){
           const arc=[];
           for(let j=0;j<=3;j++){
             const t=(i+j*.19)*Math.PI/4;
             arc.push([x+a*Math.cos(t),y+b*Math.sin(t)]);
           }
           path(arc,ink,w);
         }
       }
     }
   }
   function brush(role) {
     const [x,y]=point(role);
     if(!within(x,y))return;
     // A taper with a dry gap at the upper right of the active seal.
     const arc=(start,end,r)=>{
       const t=(start+(end-start)*r)*Math.PI;
       return [x+rx*.96*Math.cos(t),y+ry*.9*Math.sin(t)];
     };
     const sweep=Array.from({length:31},(_,i)=>arc(-.14,1.68,i/30));
     path(sweep,'#291d15de',4);
     for(const [from,to,w] of [[0,5,1.5],[5,17,3],[17,25,2],[25,30,1]])path(sweep.slice(from,to+1),'#ffdf83',w);
     path([[x+rx*.67,y-ry*.72],[x+rx*1.03,y-ry*1.04]],'#fff3b9',2);
   }
   function brackets(role) {
     const [x,y]=point(role);
     if(!within(x,y))return;
     const ink=role.side===state.turn?.side?'#cdffed':'#ffd6a3';
     for(const [colour,w] of [['#321b14',4.7],[ink,2.5]])for(const dir of [-1,1]){
       path([[x+dir*rx*.79,y-ry*1.16],[x+dir*rx*1.08,y-ry*.27],[x+dir*rx*.79,y+ry*.44]],colour,w);
     }
   }
   function destination(cell){
     const [x,y]=point(cell);
     if(!within(x,y))return;
     for(const dir of [-1,1]){
       polygon([[x+dir*rx,y],[x+dir*rx*.48,y-ry*.50],[x+dir*rx*.48,y+ry*.50]],'#332419',1,'#fff1ab');
       polygon([[x,y+dir*ry],[x-rx*.31,y+dir*ry*.39],[x+rx*.31,y+dir*ry*.39]],'#332419',1,'#fff1ab');
     }
   }
   const focus=state.canAct && preview;
   const route=focus && moving ? preview.path??[] : [];
   const passed=new Set(route.map(cell=>cell.x+','+cell.y));
   // On snow a pale line disappears in the lit parts. Use dark mineral
   // pigments for this field only. Same retained paths and draw count.
   const strokeColour=snow?(moving?'#076059df':'#983e23e0'):(moving?'#8bd5cabb':'#f5a17dbb');
   const wash=snow?(moving?'#1ba39642':'#e56f4438'):(moving?'#4acdb81a':'#fa775322');
   for(const cell of cells) {
     if(!passed.has(cell.x+','+cell.y))diamond(cell,strokeColour,wash,snow?1.5:1);
   }
   if(focus){
     for(const cell of route)diamond(cell,snow?'#064748':'#dcfff6',undefined,snow?2.4:1.2);
     for(const cell of preview.cells??[])diamond(cell,snow?'#823518':'#ffd8a4','#ee7d543f',1.7);
     if(cursor)destination(cursor);
   }
   if(!groundSeals){
     for(const role of live)base(role);
     if(state.turn&&!state.turn.dead)brush(state.turn);
   }
   if(focus)for(const role of preview.targets??[])brackets(role);
   return true;
  },invalidate(){previous='';}
 };
}

// Place projected health bars in screen order. Neighbours on a diagonal
// have only nine pixels of vertical separation before foreshortening.
export function arrangeGauges(bars, anchorToHead = false) {
  const placed=[];
  if (anchorToHead) {
    // When two bodies line up in depth, tuck the front gauge beside
    // its owner's head. In an ordinary diagonal keep both bars centred.
    for (const bar of [...bars].sort((a,b)=>b.y-a.y)) {
      const span = bar.emphasized ? bar.span : 15;
      let x = bar.x, y = bar.y + 7;
      if (bar.role) {
        const blocked = candidate => bars.some(other => other !== bar &&
          bar.y - other.y > 8 && bar.y - other.y < 53 && Math.abs(candidate-other.x) < span/2+6);
        if (blocked(x)) {
          const side = bar.role.side ? -1 : 1;
          x = [x+side*19,x-side*19].find(candidate => !blocked(candidate)) ?? x;
        }
      }
      for (const other of placed) {
        if (Math.abs(x-other.x) < (span+other.span)/2+3 && Math.abs(y-other.y) < 8)
          y = Math.min(y, other.y-8);
      }
      placed.push({...bar,span,x,y});
    }
    return placed;
  }
  for(const bar of bars.sort((a,b)=>a.x-b.x||a.y-b.y)){
    const band=placed.filter(other=>Math.abs(other.y-bar.y)<12);
    let x=bar.x;
    const fits=candidate=>band.every(other=>Math.abs(other.x-candidate)>=(other.span+bar.span)/2+4);
    if(!fits(x)){
      const options=band.flatMap(other=>{
        const gap=(other.span+bar.span)/2+4;
        return [other.x-gap,other.x+gap];
      });
      x=options.sort((a,b)=>Math.abs(a-bar.x)-Math.abs(b-bar.x)).find(fits);
    }
    placed.push({...bar,x});
  }
  return placed;
}
