import {createBitmapText,parseBitmapFont} from '@egret/engine/bitmapfont';

const characters='0123456789+−-×/ :';
const unsupported=/[^0123456789+−×/ :-]/;
const shadow=0x040c11;

// BrowserGame centres each glyph in a cell as wide as the widest sign.
// Keep tabular numerals and narrower separators on that same texture.
function counterFont({face,size,lineHeight,base,glyphs,pages}){
  const advances={' ': .28,':':.30,'/':.34,'-':.38,'+':.66,'−':.66,'×':.66};
  const chars=glyphs.map(g=>{
    const ch=String.fromCodePoint(g.id),xadvance=Math.round((advances[ch]??.59)*size);
    return {...g,width:ch===' '?0:g.width,xoffset:Math.round((xadvance-g.width)/2),xadvance};
  });
  return parseBitmapFont({info:{face,size},common:{lineHeight,base},pages,chars});
}

// One scope-owned page, one retained shadow/face pair per HUD slot.
// Loading it never delays the first frame. Until ready, soft() draws as usual.
export function battleNumbers(game,labels,sans){
  const {scope,browser}=game,slots=new Map();
  let atlas,frame=0;
  async function warm(){
    if(!browser?.createGlyphFont)return;
    const {font,pages}=await browser.createGlyphFont({
      characters,fontFamilies:sans.split(',').map(s=>s.trim()),fontSize:48,fontWeight:600,scope
    });
    if(scope.state==='open')atlas={font:counterFont(font),pages};
  }
  void warm().catch(()=>{}); // Unsupported fonts keep the original game.text path.

  function make(text,color){
    const line=scope.use(createBitmapText({...atlas,text,color}));
    line.display.touchEnabled=false;
    labels.addChild(line.display);
    return line;
  }
  function place(node,x,y,k,alpha){
    if(node.scaleX!==k)node.scaleX=node.scaleY=k;
    if(node.x!==x)node.x=x;
    if(node.y!==y)node.y=y;
    if(node.alpha!==alpha)node.alpha=alpha;
    if(!node.visible)node.visible=true;
  }
  function draw(key,text,x,y,size,color,opt={}){
    if(!atlas||scope.state!=='open'||labels.isDisposed||
       (opt.font??sans)!==sans||(opt.align??'center')!=='center'||(opt.weight??600)!==600)return false;
    text=String(text);
    if(!text||unsupported.test(text))return false;
    let slot=slots.get(key);
    if(!slot){
      slot={shade:make(text,shadow),face:make(text,color)};
      slots.set(key,slot);
    }
    const {shade,face}=slot,alpha=opt.alpha??1,k=size/atlas.font.size;
    slot.frame=frame;
    if(face.text!==text)shade.text=face.text=text;
    if(face.color!==color)face.color=color;
    // PlayText positions the alphabetic baseline at 1 em in a 1.25 em line.
    const left=x-face.width*k/2,top=y+size*.375-atlas.font.base*k;
    place(shade.display,left+1,top+1.65,k,alpha*.94);
    place(face.display,left,top,k,alpha);
    return true;
  }
  function end(){
    if(scope.state!=='open')return;
    for(const slot of slots.values()){
      if(slot.frame!==frame&&slot.face.display.visible)slot.shade.display.visible=slot.face.display.visible=false;
    }
  }
  return {begin(){frame++},draw,end};
}
