import * as THREE from "three";
import { finishSurfaces } from "./surface-finish.js";
const W=22,D=16;
const mat=(color,metalness=.2,roughness=.65,emissive=0)=>new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:emissive?1.2:0});
const textureMaps=finishSurfaces({wall:mat(0xffffff),floor:mat(0xffffff),metal:mat(0xffffff),dark:mat(0xffffff),trim:mat(0xffffff)});
function textured(m,kind,scale=.018){m.map=textureMaps[kind].map;m.bumpMap=textureMaps[kind].bump;m.bumpScale=scale;m.needsUpdate=true;return m;}
const palettes=[
 {wall:0xd9e0e1,floor:0x879397,metal:0x66747a,accent:0x55a8c8,glow:0x4bafdc},
 {wall:0x343b49,floor:0x252c38,metal:0x626b79,accent:0x6685bd,glow:0x6679d9},
 {wall:0x3a4145,floor:0x252b2e,metal:0x74716a,accent:0xe18a42,glow:0x49a9d6},
 {wall:0xd5dce0,floor:0x9ba9ae,metal:0x697980,accent:0x50b7c7,glow:0x53d2dc},
 {wall:0x222b39,floor:0x151e2b,metal:0x4b596c,accent:0x4779da,glow:0x438bff},
 {wall:0xd8e0db,floor:0x9ba9a4,metal:0x71847d,accent:0x65aa8e,glow:0x67d6b2},
 {wall:0x302c42,floor:0x1b1b2b,metal:0x77758a,accent:0x9878d4,glow:0x8d7bff},
 {wall:0x414143,floor:0x282a2c,metal:0x77716b,accent:0xd17a43,glow:0xe68a42},
 {wall:0x303944,floor:0x1b242d,metal:0x737f8c,accent:0xc85d65,glow:0x5b9bdf},
 {wall:0x303a42,floor:0x171f26,metal:0x92999b,accent:0xd4b46b,glow:0x64bde8}
];
const names=["GİRİŞ LABORATUVARI","KAYIP VERİLER ARŞİVİ","ENERJİ KONTROL MERKEZİ","GEOMETRİ LABORATUVARI","ŞİFRELEME MERKEZİ","DENEY VE ÖLÇÜM ODASI","OPTİK VE IŞIK ODASI","MEKANİK KONTROL ODASI","SON VERİ MERKEZİ","FİNAL ODASI"];
const codes=["A-01","B-02","C-03","D-04","E-05","F-06","G-07","H-08","I-09","J-10"];
function box(g,name,x,y,z,w,h,d,m,cast=true){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.name=name;o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;g.add(o);return o;}
function cyl(g,name,x,y,z,r,h,m,segments=24){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,segments),m);o.name=name;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function torus(g,x,y,z,r,t,m){const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,10,64),m);o.rotation.x=Math.PI/2;o.position.set(x,y,z);o.userData.spin=true;g.add(o);return o;}
function label(g,text,x,y,z,color="#eaf4f5"){const c=document.createElement("canvas");c.width=512;c.height=128;const q=c.getContext("2d");q.fillStyle="rgba(8,14,20,.88)";q.fillRect(0,0,512,128);q.strokeStyle="rgba(180,210,220,.5)";q.lineWidth=3;q.strokeRect(3,3,506,122);q.fillStyle=color;q.font="bold 34px monospace";q.textAlign="center";q.textBaseline="middle";q.fillText(text,256,65);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const o=new THREE.Mesh(new THREE.PlaneGeometry(2.3,.58),new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide}));o.position.set(x,y,z);o.rotation.x=-Math.PI/2;g.add(o);return o;}
export function buildRoom(index){
 const p=palettes[index],g=new THREE.Group(),colliders=[],interactables=[];
 const roomHeight=[4.5,6.8,5.2,5.6,4.1,4.6,6.0,5.0,5.8,7.4][index]||4.5;
 const wall=textured(mat(p.wall,.12,.8),"wall",.012),floor=textured(mat(index===0?0xb7c2c4:p.floor,.18,index===0?.38:.45),"floor",.02),metal=textured(mat(p.metal,.72,.34),"metal",.018),dark=textured(mat(0x171e24,.35,.72),"metal",.012),accent=mat(p.accent,.5,.3,p.glow),glow=new THREE.MeshStandardMaterial({color:p.glow,emissive:p.glow,emissiveIntensity:2.1,roughness:.22}),glass=new THREE.MeshPhysicalMaterial({color:p.glow,transparent:true,opacity:.18,roughness:.12,metalness:.3});
 box(g,"architectural floor",0,-.22,0,W,.4,D,floor);
 // Room 01 is a full-height cleanroom with a separate airlock entrance.
 if(index===0){
   const h=roomHeight,cy=h/2;
   box(g,"north wall left",-7,cy,-7.9,8,h,.35,wall);box(g,"north wall right",7,cy,-7.9,8,h,.35,wall);
   box(g,"north wall over security portal",0,(h+2.18)/2,-7.9,4.05,h-2.18,.35,wall);
   box(g,"south wall left",-6.8,cy,7.9,8.4,h,.35,wall);box(g,"south wall right",6.8,cy,7.9,8.4,h,.35,wall);
   box(g,"south airlock header",0,h-.18,7.9,5.2,.36,.35,metal);
   box(g,"west cleanroom wall",-10.9,cy,0,.35,h,D,wall);box(g,"east cleanroom wall",10.9,cy,0,.35,h,D,wall);
   box(g,"ceiling pressure seal",0,h-.05,0,W,.18,D,dark,false);
   for(const x of [-2.55,2.55]){box(g,"airlock vertical jamb",x,1.65,7.65,.12,3.3,.48,metal);box(g,"airlock sensor",x*.92,2.65,7.38,.12,.08,.08,glow,false);}
   box(g,"airlock lintel",0,3.28,7.65,5.2,.16,.48,metal);
   box(g,"airlock threshold",0,.035,7.45,4.8,.07,.9,metal,false);
 }else{
   box(g,"north wall left",-7,1,-7.9,8,2,.35,wall);box(g,"north wall right",7,1,-7.9,8,2,.35,wall);
   box(g,"south wall",0,1,7.9,W,2,.35,wall);box(g,"west wall",-10.9,1,0,.35,2,D,wall);box(g,"east wall",10.9,1,0,.35,2,D,wall);
 }
 for(const x of [-2,2])box(g,"door frame",x,1,-7.72,.16,2.15,.3,metal);
 box(g,"door header",0,2.08,-7.72,4.15,.18,.3,metal);
 box(g,"exit indicator",0,1.88,-7.48,1.8,.08,.05,glow,false);
 label(g,codes[index]+" / RESEARCH WING",0,index===0?.025:2.04,7.45);
 // architectural ceiling beams and floor panel joints
 for(let x=-9;x<=9;x+=3)box(g,"ceiling beam",x,roomHeight-.22,0,.11,.16,15,metal,false);
 for(let z=-6;z<=6;z+=2)box(g,"floor expansion joint",0,-.008,z,21,.012,.018,dark,false);
 // wall light rails
 for(const side of [-1,1]){box(g,"wall light rail",side*10.68,1.78,0,.045,.055,12,glow,false);for(let z=-5;z<=5;z+=2)box(g,"wall panel seam",side*10.68,.75,z,.045,.035,.025,metal,false);}
 const amb=new THREE.HemisphereLight(0xe4f0ff,0x28313a,index===0?1.05:(index===1||index===4||index===6?1.0:1.45));g.add(amb);
 const key=new THREE.DirectionalLight(0xf1f6ff,index===0?1.35:(index===6?1.1:1.8));key.position.set(-5,12,7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-13;key.shadow.camera.right=13;key.shadow.camera.top=11;key.shadow.camera.bottom=-11;g.add(key);
 for(const [x,z] of [[-7,-5],[7,-5],[-7,5],[7,5]]){const l=new THREE.PointLight(p.glow,index===0?0.28:(index===6?1.2:0.65),index===0?9:7,2);l.position.set(x,2.2,z);g.add(l);}
 function prop(name,x,z,w,d,h=1.2,m=metal){box(g,name,x,h/2,z,w,h,d,m);colliders.push({x,z,w,d});}
 function interactive(id,title,x,z,style="console"){
   const root=new THREE.Group();root.position.set(x,0,z);root.userData={interactId:id,label:title};g.add(root);
   if(style==="terminal"){
     box(root,"terminal pedestal",0,.55,0,1.5,1.1,1,dark);box(root,"terminal bezel",0,1.22,.24,1.3,.72,.13,metal);
     box(root,"terminal glass",0,1.23,.315,1.12,.55,.025,glow);
     box(root,"keypad",0,.92,.32,.85,.12,.12,metal);
   }else if(style==="machine"){
     box(root,"machine base",0,.45,0,1.8,.9,1.5,dark);cyl(root,"mechanism",0,1.25,0,.62,.8,metal,32);torus(root,0,1.68,0,.66,.07,glow);cyl(root,"control hub",0,1.72,0,.18,.12,accent);
   }else if(style==="tank"){
     cyl(root,"mixing vessel",0,1,0,.62,1.8,glass,32);cyl(root,"tank collar",0,1.85,0,.69,.12,metal);cyl(root,"tank foot",0,.12,0,.72,.2,metal);box(root,"level display",.72,1.2,0,.12,.65,.15,glow);
   }else if(style==="door"){
     const left=box(root,"sliding security leaf left",-.52,1,0,1.02,2,.2,metal),right=box(root,"sliding security leaf right",.52,1,0,1.02,2,.2,metal);
     box(root,"door warning stripe",0,1.8,.13,1.7,.08,.05,glow);
     box(root,"door status",0,1.35,.14,.16,.16,.05,mat(0xc84e4e,.2,.3,0xc84e4e));
     root.userData.doorLeaves=[left,right];
   }else if(style==="mirror"){
     box(root,"optical pedestal",0,.35,0,1.2,.7,.8,dark);box(root,"mirror assembly",0,1.55,0,.18,2.2,1.55,glass);box(root,"mirror edge",0,1.55,.79,.25,2.3,.06,metal);
   }else if(style==="lever"){
     box(root,"control plinth",0,.45,0,1.3,.9,1.1,dark);cyl(root,"lever pivot",0,1,0,.2,.22,metal);const arm=box(root,"mechanical lever",0,1.52,0,.12,1.1,.12,accent);arm.rotation.z=-.38;
   }else{
     box(root,"control plinth",0,.48,0,1.6,.96,1.2,dark);box(root,"control face",0,1.12,.34,1.4,.36,.12,metal);box(root,"status glass",0,1.14,.42,1.12,.2,.025,glow);
   }
   const sign=label(root,title,0,2.25,0);if(index===0&&(id==="puzzle-0"||id==="note-0")){sign.rotation.x=0;sign.position.set(0,2.2,.55);}root.userData.hitRadius=1.65;interactables.push(root);colliders.push({x,z,w:1.55,d:1.3});return root;
 }
 // Room-specific furnishing and machinery; each layout has a different silhouette.
 if(index===0){
   const porcelain=mat(0xe7eceb,.22,.32),whitePanel=mat(0xf4f6f4,.12,.38),brushed=mat(0x8d9a9e,.78,.29),graphite=mat(0x27343a,.55,.48);
   const glassClear=new THREE.MeshPhysicalMaterial({color:0xdceaf0,metalness:.18,roughness:.12,transparent:true,opacity:.19,clearcoat:1,clearcoatRoughness:.08});
   const screen=new THREE.MeshStandardMaterial({color:0x10232b,emissive:0x183f4b,emissiveIntensity:.55,roughness:.28});
   const trim=mat(0xb7c3c5,.72,.3),softGlow=new THREE.MeshStandardMaterial({color:0xc9e8f1,emissive:0x9ccbd9,emissiveIntensity:1.15,roughness:.3});
   // Floor circulation, threshold and a low-profile central instrument dais.
   box(g,"airlock floor inset",0,-.005,5.6,4.7,.025,2.5,trim,false);
   for(const x of [-1.85,1.85])box(g,"entry guide light",x,.012,5.5,.035,.025,2.1,softGlow,false);
   for(const x of [-5.25,5.25]){box(g,"laboratory circulation inlay",x,.008,-.2,.055,.018,12,trim,false);box(g,"floor safety border",x*1.06,.009,-.2,.018,.02,12,softGlow,false);}
   for(const z of [-6.4,-4.2,3.4,5.2])box(g,"floor expansion seam",0,.006,z,20,.012,.018,trim,false);
   box(g,"central instrument dais",0,.075,-1.45,4.75,.15,4.15,porcelain);
   box(g,"dais brushed perimeter",0,.16,-1.45,4.55,.045,brushed,false);
   // Custom glass cell-analysis chamber and its sealed instrument core.
   box(g,"research unit lower plinth",0,.43,-1.45,3.72,.48,graphite);
   box(g,"research unit porcelain fascia",0,.69,-1.45,3.58,.12,whitePanel);
   for(const x of [-1.63,1.63])for(const z of [-2.62,-.28]){
     box(g,"research chamber structural upright",x,1.55,z,.13,2.05,.13,brushed);
     box(g,"upright status filament",x*.99,1.58,z+.075,.035,1.55,.025,softGlow,false);
   }
   box(g,"research chamber left glass",-1.63,1.55,-1.45,.045,1.78,2.22,glassClear);
   box(g,"research chamber right glass",1.63,1.55,-1.45,.045,1.78,2.22,glassClear);
   box(g,"research chamber rear glass",0,1.55,-2.62,3.22,1.78,.045,glassClear);
   box(g,"research chamber front glass",0,1.55,-.28,3.22,1.78,.045,glassClear);
   box(g,"chamber upper frame",0,2.52,-1.45,3.48,.12,2.48,brushed);
   box(g,"chamber lower seal",0,.69,-1.45,3.48,.1,2.48,trim);
   cyl(g,"cell analysis vessel",0,1.35,-1.45,.56,1.18,glassClear,40);
   cyl(g,"vessel lower collar",0,.82,-1.45,.63,.12,brushed,40);
   cyl(g,"vessel upper collar",0,1.95,-1.45,.62,.12,brushed,40);
   cyl(g,"specimen carrier",0,1.04,-1.45,.31,.08,softGlow,32);
   cyl(g,"analysis spindle",0,1.47,-1.45,.075,.85,trim,20);
   for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
     const x=Math.cos(a)*.86,z=-1.45+Math.sin(a)*.86;
     cyl(g,"sample cartridge",x,1.12,z,.11,.36,porcelain,16);
     cyl(g,"sample cartridge cap",x,1.32,z,.12,.055,softGlow,16);
   }
   box(g,"chamber data screen",0,1.25,-.205,1.05,.48,.045,screen,false);
   box(g,"chamber screen frame",0,1.25,-.235,1.16,.58,.05,brushed,false);
   // Glass partitions create two research bays while leaving wide access gaps.
   for(const x of [-5.25,5.25]){
     for(const z of [-4.85,2.55]){
       box(g,"cleanroom glass partition",x,1.52,z,.075,2.9,4.35,glassClear);
       for(const zz of [z-2.12,z+2.12])box(g,"partition aluminium stile",x,1.52,zz,.12,2.96,.12,brushed);
       box(g,"partition top rail",x,2.98,z,.12,.1,4.35,brushed);
     }
     box(g,"partition doorway jamb front",x,1.4,-2.58,.12,2.8,.12,brushed);
     box(g,"partition doorway jamb rear",x,1.4,.28,.12,2.8,.12,brushed);
     box(g,"partition doorway header",x,2.82,-1.15,.14,.12,2.95,brushed);
   }
   // Two functional work bays with storage drawers and precision readouts.
   for(const side of [-1,1]){
     const x=side*7.7;
     box(g,"integrated laboratory worktop",x,1.02,-2.7,2.15,.12,5.25,porcelain);
     box(g,"worktop metal nosing",x,1.0,-2.7,2.19,.045,brushed,false);
     for(const z of [-4.45,-2.7,-.95]){
       box(g,"sealed instrument drawer",x,.68,z,1.9,.52,1.25,whitePanel);
       box(g,"drawer pull",x,.69,z+.64,.52,.045,.035,brushed,false);
     }
     for(const xx of [x-.88,x+.88])box(g,"workbench support",xx,.43,-2.7,.12,.82,.12,brushed);
     for(const z of [-4.25,-2.7,-1.15]){
       box(g,"bench instrument dock",x,1.13,z,.82,.1,.65,graphite);
       box(g,"instrument display glass",x,1.34,z+.02,.58,.32,.045,screen,false);
       box(g,"instrument status line",x,1.54,z+.02,.42,.025,.035,softGlow,false);
     }
   }
   // Flush wall-service panels and secure specimen storage.
   for(const side of [-1,1]){
     const x=side*10.55;
     for(const z of [-5.2,-2.6,0,2.6,5.2]){
       box(g,"flush wall service panel",x,1.65,z,.16,1.65,1.9,graphite);
       box(g,"service panel inset",x-side*.095,1.68,z,.035,1.22,1.48,porcelain,false);
       for(let k=0;k<3;k++)box(g,"service panel indicator",x-side*.12,1.32,z-.42+k*.42,.025,.035,.12,softGlow,false);
     }
   }
   for(const z of [-5.7,-4.35,3.1]){
     box(g,"rear specimen storage cabinet",-8.95,1.1,z,1.15,2.1,1.35,whitePanel);
     box(g,"cabinet glazing",-8.95,1.22,z-.69,.94,1.35,.035,glassClear);
     for(let y=.72;y<1.8;y+=.38)box(g,"specimen storage shelf",-8.95,y,z,.94,.035,1.12,brushed,false);
   }
   // Ceiling ventilation trunks, service raceways and recessed diffused luminaires.
   for(const x of [-8.4,8.4]){
     box(g,"ceiling ventilation trunk",x,4.05,-.6,.62,.36,13,dark,false);
     for(let z=-6;z<=5;z+=1.1)box(g,"ventilation grille",x,4.05,z,.48,.035,.34,brushed,false);
     box(g,"overhead cable raceway",x*.78,4.24,-.6,.12,.1,13,brushed,false);
   }
   for(const x of [-6.5,-2.2,2.2,6.5]){
     box(g,"recessed ceiling light housing",x,4.31,-.55,1.12,.08,10.8,graphite,false);
     box(g,"diffused ceiling light panel",x,4.24,-.55,.92,.025,10.35,softGlow,false);
   }
   for(const z of [-6.6,6.3])box(g,"ceiling cross service beam",0,4.25,z,19,.16,.22,brushed,false);
   for(const [x,z] of [[-6.5,-.6],[0,-.6],[6.5,-.6]]){
     const taskLight=new THREE.PointLight(0xeaf4f7,.42,8,2);taskLight.position.set(x,4.02,z);g.add(taskLight);
   }
   const coreLight=new THREE.PointLight(0x9ccbd9,.34,4,2);coreLight.position.set(0,2.35,-1.45);g.add(coreLight);
   // The first-room equation console is integrated into the right control bay.
   box(g,"security console wall backing",8.25,1.65,-.17,1.95,2.4,.18,graphite);
   box(g,"security console display recess",8.25,1.83,-.055,1.7,1.18,.045,screen,false);
   box(g,"security console bezel",8.25,1.83,-.015,1.86,1.34,.06,brushed,false);
   for(const x of [7.7,8.25,8.8])box(g,"security console status key",x,1.12,.04,.12,.12,.08,softGlow,false);
   interactive("puzzle-0","GÜVENLİK KONSOLU",8.25,.42,"terminal");
   // Separate wall-mounted research log station in the left bay.
   box(g,"research log wall backing",-8.1,1.55,-.17,1.95,1.9,.18,graphite);
   box(g,"research log display",-8.1,1.68,-.055,1.55,1.15,.045,screen,false);
   interactive("note-0","ARAŞTIRMA DOSYASI",-8.1,.42,"console");
   for(const x of [-2.2,2.2])box(g,"north portal sensor column",x,1.25,-7.55,.16,2.5,.22,brushed);
   box(g,"north portal security scanner",0,2.28,-7.5,3.8,.16,.24,graphite,false);
   box(g,"portal scan line",0,2.18,-7.34,3.3,.025,.035,softGlow,false);
 }else if(index===1){
   for(const x of [-8,-5,5,8]){prop("archive shelving",x,0,1.3,13,2.65,metal);for(let z=-5.2;z<=5;z+=1.7)box(g,"archive drawer",x,1.05,z,1.18,.13,.85,accent);}
   prop("archive worktable",0,1,5.5,2.1,.95,wall);for(let x=-1.7;x<=1.7;x+=.85)box(g,"document stack",x,.65,1,.58,.35,.9,mat(0xb6aa91,.05,.95));
   for(let z=-5;z<=5;z+=2.5){box(g,"data screen",0,2.2,z,2.4,1.1,.12,glow);}
   interactive("puzzle-1","ÖLÇÜM PANELİ",0,-2,"terminal");interactive("note-1","KAYIP KAYIT",-8,-6,"console");
 }else if(index===2){
   cyl(g,"main generator",0,1.35,0,2.1,2.5,dark,48);const core=cyl(g,"reactor core",0,1.35,0,1.35,2.3,glass,48);core.userData.spin=true;for(let r=1.55;r<2.1;r+=.25)torus(g,0,1.2,0,r,.07,glow);
   for(const [x,z] of [[-6,-4],[6,-4],[-6,4],[6,4]]){cyl(g,"power cell",x,.9,z,.65,1.8,metal);cyl(g,"cell cap",x,1.85,z,.7,.12,accent);box(g,"power cable",x/2,.08,z/2,Math.abs(x),.08,.08,glow,false);}
   for(const x of [-9,9])prop("power distribution bank",x,0,1.2,8,2.5,metal);
   interactive("puzzle-2","ENERJİ HÜCRE YUVASI",0,-5,"machine");interactive("note-2","ARIZA RAPORU",-8,-6,"console");
 }else if(index===3){
   cyl(g,"geometric test dais",0,.18,0,3.1,.36,metal,6);cyl(g,"inner geometry plate",0,.4,0,2.5,.12,glass,6);
   for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const x=Math.cos(a)*3.8,z=Math.sin(a)*3.8;const beam=box(g,"laser gantry",x,1.2,z,.22,2.4,1.3,metal);beam.rotation.y=-a;const l=new THREE.PointLight(p.glow,.8,5);l.position.set(x,2,z);g.add(l);}
   for(const [x,z] of [[-8,-5],[8,-5],[-8,5],[8,5]]){cyl(g,"optical sensor",x,.75,z,.48,1.5,accent);cyl(g,"sensor lens",x,1.55,z,.27,.08,glow);}
   interactive("puzzle-3","LAZER ÖLÇÜM PANELİ",0,-5,"terminal");interactive("note-3","GEOMETRİ RAPORU",-8,-6,"console");
 }else if(index===4){
   for(const x of [-7,-3,3,7]){prop("server cabinet",x,0,1.5,11,2.8,dark);for(let z=-4.8;z<=4.8;z+=1.1){box(g,"server vent",x,1.5,z,1.3,.06,.08,metal);for(let k=0;k<4;k++)box(g,"server status LED",x-.42+k*.28,1.72,z,.07,.07,.05,glow,false);}}
   prop("cybersecurity command desk",0,1,5.6,2.2,1.1,metal);for(let x=-2;x<=2;x+=1)box(g,"monitor array",x,1.9,0,.82,.9,.08,glow);
   interactive("puzzle-4","ŞİFRELEME TERMINALİ",0,-4,"terminal");interactive("note-4","SİSTEM GÜNLÜĞÜ",-9,-6,"console");
 }else if(index===5){
   for(const x of [-7,-3,3,7]){cyl(g,"bioreactor tank",x,1.45,-1,.85,2.8,glass,32);cyl(g,"tank lid",x,2.9,-1,.94,.16,metal);cyl(g,"tank base",x,.08,-1,1,.16,metal);box(g,"tank level",x+.95,1.4,-1,.12,1.5,.12,glow);}
   for(const z of [-4,3]){prop("wet laboratory bench",0,z,7.8,1.1,1.05,wall);for(let x=-3;x<=3;x+=1.5)cyl(g,"measuring flask",x,.95,z,.22,.7,glass,16);}
   for(const x of [-8,8]){cyl(g,"mixing vessel",x,1.25,4,.72,2.4,metal);torus(g,x,1.5,4,.75,.07,glow);}
   interactive("puzzle-5","KARIŞIM DOZAJ KONTROLÜ",0,0,"tank");interactive("note-5","DENEY PROTOKOLÜ",-9,-6,"console");
 }else if(index===6){
   for(const [x,z,a] of [[-6,-3,.25],[0,0,-.25],[6,3,.3]]){const m=box(g,"large optical mirror",x,1.5,z,.22,3.0,3.2,glass);m.rotation.y=a;box(g,"mirror support",x,.35,z,.6,.7,3.4,metal);}
   cyl(g,"laser emitter",-8,1.1,5.8,.5,1.6,dark);cyl(g,"laser aperture",-8,1.2,5.52,.28,.08,glow);
   cyl(g,"beam receiver",0,1.1,-6,.65,1.7,metal);cyl(g,"receiver lens",0,2,-6,.38,.08,glow);
   const path=[[-8,5.3],[ -6,-3],[6,3],[0,-5.8]];
   for(let i=0;i<path.length-1;i++){const a=new THREE.Vector3(path[i][0],.11,path[i][1]),b=new THREE.Vector3(path[i+1][0],.11,path[i+1][1]),dir=b.clone().sub(a),beam=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,dir.length(),8),glow);beam.position.copy(a.add(b).multiplyScalar(.5));beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());beam.userData.pulse=true;g.add(beam);}
   for(const x of [-8,8])prop("angle calibration console",x,0,1.1,2,1.1,metal);
   interactive("puzzle-6","AYNA AÇI KONTROLÜ",8,-4,"mirror");interactive("note-6","OPTİK NOTLAR",-9,-6,"console");
 }else if(index===7){
   for(const [x,z,r] of [[-6,-3,1.25],[0,0,2],[6,3,1.25]]){const gear=cyl(g,"industrial gear",x,.75,z,r,.3,metal,12);gear.userData.spin=true;torus(g,x,.95,z,r*.72,.07,accent);for(let i=0;i<12;i++){const a=i*Math.PI/6;const tooth=box(g,"gear tooth",x+Math.cos(a)*r,.78,z+Math.sin(a)*r,.32,.32,.42,metal);tooth.rotation.y=-a;}}
   for(const x of [-8,8]){prop("hydraulic assembly",x,0,1.4,5,2.4,dark);cyl(g,"hydraulic piston",x,1.8,0,.22,2.5,accent);}
   box(g,"mechanical rail",-0,0.15,-5,13,.3,.4,metal);
   interactive("puzzle-7","MEKANİK KOL KONTROLLERİ",8,5,"lever");interactive("note-7","BAKIM RAPORU",-9,-6,"console");
 }else if(index===8){
   cyl(g,"central data platform",0,.22,0,3.8,.44,metal,64);for(const r of [2.7,3.2,4.2])torus(g,0,.48,0,r,.06,glow);
   for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.cos(a)*6,z=Math.sin(a)*6;box(g,"panoramic data screen",x,1.55,z,1.8,2.3,.14,glow).rotation.y=-a;}
   for(const x of [-8,-4,4,8])prop("security console",x,0,1.5,2.2,1.1,dark);
   interactive("puzzle-8","GÜVENLİK OLASILIK PANELİ",0,-5,"terminal");interactive("note-8","GÜVENLİK RAPORU",-9,-6,"console");
 }else{
   cyl(g,"final control dais",0,.18,0,4.8,.36,metal,64);for(const r of [3.4,4.2,5])torus(g,0,.42,0,r,.085,glow);
   cyl(g,"master core",0,1.55,0,1.45,2.7,glass,48);cyl(g,"core cap",0,2.95,0,1.6,.18,accent);
   for(const [x,z] of [[-7,-5],[7,-5],[-7,5],[7,5]]){cyl(g,"control pylon",x,1.3,z,.7,2.5,dark);box(g,"pylon display",x,1.55,z+.38,.8,.65,.06,glow);}
   for(const x of [-8,-4,4,8])box(g,"final panoramic display",x,2.3,-7.45,3.2,1.3,.08,glow);
   interactive("puzzle-9","ANA KONTROL PANELİ",0,-5,"terminal");interactive("note-9","SON ARAŞTIRMA KAYDI",-9,-6,"console");
 }

 // Distinct architectural signatures: room-specific silhouettes, overhead systems and spatial framing.
 if(index===0){
   box(g,"sterile ceiling canopy",0,3.55,-1,9.5,.16,4.2,metal,false);
   for(const x of [-4.4,4.4]){box(g,"glass cleanroom mullion",x,1.65,-1,.08,3.1,4.4,glass,false);box(g,"cleanroom status strip",x,3.28,-1,.12,.08,4.5,glow,false);}
 }else if(index===1){
   for(const x of [-9,9]){box(g,"archive gantry column",x,2.1,0,.22,4.1,.22,metal);box(g,"archive upper bridge",x,3.95,0,1.6,.16,13,metal,false);}
   for(const z of [-5.5,5.5])box(g,"archive vault lintel",0,3.65,z,17,.22,.28,accent,false);
 }else if(index===2){
   for(const x of [-8.8,8.8]){cyl(g,"cooling stack",x,2.1,-1,.48,4.2,metal,24);cyl(g,"cooling stack rim",x,4.22,-1,.58,.16,accent,24);}
   for(const z of [-5.4,5.4])box(g,"power bus overhead",0,3.55,z,18,.24,.32,dark,false);
   for(const x of [-6,6])for(const z of [-4,4])cyl(g,"pressure conduit",x,3.25,z,.12,8,accent,16);
 }else if(index===3){
   for(let i=0;i<3;i++){const x=-6+i*6;const arch=box(g,"geometric calibration arch",x,2.15,-.5,.16,4.3,5.4,metal,false);arch.rotation.y=i*.12;}
   for(const x of [-8,8]){cyl(g,"geometric plinth",x,.18,0,1.25,.36,glass,6);cyl(g,"survey beacon",x,1.55,0,.18,2.7,accent,12);}
 }else if(index===4){
   for(const x of [-8.7,8.7]){box(g,"server cable spine",x,3.35,0,.34,.28,14,dark,false);for(let z=-5;z<=5;z+=2)box(g,"server spine indicator",x,3.12,z,.38,.08,.18,glow,false);}
   for(const z of [-6.2,6.2])box(g,"data hall header",0,3.65,z,18,.18,.24,metal,false);
 }else if(index===5){
   for(const x of [-8.8,8.8]){box(g,"biocontainment glass wall",x,1.65,0,.12,3.2,9,glass,false);for(const z of [-4,0,4])cyl(g,"sterile transfer port",x,1.8,z,.34,.18,metal,24);}
   for(const x of [-6,-2,2,6]){const pipe=cyl(g,"overhead fluid conduit",x,3.5,-1,.11,12,accent,16);pipe.rotation.x=Math.PI/2;}
   box(g,"biolab extraction canopy",0,4.05,-1,14,.18,5,dark,false);
 }else if(index===6){
   for(const x of [-9,9]){box(g,"blackout light baffle",x,2.1,0,.18,4.1,14,dark,false);for(const z of [-5,0,5])box(g,"optical calibration strip",x*.96,2.2,z,.06,.04,2.2,glow,false);}
   const halo=new THREE.Mesh(new THREE.TorusGeometry(3.8,.08,12,96),accent);halo.position.set(0,3.65,-.5);halo.rotation.x=Math.PI/2;g.add(halo);
 }else if(index===7){
   for(const x of [-8,8]){cyl(g,"hydraulic pressure column",x,2.05,0,.34,4.1,metal,20);cyl(g,"hydraulic cap",x,4.15,0,.52,.18,accent,20);}
   for(const z of [-5.5,5.5])box(g,"mechanical overhead track",0,3.7,z,17,.24,.38,metal,false);
   for(let x=-6;x<=6;x+=3){const pipe=cyl(g,"steam conduit",x,3.15,0,.12,13,accent,12);pipe.rotation.x=Math.PI/2;}
 }else if(index===8){
   for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.cos(a)*9,z=Math.sin(a)*6;const pylon=cyl(g,"security perimeter pylon",x,1.65,z,.22,3.3,metal,16);pylon.rotation.z=Math.sin(a)*.08;box(g,"perimeter signal",x,3.2,z,.42,.08,.42,glow,false);}
   const crown=new THREE.Mesh(new THREE.TorusGeometry(5.2,.12,12,96),accent);crown.position.y=3.55;crown.rotation.x=Math.PI/2;g.add(crown);
 }else{
   for(const x of [-8,8]){cyl(g,"final monumental column",x,2.15,-1,.72,4.3,metal,32);cyl(g,"column luminous crown",x,4.35,-1,.82,.18,glow,32);}
   const crown=new THREE.Mesh(new THREE.TorusGeometry(6.2,.16,16,128),accent);crown.position.y=4.05;crown.rotation.x=Math.PI/2;g.add(crown);
   box(g,"final exit portal header",0,3.25,-7.45,5.4,.35,.45,glow,false);
 }

 interactive("door-"+index,"BÖLÜM ÇIKIŞ KAPISI",0,-7,"door");
 return {group:g,colliders,interactables,name:names[index],code:codes[index]};
}
export const ROOM_COUNT=10;
