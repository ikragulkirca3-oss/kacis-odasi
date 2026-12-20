import * as THREE from "three";
import { buildRoom, ROOM_COUNT } from "./room-scenes.js";
import { story, questions } from "./puzzle-data.js";
import { startAudio, setAmbience, playCue, toggleAudio, getVolume, setVolume, isMuted } from "./audio-system.js";
import { addModel } from "./model-decor.js";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { createMovement } from "./fps-movement.js";
const $=id=>document.getElementById(id),world=$("world");
const scene=new THREE.Scene();scene.background=new THREE.Color(0x101820);scene.fog=new THREE.Fog(0x101820,35,70);
const camera=new THREE.PerspectiveCamera(76,1,.1,100);
camera.position.set(0,1.68,5.8);
camera.rotation.order="YXZ";
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;world.appendChild(renderer.domElement);
const controls=new PointerLockControls(camera,renderer.domElement);
const locomotion=createMovement(camera,controls);
let touchLook=false,touchPointer=null,touchX=0,touchY=0,yaw=0,pitch=0;
const rooms=Array.from({length:ROOM_COUNT},(_,i)=>buildRoom(i));rooms.forEach((r,i)=>{r.group.visible=false;scene.add(r.group);});
// Authored 3D assets complement the bespoke room architecture; procedural systems remain the fallback.
const modelPlans=[[0,"Laboratory_cabinet_NakedSingularity.fbx",[9.25,0,5.1],[1.4,2.3,1.25]],[1,"GameRadyLab.fbx",[8,0,-3],[2.4,2.4,2.4]],[3,"Poroba_1.fbx",[8,0,3],[2.4,2.3,2.4]],[5,"Laboratory_cabinet_NakedSingularity.fbx",[-8,0,2],[2.0,2.2,2.0]],[8,"GameRadyLab.fbx",[8,0,3],[2.0,2.1,2.0]]];
modelPlans.forEach(([i,file,pos,size])=>addModel(rooms[i].group,file,pos,size));
const raycaster=new THREE.Raycaster();raycaster.far=3.2;const centerAim=new THREE.Vector2(0,0);
const state={room:0,solved:Array(10).fill(false),found:[],inventory:[],clues:[],completed:false,modal:false,paused:false,score:0,started:0,toastTimer:0,hintStage:0};
const saveKey="kayip-protokol-fps-v3",keys={},touch={};
let currentRoom=rooms[0],lastTime=0,activeTarget=null;

function resize(){const w=world.clientWidth,h=world.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(world);window.addEventListener("resize",resize);
function addClue(title,text){if(state.clues.some(x=>x.title===title))return;state.clues.push({title,text});renderClues();save();}
function addItem(id,name,icon="▣"){if(state.inventory.some(x=>x.id===id))return;state.inventory.push({id,name,icon});renderInventory();save();}
function save(){try{localStorage.setItem(saveKey,JSON.stringify({room:state.room,solved:state.solved,found:state.found,inventory:state.inventory,clues:state.clues,completed:state.completed,score:state.score}));}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem(saveKey)||localStorage.getItem("kayip-protokol-topdown-v2")||localStorage.getItem("kayip-protokol-3d-v1")||"null");if(!d)return false;state.room=Math.min(9,Math.max(0,d.room||0));state.solved=Array.isArray(d.solved)&&d.solved.length===10?d.solved:Array(10).fill(false);state.found=d.found||[];state.inventory=d.inventory||[];state.clues=d.clues||[];state.completed=!!d.completed;state.score=d.score||0;return true;}catch(e){return false;}}
function reset(){state.room=0;state.solved=Array(10).fill(false);state.found=[];state.inventory=[];state.clues=[];state.completed=false;state.score=0;save();}
function renderInventory(){$("inventory-count").textContent=String(state.inventory.length).padStart(2,"0");$("inventory").innerHTML=state.inventory.length?state.inventory.map(i=>'<div class="inventory-item"><span class="inventory-icon">'+i.icon+'</span>'+i.name+'</div>').join(""):"<p>Henüz eşya bulunmadı.</p>";}
function renderClues(){$("clues").innerHTML=state.clues.length?state.clues.slice(-5).map(c=>'<div class="clue"><small>'+c.title+'</small>'+c.text+'</div>').join(""):"<p>Keşfedilen kayıtlar burada görünecek.</p>";}
function updateHUD(){
 const r=rooms[state.room],done=state.solved.filter(Boolean).length;
 $("room-name").textContent=r.name;$("sector-label").textContent="SEKTÖR "+r.code;
 $("objective-title").textContent=state.solved[state.room]?(state.room===9?"Protokolü tamamla":"Çıkış kapısını etkinleştir"):"Bölüm mekanizmasını çöz";
 $("objective-copy").textContent=state.solved[state.room]?"Bölüm doğrulandı. Çıkış kapısına ilerle.":"Çevreyi incele, saha kaydını bul ve ana mekanizmayı çalıştır.";
 $("progress-fill").style.width=(done/10*100)+"%";$("progress-text").textContent=done+" / 10 ODA";
 $("network-status").textContent=state.completed?"PROTOKOL TAMAMLANDI":done+"/10 BÖLGE";
}
function setRoom(index){rooms.forEach((r,i)=>r.group.visible=i===index);state.room=index;currentRoom=rooms[index];camera.position.set(0,1.68,5.8);yaw=0;pitch=0;camera.rotation.set(0,0,0);locomotion.rebuild(currentRoom.group);locomotion.reset();activeTarget=null;setAmbience(index);const door=currentRoom.interactables.find(o=>o.userData.interactId==="door-"+index);if(state.solved[index]&&door?.userData.doorLeaves){door.userData.doorLeaves[0].position.x=-1.2;door.userData.doorLeaves[1].position.x=1.2;const status=door.children.find(o=>o.name==="door status");if(status)status.material=new THREE.MeshStandardMaterial({color:0x63d39a,emissive:0x2b9b61,emissiveIntensity:1.5});}updateHUD();save();}
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.remove("hidden");clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.add("hidden"),2500);}
function openModal(kicker,title,html){state.modal=true;if(controls.isLocked)controls.unlock();$("lock-screen").classList.add("hidden");$("modal-kicker").textContent=kicker;$("modal-title").textContent=title;$("modal-content").innerHTML=html;$("modal").classList.remove("hidden");}
function closeModal(){state.modal=false;$("modal").classList.add("hidden");if(!$("game-screen").classList.contains("hidden")&&!touchLook&&!controls.isLocked)$("lock-screen").classList.remove("hidden");}
function openDocument(id){
 playCue("note");const entry=story[state.room];if(!state.found.includes(id)){state.found.push(id);state.score+=40;addClue(entry[0],entry[1]);save();}
 openModal("TESİS ARAŞTIRMA KAYDI",entry[0],'<div class="paper"><b>GİZLİ TESİS / SAHA RAPORU</b><p>'+entry[1]+'</p><p style="text-align:right">— ARAŞTIRMA BİRİMİ</p></div><button class="modal-action" id="doc-close">KAYDI KAPAT</button>');$("doc-close").onclick=closeModal;
}
function inputBlock(id,placeholder="Sonucu gir"){return '<div class="answer-row"><input id="'+id+'" inputmode="decimal" autocomplete="off" placeholder="'+placeholder+'"><button id="submit-answer">ONAYLA</button></div><div id="answer-feedback" class="feedback" aria-live="polite"></div>';}
function hintButton(){return '<button id="hint-btn" class="modal-action">İPUCU İSTE · 1/3</button>';}
function showHint(level){const q=questions[state.room],stage=q.stages?.[state.hintStage];const hints=stage?.hints||q.hints;return hints[Math.min(level,hints.length-1)];}
function setupHints(){let level=0;const b=$("hint-btn");if(!b)return;b.onclick=()=>{const f=$("answer-feedback");f.textContent=showHint(level);level=Math.min(level+1,2);b.textContent="İPUCU İSTE · "+(level+1)+"/3";};}
function openPuzzle(){
 const i=state.room,q=questions[i];state.hintStage=0;
 const stage=q.stages?.[0];
 let body='<p class="modal-copy">'+q.text+'</p><div class="puzzle"><small>MEKANİZMA VERİSİ</small><strong>'+q.formula+'</strong></div>';
 if(i===1){body+='<p class="modal-copy">Doğru ölçüdeki paneli seç:</p><div class="choice-grid">'+q.choices.map(n=>'<button class="choice" data-choice="'+n+'">'+(n===48?"12 × 12":n===52?"11 × 15":n===54?"12 × 15":"12 × 18")+'<small>ÇEVRE '+n+'</small></button>').join("")+'</div><div id="answer-feedback" class="feedback"></div>';}
 else if(i===2){body+='<div class="dual-input"><label>A HÜCRESİ<input id="answer-a" inputmode="decimal" placeholder="A değeri"></label><label>B HÜCRESİ<input id="answer-b" inputmode="decimal" placeholder="B değeri"></label></div><button id="submit-answer" class="modal-action">HÜCRELERİ YERLEŞTİR</button><div id="answer-feedback" class="feedback"></div>';}
 else if(i===5){body+='<div class="range-control"><label for="answer-range">B MADDESİ MİKTARI</label><input id="answer-range" type="range" min="0" max="64" step="1" value="32"><output id="range-value">32 L</output></div><button id="submit-answer" class="modal-action">KARIŞIMI AYARLA</button><div id="answer-feedback" class="feedback"></div>';}
 else if(i===6){body+='<div class="range-control"><label for="answer-range">EN BÜYÜK AÇI</label><input id="answer-range" type="range" min="0" max="180" step="1" value="45"><output id="range-value">45°</output></div><button id="submit-answer" class="modal-action">AYNAYI KALİBRE ET</button><div id="answer-feedback" class="feedback"></div>';}
 else if(i===7){body+='<div class="dual-input"><label>1. MEKANİK KOL<input id="answer-a" inputmode="decimal" placeholder="1. kök"></label><label>2. MEKANİK KOL<input id="answer-b" inputmode="decimal" placeholder="2. kök"></label></div><button id="submit-answer" class="modal-action">KOLLARI SABİTLE</button><div id="answer-feedback" class="feedback"></div>';}
 else if(i===3||i===9){body+='<p class="stage-label">'+stage.label+'</p>'+inputBlock("answer-input");}
 else{body+=inputBlock("answer-input",i===8?"Örn. 7/10 veya 0,7":"Sayısal sonucu gir");}
 body+=hintButton();openModal("FİZİKSEL MEKANİZMA / "+String(i+1).padStart(2,"0"),q.title,body);setupHints();
 if(i===1){document.querySelectorAll("[data-choice]").forEach(b=>b.onclick=()=>{if(Number(b.dataset.choice)===54)successRoom();else $("answer-feedback").textContent="Bu panelin ölçüleri verilen alan koşulunu sağlamıyor. Tekrar incele.";});}
 else{$("submit-answer")?.addEventListener("click",checkAnswer);$("answer-input")?.addEventListener("keydown",e=>{if(e.key==="Enter")checkAnswer();});$("answer-range")?.addEventListener("input",e=>{$("range-value").textContent=e.target.value+(state.room===5?" L":"°");});}
}
function checkAnswer(){
 const i=state.room,q=questions[i],feedback=$("answer-feedback");let ok=false;
 if(i===2)ok=Number($("answer-a").value)===5&&Number($("answer-b").value)===3;
 else if(i===5)ok=Number($("answer-range").value)===40;
 else if(i===6)ok=Number($("answer-range").value)===80;
 else if(i===7){const a=Number($("answer-a").value),b=Number($("answer-b").value);ok=(a===3&&b===4)||(a===4&&b===3);}
 else if(i===3||i===9){const stage=q.stages[state.hintStage],v=Number($("answer-input").value.trim().replace(",","."));ok=v===stage.answer;
   if(ok&&state.hintStage===0){state.hintStage=1;const newStage=q.stages[1];$("modal-title").textContent=q.title;$("modal-content").innerHTML='<p class="modal-copy">'+q.text+'</p><div class="puzzle"><small>MEKANİZMA VERİSİ</small><strong>'+q.formula+'</strong></div><p class="stage-label">'+newStage.label+'</p>'+inputBlock("answer-input") + hintButton();setupHints();$("submit-answer").onclick=checkAnswer;$("answer-input").focus();return;}
 }else{const raw=$("answer-input").value.trim().replace(",",".");ok=i===8?(raw==="7/10"||Number(raw)===.7):Number(raw)===q.answer;}
 if(ok)successRoom();else{playCue("wrong");feedback.textContent="Mekanizma doğrulanmadı. Verileri yeniden değerlendir."; }
}
function successRoom(){
 const i=state.room;if(state.solved[i]){closeModal();return;}
 state.solved[i]=true;state.score+=250;playCue("success");const door=currentRoom.interactables.find(o=>o.userData.interactId==="door-"+i);if(door?.userData.doorLeaves){door.userData.doorOpenAt=performance.now();const status=door.children.find(o=>o.name==="door status");if(status)status.material=new THREE.MeshStandardMaterial({color:0x63d39a,emissive:0x2b9b61,emissiveIntensity:1.5});}addItem("clearance-"+i,"Bölüm "+(i+1)+" erişim verisi","◆");addClue("Bölüm "+(i+1)+" doğrulandı",questions[i].title+" mekanizması başarıyla çalıştırıldı.");save();updateHUD();closeModal();toast("DOĞRULAMA BAŞARILI · ÇIKIŞ KİLİDİ SERBEST");
 if(i===9){state.completed=true;save();setTimeout(showEnding,450);}
}
function showEnding(){openModal("ANA PROTOKOL / TAMAMLANDI","Tesisten çıkış sağlandı",'<div class="paper"><b>SON ARAŞTIRMA KAYDI</b><p>Tesisin güvenlik protokolü, on ayrı matematiksel doğrulamayla yeniden kuruldu. Kayıp kayıtlar kurtarıldı ve ana çıkış açıldı.</p><p>Bu kez sistemi yalnızca yeniden başlatmadın; tesisin geçmişini de ortaya çıkardın.</p></div><p class="modal-copy">Tamamlanan oda: 10 / 10 · Puan: '+state.score+'</p><button class="modal-action" id="ending-home">ANA MENÜYE DÖN</button>');$("ending-home").onclick=()=>{closeModal();$("lock-screen").classList.add("hidden");$("game-screen").classList.add("hidden");$("title-screen").classList.remove("hidden");};}
function interact(id){
 playCue("click");if(id.startsWith("note-")){openDocument(id);return;}
 if(id.startsWith("puzzle-")){if(state.solved[state.room]){openModal("MEKANİZMA","Sistem etkin",'<p class="modal-copy">Bu bölümün doğrulaması tamamlandı. Çıkış kapısına ilerle.</p>');return;}openPuzzle();return;}
 if(id.startsWith("door-")){if(!state.solved[state.room]){openModal("GÜVENLİK KAPISI","ERİŞİM REDDEDİLDİ",'<p class="modal-copy">Kapı kilidi hâlâ aktif. Önce bu odanın matematiksel mekanizmasını çözmelisin.</p>');return;}if(state.room<9){playCue("door");setRoom(state.room+1);toast("SEKTÖR "+rooms[state.room].code+" · ERİŞİM SAĞLANDI");}else showEnding();return;}
}
function aimedTarget(){
 raycaster.setFromCamera(centerAim,camera);
 const hits=raycaster.intersectObjects(currentRoom.interactables,true);
 for(const hit of hits){let node=hit.object;while(node&&node!==currentRoom.group&&!node.userData.interactId)node=node.parent;if(node?.userData.interactId&&hit.distance<=3.2)return node;}
 return null;
}
function updateInteraction(){const o=aimedTarget();activeTarget=o;if(o){$("interaction-text").textContent=o.userData.label;$("interaction").classList.remove("hidden");}else $("interaction").classList.add("hidden");}
function move(dt){if(state.modal||state.paused||$("game-screen").classList.contains("hidden")||(!controls.isLocked&&!touchLook))return;const input={...keys,KeyW:keys.KeyW||touch.up,KeyA:keys.KeyA||touch.left,KeyS:keys.KeyS||touch.down,KeyD:keys.KeyD||touch.right};locomotion.update(dt,input);camera.position.y=1.68;}
function animate(t){requestAnimationFrame(animate);const dt=Math.min((t-lastTime)/1000||0,.04);lastTime=t;move(dt);currentRoom.group.traverse(o=>{if(o.userData.spin)o.rotation.y+=dt*.42;if(o.userData.pulse&&o.material)o.material.emissiveIntensity=1.1+Math.sin(t*.004)*.8;});const door=currentRoom.interactables.find(o=>o.userData.interactId==="door-"+state.room);if(door?.userData.doorOpenAt&&door.userData.doorLeaves){const k=Math.min((performance.now()-door.userData.doorOpenAt)/720,1);door.userData.doorLeaves[0].position.x=-.52-.68*k;door.userData.doorLeaves[1].position.x=.52+.68*k;if(k>=1)door.userData.doorOpenAt=0;}updateInteraction();renderer.render(scene,camera);}
function showMap(){const html=rooms.map((r,i)=>'<button class="map-row" data-room="'+i+'" '+(i>0&&!state.solved[i-1]?"disabled":"")+'><span>'+(i+1)+". "+r.name+'</span><small>'+(state.solved[i]?"TAMAMLANDI":i===state.room?"MEVCUT BÖLGE":i>state.room?"KİLİTLİ":"ERİŞİLEBİLİR")+'</small></button>').join("");openModal("TESİS PLANI","10 BÖLÜMLÜ ARAŞTIRMA KOMPLEKSİ",'<div class="map-list">'+html+'</div>');document.querySelectorAll("[data-room]").forEach(b=>b.onclick=()=>{const n=Number(b.dataset.room);if(n===0||state.solved[n-1]){setRoom(n);closeModal();}});}
function showJournal(){openModal("ARAŞTIRMA KAYITLARI","SAHA GÜNLÜĞÜ",state.clues.map(c=>'<div class="clue"><small>'+c.title+'</small>'+c.text+'</div>').join("")||'<p class="modal-copy">Henüz kayıt bulunamadı.</p>');}
function showSettings(){
 openModal("SİSTEM AYARLARI","SES VE ATMOSFER",'<p class="modal-copy">Oda ambiyansı ve etkileşim seslerinin genel seviyesini ayarla.</p><div class="range-control"><label for="volume-range">SES SEVİYESİ</label><output id="volume-value">'+Math.round(getVolume()*100)+'%</output><input id="volume-range" type="range" min="0" max="100" value="'+Math.round(getVolume()*100)+'"></div><button id="mute-toggle" class="modal-action">SESİ '+(isMuted()?"AÇ":"KAPAT")+'</button><button id="settings-back" class="modal-action">MENÜYE DÖN</button>');
 $("volume-range").oninput=e=>{setVolume(Number(e.target.value)/100);$("volume-value").textContent=e.target.value+"%";};
 $("mute-toggle").onclick=()=>{const on=toggleAudio();$("mute-toggle").textContent=on?"SESİ KAPAT":"SESİ AÇ";$("sound-btn").textContent=on?"SES AÇIK":"SES KAPALI";};
 $("settings-back").onclick=()=>{if(!$("title-screen").classList.contains("hidden"))closeModal();else pause();};
}
function pause(){
 openModal("SİSTEM DURAKLATILDI","GÖREV MENÜSÜ",'<p class="modal-copy">İlerlemen otomatik olarak kaydediliyor.</p><button id="resume-game" class="modal-action">GÖREVE DÖN</button><button id="settings-open" class="modal-action">AYARLAR</button><button id="exit-game" class="modal-action">ANA MENÜ</button>');
 $("resume-game").onclick=closeModal;$("settings-open").onclick=showSettings;
 $("exit-game").onclick=()=>{save();closeModal();$("lock-screen").classList.add("hidden");$("game-screen").classList.add("hidden");$("title-screen").classList.remove("hidden");};
}
function bindTouch(){
 document.querySelectorAll("[data-move]").forEach(b=>{const k=b.dataset.move;b.addEventListener("pointerdown",e=>{e.preventDefault();touch[k]=true;b.setPointerCapture(e.pointerId);});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>b.addEventListener(ev,()=>touch[k]=false));});
 const canvas=renderer.domElement;
 canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="touch"&&touchLook){touchPointer=e.pointerId;touchX=e.clientX;touchY=e.clientY;canvas.setPointerCapture(e.pointerId);}});
 canvas.addEventListener("pointermove",e=>{if(e.pointerType==="touch"&&touchLook&&touchPointer===e.pointerId){const dx=e.clientX-touchX,dy=e.clientY-touchY;touchX=e.clientX;touchY=e.clientY;yaw-=dx*.004;pitch=Math.max(-1.25,Math.min(1.25,pitch-dy*.004));camera.rotation.set(pitch,yaw,0);}});
 ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>canvas.addEventListener(ev,()=>{touchPointer=null;}));
 canvas.addEventListener("click",()=>{if(!touchLook&&!controls.isLocked&&matchMedia("(pointer:fine)").matches)controls.lock();});
}
function enterTouchMode(){touchLook=true;$("lock-screen").classList.add("hidden");}
controls.addEventListener("lock",()=>{$("lock-screen").classList.add("hidden");});
controls.addEventListener("unlock",()=>{if(!$("game-screen").classList.contains("hidden")&&!state.modal&&!touchLook)$("lock-screen").classList.remove("hidden");});

$("start-btn").onclick=()=>{startAudio();if(!load())reset();renderInventory();renderClues();$("title-screen").classList.add("hidden");$("game-screen").classList.remove("hidden");setRoom(state.room);$("lock-screen").classList.remove("hidden");resize();};
$("new-game-btn")?.addEventListener("click",()=>{startAudio();reset();renderInventory();renderClues();$("title-screen").classList.add("hidden");$("game-screen").classList.remove("hidden");setRoom(0);$("lock-screen").classList.remove("hidden");resize();});
$("settings-menu-btn")?.addEventListener("click",()=>{startAudio();showSettings();});
$("exit-btn")?.addEventListener("click",()=>{window.close();if(!window.closed)openModal("OTURUM SONLANDIRILDI","OYUNDAN ÇIKIŞ",'<p class="modal-copy">Tarayıcı güvenlik kuralları bu sekmenin otomatik kapatılmasına izin vermiyor. Oyundan çıkmak için bu sekmeyi kapatabilirsin.</p><button class="modal-action" id="exit-confirm">MENÜYE DÖN</button>');$("exit-confirm")?.addEventListener("click",closeModal);});
$("modal-close").onclick=closeModal;$("modal").addEventListener("click",e=>{if(e.target===$("modal"))closeModal();});
$("journal-btn").onclick=showJournal;$("map-btn").onclick=showMap;$("pause-btn").onclick=pause;$("touch-interact").onclick=()=>{if(activeTarget&&!state.modal)interact(activeTarget.userData.interactId);};$("sound-btn")?.addEventListener("click",()=>{$("sound-btn").textContent=toggleAudio()?"SES AÇIK":"SES KAPALI";startAudio();});
window.addEventListener("keydown",e=>{keys[e.code]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();if(e.code==="KeyE"&&activeTarget&&!state.modal)interact(activeTarget.userData.interactId);if(e.code==="Escape"&&state.modal)closeModal();else if(e.code==="Escape"&&!state.modal)pause();});
window.addEventListener("keyup",e=>keys[e.code]=false);window.addEventListener("blur",()=>{Object.keys(keys).forEach(k=>keys[k]=false);Object.keys(touch).forEach(k=>touch[k]=false);});
try{const hasSave=!!(localStorage.getItem(saveKey)||localStorage.getItem("kayip-protokol-topdown-v2")||localStorage.getItem("kayip-protokol-3d-v1"));$("start-btn").innerHTML=hasSave?"KALDIĞIN YERDEN DEVAM ET <span>↗</span>":"KAYIT BULUNAMADI";$("start-btn").disabled=!hasSave;}catch(e){$("start-btn").disabled=true;}bindTouch();currentRoom=rooms[0];rooms[0].group.visible=true;camera.position.set(0,1.68,5.8);locomotion.rebuild(currentRoom.group);updateHUD();renderInventory();renderClues();resize();$("touch-mode-btn").onclick=enterTouchMode;$("resume-pointer").onclick=()=>controls.lock();$("lock-screen").addEventListener("click",e=>{if(e.target===$("lock-screen")){if(matchMedia("(pointer:fine)").matches)controls.lock();}});requestAnimationFrame(animate);
