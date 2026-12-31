import {random,TAU} from './batch.mjs';
import {mineralSeam} from './volcanic-rock.mjs';

// The walkable radius is always the inner lip. Extend the silhouette down
// and out, cutting it back at real paths, phantoms and switchable bridges.
// Each shelf belongs to the existing solid batch, including its shadow.
const profiles={
  // width, rise, lobes, upper bed, scarp, toe
  2:[1.8,.6,7,0x4f857d,0x28474c,0x152a33],
  3:[1.5,.18,9,0xa96477,0x793b58,0x432136],
  4:[2.6,1.4,5,0xbe7543,0x9a432b,0x673124],
  5:[1.1,.66,4,0x52434a,0x392935,0x241f29],
  6:[1.87,.51,3,0x597f6c,0x376566,0x254655],
  7:[2.27,.89,8,0x796b70,0x4d4255,0x302736],
  8:[1.13,.19,8,0xc0cfc2,0xc79452,0x365262],
  9:[2.51,.64,5,0x657443,0x383f27,0x262922],
  10:[2.2,.82,6,0x95bdd4,0x395e92,0x213966]
};
export function shelf(b,chapter,i,n,r,at,clear){
  const [width,rise,freq,lip,scarp,base]=profiles[chapter],rng=random(1337+chapter*831+i*1069);
  const top=[],rim=[],below=[],foot=[];
  for(let j=0;j<n;j++){
    const a=j*TAU/n,s=Math.cos(a*freq),[x,,z]=at(a,r+.67,0);
    const free=clear(x,z,.64),formal=chapter===8||chapter===3;
    const wave=formal?.62+.32*s:.39+.19*s+.47*rng();
    const w=free?width*wave:.04;
    const h=free?rise*(formal?.6:.1+wave*rng())*(.85-.32*Math.sin(a)):-.13;
    top.push(at(a,r,-.018));
    rim.push(at(a,r+w*.37,h));
    below.push(at(a,r+w,h*.57-(formal?.19:.11+.21*rng())));
    foot.push(at(a,r+w*.75,-2.37));
  }
  const first=b.vertices;
  b.band(lip,rim,top);
  b.band(scarp,below,rim);
  b.band(base,foot,below);
  // The same fault crosses all three bands. Catch light on the rim and
  // shade the undercut without moving a single point on the playable edge.
  const kind=chapter===4?'sandstone':[2,5,7].includes(chapter)?'basalt':'granite';
  const seam=mineralSeam(kind,(chapter+i)%3);
  const relief=[[1.13,.97],[.77,1.08],[.58,.87]];
  for(let band=0;band<3;band++)for(let j=0;j<n;j++){
    const facet=seam[(j+i)%seam.length];
    let k=(first+4*(band*n+j))*3;
    for(let v=0;v<4;v++){
      const shade=facet*relief[band][v===0||v===3?0:1];
      b.tint[k++]*=shade;b.tint[k++]*=shade;b.tint[k++]*=shade;
    }
  }
}
