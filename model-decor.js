import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { FBXLoader } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/FBXLoader.js";

// Imported assets are fitted to a bounded space; original gameplay stays available
// if a file cannot be loaded. Models may require separate texture files.
export function addModel(parent, file, position, size, rotation=0, onReady=null) {
  const loader=new FBXLoader();
  loader.load(new URL("./assets/models/"+encodeURIComponent(file), import.meta.url).href, model=>{
    try {
      model.rotation.y=rotation;
      model.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(model);
      const dims=bounds.getSize(new THREE.Vector3());
      if(bounds.isEmpty() || !Number.isFinite(dims.length()) || dims.length()===0) return;
      const scale=Math.min(size[0]/Math.max(dims.x,.001),size[1]/Math.max(dims.y,.001),size[2]/Math.max(dims.z,.001));
      const holder=new THREE.Group();
      const center=bounds.getCenter(new THREE.Vector3());
      model.position.add(new THREE.Vector3(-center.x,-bounds.min.y,-center.z));
      holder.add(model);
      holder.scale.setScalar(scale);
      holder.position.set(...position);
      holder.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
      parent.add(holder);
      if(onReady) onReady(holder);
    } catch(e){console.warn("Model yerleştirilemedi:",file,e);}
  },undefined,e=>console.warn("Model yüklenemedi:",file,e));
}
