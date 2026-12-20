import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// Capsule footprint against static world-space bounds. Rebuild when scenery loads.
export function createMovement(camera, controls) {
  let speed=0, boxes=[];
  const radius=.28, height=1.68;
  const direction=new THREE.Vector3(), forward=new THREE.Vector3(), right=new THREE.Vector3();
  function rebuild(group) {
    group.updateMatrixWorld(true);
    boxes=[];
    group.traverse(o=>{
      if(!o.isMesh || !o.geometry || o.userData.noCollision) return;
      for(let p=o;p;p=p.parent) if(p.name==="architectural-finish") return;
      const b=new THREE.Box3().setFromObject(o);
      // Only solid objects intersecting the player's body; ignore floor and labels.
      if(b.isEmpty() || b.max.y<.15 || b.min.y>height || b.max.y<.35) return;
      if(o.geometry.type==="PlaneGeometry") return;
      boxes.push(b);
    });
    speed=0;
  }
  function blocked(x,z) {
    for(const b of boxes) {
      const nx=Math.max(b.min.x,Math.min(x,b.max.x));
      const nz=Math.max(b.min.z,Math.min(z,b.max.z));
      if((x-nx)**2+(z-nz)**2<radius**2) return true;
    }
    return false;
  }
  // If a spawn or a moving door leaves the player slightly intersecting a
  // collider, permit only steps that reduce the overlap until the player is free.
  function overlapDepth(x,z) {
    let depth=0;
    for(const b of boxes) {
      const left=b.min.x-radius,right=b.max.x+radius;
      const back=b.min.z-radius,front=b.max.z+radius;
      if(x>left&&x<right&&z>back&&z<front) {
        depth+=Math.min(x-left,right-x,z-back,front-z);
      }
    }
    return depth;
  }
  function canStep(nx,nz,ox,oz) {
    if(!blocked(nx,nz)) return true;
    return blocked(ox,oz)&&overlapDepth(nx,nz)<overlapDepth(ox,oz)-.0001;
  }
  function update(dt, keys) {
    const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);
    const r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
    camera.getWorldDirection(forward); forward.y=0; forward.normalize();
    right.crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();
    direction.copy(forward).multiplyScalar(f).addScaledVector(right,r);
    const moving=direction.lengthSq()>0;
    if(moving) direction.normalize();
    const target=moving?(keys.ShiftLeft||keys.ShiftRight?5.8:3.5):0;
    speed+= (target-speed)*(1-Math.exp(-dt*12));
    if(!moving) return;
    // Small substeps prevent tunnelling; axis separation allows wall sliding.
    const distance=speed*dt, steps=Math.max(1,Math.ceil(distance/.08));
    for(let i=0;i<steps;i++){
      const dx=direction.x*distance/steps, dz=direction.z*distance/steps;
      if(canStep(camera.position.x+dx,camera.position.z,camera.position.x,camera.position.z)) camera.position.x+=dx;
      if(canStep(camera.position.x,camera.position.z+dz,camera.position.x,camera.position.z)) camera.position.z+=dz;
    }
    camera.position.y=height;
  }
  return {rebuild,update,reset(){speed=0;},getColliderCount(){return boxes.length;}};
}
