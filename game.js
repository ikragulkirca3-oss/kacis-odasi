import { dressRoom } from "./room-finish.js";
import { challenges } from "./challenges.js";
import { finishSurfaces } from "./surface-finish.js";
import { createMovement } from "./fps-movement.js";
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { PointerLockControls } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/PointerLockControls.js";

const $ = id => document.getElementById(id);
const world = $("world");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111a1b);
scene.fog = new THREE.FogExp2(0x111a1b, 0.027);
const camera = new THREE.PerspectiveCamera(76, 1, 0.1, 90);
camera.position.set(0, 1.68, 4.5);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
world.appendChild(renderer.domElement);
const controls = new PointerLockControls(camera, renderer.domElement);
const locomotion = createMovement(camera, controls);
const raycaster = new THREE.Raycaster();
raycaster.far = 3.2;
const center = new THREE.Vector2(0,0);
const clock = new THREE.Clock();
const keys = {};
const state = {
  room:"lab", modal:false, paused:false, completed:false, near:null,
  inventory:[], clues:[], found:{}, solved:{lab:false,archive:false,geometry:false},
  score:0, elapsed:0, started:performance.now(), lastToast:0
};
const saveKey="kayip-protokol-3d-v1";
const mats = {
  wall:new THREE.MeshStandardMaterial({color:0x34403d,roughness:.88}),
  floor:new THREE.MeshStandardMaterial({color:0x46504a,roughness:.72}),
  dark:new THREE.MeshStandardMaterial({color:0x182322,roughness:.65}),
  metal:new THREE.MeshStandardMaterial({color:0x58645e,metalness:.72,roughness:.36}),
  trim:new THREE.MeshStandardMaterial({color:0x8d9b8e,metalness:.5,roughness:.4}),
  glass:new THREE.MeshPhysicalMaterial({color:0x78a99a,transparent:true,opacity:.2,metalness:.25,roughness:.12}),
  mint:new THREE.MeshStandardMaterial({color:0x9fc6ac,emissive:0x284b38,emissiveIntensity:.55}),
  amber:new THREE.MeshStandardMaterial({color:0xd29a68,emissive:0x5a2d13,emissiveIntensity:.4}),
  screen:new THREE.MeshStandardMaterial({color:0x173b37,emissive:0x2c9b78,emissiveIntensity:.8,roughness:.25}),
  paper:new THREE.MeshStandardMaterial({color:0xd8cfb4,roughness:1}),
  red:new THREE.MeshStandardMaterial({color:0x853e35,emissive:0x30100c,emissiveIntensity:.3})
};
finishSurfaces(mats);
const roomGroups = {};
let activeGroup = null;
let flickerLight = null;
let interactables = [];

function box(parent, name, pos, size, material, opts={}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.name=name; mesh.position.set(...pos);
  mesh.castShadow=opts.castShadow!==false; mesh.receiveShadow=true;
  parent.add(mesh); return mesh;
}
function cylinder(parent,pos,r1,r2,h,material,segments=20) {
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);
  mesh.position.set(...pos); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function addText(parent, text, pos, width=1.4, height=.35, color="#b9d4c0") {
  const canvas=document.createElement("canvas"); canvas.width=512; canvas.height=128;
  const c=canvas.getContext("2d"); c.clearRect(0,0,512,128);
  c.fillStyle="rgba(8,17,17,.82)"; c.fillRect(0,0,512,128);
  c.strokeStyle="rgba(167,205,178,.5)"; c.lineWidth=3; c.strokeRect(3,3,506,122);
  c.fillStyle=color; c.font="bold 36px monospace"; c.textAlign="center"; c.textBaseline="middle"; c.fillText(text,256,64);
  const tex=new THREE.CanvasTexture(canvas); tex.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide});
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(width,height),m); plane.position.set(...pos); parent.add(plane); return plane;
}
function register(group,id,label) {
  group.userData.interactive=true; group.userData.interactId=id; group.userData.label=label;
  group.traverse(o=>{if(o.isMesh){o.userData.interactive=true;o.userData.interactId=id;o.userData.label=label;}});
  interactables.push(group);
}
function makeLamp(parent,x,z) {
  box(parent,"ceiling light",[x,4.15,z],[2.1,.08,.55],mats.metal);
  const light=new THREE.PointLight(0xc8dfcf,1.7,8,1.8); light.position.set(x,3.9,z); light.castShadow=false; parent.add(light);
  box(parent,"light diffuser",[x,4.09,z],[1.8,.025,.36],new THREE.MeshBasicMaterial({color:0xc5e4d1}));
  if(!flickerLight) flickerLight=light;
}
function makeRoomBase(group, accent=0x9fc6ac) {
  dressRoom(group,mats,accent===0x9fc6ac?1:accent===0x8db2c9?2:3);
  const floorMat=new THREE.MeshStandardMaterial({color:0x39434a,roughness:.82,map:mats.floor.map,bumpMap:mats.floor.bumpMap,bumpScale:.018});
  box(group,"floor",[0,-.18,0],[18,.35,14],floorMat);
  const wallMat=new THREE.MeshStandardMaterial({color:0x303b43,roughness:.88,map:mats.wall.map,bumpMap:mats.wall.bumpMap,bumpScale:.012});
  box(group,"left wall",[-9,2,0],[.35,4.4,14],wallMat);
  box(group,"right wall",[9,2,0],[.35,4.4,14],wallMat);
  box(group,"front wall",[0,2,7],[18,4.4,.35],wallMat);
  box(group,"back wall left",[-5.2,2,-7],[7.6,4.4,.35],wallMat);
  box(group,"back wall right",[5.2,2,-7],[7.6,4.4,.35],wallMat);
  box(group,"door lintel",[0,4,-7],[2.8,.4,.35],wallMat);
  const trimMat=new THREE.MeshStandardMaterial({color:accent,metalness:.35,roughness:.5,emissive:accent,emissiveIntensity:.08});
  for(let z=-5.8;z<=5.8;z+=2.9){
    box(group,"wall rib",[-8.78,2,z],[.12,3.9,.12],mats.metal);
    box(group,"wall rib",[8.78,2,z],[.12,3.9,.12],mats.metal);
  }
  box(group,"baseboard",[-8.76,.12,0],[.08,.22,13.6],trimMat);
  box(group,"baseboard",[8.76,.12,0],[.08,.22,13.6],trimMat);
  box(group,"back trim",[-5.1,.12,-6.78],[7.5,.22,.08],trimMat);
  box(group,"back trim",[5.1,.12,-6.78],[7.5,.22,.08],trimMat);
  for(let x of [-5.5,-1.8,1.8,5.5]) makeLamp(group,x,-1.5);
  const ambient=new THREE.HemisphereLight(0xc5d9e8,0x202830,1.05); group.add(ambient);
  const key=new THREE.DirectionalLight(0xd5e6f5,1.05); key.position.set(-4,8,5); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.camera.left=-12;key.shadow.camera.right=12;key.shadow.camera.top=12;key.shadow.camera.bottom=-12;group.add(key);
  const glow=new THREE.PointLight(accent===0x9fc6ac?0x80c6a0:0x82a9d3,1.3,13,2); glow.position.set(0,2.8,-4.5);group.add(glow);
  // Ceiling beams and service conduits
  for(let x of [-7,-3.5,0,3.5,7]) box(group,"ceiling beam",[x,4.25,0],[.12,.16,13.6],mats.metal);
  cylinder(group,[-8.45,3.65,-.5],.07,.07,12,mats.metal,12).rotation.x=Math.PI/2;
}
function desk(group,x,z,w=2.4) {
  const g=new THREE.Group();g.position.set(x,0,z);group.add(g);
  box(g,"desk top",[0,1.05,0],[w,.14,1.05],mats.metal);
  box(g,"desk front",[0,.78,.42],[w-.12,.5,.12],mats.dark);
  for(const dx of [-w/2+.13,w/2-.13]) for(const dz of [-.38,.38]) box(g,"desk leg",[dx,.42,dz],[.12,.84,.12],mats.dark);
  box(g,"drawer",[0,.72,-.35],[w*.55,.24,.12],mats.wall);
  return g;
}
function monitor(group,x,y,z,title) {
  const g=new THREE.Group();g.position.set(x,y,z);group.add(g);
  box(g,"monitor body",[0,.55,0],[1.25,.82,.12],mats.dark);
  box(g,"monitor screen",[0,.57,.071],[1.12,.67,.025],mats.screen);
  box(g,"monitor stand",[0,.08,0],[.12,.4,.12],mats.metal);
  box(g,"monitor foot",[0,-.1,0],[.55,.06,.35],mats.metal);
  addText(g,title,[0,.57,.09],1.02,.19,"#c8e7d0");
  return g;
}
function createNote(group,id,label,pos,heading,paragraphs) {
  const g=new THREE.Group();g.position.set(...pos);group.add(g);
  box(g,"document",[0,0,0],[.7,.035,.48],mats.paper);
  box(g,"paper clip",[.26,.025,-.17],[.08,.018,.06],mats.metal);
  for(let i=0;i<3;i++) box(g,"ink line",[-.04,.022,-.1+i*.1],[.42,.009,.012],new THREE.MeshBasicMaterial({color:0x6d7568}));
  register(g,id,label);g.userData.heading=heading;g.userData.paragraphs=paragraphs;return g;
}
function createTerminal(group,id,label,pos,screenText) {
  const g=new THREE.Group();g.position.set(...pos);group.add(g);
  box(g,"terminal console",[0,.8,0],[1.25,1.6,.75],mats.dark);
  box(g,"terminal trim",[0,1.25,.39],[1.08,.75,.04],mats.metal);
  box(g,"terminal screen",[0,1.27,.425],[.96,.62,.025],mats.screen);
  addText(g,screenText,[0,1.28,.45],.86,.18);
  box(g,"terminal keypad",[0,.58,.42],[.7,.25,.06],mats.metal);
  for(let x=-.23;x<=.24;x+=.23)for(let z=.0;z<=.0;z+=.1)cylinder(g,[x,.59,.47],.035,.035,.025,mats.amber,10);
  register(g,id,label);return g;
}
function createCabinet(group,id,label,pos) {
  const g=new THREE.Group();g.position.set(...pos);group.add(g);
  box(g,"cabinet body",[0,1.15,0],[1.5,2.3,.72],mats.metal);
  box(g,"cabinet door",[0,1.17,.38],[1.35,2.12,.08],mats.wall);
  box(g,"cabinet window",[0,1.35,.43],[.72,.75,.025],mats.glass);
  box(g,"cabinet handle",[.5,1.12,.47],[.06,.42,.06],mats.amber);
  addText(g,"SECURITY",[0,2.12,.44],.85,.16);
  register(g,id,label);return g;
}
function createDoor(group,id,label) {
  const g=new THREE.Group();g.position.set(0,0,-6.78);group.add(g);
  box(g,"door frame",[-1.2,2,0],[.18,4,.42],mats.metal);
  box(g,"door frame",[1.2,2,0],[.18,4,.42],mats.metal);
  box(g,"sealed door",[0,1.95,0],[2.2,3.75,.24],mats.dark);
  box(g,"door inset",[0,1.95,.14],[1.8,3.35,.035],mats.wall);
  box(g,"door stripe",[0,3.45,.17],[1.8,.07,.04],mats.amber);
  box(g,"card reader",[1.48,1.35,.1],[.24,.5,.18],mats.metal);
  box(g,"reader light",[1.48,1.48,.21],[.09,.09,.025],mats.red);
  addText(g,"RESTRICTED",[0,2.5,.18],1.3,.2);
  register(g,id,label);return g;
}
function addRack(group,x,z) {
  const g=new THREE.Group();g.position.set(x,0,z);group.add(g);
  box(g,"server cabinet",[0,1.35,0],[.9,2.7,.85],mats.dark);
  for(let y=.35;y<2.5;y+=.48){box(g,"rack tray",[0,y,.45],[.78,.035,.04],mats.metal);for(let i=0;i<4;i++){const led=new THREE.Mesh(new THREE.BoxGeometry(.045,.045,.025),i%2?mats.mint:mats.amber);led.position.set(-.28+i*.18,y+.13,.48);g.add(led);}}
}
function buildLab() {
  const g=new THREE.Group();makeRoomBase(g,0x9fc6ac);
  desk(g,-5,-1,2.8);monitor(g,-5,1.12,-1.25,"FIELD LOG");
  createNote(g,"lab-note","ARAŞTIRMA NOTUNU OKU",[-5,1.18,-.9],"Araştırma günlüğü",["Güvenlik dizisini değiştirmişler. İlk değer 4. Her adımda sabit miktarda ilerliyor.","Terminalin istediği şey bir sonraki sayı."]);
  desk(g,3.7,-2,2.8);monitor(g,3.7,1.12,-2.25,"SECURITY");
  createTerminal(g,"lab-terminal","GÜVENLİK TERMİNALİNİ İNCELE",[3.7,0,-1.8],"ACCESS / 01");
  createCabinet(g,"lab-cabinet","MALZEME DOLABINI AÇ",[6,0,3.5]);
  createDoor(g,"lab-door","ANA ÇIKIŞ KAPISINI İNCELE");
  addRack(g,-7,3);addRack(g,7,-3);
  // glass observation panel
  box(g,"observation window",[-8.78,2.3,-3.1],[.025,1.5,2.5],mats.glass);
  addText(g,"LAB / A-01",[-8.72,3.25,-3.1],1.25,.2);
  roomGroups.lab=g;
}
function buildArchive() {
  const g=new THREE.Group();makeRoomBase(g,0x8db2c9);
  desk(g,-4,-1,3);monitor(g,-4,1.12,-1.25,"ARCHIVE");
  createNote(g,"archive-note","ARŞİV BELGESİNİ İNCELE",[-4,1.18,-.9],"Arşiv kaydı / 2049",["Şifreleme katmanı ardışık iki katına çıkarılıyor.","3, 6, 12, 24... Dizinin bir sonraki terimi erişim anahtarıdır."]);
  desk(g,3.5,-1.8,2.8);monitor(g,3.5,1.12,-2.05,"DATA VAULT");
  createTerminal(g,"archive-terminal","ARŞİV ŞİFRE PANELİNİ KULLAN",[3.5,0,-1.6],"ARCHIVE / 02");
  addRack(g,-7,3);addRack(g,7,2);
  createDoor(g,"archive-door","GEOMETRİ LABORATUVARI KAPISINI İNCELE");
  box(g,"glass archive case",[0,1.4,2],[2.2,2.5,1.1],mats.glass);
  for(let i=0;i<5;i++)box(g,"archive file",[-.7+i*.34,.55,2],[.22,.65,.7],i%2?mats.metal:mats.amber);
  roomGroups.archive=g;
}
function buildGeometry() {
  const g=new THREE.Group();makeRoomBase(g,0xd1a16f);
  desk(g,-4,-1,3);monitor(g,-4,1.12,-1.25,"GEOMETRY");
  const board=new THREE.Group();board.position.set(0,1.8,-4.6);g.add(board);
  box(board,"geometry board",[0,0,0],[3.8,2.4,.18],mats.dark);
  box(board,"geometry display",[0,.35,.11],[3.35,1.55,.035],mats.screen);
  addText(board,"AREA = ? ",[0,.35,.14],2.3,.4,"#d4e8d8");
  register(board,"geometry-board","GEOMETRİK DÜZENEĞİ İNCELE");
  board.userData.heading="Geometrik düzenek";board.userData.paragraphs=["Dikdörtgen test alanının kenarları 6 birim ve 4 birim.","Güvenlik kilidi alan değerini istiyor."];
  createNote(g,"geometry-note","MASA ÜZERİNDEKİ NOTU OKU",[-4,1.18,-.9],"Son test notu",["Son güvenlik kilidi, dikdörtgenin alanını istiyor.","Alan = kısa kenar × uzun kenar."]);
  createDoor(g,"geometry-exit","SON KAPIYI İNCELE");
  addRack(g,6,2);addRack(g,-7,3);
  roomGroups.geometry=g;
}
buildLab();buildArchive();buildGeometry();
// Optional imported scenery. The original interactive objects remain in place
// so the puzzles still work if an asset or its textures cannot be loaded.
import("./model-decor.js").then(({addModel})=>{
  addModel(roomGroups.lab,"Laboratory_cabinet_NakedSingularity.fbx",[-7.4,0,-3.7],[1.7,2.6,1.2],()=>{if(activeGroup===roomGroups.lab)locomotion.rebuild(activeGroup);});
  addModel(roomGroups.archive,"GameRadyLab.fbx",[6.1,0,-3.8],[2.1,2.5,1.8],()=>{if(activeGroup===roomGroups.archive)locomotion.rebuild(activeGroup);});
  addModel(roomGroups.geometry,"Poroba_1.fbx",[6.2,0,-3.5],[2.1,2.3,1.8],()=>{if(activeGroup===roomGroups.geometry)locomotion.rebuild(activeGroup);});
}).catch(e=>console.warn("Ek dekor yüklenemedi",e));
for(const [id,g] of Object.entries(roomGroups)){g.visible=id==="lab";scene.add(g);}
activeGroup=roomGroups.lab;
const controlsHelper = new THREE.Group();scene.add(controlsHelper);

function resize(){
  const w=world.clientWidth,h=world.clientHeight;
  if(!w||!h)return;
  camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
}
new ResizeObserver(resize).observe(world);resize();

function setRoom(id){
  state.room=id;interactables=[];flickerLight=null;
  for(const [key,g] of Object.entries(roomGroups))g.visible=key===id;
  activeGroup=roomGroups[id];
  locomotion.rebuild(activeGroup);
  camera.position.set(0,1.68,4.5);camera.rotation.set(0,0,0);
  if(id==="lab"){ $("room-name").textContent="GİRİŞ LABORATUVARI";$("sector-label").textContent="SEKTÖR A-01";$("objective-title").textContent="İlk güvenlik katmanını aş";$("objective-copy").textContent="Araştırma notunu bul, terminali çöz ve güvenlik kartını al."; }
  if(id==="archive"){ $("room-name").textContent="KAYIT ARŞİVİ";$("sector-label").textContent="SEKTÖR B-02";$("objective-title").textContent="Kayıp kayıtları çöz";$("objective-copy").textContent="Arşiv şifreleme dizisini çözerek geometri bölümüne ulaş."; }
  if(id==="geometry"){ $("room-name").textContent="GEOMETRİ LABORATUVARI";$("sector-label").textContent="SEKTÖR C-03";$("objective-title").textContent="Son güvenlik düzeneğini çöz";$("objective-copy").textContent="Geometrik alan problemini çöz ve tesisin son kapısını aç."; }
  activeGroup.traverse(o=>{if(o.userData.interactive&&!interactables.includes(o))interactables.push(o);});
  updateProgress();save();
}
function updateProgress(){
  const n=(state.solved.lab?1:0)+(state.solved.archive?1:0)+(state.solved.geometry?1:0);
  $("progress-fill").style.width=(n/3*100)+"%";$("progress-text").textContent=Math.min(3,n+1)+" / 3 BÖLGE";
  $("network-status").textContent=state.completed?"PROTOKOL TAMAMLANDI":state.inventory.length?"KART ERİŞİMİ":"KISITLI";
}
function renderInventory(){
  $("inventory-count").textContent=String(state.inventory.length).padStart(2,"0");
  $("inventory").innerHTML=state.inventory.length?state.inventory.map(i=>'<div class="inventory-item"><span class="inventory-icon">'+i.icon+'</span>'+i.name+'</div>').join(""):"<p>Henüz eşya bulunmadı.</p>";
}
function renderClues(){
  $("clues").innerHTML=state.clues.length?state.clues.slice(-4).map(c=>'<div class="clue"><small>'+c.title+'</small>'+c.text+'</div>').join(""):"<p>Keşfedilen ipuçları burada görünecek.</p>";
}
function addClue(title,text){
  if(state.clues.some(c=>c.title===title))return;
  state.clues.push({title,text});renderClues();save();
}
function addItem(id,name,icon){
  if(state.inventory.some(i=>i.id===id))return;
  state.inventory.push({id,name,icon});renderInventory();save();
}
function save(){
  try{localStorage.setItem(saveKey,JSON.stringify({room:state.room,inventory:state.inventory,clues:state.clues,found:state.found,solved:state.solved,score:state.score,completed:state.completed}));}catch(e){}
}
function load(){
  try{const d=JSON.parse(localStorage.getItem(saveKey)||"null");if(!d)return false;
    Object.assign(state,{room:d.room||"lab",inventory:d.inventory||[],clues:d.clues||[],found:d.found||{},solved:d.solved||{lab:false,archive:false,geometry:false},score:d.score||0,completed:!!d.completed});
    return true;
  }catch(e){return false;}
}
function toast(text){
  const el=$("toast");el.textContent=text;el.classList.remove("hidden");
  clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.add("hidden"),2600);
}
function openModal(kicker,title,html){
  state.modal=true;controls.unlock();
  $("modal-kicker").textContent=kicker;$("modal-title").textContent=title;$("modal-content").innerHTML=html;
  $("modal").classList.remove("hidden");$("lock-screen").classList.add("hidden");
}
function closeModal(){
  state.modal=false;
  $("modal").classList.add("hidden");
  // Modal kapandıktan sonra tam ekran fare uyarısını tekrar gösterme.
  // Oyuncu dünyaya tıkladığında Pointer Lock sessizce yeniden etkinleşir.
  $("lock-screen").classList.add("hidden");
}
function requestLock(){
  $("lock-screen").classList.add("hidden");
  controls.lock();
}
function showDocument(id){
  const o=interactables.find(x=>x.userData.interactId===id);
  if(!o)return;
  if(!state.found[id]){state.found[id]=true;state.score+=50;}
  const title=o.userData.heading||"Araştırma belgesi";
  const paragraphs=(o.userData.paragraphs||[]).map(p=>"<p>"+p+"</p>").join("");
  addClue(title,(o.userData.paragraphs||[]).join(" "));
  openModal("BULUNAN BELGE",title,'<div class="paper"><b>TESİS ARAŞTIRMA KAYDI</b>'+paragraphs+'<p style="text-align:right">— ARAŞTIRMA BİRİMİ</p></div><p class="modal-copy">Belge saha günlüğüne kaydedildi.</p><button class="modal-action" id="doc-close">BELGEYİ KAPAT</button>');
  $("doc-close").onclick=closeModal;save();
}
function puzzle(id,title,description,sequence,answer,success,stage=0){
  const steps=challenges[id]||[{title,description,sequence,answer,hint:"Verileri yeniden incele."}];
  const step=steps[stage];
  openModal("MATEMATİKSEL DOĞRULAMA / "+(stage+1)+" / "+steps.length,step.title,
    '<p class="modal-copy">'+step.description+'</p><div class="puzzle"><small>ŞİFRELEME VERİSİ</small><strong>'+step.sequence+'</strong><small>SONUCU GİR</small></div><div class="answer-row"><input id="puzzle-answer" inputmode="decimal" autocomplete="off" placeholder="Cevap"><button id="puzzle-submit">ONAYLA</button></div><div id="puzzle-feedback" class="feedback" aria-live="polite"></div><button id="puzzle-hint" class="modal-action">İPUCU İSTE</button>');
  const check=()=>{
    const val=$("puzzle-answer").value.trim().replace(",",".");
    if(val!=="" && Number(val)===step.answer){
      if(stage+1<steps.length){
        puzzle(id,title,description,sequence,answer,success,stage+1);
        $("puzzle-feedback").textContent="Önceki aşama doğrulandı. Sonraki aşamaya geçildi.";
      }else{success();closeModal();toast("DOĞRULAMA BAŞARILI · YENİ ALAN AÇILDI");}
    }else{$("puzzle-feedback").textContent="Yanıt kabul edilmedi. Verileri yeniden incele.";}
  };
  $("puzzle-submit").onclick=check;
  $("puzzle-answer").addEventListener("keydown",e=>{if(e.key==="Enter")check();});
  $("puzzle-hint").onclick=()=>{$("puzzle-feedback").textContent=step.hint;};
}
function interact(id){
  if(id==="lab-note"||id==="archive-note"||id==="geometry-note"){showDocument(id);return;}
  if(id==="lab-terminal"){
    if(state.solved.lab){openModal("GÜVENLİK TERMİNALİ","Erişim doğrulandı",'<p class="modal-copy">Terminal artık açık. Malzeme dolabındaki güvenlik kartını al.</p>');return;}
    puzzle(id,"Laboratuvar erişim kodu","Güvenlik sistemi doğrusal bir sayı örüntüsünün sonraki değerini istiyor.","4 · 7 · 10 · 13 · ?",16,()=>{
      state.solved.lab=true;state.score+=250;addClue("Laboratuvar terminali","Güvenlik dizisi doğrulandı. Malzeme dolabının kilidi açıldı.");updateProgress();save();
    });return;
  }
  if(id==="lab-cabinet"){
    if(!state.solved.lab){openModal("MALZEME DOLABI","Elektronik kilit",'<p class="modal-copy">Dolabın kilidi güvenlik terminaline bağlı. Önce terminali çözmelisin.</p>');return;}
    if(!state.inventory.some(i=>i.id==="keycard")){state.score+=100;}
    addItem("keycard","Güvenlik erişim kartı","▣");addClue("Güvenlik kartı","Kart, arşiv bölümünün kapısını açabilir.");save();
    openModal("MALZEME DOLABI","Kart bulundu",'<p class="modal-copy">Yedek güvenlik kartını aldın. Kartın üzerindeki erişim seviyesi: B-02.</p><button class="modal-action" id="card-close">DEVAM ET</button>');$("card-close").onclick=closeModal;return;
  }
  if(id==="lab-door"){
    if(!state.inventory.some(i=>i.id==="keycard")){openModal("ANA GEÇİŞ","Erişim reddedildi",'<p class="modal-copy">Kapı kart okuyucusu kırmızı yanıyor. Güvenlik kartını bulmalısın.</p>');return;}
    transition("archive");return;
  }
  if(id==="archive-terminal"){
    if(state.solved.archive){openModal("ARŞİV PANELİ","Şifre çözüldü",'<p class="modal-copy">Geometri laboratuvarının erişim kilidi açık.</p>');return;}
    puzzle(id,"Arşiv şifreleme dizisi","Arşiv sistemi her adımda bir önceki değerin iki katını kullanıyor.","3 · 6 · 12 · 24 · ?",48,()=>{
      state.solved.archive=true;state.score+=350;addClue("Arşiv şifresi","Dizi her adımda iki katına çıkıyor. Sonraki değer 48.");updateProgress();save();
    });return;
  }
  if(id==="archive-door"){
    if(!state.solved.archive){openModal("GEOMETRİ BÖLÜMÜ","Geçiş kilitli",'<p class="modal-copy">Arşiv şifreleme panelini çözmeden bu kapı açılamaz.</p>');return;}
    transition("geometry");return;
  }
  if(id==="geometry-board"){
    if(state.solved.geometry){openModal("GEOMETRİK DÜZENEK","Doğrulandı",'<p class="modal-copy">Alan değeri kabul edildi. Son çıkışın kilidi serbest.</p>');return;}
    puzzle(id,"Son geometrik doğrulama","Dikdörtgen test alanının kenarları 6 birim ve 4 birim. Alanını hesapla.","6 × 4 = ?",24,()=>{
      state.solved.geometry=true;state.score+=500;addClue("Geometri doğrulaması","Dikdörtgenin alanı 6 × 4 = 24 birim².");updateProgress();save();
    });return;
  }
  if(id==="geometry-exit"){
    if(!state.solved.geometry){openModal("SON KAPI","Kilitli",'<p class="modal-copy">Geometrik düzeneği çözerek çıkış doğrulamasını tamamla.</p>');return;}
    if(!state.completed)state.score+=500;state.completed=true;save();updateProgress();
    openModal("PROTOKOL TAMAMLANDI","Tesisin sırrı açığa çıktı",'<p class="modal-copy">Üç güvenlik katmanını da aştın. Araştırma kayıtlarının son dosyası açıldı.</p><div class="paper"><b>SON KAYIT — 17.04.2049</b><p>Bu tesisin güvenliği matematiksel düşünme üzerine kurulmuştu. Protokol, yalnızca verileri ezberleyenleri değil, aralarındaki ilişkileri keşfedenleri içeri alıyordu.</p><p>Artık bütün kayıtlar erişilebilir.</p></div><button class="modal-action" id="end-close">GÖREVİ TAMAMLA</button>');$("end-close").onclick=closeModal;return;
  }
}
function transition(id){
  setRoom(id);state.started=performance.now();toast(id==="archive"?"BÖLGE B-02 · ARŞİV":"BÖLGE C-03 · GEOMETRİ LABORATUVARI");
}
function showMap(){
  const rooms=[["Giriş Laboratuvarı","A-01",true],["Kayıt Arşivi","B-02",state.inventory.some(i=>i.id==="keycard")],["Geometri Laboratuvarı","C-03",state.solved.archive]];
  openModal("TESİS PLANI","Araştırma kompleksi",'<div class="map-list">'+rooms.map(r=>'<div class="map-row"><span>'+r[0]+'</span><small>'+r[1]+' · '+(r[2]?"ERİŞİLEBİLİR":"KİLİTLİ")+'</small></div>').join("")+'</div><p class="modal-copy">Her bölümün kilidi, bir önceki alandaki matematiksel doğrulamayla açılır.</p>');
}
function showJournal(){
  const entries=state.clues.map(c=>'<div class="clue"><small>'+c.title+'</small>'+c.text+'</div>').join("")||'<p class="modal-copy">Henüz saha kaydı yok.</p>';
  openModal("ARAŞTIRMA KAYITLARI","Saha günlüğü",entries);
}
function pauseGame(){
  if(state.modal)return;
  state.paused=true;
  openModal("SİSTEM DURAKLATILDI","Görev menüsü",'<p class="modal-copy">İlerlemen otomatik olarak kaydediliyor.</p><button id="pause-resume" class="modal-action">GÖREVE DÖN</button><button id="pause-home" class="modal-action">ANA MENÜ</button>');
  $("pause-resume").onclick=()=>{state.paused=false;closeModal();};
  $("pause-home").onclick=()=>{save();state.paused=false;closeModal();$("game-screen").classList.add("hidden");$("title-screen").classList.remove("hidden");controls.unlock();};
}
function getTarget(){
  raycaster.setFromCamera(center,camera);
  const hits=raycaster.intersectObjects(interactables,true);
  if(!hits.length)return null;
  const hit=hits.find(h=>h.object.userData.interactId);
  if(!hit)return null;
  const id=hit.object.userData.interactId;
  return {id,label:hit.object.userData.label,distance:hit.distance};
}
function updateHUD(){
  const t=getTarget();
  if(t&&t.distance<3.15){state.near=t;$("interaction-text").textContent=t.label;$("interaction").classList.remove("hidden");}
  else{state.near=null;$("interaction").classList.add("hidden");}
}
function movement(dt){
  if(!controls.isLocked||state.modal||state.paused)return;
  locomotion.update(dt,keys);
}
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  movement(dt);
  if(flickerLight)flickerLight.intensity=1.55+Math.sin(performance.now()*.002)*.08+(Math.sin(performance.now()*.021)*.025);
  if(controls.isLocked&&!state.modal)updateHUD();
  renderer.render(scene,camera);
}
animate();

$("start-btn").onclick=()=>{
  $("title-screen").classList.add("hidden");$("game-screen").classList.remove("hidden");
  if(localStorage.getItem(saveKey)&&confirm("Önceki ilerlemen bulundu. Kaldığın yerden devam etmek ister misin?"))load();
  else{state.room="lab";state.inventory=[];state.clues=[];state.found={};state.solved={lab:false,archive:false,geometry:false};state.score=0;state.completed=false;save();}
  renderInventory();renderClues();setRoom(state.room);resize();requestLock();
};
$("resume-pointer").onclick=requestLock;
$("modal-close").onclick=()=>{state.paused=false;closeModal();};
$("modal").addEventListener("click",e=>{if(e.target===$("modal")){state.paused=false;closeModal();}});
$("journal-btn").onclick=showJournal;$("map-btn").onclick=showMap;$("pause-btn").onclick=pauseGame;
renderer.domElement.addEventListener("click",()=>{if(!state.modal&&!controls.isLocked&&$("title-screen").classList.contains("hidden")&&!$("game-screen").classList.contains("hidden"))requestLock();});
window.addEventListener("keydown",e=>{
  keys[e.code]=true;
  if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();
  if(e.code==="Escape"&&state.modal){state.paused=false;closeModal();return;}
  if(e.code==="KeyE"&&controls.isLocked&&state.near)interact(state.near.id);
  if(e.code==="Escape"&&controls.isLocked){pauseGame();}
});
window.addEventListener("keyup",e=>{keys[e.code]=false;});
window.addEventListener("blur",()=>{for(const k in keys)keys[k]=false;});
controls.addEventListener("unlock",()=>{
  if(!$("game-screen").classList.contains("hidden")&&!state.modal&&!state.paused)$("lock-screen").classList.remove("hidden");
});
controls.addEventListener("lock",()=>$("lock-screen").classList.add("hidden"));
window.addEventListener("resize",resize);
renderInventory();renderClues();updateProgress();
