// Four original brush skeletons. Each triplet is a point and nib width in a
// 100-unit em. The winding is computed here so the stamp scales like the UI.
const lettering = [
  [ // 锦
    [22,5,13,16,21,9,3,39,1],[14,23,6,37,18,9],[10,40,6,33,34,9],
    [3,58,5,36,50,10],[21,39,8,19,69,12,17,86,11,39,68,1],
    [65,4,12,54,20,3],[45,18,10,45,48,8],[45,20,6,88,14,11,85,43,9],
    [46,32,4,85,27,6],[45,46,6,86,41,6],[38,54,9,39,83,8],
    [39,58,6,93,50,11,91,80,10,78,74,1],[65,43,9,64,78,12,62,99,2]
  ],
  [ // 绣
    [24,6,12,15,23,10,6,37,8,27,30,1],[34,22,11,20,44,9,7,61,8,34,50,1],
    [4,83,12,20,74,8,35,64,1],[84,6,11,64,13,7,41,17,1],[34,31,5,91,22,8],
    [63,14,9,62,50,10],[59,26,8,47,41,6,30,53,1],[67,27,6,84,39,10,99,42,1],
    [39,56,6,77,49,9,73,65,8,94,61,10,86,87,10,81,93,8,68,81,1],
    [56,56,10,52,72,10,44,84,8,24,98,1]
  ],
  [ // 飞
    [3,22,5,32,18,10,54,15,12,49,35,11,49,56,11,55,72,12,68,83,13,86,89,13,91,69,1],
    [83,22,13,71,36,7,53,46,1],[52,44,5,71,50,10,86,62,1]
  ],
  [ // 车
    [7,30,7,52,22,9,94,17,8],[51,3,13,33,34,10,16,56,10,89,43,7],
    [3,76,6,45,68,10,99,62,8],[57,33,12,55,81,11,52,103,2]
  ]
];
export function polygon(g, vertices) {
  g.moveTo(vertices[0],vertices[1]);
  for(let i=2;i<vertices.length;i+=2)g.lineTo(vertices[i],vertices[i+1]);
  g.lineTo(vertices[0],vertices[1]).endFill();
}
function strokes(g, scale, lift, ink) {
  lettering.forEach((letter,i)=>{
    for(const p of letter){
      const left=[],right=[];
      for(let j=0;j<p.length;j+=3){
        const a=Math.max(0,j-3),b=Math.min(p.length-3,j+3);
        const dx=p[b]-p[a],dy=p[b+1]-p[a+1];
        const w=p[j+2]*.56 / Math.hypot(dx,dy);
        const x=16+i*97+p[j]-.18*p[j+1],y=p[j+1]+11+lift-i*2;
        left.push((x+dy*w)*scale,(y-dx*w)*scale);
        right.unshift((x-dy*w)*scale,(y+dx*w)*scale);
      }
      g.beginFill(ink);polygon(g,left.concat(right));
    }
  });
}
export function paintTitle(k,box) {
  const g=k.shape(box).graphics,s=box.width/418;
  // Lacquer dry-brush undersweep and a pair of gilded hairlines.
  for(const [c,p] of [
    [0xb32119,[-4,100,110,77,292,59,415,61,357,75,367,79,130,109,36,120,64,107]],
    [0xfb4f21,[37,105,189,88,344,76,273,91,105,100]],
    [0xf6b250,[111,119,263,96,385,89,220,107]],
    [0xffdf94,[24,113,157,102,71,113]]
  ]){g.beginFill(c);polygon(g,p.map(v=>v*s));}
  strokes(g,s,5,0x562119);
  strokes(g,s,2,0xe1a453);
  strokes(g,s,0,0xfff2d0);
  const x=396*s;
  g.beginFill(0xd73b22).drawRoundRect(x,1,23*s,38*s,4*s).endFill();
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)if((i+j)%2===0)
    g.beginFill(0xffe9b1).drawRect(x+(4+8*j)*s,(6+9*i)*s,8*s,9*s).endFill();
}

export function vignette(k,rect,wide){
  const g=k.shape(rect).graphics,w=rect.width,h=rect.height;
  const wash=(x,y,stops)=>g.beginLinearGradientFill(0,0,x,y,
    stops.map(([offset,alpha])=>({offset,color:0x011e24,alpha}))).drawRect(0,0,w,h).endFill();
  if(wide)wash(w,h*.06,[[0,.98],[.26,.86],[.44,.62],[.59,.06],[.85,0],[1,.04]]);
  wash(0,h,wide?[[0,.19],[.33,0],[.77,0],[1,.44]]:[[0,.9],[.19,.75],[.33,.02],[.6,0],[.76,.84],[1,.985]]);
}
