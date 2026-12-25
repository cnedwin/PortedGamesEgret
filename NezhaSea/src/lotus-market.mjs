// Overlay only on native market panels. Their own scroll clipping and scale
// keep icons and rack aligned through phone rotations and tablet changes.
const GOLD=0xffce69, SEA=0x123239, MINT=0x86e5ce;
function relic(g,kind,x,y,r) {
  if(!kind) return;
  function stem(points,color,width) {
    g.lineStyle(width,color,1,{caps:'round',joints:'round'});
    points.forEach(([u,v],i)=>g[i?'lineTo':'moveTo'](x+r*u,y+r*v));
    g.lineStyle(0);
  }
  switch(kind){
    case 'ring': case 'bindDragon': case 'skyRing':
      g.lineStyle(r*.28,GOLD).drawCircle(x,y,r*.75).lineStyle(r*.08,0xfff7ca)
        .drawArc(x,y,r*.78,3,5.4).lineStyle(0);
      if(kind!=='ring')g.lineStyle(r*.1,MINT).drawCircle(x,y,r*.47).lineStyle(0);
      break;
    case 'coral':
      for(const d of [1,-1]){
        stem([[0,.85],[0,.14],[.55*d,.03],[.63*d,-.55]],0xff9979,r*.22);
        stem([[.6*d,-.21],[.91*d,-.3],[.92*d,-.54]],0xff9979,r*.16);
      }
      stem([[0,.24],[-.15,-.9]],0xffb58a,r*.22);break;
    case 'lotusRoot':
      g.beginFill(0xffdfa9).drawEllipse(x-r,y-r*.65,r*2,r*1.3).endFill();
      for(let i=-1;i<=1;i++)g.beginFill(0xa96f45).drawCircle(x+i*.52*r,y-.11*r,.15*r).endFill();
      break;
    case 'wheels':
      for(const d of [-1,1])g.lineStyle(r*.18,GOLD).drawCircle(x+d*r*.45,y,r*.46).lineStyle(0);
      stem([[-1,-.72],[0,-.25],[1,-.72]],0xff9a60,r*.16);break;
    case 'brick': case 'dragonBrick':
      g.lineStyle(2,GOLD).beginFill(0x9f6d38).drawRect(x-r*.9,y-r*.5,r*1.8,r).endFill().lineStyle(0);
      stem([[-.5,0],[.5,0]],GOLD,2);break;
    case 'ribbon':
      stem([[-.92,.62],[-.58,-.4],[.35,-.62],[.78,-.25],[.32,.27],[-.49,.04],[.94,.75]],0xf5a27b,r*.25);break;
    case 'dome':
      g.lineStyle(2,GOLD).beginFill(0x677564).drawEllipse(x-r,y-r*.65,r*2,r*1.4).endFill().lineStyle(0);
      stem([[-.65,-.6],[0,-.92],[.65,-.6]],GOLD,2);break;
    default:
      stem([[-.64,.77],[.58,-.61]],GOLD,r*.17);
      stem([[.05,-.62],[.76,-.85],[.55,-.1]],0xfff5ce,r*.28);
  }
}
export function decorateMarket(game,view){
  const make=name=>{
    const root=view.get(name),rect=view.rect(name);
    const s=game.sprite(undefined,root);
    s.touchEnabled=s.touchChildren=false;
    return {s,w:rect.width,h:rect.height};
  };
  const rack=make('lotusTray');
  const token=[0,1,2,3].map(i=>make('offerMarkPlate'+i));
  const labels=[];
  let anim;
  return (snapshot,trade)=>{
    if(anim) cancelAnimationFrame(anim);
    const {slots,weapons}=snapshot.run;
    const {s,w,h}=rack,step=w/slots,r=Math.min(h*.22,step*.33),y=h*.45;
    token.forEach(({s,w,h},i)=>{
      const kind=snapshot.offers[i]?.kind;
      const custom=['ring','coral','lotusRoot','spear','wheels','ribbon','dome','brick'].includes(kind);
      view.get('offerMark'+i).visible=!custom;
      s.graphics.clear();
      if(i===trade?.source)s.graphics.lineStyle(2,0xff665e).drawRoundRect(0,0,w,h,7).lineStyle(0);
      if(custom) relic(s.graphics,kind,w/2,h/2,w*.43);
    });
    const start=performance.now();
    const paint=now=>{
      if(s.isDisposed || !view.visible) return;
      const g=s.graphics;
      const p=trade && !game.reducedMotion?Math.min(1,(now-start)/440):1;
      g.clear();
      for(let i=0;i<slots;i++){
        const x=(i+.5)*step,weapon=weapons[i],active=i===trade?.slot;
        const edge=active?GOLD:weapon?MINT:0x517376;
        const label=labels[i]??=game.text('',{layer:s,align:'center',baseline:'middle',color:0xffe5a8,bold:true,
          size:11*game.uiScale,stroke:1.5*game.uiScale,strokeColor:0x071b23});
        label.x=x;label.y=h*.88;
        label.text=(i+1)+(weapon?' · '+(weapon.tier+1):'');
        g.lineStyle(1,edge,.6).drawEllipse(x-1.3*r,y+.36*r,r*2.6,.94*r).lineStyle(0);
        for(const d of [-1,1]){
          g.lineStyle(1,edge,.9).beginFill(weapon?0x297565:0x234549)
            .moveTo(x,y+r).lineTo(x+d*.87*r,y+.75*r).lineTo(x+d*1.3*r,y+.2*r)
            .lineTo(x+d*.49*r,y+.39*r).lineTo(x,y+r).endFill().lineStyle(0);
        }
        g.beginFill(SEA).drawCircle(x,y-r*.22,r*.91).endFill();
        if(!weapon)continue;
        if(active && trade.merged && p<1)relic(g,weapon.kind,x-r*.48*(1-p),y-r*.15,r*.83);
        if(active){
          g.lineStyle(2.4,0xff665e).moveTo(x-r,y-r).lineTo(x-.42*r,y-1.6*r).lineTo(x+.39*r,y-1.46*r).lineTo(x+r,y-1.8*r).lineStyle(0);
        }
        relic(g,weapon.kind,x+(active?1-p:0)*r*.64,y-r*(.22+(active?1-p:0)),r*(.94+(active?.26*Math.sin(p*Math.PI):0)));
      }
      game.invalidate();
      if(p<1)anim=requestAnimationFrame(paint);
    };
    paint(start);
  };
}
