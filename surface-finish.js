// Shared procedural surface maps: subtle manufacturing grain, not baked lighting.
import * as THREE from "three";
function surface(kind){
  const n=256, canvas=document.createElement("canvas");canvas.width=canvas.height=n;
  const ctx=canvas.getContext("2d"), img=ctx.createImageData(n,n);
  let seed=kind==="metal"?71:kind==="floor"?113:29;
  function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
  const rows=Array.from({length:n},()=>rand());
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(y*n+x)*4;
    let v=kind==="metal"?220+rows[y]*24+rand()*8:kind==="floor"?219+rand()*30:231+rand()*18;
    img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);
  const tex=new THREE.CanvasTexture(canvas);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(2,2);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}
export function finishSurfaces(materials){
  const wall=surface("wall"), floor=surface("floor"), metal=surface("metal");
  for(const [mat,map] of [[materials.wall,wall],[materials.floor,floor],[materials.metal,metal],[materials.dark,metal],[materials.trim,metal]]){
    mat.map=map;mat.needsUpdate=true;
  }
  return {wall,floor,metal};
}
