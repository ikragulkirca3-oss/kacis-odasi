import * as THREE from "three";
// Deterministic micro-surface maps: color grain, roughness and shallow relief.
function surface(kind){
  const n=256, canvas=document.createElement("canvas"), relief=document.createElement("canvas");
  canvas.width=canvas.height=relief.width=relief.height=n;
  const ctx=canvas.getContext("2d"), bctx=relief.getContext("2d");
  const img=ctx.createImageData(n,n), bump=bctx.createImageData(n,n);
  let seed=kind==="metal"?71:kind==="floor"?113:29;
  function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
  const rows=Array.from({length:n},()=>rand());
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(y*n+x)*4, noise=rand(), broad=Math.sin(x*Math.PI*8/n)*Math.cos(y*Math.PI*6/n);
    const v=kind==="metal"?211+rows[y]*30+noise*9:kind==="floor"?208+noise*31+broad*9:220+noise*18+broad*6;
    const h=kind==="metal"?90+rows[y]*65+noise*12:100+noise*42+broad*12;
    for(let k=0;k<3;k++){img.data[i+k]=v;bump.data[i+k]=h;}
    img.data[i+3]=bump.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);bctx.putImageData(bump,0,0);
  function texture(c,srgb){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;}
  return {map:texture(canvas,true),bump:texture(relief,false)};
}
export function finishSurfaces(materials){
  const wall=surface("wall"),floor=surface("floor"),metal=surface("metal");
  for(const [mat,s] of [[materials.wall,wall],[materials.floor,floor],[materials.metal,metal],[materials.dark,metal],[materials.trim,metal]]){
    mat.map=s.map;mat.bumpMap=s.bump;mat.bumpScale=.025;mat.needsUpdate=true;
  }
  return {wall,floor,metal};
}
