// Egret expands the long side of the design. Reserve space for both
// orientations, including a short landscape window after phone rotation.
// Never shrink the logical stage, hit areas or the canvas CSS rectangle.
export function overlayBudget({width,height},texture,viewport,compatibility=false){
 const edge=Math.min(texture,viewport[0],viewport[1]);
 const aspect=Math.max(1,width,height)/Math.max(1,Math.min(width,height));
 const longest=Math.max(1280,Math.ceil(720*aspect));
 const preferred=compatibility?1:2;
 return {edge,pixelRatio:Math.min(preferred,Math.floor(edge*100/longest)/100||edge/longest)};
}
