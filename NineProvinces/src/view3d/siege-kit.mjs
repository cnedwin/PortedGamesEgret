import {
  createBoxGeometry3D,
  createCylinderGeometry3D,
  createGeometryBuilder3D,
  createTorusGeometry3D
} from '@egret/engine/world3d';

export const SIEGE_COLORS = {
  timber: 0x73503b,
  darkWood: 0x4a3429,
  edgeWood: 0x957055,
  planks: [0x684a39, 0x76573e, 0x71513b, 0x815e42],
  iron: 0x414448,
  ironEdge: 0x77766d,
  bronze: 0x9b7349,
  rope: 0x90704b,
  linen: 0x88705a,
  hide: 0x644535,
  flag: 0xdecbae,
  flagTrim: 0x9b866e
};

const C=SIEGE_COLORS;
const metal=new Set([C.iron,C.ironEdge,C.bronze]);
const hide=new Set([C.linen,C.hide,C.rope]);
function finish(builder,parts){
  const g=builder.build(), uv=g.getAttribute('uv').data, color=g.getAttribute('color').data;
  let i=0;
  for(const {source,row,length,offset,dim,painted} of parts){
    // Use local coordinates before joining, so grain follows each plank
    // through its rotation. Separate UVs at each face keep the seams crisp.
    const coords=source.getAttribute('position').data;
    const axis=dim?dim.indexOf(Math.max(...dim)):0;
    const normal=dim&&source.getAttribute('normal').data;
    const a=(axis+1)%3,b=(axis+2)%3;
    for(let j=0;j<coords.length;j+=3,i++){
      let u=uv[2*i], v=uv[2*i+1];
      if(dim){
        const side=Math.abs(normal[j+a])>.5?b:a;
        if(Math.abs(normal[j+axis])<.5){u=coords[j+axis]+.5;v=coords[j+side]+.5;}
      }else if(row===0){[u,v]=[v,u];}
      // Leave the painted portion of the silk strip clear of the
      // randomised repeats used by the small faction-dyed pieces.
      uv[2*i]=row===3?(painted?4.5+u*151:168+u*81)/256:offset+u*length;
      if(row===0&&dim){
        const endGrain=Math.abs(normal[j+axis])>.5;
        const fade=(endGrain?.56:.86)*(.72+.28*v);
        for(let c=0;c<3;c++)color[3*i+c]*=fade;
      }
      uv[2*i+1]=(row*64+4.5+v*55)/256;
    }
  }
  return g;
}

const cube = createBoxGeometry3D();
const axleTurn = [0, 0, Math.PI / 2];
const wheelTurn = [0, Math.PI / 2, 0];

/** Bake all fixed surfaces and all faction-dyed cloth into two shared meshes. */
export function siegeBuilder(detail) {
  function layer(dyed) {
    const builder=createGeometryBuilder3D(), parts=[];
    return {
      add(source,opts,painted=false){
        const c=opts.color, row=dyed||painted?3:metal.has(c)?1:hide.has(c)?2:0;
        const dim=source===cube?opts.scale:null;
        const length=dim?Math.max(.27,Math.min(2,Math.max(...dim)*1.8)):1;
        parts.push({source,row,dim,length,painted,offset:(parts.length*.38197)%1});
        builder.add(source,opts);
      },
      build:()=>finish(builder,parts)
    };
  }
  const plain = layer(false);
  const coat = layer(true);
  let clothCount = 0;
  const block = (color, position, scale, rotation) => plain.add(cube, { color, position, scale, rotation });
  const cloth = (color, position, scale, rotation) => {
    clothCount++;
    return coat.add(cube, { color, position, scale, rotation });
  };

  function fabric(geometry,painted=false){
    if(painted) plain.add(geometry,{color:0x84684e},true);
    else {clothCount++;coat.add(geometry,{color:C.flag});}
  }

  function round(color, position, radiusTop, radiusBottom, height, radialSegments = 8, rotation) {
    const geometry = createCylinderGeometry3D({ radiusTop, radiusBottom, height, radialSegments });
    plain.add(geometry, { color, position, rotation });
  }

  function beam(color, from, to, width, depth = width) {
    const delta = to.map((n, i) => n - from[i]);
    const length = Math.hypot(...delta);
    const [x, y, z] = delta.map(n => n / length);
    const normal = Math.hypot(z, -x, 1 + y);
    const quaternion = normal > 1e-8 ? [z / normal, 0, -x / normal, (1 + y) / normal] : [1, 0, 0, 0];
    const position = to.map((n, i) => (n + from[i]) / 2);
    plain.add(cube, { color, position, scale: [width, length, depth], quaternion });
  }

  function wheel(axle, y, z, radius, side) {
    const { timber, darkWood, edgeWood, iron, bronze }=C;
    const rim=createTorusGeometry3D({radius:radius*.855,tube:radius*.145,radialSegments:4,
      tubularSegments:detail?16:12});
    plain.add(rim,{position:[axle,y,z],rotation:wheelTurn,scale:[1,1,1.56],color:iron});
    const spokes=detail?8:6;
    for(let i=0;i<spokes/2;i++){
      const angle=i*Math.PI*2/spokes;
      beam(i%2?timber:edgeWood,[axle,y-Math.cos(angle)*radius*.85,z-Math.sin(angle)*radius*.85],
        [axle,y+Math.cos(angle)*radius*.85,z+Math.sin(angle)*radius*.85],radius*.154);
    }
    round(darkWood,[axle,y,z],radius*.34,radius*.34,radius*.53,6,axleTurn);
    round(bronze,[axle+side*radius*.28,y,z],radius*.196,radius*.235,radius*.14,5,axleTurn);
  }
  function wheels(x,zOffsets,radius,separate=false){
    for(const z of zOffsets){
      round(C.darkWood,[0,radius,z],.031,.031,x*2,6,axleTurn);
      if(!separate)for(const side of [-1,1])wheel(side*x,radius,z,radius,side);
    }
  }

  // Moving timber/stone parts need no faction-cloth draw. Complete equipment
  // still returns its original two non-empty surfaces.
  return { block, round, beam, cloth, fabric, wheel, wheels, finish: () => ({ plain: plain.build(), coat: clothCount ? coat.build() : null }) };
}
