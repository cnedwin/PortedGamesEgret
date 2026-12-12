// Repack the embedded GLB texture buffers for the browser. Source mesh, PBR slots,
// skin weights and bind matrices stay intact. Run on macOS with the original
// Tripo rig, or pass --head to prepare its high-detail portrait before binding.
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const [, , source, output]=process.argv;
const raw=readFileSync(source), size=raw.readUInt32LE(12), meta=JSON.parse(raw.toString('utf8',20,20+size));
const bin=raw.subarray(28+size);
const head=process.argv.includes('--head');
if(meta.buffers.length!==1||(!head&&!meta.skins?.length)||meta.buffers[0].uri)throw Error('Invalid embedded model');
const aligned=(block,c=0)=>Buffer.concat([block,Buffer.alloc((4-block.length%4)%4,c)]);
const temp=mkdtempSync(join(tmpdir(),'wuzu-'));
const views=[];let cursor=0;
try{
  const albedo=meta.materials[0].pbrMetallicRoughness.baseColorTexture.index;
  for(const [i,v] of meta.bufferViews.entries()){
    const offset=v.byteOffset||0;
    let data=bin.subarray(offset,offset+v.byteLength);
    const image=meta.images.find(im=>im.bufferView===i);
    if(image){
      const isAlbedo=meta.images[meta.textures[albedo].source]===image;
      const file=join(temp,'source.'+(image.mimeType==='image/png'?'png':'jpg'));
      writeFileSync(file,data);
      const target=join(temp,'reduced.jpg');
      execFileSync('sips',['-Z',isAlbedo?'1536':'1024','-s','format','jpeg','-s','formatOptions',head?(isAlbedo?'94':'89'):(isAlbedo?'89':'84'),file,'--out',target]);
      data=readFileSync(target);
      image.mimeType='image/jpeg';
    }
    v.byteOffset=cursor;
    v.byteLength=data.length;
    const chunk=aligned(data);views.push(chunk);cursor+=chunk.length;
  }
  meta.buffers[0].byteLength=cursor;
  const json=aligned(Buffer.from(JSON.stringify(meta)),32),header=Buffer.from(raw.subarray(0,20)),chunk=Buffer.alloc(8);
  header.writeUInt32LE(28+json.length+cursor,8);header.writeUInt32LE(json.length,12);
  chunk.writeUInt32LE(cursor,0);chunk.write('BIN\0',4);
  const out=Buffer.concat([header,json,chunk,...views]);
  writeFileSync(output,out);
  console.log({source:raw.length,final:out.length,images:meta.images.length,joints:meta.skins?.[0]?.joints.length??0});
}finally{rmSync(temp,{recursive:true,force:true})}
