// Original brush motifs. Coordinates are in Play UI units. Each drawing is
// retained by the view, never rasterized per tick or used for hit testing.
export function lozenge(g,x,y,r,color,alpha=1){
  g.beginFill(color,alpha).moveTo(x-r,y).lineTo(x,y-r).lineTo(x+r,y).lineTo(x,y+r).endFill();
}

// Stepped fretwork, with open edges on the title and a thin inner rule on paper.
export function fretwork(g,w,h,color,{inset=5,arm=22,alpha=.7,rule=false}={}){
  const a=Math.min(arm,(Math.min(w,h)-2*inset)*.43);
  if(a<7)return;
  if(rule)g.lineStyle(.75,color,alpha*.63).drawRect(inset,inset,w-2*inset,h-2*inset).lineStyle();
  for(const sx of [1,-1])for(const sy of [1,-1]){
    const x=sx===1?inset:w-inset,y=sy===1?inset:h-inset;
    const point=(u,v)=>[x+sx*u,y+sy*v];
    g.lineStyle(1.1,color,alpha).moveTo(...point(a,0)).lineTo(...point(0,0)).lineTo(...point(0,a)).lineStyle();
    const d=Math.min(5,a*.21);
    g.lineStyle(.9,color,alpha).moveTo(...point(a*.62,d)).lineTo(...point(2*d,d))
      .lineTo(...point(2*d,2*d)).lineTo(...point(d,2*d)).lineTo(...point(d,a*.62)).lineStyle();
    lozenge(g,...point(d,d),d*.42,color,alpha);
  }
}

// One continuous mountain contour for each depth. The last bank drops off
// before the copy, leaving a quiet, bright field in the centre of a sheet.
export function inkHills(g,x,y,width,height,color,opacity=.15){
  for(const [phase,level,alpha] of [[4,.92,.4],[2,.68,.58],[1,.39,1]]){
    g.beginFill(color,opacity*alpha).moveTo(x,y);
    for(let i=0;i<=56;i++){
      const t=i/56;
      const crest=.82+.19*Math.sin(phase+t*16)+.085*Math.sin(2*phase+t*37)+.038*Math.cos(t*139);
      const rise=height*level*crest*Math.pow(1-t,.8);
      g.lineTo(x+width*t,y-rise);
    }
    g.lineTo(x,y).endFill();
  }
}

export function cloud(g,x,y,scale,color,alpha){
  const p=(a,b)=>[x+a*scale,y+b*Math.abs(scale)];
  g.lineStyle(.95,color,alpha).moveTo(...p(0,4)).lineTo(...p(18,4))
    .cubicCurveTo(...p(28,4),...p(27,-6),...p(21,-6))
    .cubicCurveTo(...p(14,-6),...p(14,1),...p(19,0))
    .moveTo(...p(6,0)).lineTo(...p(12,0))
    .cubicCurveTo(...p(9,-10),...p(25,-15),...p(29,-5))
    .cubicCurveTo(...p(36,-8),...p(41,-2),...p(37,3))
    .lineTo(...p(49,3)).moveTo(...p(11,8)).lineTo(...p(34,8)).lineStyle();
}

export function wingedSun(g,x,y,r,sun,sky,alpha=1){
  g.beginFill(sun,alpha).drawCircle(x,y,r).endFill();
  g.beginFill(sky,alpha).drawRect(x-r-1,y+r*.28,1.55*r,1.1)
    .drawRect(x-r*.35,y+r*.59,1.55*r,.9).endFill();
  for(const [u,v,k] of [[1.6,-.5,.55],[2.35,-1.28,.38],[2.9,-.7,.28]]){
    const dx=x+u*r,dy=y+v*r,b=k*r;
    g.beginFill(sky,alpha).moveTo(dx-b,dy-b*.25).curveTo(dx-b*.25,dy-b*.18,dx,dy+b*.15)
      .curveTo(dx+b*.22,dy-b*.4,dx+b,dy-b*.55).curveTo(dx+b*.26,dy-b*.18,dx,dy+b*.52)
      .curveTo(dx-b*.25,dy,dx-b,dy-b*.25).endFill();
  }
}

// A silk leaf with a darker fold and two fine impressed lines. Keep the
// painting at the bottom edge, below the darkest ink.
export function silk(g,w,h){
  if(w<18||h<18)return;
  g.beginLinearGradientFill(0,0,w,h,[
    {offset:0,color:0xd7bc90},{offset:.08,color:0xf1e2c6},{offset:.44,color:0xfff4db},
    {offset:.86,color:0xf1dfbf},{offset:1,color:0xdfc599}
  ]).drawRect(0,0,w,h).endFill();
  g.beginLinearGradientFill(0,0,0,h,[
    {offset:0,color:0x774627,alpha:.16},{offset:.06,color:0xfffaf1,alpha:0},
    {offset:.93,color:0xf3d3a0,alpha:0},{offset:1,color:0x9a6c43,alpha:.14}
  ]).drawRect(0,0,w,h).endFill();
  inkHills(g,1,h-1,w*.6,Math.min(38,h*.2),0x485e53,.086);
  fretwork(g,w,h,0x855a38,{inset:4,arm:16,alpha:.57,rule:true});
}

// Translucent lacquering leaves the engine's focused/pressed fill visible.
export function lacquer(g,w,h,{light=false,edge=0xe0bc75,alpha=.5}={}){
  if(w<8||h<8)return;
  g.beginLinearGradientFill(0,1,0,h-1,[
    {offset:0,color:0xffe0ab,alpha:alpha*.22},{offset:.12,color:0xffe7c6,alpha:alpha*.07},
    {offset:.55,color:light?0xffebc2:0x12191e,alpha:alpha*.09},
    {offset:1,color:light?0xad703d:0x100c09,alpha:alpha*.52}
  ]).drawRect(1,1,w-2,h-2).endFill();
  g.lineStyle(1,edge,alpha*.72).drawRect(1,1,w-2,h-2).lineStyle();
  g.beginFill(0xffeac5,alpha*.46).drawRect(2,2,w-4,1).endFill()
    .beginFill(0x25150e,alpha*.55).drawRect(2,h-3,w-4,1).endFill();
}
