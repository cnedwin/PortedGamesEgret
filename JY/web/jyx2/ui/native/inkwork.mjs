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
