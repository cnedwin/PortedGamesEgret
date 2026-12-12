// Pivots in the normalized local frame. +Z is forward, +Y up, +X the animal's left.
// Continuous masks avoid seams across UV islands. Limit influences to four per vertex.
function gate(a,b,v){
  const u=Math.min(1,Math.max(0,(v-a)/(b-a)));
  return u*u*(3-2*u);
}
export function skin(kind,pos,norm){
  const bones=[];
  function joint(name,parent,x,y,z){
    bones.push({name,parent:bones.findIndex(b=>b.name===parent),point:[x,y,z]});
  }
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  const angle=.398,c=Math.cos(angle),s=Math.sin(angle);
  for(const a of [pos,norm])for(let i=0;i<a.length;i+=3){
    const x=a[i],y=a[i+1],z=a[i+2];
    if(kind==='wing'){
      a[i]=z;a[i+1]=x*c+y*s;a[i+2]=y*c-x*s;
    }else{
      a[i]=-z;a[i+1]=y;a[i+2]=x;
    }
    if(a===pos)for(let k=0;k<3;k++){
      min[k]=Math.min(min[k],a[i+k]);max[k]=Math.max(max[k],a[i+k]);
    }
  }
  const center=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  const span=Math.max(...max.map((v,i)=>v-min[i]));
  const size=max.map((v,i)=>(v-min[i])/span);
  // Author pivots as a fraction of each actual source dimension.
  function pivot(name,parent,x,y,z){joint(name,parent,x*size[0],y*size[1],z*size[2])}
  const sides=[['Left',1],['Right',-1]];
  const turtle=kind==='turtle',wing=kind==='wing';
  const kui=kind==='kui';
  pivot('Body',null,0,kui?.445:.5,0);
  if(kui){
    pivot('Neck','Body',0,.59,.06);
    pivot('Head','Neck',0,.72,.229);
    pivot('Jaw','Head',0,.606,.292);
    pivot('Leg','Body',0,.418,0);
    pivot('Hoof','Leg',0,.156,.01);
    pivot('Mane','Neck',0,.744,-.12);
    pivot('DrumL','Body',.232,.659,-.09);
    pivot('DrumR','Body',-.232,.659,-.09);
  }else{
    pivot('Neck','Body',0,.53,turtle?.205:.125);
    pivot('Head','Neck',0,.55,turtle?.32:.276);
    pivot('Tail','Body',0,.47,turtle?-.21:-.09);
    pivot('TailTip','Tail',0,.39,turtle?-.35:-.29);
  }
  for(const [name,sign] of sides){
    if(turtle){
      pivot('Fore'+name,'Body',sign*.256,.363,.177);
      pivot('Hind'+name,'Body',sign*.26,.35,-.105);
    }else if(wing){
      pivot('Wing'+name,'Body',sign*.052,.54,.176);
      pivot('Tip'+name,'Wing'+name,sign*.236,.47,.164);
    }else if(kind==='fish')pivot('Fin'+name,'Body',sign*.277,.39,.145);
  }
  if(kind==='fish')pivot('Dorsal','Body',0,.741,.048);
  const ids=new Uint8Array(pos.length/3*4),weights=new Uint8Array(ids.length);
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<pos.length;i+=3){
    for(let k=0;k<3;k++){
      pos[i+k]=(pos[i+k]-center[k])/span;
      lo[k]=Math.min(lo[k],pos[i+k]);hi[k]=Math.max(hi[k],pos[i+k]);
    }
    const x=pos[i]/size[0],y=pos[i+1]/size[1],z=pos[i+2]/size[2];
    const side=x<0?'Right':'Left',w=Math.abs(x);
    const values={Body:1};
    function share(name,mix){
      for(const key of Object.keys(values))values[key]*=1-mix;
      values[name]=mix;
    }
    if(kui){
      const crest=gate(.44,.686,y);
      share('Neck',crest*gate(.35,.142,w));
      share('Mane',gate(.52,.695,y)*gate(.13,-.205,z));
      share(x>0?'DrumL':'DrumR',gate(.162,.275,w)*gate(.42,.553,y)*gate(.352,.148,z));
      const muzzle=gate(.31,.113,w)*gate(.098,.273,z);
      share('Head',muzzle*gate(.43,.59,y));
      share('Jaw',gate(.225,.399,z)*gate(.632,.56,y)*gate(.161,.077,w));
      share('Leg',gate(.476,.316,y));
      share('Hoof',gate(.198,.121,y));
    }else{
      share('Neck',gate(turtle?.18:.06,turtle?.34:.24,z)*(turtle?gate(.25,.105,w):1));
      share('Head',gate(turtle?.28:.21,turtle?.39:.32,z)*(turtle?gate(.26,.127,w):1));
      share('Tail',gate(turtle?-.17:-.052,turtle?-.29:-.214,z));
      share('TailTip',gate(turtle?-.298:-.218,turtle?-.423:-.356,z));
      if(turtle){
        const limb=gate(.432,.19,y)*gate(.107,.305,w);
        share((z>.047?'Fore':'Hind')+side,limb);
      }else if(wing){
        const inner=gate(.036,.117,w)*gate(-.236,-.025,z);
        share('Wing'+side,inner);
        share('Tip'+side,gate(.172,.317,w));
      }else if(kind==='fish'){
        share('Fin'+side,gate(.285,.441,w)*gate(.53,.275,y)*gate(-.065,.093,z)*gate(.36,.15,z));
        share('Dorsal',gate(.712,.912,y)*gate(.152,.055,w));
      }
    }
    const strongest=Object.entries(values).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
    const sum=strongest.reduce((acc,[,n])=>acc+n,0);
    let left=255;
    for(let j=0;j<strongest.length;j++){
      const [name,weight]=strongest[j],offset=i/3*4+j;
      ids[offset]=bones.findIndex(b=>b.name===name);
      weights[offset]=j===strongest.length-1?left:Math.min(left,Math.round(255*weight/sum));
      left-=weights[offset];
    }
  }
  return {bones,ids,weights,bounds:{min:lo,max:hi}};
}
