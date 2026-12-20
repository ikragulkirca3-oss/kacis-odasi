import * as THREE from "three";
import { buildRoom, ROOM_COUNT } from "./room-scenes.js";
import { startAudio, setAmbience, playCue, toggleAudio } from "./audio-system.js";
import { addModel } from "./model-decor.js";
const $=id=>document.getElementById(id),world=$("world");
const scene=new THREE.Scene();scene.background=new THREE.Color(0x101820);scene.fog=new THREE.Fog(0x101820,35,70);
const camera=new THREE.OrthographicCamera(-12,12,9,-9,.1,100);
camera.position.set(0,28,0.01);camera.up.set(0,0,-1);camera.lookAt(0,0,0);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;world.appendChild(renderer.domElement);
const rooms=Array.from({length:ROOM_COUNT},(_,i)=>buildRoom(i));rooms.forEach((r,i)=>{r.group.visible=false;scene.add(r.group);});
// Authored 3D assets complement the bespoke room architecture; procedural systems remain the fallback.
const modelPlans=[[0,"Laboratory_cabinet_NakedSingularity.fbx",[-8,0,-2],[2.1,2.3,2.1]],[1,"GameRadyLab.fbx",[8,0,-3],[2.4,2.4,2.4]],[3,"Poroba_1.fbx",[8,0,3],[2.4,2.3,2.4]],[5,"Laboratory_cabinet_NakedSingularity.fbx",[-8,0,2],[2.0,2.2,2.0]],[8,"GameRadyLab.fbx",[8,0,3],[2.0,2.1,2.0]]];
modelPlans.forEach(([i,file,pos,size])=>addModel(rooms[i].group,file,pos,size));
const player=new THREE.Group();const body=new THREE.Mesh(new THREE.CylinderGeometry(.32,.38,.22,24),new THREE.MeshStandardMaterial({color:0xe8eee9,metalness:.25,roughness:.3}));body.position.y=.18;body.castShadow=true;player.add(body);
const ring=new THREE.Mesh(new THREE.TorusGeometry(.47,.045,8,32),new THREE.MeshBasicMaterial({color:0x69d9ca}));ring.rotation.x=Math.PI/2;ring.position.y=.08;player.add(ring);
const pointer=new THREE.Mesh(new THREE.ConeGeometry(.19,.5,3),new THREE.MeshBasicMaterial({color:0xd8a76d}));pointer.rotation.x=Math.PI/2;pointer.rotation.z=Math.PI;pointer.position.set(0,.22,-.42);player.add(pointer);scene.add(player);
const raycaster=new THREE.Raycaster(),pointerNdc=new THREE.Vector2(),floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hitPoint=new THREE.Vector3();
const state={room:0,solved:Array(10).fill(false),found:[],inventory:[],clues:[],completed:false,modal:false,paused:false,score:0,started:0,toastTimer:0,hintStage:0};
const saveKey="kayip-protokol-topdown-v2",keys={},touch={};
let currentRoom=rooms[0],targetMove=null,lastTime=0,activeTarget=null;
const story=[
 ["Tesisin başlangıç kaydı","Araştırma tesisi A-01 bölgesinde otomatik güvenlik protokolüne geçti. Ana ağdan gelen son mesaj yarıda kesilmiş. Laboratuvar konsolu çıkış kodunu bekliyor."],
 ["Kayıp arşiv","Arşiv kayıtlarında bazı deneylerin silindiği görülüyor. Silinmeden önce bırakılan notlar, tesisin enerji sistemine yapılan müdahaleyi işaret ediyor."],
 ["Enerji kesintisi","Jeneratör kayıtları, güç hücrelerinin yanlış değerlerle eşleştirildiğini gösteriyor. Enerji sistemi yeniden çalışırsa derin bölümlere erişim sağlanabilir."],
 ["Geometri deneyi","Optik test alanı, tesisteki güvenlik lazerlerini kalibre etmek için kullanılmış. Ölçüm protokolü devre dışı bırakılmış."],
 ["Şifreleme kaydı","Tesisin dijital güvenlik sistemi, tek bir merkezden yönetiliyor. Şifreleme terminalinde bırakılan denklem, sistemin doğrulama anahtarı."],
 ["Yarım kalan deney","Biyoteknoloji laboratuvarındaki deney yarıda kesilmiş. Ölçüm kayıtları, karışım tanklarının doğru oranla yeniden ayarlanması gerektiğini gösteriyor."],
 ["Optik günlük","Ayna odasındaki test, ışık yönlendirme sisteminin güvenlik kilidiyle bağlantılı olduğunu doğruluyor. Hedef alıcı yeniden etkinleştirilmeli."],
 ["Mekanik bakım raporu","Bakım ekibi, ana kapının iki bağımsız mekanik kilitle korunduğunu yazmış. Her iki kol da doğru konuma getirilmeden kapı hareket etmiyor."],
 ["Son veri aktarımı","Güvenlik merkezindeki kayıtlar, tesisin tüm bölümlerinden veri toplandığını gösteriyor. Son erişim katmanı olasılık doğrulaması istiyor."],
 ["Ana protokol","Son kayıt, tesisin otomatik güvenlik protokolünün insan müdahalesi olmadan kapatılmadığını ortaya koyuyor. Çıkış kapısı ana kontrol platformundan yönetiliyor."]
];
const questions=[
 {title:"Laboratuvar güvenlik şifresi",text:"Bir laboratuvarın güvenlik sistemi üç aşamalı bir şifreyle korunmaktadır. Şifreyi oluşturan x sayısı için:",formula:"3(2x − 4) − 2(x + 1) = 30",answer:11,hints:["Önce parantezleri dağıt.","Benzer terimleri bir araya getir: 6x − 12 − 2x − 2 = 30.","Denklemi 4x − 14 = 30 biçimine getir."]},
 {title:"Arşiv ölçüm paneli",text:"Dikdörtgen güvenlik panelinin alanı 180 birimkaredir. Uzun kenarı kısa kenarından 3 birim fazladır. Panelin çevresini bul.",formula:"x(x + 3) = 180",choices:[48,52,54,60],answer:54,hints:["Kısa kenara x, uzun kenara x + 3 de.","x² + 3x − 180 = 0 denklemini çarpanlarına ayır.","Pozitif kenarlar 12 ve 15 birimdir."]},
 {title:"Enerji hücreleri",text:"İki A hücresi ve üç B hücresi toplam 19 birim enerji üretir. Üç A hücresi ve iki B hücresi toplam 21 birim enerji üretir. A ve B hücrelerinin değerlerini bul.",formula:"2A + 3B = 19     /     3A + 2B = 21",answerA:5,answerB:3,hints:["Denklemleri yok etme yöntemiyle çözebilirsin.","İlk denklemi 3, ikinciyi 2 ile çarparak A katsayılarını eşitle.","A = 5 bulduğunda yerine koyarak B'yi hesapla."]},
 {title:"Geometrik lazer alanı",text:"Dik üçgen biçimindeki lazer alanının dik kenarları 9 ve 12 metredir. Önce hipotenüsü, ardından üçgenin alanını bul.",formula:"c² = 9² + 12²     /     Alan = (9 × 12) / 2",stages:[{label:"1. AŞAMA · HİPOTENÜS",answer:15,hints:["Pisagor bağıntısını kullan: c² = a² + b².","9² + 12² = 81 + 144.","225'in karekökünü bul."]},{label:"2. AŞAMA · ALAN",answer:54,hints:["Üçgenin alanı taban × yükseklik / 2.","Dik kenarlar birbirine diktir; taban ve yükseklik olarak kullanılabilir.","9 × 12 değerini 2'ye böl."]}]},
 {title:"Şifreleme fonksiyonu",text:"Şifreleme cihazı f(x) = 2x² − 3x + 1 işlemini uyguluyor. Ekranda 21 sayısı görülüyor. Pozitif tam sayı x değerini bul.",formula:"2x² − 3x + 1 = 21",answer:4,hints:["Fonksiyon değerini 21'e eşitle.","2x² − 3x − 20 = 0 denklemini elde et.","Çarpanlara ayır: (2x + 5)(x − 4) = 0. Pozitif kökü seç."]},
 {title:"Deney karışım oranı",text:"A ve B maddeleri 3:5 oranında karıştırılıyor. Toplam karışım 64 litredir. B maddesinin miktarını bul.",formula:"A : B = 3 : 5     ·     Toplam = 64 L",answer:40,hints:["Toplam oran parçası sayısını bul: 3 + 5.","64 litreyi toplam 8 eş parçaya böl.","B maddesi 5 parçadan oluşur."]},
 {title:"Optik açı düzeneği",text:"Üçgen biçimindeki ayna sisteminin iç açıları 2x, 3x ve 4x'tir. En büyük açıyı bul.",formula:"2x + 3x + 4x = 180°",answer:80,hints:["Üçgenin iç açıları toplamı 180°'dir.","9x = 180° eşitliğinden x'i bul.","En büyük açı 4x'tir."]},
 {title:"Mekanik kilit kolları",text:"Mekanik kolun hareketi x² − 7x + 12 = 0 denklemiyle modelleniyor. İki kökü bul ve iki kola ayrı ayrı yerleştir.",formula:"x² − 7x + 12 = 0",answerPair:[3,4],hints:["Çarpımları 12, toplamları 7 olan iki sayı ara.","Denklemi (x − 3)(x − 4) = 0 biçiminde yaz.","Kökler 3 ve 4'tür; iki kola ayrı ayrı gir."]},
 {title:"Güvenlik ışıkları olasılığı",text:"Sistemde 5 kırmızı, 3 mavi ve 2 yeşil ışık bulunuyor. Rastgele seçilen ışığın mavi olmama olasılığını bul.",formula:"P(mavi değil) = ?",answer:"7/10",hints:["Toplam ışık sayısını hesapla.","Mavi olmayan ışıklar kırmızı ve yeşildir.","Uygun durum / tüm durumlar oranını yaz."]},
 {title:"Son güvenlik protokolü",text:"Önce x² − 5x + 6 = 0 denkleminin büyük kökünü bul. Ardından bu kökü f(x) = x² + 2x fonksiyonunda kullan.",formula:"Büyük kök → f(x) = x² + 2x",stages:[{label:"1. AŞAMA · BÜYÜK KÖK",answer:3,hints:["Çarpımları 6, toplamları 5 olan sayıları düşün.","Denklem (x − 2)(x − 3) = 0 biçiminde çarpanlara ayrılır.","Köklerden büyük olanı seç."]},{label:"2. AŞAMA · FİNAL ŞİFRESİ",answer:15,hints:["Bulduğun büyük kökü x yerine yaz.","f(3) = 3² + 2 × 3.","9 + 6 işlemini tamamla."]}]}
];
function resize(){const w=world.clientWidth,h=world.clientHeight;if(!w||!h)return;const aspect=w/h,viewH=Math.max(17.5,22/aspect)*1.05;camera.left=-viewH*aspect/2;camera.right=viewH*aspect/2;camera.top=viewH/2;camera.bottom=-viewH/2;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(world);window.addEventListener("resize",resize);
function addClue(title,text){if(state.clues.some(x=>x.title===title))return;state.clues.push({title,text});renderClues();save();}
function addItem(id,name,icon="▣"){if(state.inventory.some(x=>x.id===id))return;state.inventory.push({id,name,icon});renderInventory();save();}
function save(){try{localStorage.setItem(saveKey,JSON.stringify({room:state.room,solved:state.solved,found:state.found,inventory:state.inventory,clues:state.clues,completed:state.completed,score:state.score}));}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem(saveKey)||"null");if(!d)return false;state.room=Math.min(9,Math.max(0,d.room||0));state.solved=Array.isArray(d.solved)&&d.solved.length===10?d.solved:Array(10).fill(false);state.found=d.found||[];state.inventory=d.inventory||[];state.clues=d.clues||[];state.completed=!!d.completed;state.score=d.score||0;return true;}catch(e){return false;}}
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
function setRoom(index){rooms.forEach((r,i)=>r.group.visible=i===index);state.room=index;currentRoom=rooms[index];player.position.set(0,.02,5.8);targetMove=null;activeTarget=null;setAmbience(index);const door=currentRoom.interactables.find(o=>o.userData.interactId==="door-"+index);if(state.solved[index]&&door?.userData.doorLeaves){door.userData.doorLeaves[0].position.x=-1.2;door.userData.doorLeaves[1].position.x=1.2;}updateHUD();save();}
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.remove("hidden");clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.add("hidden"),2500);}
function openModal(kicker,title,html){state.modal=true;targetMove=null;$("modal-kicker").textContent=kicker;$("modal-title").textContent=title;$("modal-content").innerHTML=html;$("modal").classList.remove("hidden");}
function closeModal(){state.modal=false;$("modal").classList.add("hidden");}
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
function showEnding(){openModal("ANA PROTOKOL / TAMAMLANDI","Tesisten çıkış sağlandı",'<div class="paper"><b>SON ARAŞTIRMA KAYDI</b><p>Tesisin güvenlik protokolü, on ayrı matematiksel doğrulamayla yeniden kuruldu. Kayıp kayıtlar kurtarıldı ve ana çıkış açıldı.</p><p>Bu kez sistemi yalnızca yeniden başlatmadın; tesisin geçmişini de ortaya çıkardın.</p></div><p class="modal-copy">Tamamlanan oda: 10 / 10 · Puan: '+state.score+'</p><button class="modal-action" id="ending-home">ANA MENÜYE DÖN</button>');$("ending-home").onclick=()=>{closeModal();$("game-screen").classList.add("hidden");$("title-screen").classList.remove("hidden");};}
function interact(id){
 playCue("click");if(id.startsWith("note-")){openDocument(id);return;}
 if(id.startsWith("puzzle-")){if(state.solved[state.room]){openModal("MEKANİZMA","Sistem etkin",'<p class="modal-copy">Bu bölümün doğrulaması tamamlandı. Çıkış kapısına ilerle.</p>');return;}openPuzzle();return;}
 if(id.startsWith("door-")){if(!state.solved[state.room]){openModal("GÜVENLİK KAPISI","ERİŞİM REDDEDİLDİ",'<p class="modal-copy">Kapı kilidi hâlâ aktif. Önce bu odanın matematiksel mekanizmasını çözmelisin.</p>');return;}if(state.room<9){playCue("door");setRoom(state.room+1);toast("SEKTÖR "+rooms[state.room].code+" · ERİŞİM SAĞLANDI");}else showEnding();return;}
}
function nearestTarget(){let best=null,dist=2.2;for(const o of currentRoom.interactables){const p=new THREE.Vector3();o.getWorldPosition(p);const d=Math.hypot(p.x-player.position.x,p.z-player.position.z);if(d<dist){dist=d;best=o;}}return best;}
function updateInteraction(){const o=nearestTarget();activeTarget=o;if(o){$("interaction-text").textContent=o.userData.label;$("interaction").classList.remove("hidden");}else $("interaction").classList.add("hidden");}
function blocked(x,z){if(Math.abs(x)>10.15||Math.abs(z)>7.15)return true;for(const b of currentRoom.colliders){const nx=Math.max(b.x-b.w/2,Math.min(x,b.x+b.w/2)),nz=Math.max(b.z-b.d/2,Math.min(z,b.z+b.d/2));if((x-nx)**2+(z-nz)**2<.42**2)return true;}return false;}
function move(dt){if(state.modal||state.paused||$("game-screen").classList.contains("hidden"))return;let x=(keys.KeyD||keys.ArrowRight||touch.right?1:0)-(keys.KeyA||keys.ArrowLeft||touch.left?1:0),z=(keys.KeyS||keys.ArrowDown||touch.down?1:0)-(keys.KeyW||keys.ArrowUp||touch.up?1:0);if(targetMove){const dx=targetMove.x-player.position.x,dz=targetMove.z-player.position.z,len=Math.hypot(dx,dz);if(len<.18)targetMove=null;else{x=dx/len;z=dz/len;}}const len=Math.hypot(x,z);if(len){x/=len;z/=len;const step=3.7*dt,n=Math.max(1,Math.ceil(step/.08));for(let j=0;j<n;j++){const nx=player.position.x+x*step/n,nz=player.position.z+z*step/n;if(!blocked(nx,player.position.z))player.position.x=nx;if(!blocked(player.position.x,nz))player.position.z=nz;}player.rotation.y=Math.atan2(x,-z);if(targetMove&&Math.hypot(targetMove.x-player.position.x,targetMove.z-player.position.z)<.2)targetMove=null;}}
function animate(t){requestAnimationFrame(animate);const dt=Math.min((t-lastTime)/1000||0,.04);lastTime=t;move(dt);currentRoom.group.traverse(o=>{if(o.userData.spin)o.rotation.y+=dt*.42;if(o.userData.pulse&&o.material)o.material.emissiveIntensity=1.1+Math.sin(t*.004)*.8;});const door=currentRoom.interactables.find(o=>o.userData.interactId==="door-"+state.room);if(door?.userData.doorOpenAt&&door.userData.doorLeaves){const k=Math.min((performance.now()-door.userData.doorOpenAt)/720,1);door.userData.doorLeaves[0].position.x=-.52-.68*k;door.userData.doorLeaves[1].position.x=.52+.68*k;if(k>=1)door.userData.doorOpenAt=0;}updateInteraction();renderer.render(scene,camera);}
function screenToWorld(e){const rect=renderer.domElement.getBoundingClientRect();pointerNdc.x=((e.clientX-rect.left)/rect.width)*2-1;pointerNdc.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointerNdc,camera);if(raycaster.ray.intersectPlane(floorPlane,hitPoint))return hitPoint.clone();return null;}
renderer.domElement.addEventListener("pointerdown",e=>{if(state.modal)return;const pt=screenToWorld(e);if(!pt)return;const target=nearestTarget();if(target){const pos=new THREE.Vector3();target.getWorldPosition(pos);if(Math.hypot(pos.x-player.position.x,pos.z-player.position.z)<2.2&&Math.hypot(pos.x-pt.x,pos.z-pt.z)<1.8){interact(target.userData.interactId);return;}}targetMove={x:THREE.MathUtils.clamp(pt.x,-9.5,9.5),z:THREE.MathUtils.clamp(pt.z,-6.5,6.5)};});
function showMap(){const html=rooms.map((r,i)=>'<button class="map-row" data-room="'+i+'" '+(i>0&&!state.solved[i-1]?"disabled":"")+'><span>'+(i+1)+". "+r.name+'</span><small>'+(state.solved[i]?"TAMAMLANDI":i===state.room?"MEVCUT BÖLGE":i>state.room?"KİLİTLİ":"ERİŞİLEBİLİR")+'</small></button>').join("");openModal("TESİS PLANI","10 BÖLÜMLÜ ARAŞTIRMA KOMPLEKSİ",'<div class="map-list">'+html+'</div>');document.querySelectorAll("[data-room]").forEach(b=>b.onclick=()=>{const n=Number(b.dataset.room);if(n===0||state.solved[n-1]){setRoom(n);closeModal();}});}
function showJournal(){openModal("ARAŞTIRMA KAYITLARI","SAHA GÜNLÜĞÜ",state.clues.map(c=>'<div class="clue"><small>'+c.title+'</small>'+c.text+'</div>').join("")||'<p class="modal-copy">Henüz kayıt bulunamadı.</p>');}
function pause(){openModal("SİSTEM DURAKLATILDI","GÖREV MENÜSÜ",'<p class="modal-copy">İlerlemen otomatik olarak kaydediliyor.</p><button id="resume-game" class="modal-action">GÖREVE DÖN</button><button id="exit-game" class="modal-action">ANA MENÜ</button>');$("resume-game").onclick=closeModal;$("exit-game").onclick=()=>{save();closeModal();$("game-screen").classList.add("hidden");$("title-screen").classList.remove("hidden");};}
function bindTouch(){document.querySelectorAll("[data-move]").forEach(b=>{const k=b.dataset.move;b.addEventListener("pointerdown",e=>{e.preventDefault();touch[k]=true;b.setPointerCapture(e.pointerId);});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>b.addEventListener(ev,()=>touch[k]=false));});}
$("start-btn").onclick=()=>{startAudio();if(!load())reset();renderInventory();renderClues();setRoom(state.room);$("title-screen").classList.add("hidden");$("game-screen").classList.remove("hidden");resize();};
$("new-game-btn")?.addEventListener("click",()=>{startAudio();reset();renderInventory();renderClues();setRoom(0);$("title-screen").classList.add("hidden");$("game-screen").classList.remove("hidden");resize();});
$("modal-close").onclick=closeModal;$("modal").addEventListener("click",e=>{if(e.target===$("modal"))closeModal();});
$("journal-btn").onclick=showJournal;$("map-btn").onclick=showMap;$("pause-btn").onclick=pause;$("sound-btn")?.addEventListener("click",()=>{$("sound-btn").textContent=toggleAudio()?"SES AÇIK":"SES KAPALI";startAudio();});
window.addEventListener("keydown",e=>{keys[e.code]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();if(e.code==="KeyE"&&activeTarget&&!state.modal)interact(activeTarget.userData.interactId);if(e.code==="Escape"&&state.modal)closeModal();else if(e.code==="Escape"&&!state.modal)pause();});
window.addEventListener("keyup",e=>keys[e.code]=false);window.addEventListener("blur",()=>{Object.keys(keys).forEach(k=>keys[k]=false);Object.keys(touch).forEach(k=>touch[k]=false);});
bindTouch();currentRoom=rooms[0];rooms[0].group.visible=true;player.position.set(0,.02,5.8);updateHUD();renderInventory();renderClues();resize();requestAnimationFrame(animate);
