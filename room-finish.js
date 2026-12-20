import * as THREE from "three";
// Architectural detailing, kept separate from collision geometry.
export function dressRoom(group,m,sector){
  const details=new THREE.Group(); details.name="architectural-finish"; group.add(details);
  const panel=new THREE.MeshStandardMaterial({color:sector===1?0x46515a:sector===2?0x394956:0x514a42,roughness:.76,metalness:.22,map:m.wall.map});
  const seam=new THREE.MeshStandardMaterial({color:0x151c20,roughness:.9});
  const rubber=new THREE.MeshStandardMaterial({color:0x20272a,roughness:.96});
  const ceiling=new THREE.MeshStandardMaterial({color:0x343d43,roughness:.88,map:m.wall.map});
  function b(name,x,y,z,w,h,d,mat){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.name=name;o.position.set(x,y,z);o.receiveShadow=true;details.add(o);return o;}
  b("ceiling",0,4.48,0,18,.12,14,ceiling);
  // Modular wall cladding with recessed joints, service skirting and fasteners.
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const z=-5.9+i*1.95;
      b("wall panel",side*8.77,1.94,z,.08,3.35,1.87,panel);
      b("panel lower rail",side*8.69,.38,z,.09,.13,1.9,m.metal);
      b("panel upper rail",side*8.69,3.62,z,.09,.09,1.9,m.metal);
      for(const y of [.55,3.42])for(const dz of [-.82,.82]){
        const screw=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.025,8),m.trim);
        screw.rotation.z=Math.PI/2;screw.position.set(side*8.70,y,z+dz);details.add(screw);
      }
    }
    b("cable channel",side*8.57,3.88,0,.24,.18,13.3,m.dark);
  }
  // Floor expansion joints: thin and flush, not raised obstacles.
  for(let x=-7.5;x<9;x+=2.5)b("floor joint",x,.003,0,.018,.006,13.5,seam);
  for(let z=-5;z<7;z+=2.5)b("floor joint",0,.004,z,17.4,.006,.018,seam);
  // Ceiling acoustic tiles and recessed ventilation grilles.
  for(const x of [-5.2,5.2]){
    b("vent frame",x,4.32,2.7,1.5,.08,1.05,m.metal);
    b("vent recess",x,4.265,2.7,1.32,.025,.87,rubber);
    for(let j=0;j<8;j++)b("vent slat",x-.55+j*.155,4.24,2.7,.055,.035,.78,m.metal);
  }
  // Back wall panel joints and safety markings around the exit.
  for(const x of [-7.5,-5.7,-3.9,-2.1,2.1,3.9,5.7,7.5]){
    b("bulkhead panel",x,2,-6.78,1.68,3.55,.07,panel);
    b("bulkhead joint",x-.85,2,-6.73,.025,3.6,.025,seam);
  }
  for(const x of [-1.55,1.55]){
    b("door jamb trim",x,1.9,-6.65,.12,3.7,.12,m.metal);
    b("door threshold marking",x,.015,-5.9,.10,.012,1.5,m.amber);
  }
}
