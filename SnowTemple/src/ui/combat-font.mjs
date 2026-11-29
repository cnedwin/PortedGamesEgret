// A retained finite glyph page for combat counters and captions. Text mesh
// geometry changes when a value changes; no per-frame raster/page upload.
import { createBitmapText, parseBitmapFont } from '@egret/engine/bitmapfont';
import { COMBAT_PAGE } from './combat-glyphs.mjs';

const {size,lineHeight,base,width,height,glyphs}=COMBAT_PAGE;
const font=parseBitmapFont({info:{face:'Snow Temple combat',size},common:{lineHeight,base,scaleW:width,scaleH:height},
  pages:['snow-combat.webp'],chars:glyphs.map(([id,x,y,width,height,xoffset,xadvance])=>({
    id,x,y,width,height,xoffset,yoffset:0,xadvance,page:0,
  }))});
const pageUrl=new URL('../../assets/fonts/snow-combat.webp',import.meta.url).href;
export const combatGlyphs=()=>glyphs.map(([id])=>String.fromCodePoint(id));

export async function createCombatFont(host){
  const page=await host.game.loadTexture(pageUrl),labels=[];
  let changes=0;
  function label(parent,text='',color=0xe9eef5){
    const mesh=host.scope.use(createBitmapText({font,pages:[page],text:String(text),color,fallback:'?',kerning:false}));
    parent.addChild(mesh.display);labels.push(mesh);
    let box,scale=1;
    function fit(){
      if(!box)return;
      const nominal=box.size/size;
      const maxWidth=box.wrap?Math.max(1,Math.floor(box.w/Math.max(.001,nominal))):undefined;
      if(mesh.maxWidth!==maxWidth)mesh.maxWidth=maxWidth;
      const textAlign=box.wrap?box.align:'left';if(mesh.align!==textAlign)mesh.align=textAlign;
      scale=Math.max(.001,Math.min(nominal,box.w/Math.max(1,mesh.width),box.h/Math.max(1,mesh.height)));
      mesh.display.scaleX=mesh.display.scaleY=scale;
      const renderedWidth=mesh.width*scale;
      mesh.display.x=box.align==='left'?box.x:box.align==='right'?box.x+box.w-renderedWidth:box.x+(box.w-renderedWidth)/2;
      mesh.display.y=box.y+(box.h-mesh.height*scale)/2;
    }
    return {
      root:mesh.display,get text(){return mesh.text;},get missing(){return mesh.layout.missing;},get renderedWidth(){return mesh.width*scale;},
      setText(value){const next=String(value??'');if(next!==mesh.text){mesh.text=next;changes++;fit();}},
      setColor(value){if(value!==mesh.color){mesh.color=value;changes++;}},
      rect(x,y,w,h,size,align='left',wrap=false){box={x,y,w:Math.max(1,w),h:Math.max(1,h),size,align,wrap};fit();},
      show(value){mesh.display.visible=Boolean(value);}
    };
  }
  return {label,info:()=>({glyphs:glyphs.length,pages:1,atlasWidth:width,atlasHeight:height,labels:labels.length,geometryChanges:changes,
    missing:labels.reduce((total,l)=>total+(l.display.visible?l.layout.missing:0),0)})};
}
