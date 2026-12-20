import * as THREE from "three";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const cache=new Map();
function load(file){
  if(!cache.has(file)){
    const ext=file.split(".").pop().toLowerCase();
    const loader=ext==="fbx"?new FBXLoader():["glb","gltf"].includes(ext)?new GLTFLoader():null;
    if(!loader)return Promise.reject(new Error("Desteklenmeyen model: "+file));
    const url=new URL("./assets/models/"+file.split("/").map(encodeURIComponent).join("/"),import.meta.url).href;
    cache.set(file,new Promise((resolve,reject)=>loader.load(url,data=>resolve(data.scene||data),undefined,reject)).catch(e=>{cache.delete(file);throw e;}));
  }
  return cache.get(file);
}
// Position is floor centre; size is the maximum bounding box in metres.
export function addModel(parent,file,position,size,rotation=0,onReady=null){
  if(typeof rotation==="function"){onReady=rotation;rotation=0;}
  return load(file).then(template=>{
    const model=template.clone(true), holder=new THREE.Group(), rotated=new THREE.Group();
    rotated.rotation.y=rotation;rotated.add(model);rotated.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(rotated), dims=bounds.getSize(new THREE.Vector3());
    if(bounds.isEmpty()||!Number.isFinite(dims.length())||dims.length()===0)throw new Error("Geçersiz model sınırları");
    const scale=Math.min(...size.map((v,i)=>v/Math.max(dims.getComponent(i),.001)));
    const center=bounds.getCenter(new THREE.Vector3());
    rotated.position.set(-center.x,-bounds.min.y,-center.z);
    holder.add(rotated);holder.scale.setScalar(scale);holder.position.set(...position);
    holder.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    parent.add(holder);if(onReady)onReady(holder);return holder;
  }).catch(e=>{console.warn("Model yüklenemedi:",file,e);return null;});
}
