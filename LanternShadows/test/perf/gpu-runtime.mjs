// SPDX-License-Identifier: Apache-2.0
// A WebGL2 diagnostic for rigid, one-bone region attachments. No game code imports this file.
(() => {
  'use strict';
  const modes = ['cpu-draw','cpu-batch','gpu-draw','gpu-instanced'];
  const orders = [[0,1,3,2],[1,2,0,3],[2,3,1,0],[3,0,2,1]];
  const vertex = gpu => `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec2 point;
layout(location=1) in vec2 uv;
uniform vec2 size;
out highp vec2 sampleUV;
${gpu ? `
layout(location=2) in uint bone;
uniform highp sampler2D palette;
uniform int first;
vec2 project() {
  ivec2 p=ivec2(int(bone)*3,first+gl_InstanceID);
  vec2 x=texelFetch(palette,p,0).rg;
  vec2 y=texelFetch(palette,p+ivec2(1,0),0).rg;
  vec2 origin=texelFetch(palette,p+ivec2(2,0),0).rg;
  return vec2(dot(x,point),dot(y,point))+origin;
}` : 'vec2 project(){return point;}'}
void main(){
  vec2 xy=project()/size;
  gl_Position=vec4(xy.x*2.0-1.0,1.0-xy.y*2.0,0.0,1.0);
  sampleUV=uv;
}`;
  const fragment=`#version 300 es
precision highp float;
in highp vec2 sampleUV;
uniform highp sampler2D atlas;
out vec4 pixel;
void main(){pixel=texture(atlas,sampleUV);}`;
  const now=()=>performance.now();
  const delay=()=>new Promise(resolve=>setTimeout(resolve,0));
  const sum=(rows,key)=>rows.reduce((n,row)=>n+row[key],0);
  const stats=values=>{
    const sorted=[...values].sort((a,b)=>a-b), n=sorted.length;
    return {mean:values.reduce((a,b)=>a+b)/n,median:(sorted[(n-1)>>1]+sorted[n>>1])/2,
      p90:sorted[Math.ceil(.90*n)-1],min:sorted[0],max:sorted.at(-1)};
  };
  function compare(reference,pixels) {
    let hash=2166136261,max=0,absolute=0,different=0,over1=0,over4=0,visible=0;
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+3]) visible++;
      let d=0;
      for(let c=0;c<4;c++){
        const value=pixels[i+c];
        const error=Math.abs(reference[i+c]-value);
        d=Math.max(d,error);
        absolute+=error;
        hash=Math.imul(hash^value,16777619);
      }
      if(d>0) different++;
      if(d>1) over1++;
      if(d>4) over4++;
      max=Math.max(max,d);
    }
    return {rgbaFnv1a32:(hash>>>0).toString(16).padStart(8,'0'),visible,different,over1,over4,max,absolute};
  }
  function setup(gl,fixture,image,dispose) {
    const {width,height,actors,frames,vertices,bones}=fixture.inputs;
    const check=stage=>{
      const error=gl.getError();
      if(error!==gl.NO_ERROR||gl.isContextLost()) throw Error(stage+' WebGL error '+error+' lost='+gl.isContextLost());
    };
    const own=(kind,...args)=>{
      const value=gl['create'+kind](...args);
      if(!value) throw Error(kind+' allocation failed');
      dispose.push(()=>gl['delete'+kind](value));
      return value;
    };
    const texture=(unit,format,w,h,filter)=>{
      gl.activeTexture(gl.TEXTURE0+unit);
      const id=own('Texture');
      gl.bindTexture(gl.TEXTURE_2D,id);
      gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      return id;
    };
    const fbo=own('Framebuffer');
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    const color=texture(0,gl.RGBA8,width,height,gl.NEAREST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Incomplete color target');
    texture(0,gl.RGBA8,image.naturalWidth,image.naturalHeight,gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,image);
    texture(1,gl.RG32F,bones*3,actors,gl.NEAREST);
    gl.viewport(0,0,width,height);
    gl.disable(gl.DITHER);
    gl.clearColor(0,0,0,0);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const shader=(kind,src)=>{
      const obj=own('Shader',kind);
      gl.shaderSource(obj,src);
      gl.compileShader(obj);
      if (!gl.getShaderParameter(obj,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(obj));
      return obj;
    };
    const frag=shader(gl.FRAGMENT_SHADER,fragment);
    const local=Float32Array.from(fixture.local), boneIds=Uint16Array.from(fixture.boneIds);
    const indexCount=fixture.indices.length;
    const geometry=gpu=>{
      const program=own('Program');
      gl.attachShader(program,frag);
      gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex(gpu)));
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.uniform2f(gl.getUniformLocation(program,'size'),width,height);
      gl.uniform1i(gl.getUniformLocation(program,'atlas'),0);
      if(gpu) gl.uniform1i(gl.getUniformLocation(program,'palette'),1);
      const first=gpu ? gl.getUniformLocation(program,'first') : null;
      const vao=own('VertexArray');
      gl.bindVertexArray(vao);
      const attribute=(location,data)=>{
        const buffer=own('Buffer');
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,data,typeof data==='number'?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
        gl.enableVertexAttribArray(location);
        if(location===2) gl.vertexAttribIPointer(location,1,gl.UNSIGNED_SHORT,0,0);
        else gl.vertexAttribPointer(location,2,gl.FLOAT,false,0,0);
        return buffer;
      };
      const copies=gpu?1:actors;
      const uv=new Float32Array(copies*vertices*2), indices=new Uint16Array(copies*indexCount);
      for(let i=0;i<copies;i++){
        uv.set(fixture.uv,i*vertices*2);
        for(let j=0;j<indexCount;j++) indices[i*indexCount+j]=fixture.indices[j]+i*vertices;
      }
      const xy=attribute(0,gpu?local:actors*vertices*8);
      attribute(1,uv);
      if(gpu) attribute(2,boneIds);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,own('Buffer'));
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      const staticBytes=uv.byteLength+indices.byteLength+(gpu?local.byteLength+boneIds.byteLength:0);
      return {vao,program,first,xy,staticBytes};
    };
    const cpu=geometry(false), gpu=geometry(true);
    const bytes=Uint8Array.from(atob(fixture.palette),s=>s.charCodeAt(0));
    const palettes=Array.from({length:frames},(_,f)=>new Float32Array(bytes.buffer,f*actors*bones*24,actors*bones*6));
    // Four passes amortize the coarse mobile clock. The palette stream is
    // already in its upload layout. Only CPU projection produces a new XY stream.
    const burstFrames=frames*4;
    const outputs=Array.from({length:burstFrames},()=>new Float32Array(actors*vertices*2));
    function expand(frame) {
      const matrices=palettes[frame%frames], output=outputs[frame];
      let index=0;
      for(let actor=0;actor<actors;actor++) {
        const base=actor*bones*6;
        for(let i=0;i<vertices;i++){
          const o=base+boneIds[i]*6,x=local[2*i],y=local[2*i+1];
          output[index++]=matrices[o]*x+matrices[o+1]*y+matrices[o+4];
          output[index++]=matrices[o+2]*x+matrices[o+3]*y+matrices[o+5];
        }
      }
    }
    function select(mode) {
      const program=mode<2?cpu:gpu;
      gl.useProgram(program.program);
      gl.bindVertexArray(program.vao);
      if(mode<2) gl.bindBuffer(gl.ARRAY_BUFFER,program.xy);
      else gl.uniform1i(gpu.first,0);
    }
    function draw(mode,frame) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if(mode<2){
        gl.bufferSubData(gl.ARRAY_BUFFER,0,outputs[frame]);
        if(mode===1) gl.drawElements(gl.TRIANGLES,actors*indexCount,gl.UNSIGNED_SHORT,0);
        else for(let i=0;i<actors;i++) gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_SHORT,2*i*indexCount);
      } else {
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,bones*3,actors,gl.RG,gl.FLOAT,palettes[frame%frames]);
        if(mode===3) gl.drawElementsInstanced(gl.TRIANGLES,indexCount,gl.UNSIGNED_SHORT,0,actors);
        else for(let i=0;i<actors;i++){
          gl.uniform1i(gpu.first,i);
          gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_SHORT,0);
        }
      }
    }
    const pixels=()=>new Uint8Array(width*height*4);
    function validate() {
      const ref=pixels(), sample=pixels(), gpuRef=pixels(), rows=[];
      for(let f=0;f<frames;f++){
        expand(f);
        for(let mode=0;mode<4;mode++){
          select(mode);
          draw(mode,f);
          const buffer=mode===0?ref:mode===2?gpuRef:sample;
          gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,buffer);
          check('validation '+f+' '+modes[mode]);
          const row={frame:f,mode:modes[mode],...compare(ref,buffer)};
          if(mode===3) row.vsGpuDraw=compare(gpuRef,sample).different;
          if(!row.visible) throw Error('Empty render target');
          rows.push(row);
        }
      }
      return rows;
    }
    const sync=new Uint8Array(4);
    function sample(mode,round,position) {
      const a=now();
      if(mode<2) for(let f=0;f<burstFrames;f++) expand(f);
      const b=now();
      select(mode);
      for(let f=0;f<burstFrames;f++) draw(mode,f);
      gl.flush();
      const c=now();
      gl.readPixels(width>>1,height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sync);
      const d=now();
      check('sample '+round+' '+modes[mode]);
      return {mode:modes[mode],round,position,frames:burstFrames,expandMs:mode<2?b-a:0,
        submitMs:c-b,syncMs:d-c,wallMs:d-a,clock:[a,b,c,d]};
    }
    const present=()=>{
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);
      gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      check('present');
    };
    check('setup');
    const work=modes.map((mode,i)=>({mode,drawCalls:i%2?1:actors,triangles:actors*indexCount/3,
      streamBytes:i<2?outputs[0].byteLength:palettes[0].byteLength,streamUploads:1,
      staticBytes:i<2?cpu.staticBytes:gpu.staticBytes,actorUniformUpdates:i===2?actors:0}));
    return {validate,sample,present,work};
  }
  let busy=false;
  globalThis.runGpu=async()=>{
    if(busy) throw Error('A diagnostic is running');
    busy=true;
    const start=now(), dispose=[];
    const report={ok:false,prototype:'Wukong single-bone region skinning',agent:navigator.userAgent,
      timing:'Precomputed Float32 bone matrices. CPU projects XY into reused buffers. Each burst submits every frame, flushes once, then reads one pixel. Submission can include driver stalls. Sync includes readback. Neither duration measures GPU time.',
      warmup:[],raw:[],comparison:{},summary:{}};
    const status=document.getElementById('status');
    try {
      const fixture=JSON.parse(document.getElementById('fixture').textContent);
      const {width,height,frames,atlasWidth,atlasHeight}=fixture.inputs;
      report.inputs=fixture.inputs;
      report.passesPerBurst=4;
      report.quantization='A zero elapsed interval is below time resolution. Compare total time across bursts.';
      const canvas=document.getElementById('stage');
      canvas.width=width;
      canvas.height=height;
      const image=new Image();
      image.src='data:image/png;base64,'+fixture.image;
      await image.decode();
      if(image.naturalWidth!==atlasWidth || image.naturalHeight!==atlasHeight) throw Error('Unexpected atlas dimensions');
      const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});
      if(!gl) throw Error('WebGL2 unavailable');
      const debug=gl.getExtension('WEBGL_debug_renderer_info');
      report.renderer=gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
      report.version=gl.getParameter(gl.VERSION);
      report.context=gl.getContextAttributes();
      report.vertexTextureUnits=gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS);
      const experiment=setup(gl,fixture,image,dispose);
      report.work=experiment.work;
      status.textContent='Wukong · Verifying pixels';
      report.pixels=experiment.validate();
      for (const mode of modes) {
        const records=report.pixels.filter(row=>row.mode===mode);
        const total=width*height*frames;
        report.comparison[mode]={total,different:sum(records,'different'),over1:sum(records,'over1'),
          over4:sum(records,'over4'),max:Math.max(...records.map(row=>row.max)),
          meanAbsoluteChannel:sum(records,'absolute')/(total*4)};
      }
      report.instancingMismatches=sum(report.pixels.filter(row=>row.mode===modes[3]),'vsGpuDraw');
      await delay();
      for(let round=-1;round<12;round++){
        const order=orders[round<0?0:round%orders.length];
        status.textContent=round<0?'Wukong · Warming up':'Wukong · Round '+(round+1)+' / 12';
        for(let pos=0;pos<order.length;pos++){
          const row=experiment.sample(order[pos],round,pos);
          (round<0?report.warmup:report.raw).push(row);
        }
        await delay();
      }
      for(const mode of modes){
        const rows=report.raw.filter(row=>row.mode===mode);
        const elapsed=key=>stats(rows.map(row=>row[key]/row.frames));
        report.summary[mode]={bursts:rows.length,frames:sum(rows,'frames'),expandMs:elapsed('expandMs'),
          submitMs:elapsed('submitMs'),syncMs:elapsed('syncMs'),wallMs:elapsed('wallMs'),
          cpuMs:stats(rows.map(row=>(row.expandMs+row.submitMs)/row.frames))};
      }
      experiment.present();
      report.ok=true;
      report.glError=gl.getError();
      if(report.glError || gl.isContextLost()) throw Error('WebGL context unavailable at completion');
      status.textContent='Wukong · Complete';
    } catch(error) {
      report.ok=false;
      report.error=String(error?.message||error);
      status.textContent=report.error;
    } finally {
      for(const release of dispose.reverse()){
        try { release(); } catch(error) { report.ok=false; report.cleanupError=String(error); }
      }
      report.wallMs=now()-start;
      busy=false;
    }
    return report;
  };
})();
