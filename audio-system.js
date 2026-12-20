let context=null,master=null,ambience=null,ambienceFilter=null,muted=false,drones=[],currentRoom=0,volume=.55;
const profiles=[[72,108],[48,73],[42,63],[96,144],[55,82],[88,132],[64,96],[38,57],[50,75],[36,54]];
const timbres=[["sine","triangle"],["triangle","sine"],["sawtooth","triangle"],["sine","sine"],["square","triangle"],["sine","triangle"],["sine","sawtooth"],["sawtooth","square"],["triangle","sine"],["sine","triangle"]];
const filterProfiles=[220,150,420,520,300,260,680,360,240,190];
function boot(){
 if(context)return context;
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
 context=new C();master=context.createGain();master.gain.value=muted?0:volume;master.connect(context.destination);
 ambience=context.createGain();ambience.gain.value=.035;const filter=context.createBiquadFilter();ambienceFilter=filter;filter.type="lowpass";filter.frequency.value=filterProfiles[currentRoom]||220;filter.connect(ambience);ambience.connect(master);
 for(const i of [0,1]){const o=context.createOscillator();const g=context.createGain();o.type=timbres[currentRoom][i];o.frequency.value=55+i*20;g.gain.value=i?.32:.68;o.connect(g);g.connect(filter);o.start();drones.push(o);}
 const profile=profiles[currentRoom]||profiles[0];drones.forEach((o,i)=>o.frequency.setValueAtTime(profile[i],context.currentTime));
 return context;
}
export function startAudio(){const c=boot();if(c&&c.state==="suspended")c.resume();}
export function setAmbience(room){
 currentRoom=room;const c=context;if(!c)return;const f=profiles[room]||profiles[0];
 drones.forEach((o,i)=>{o.type=timbres[room][i];o.frequency.setTargetAtTime(f[i],c.currentTime,1.4);});
 if(ambienceFilter)ambienceFilter.frequency.setTargetAtTime(filterProfiles[room]||220,c.currentTime,1.8);
}
export function playCue(kind="click"){
 const c=boot();if(!c)return;const now=c.currentTime;
 const tones=kind==="success"?[523,659,784]:kind==="wrong"?[155,120]:kind==="door"?[220,330,440]:kind==="note"?[440,554]:[660];
 tones.forEach((hz,i)=>{const o=c.createOscillator(),g=c.createGain();o.type=kind==="wrong"?"triangle":"sine";o.frequency.setValueAtTime(hz,now+i*.105);g.gain.setValueAtTime(.0001,now+i*.105);g.gain.exponentialRampToValueAtTime(kind==="success"?.16:.09,now+i*.105+.025);g.gain.exponentialRampToValueAtTime(.0001,now+i*.105+.22);o.connect(g);g.connect(master);o.start(now+i*.105);o.stop(now+i*.105+.24);});
}
export function toggleAudio(){muted=!muted;if(master)master.gain.setTargetAtTime(muted?0:volume,context.currentTime,.08);return !muted;}

export function getVolume(){return volume;}
export function setVolume(value){volume=Math.max(0,Math.min(1,Number(value)||0));if(master&&!muted)master.gain.setTargetAtTime(volume,context.currentTime,.06);}

export function isMuted(){return muted;}
