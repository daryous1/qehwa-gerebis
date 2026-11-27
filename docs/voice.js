let mic=null,peers=new Map(),ice=[],self,send,last=0,stamp=0,busy=false,generation=0
export const voiceOn=()=>!!mic
export const muted=()=>mic&&!mic.getAudioTracks()[0].enabled
export function mute(){if(mic)mic.getAudioTracks()[0].enabled=!mic.getAudioTracks()[0].enabled}
export async function connect(id,post){if(!navigator.mediaDevices?.getUserMedia)throw Error('Voice needs HTTPS and microphone access.');let stream=await navigator.mediaDevices.getUserMedia({audio:true});try{let r=await post('voice',{on:true});ice=r.iceServers;self=id;send=post;mic=stream;last=0;stamp=Date.now();generation++}catch(e){stream.getTracks().forEach(t=>t.stop());throw e}}
function close(id){let p=peers.get(id);if(p){p.pc.onicecandidate=null;p.pc.close();p.audio.remove();peers.delete(id)}}
export async function disconnect(){generation++;mic?.getTracks().forEach(t=>t.stop());mic=null;for(const id of peers.keys())close(id);if(send)await send('voice',{on:false}).catch(()=>{});send=null;last=0}
export const since=()=>last
export async function sync(table,notify){
 if(!mic||busy)return;busy=true;const gen=generation
 try{if(Date.now()-stamp>12000){await send('voice',{on:true});stamp=Date.now()}
 const ids=table.members.filter(m=>m.voice&&m.id!==self).map(m=>m.id);for(const id of peers.keys())if(!ids.includes(id))close(id)
 for(const id of ids){if(peers.has(id))continue;let pc=new RTCPeerConnection({iceServers:ice}),audio=document.createElement('audio');audio.autoplay=true;document.body.append(audio);let p={pc,audio,queue:[]};peers.set(id,p)
 for(const track of mic.getTracks())pc.addTrack(track,mic)
 pc.ontrack=e=>{audio.srcObject=e.streams[0];audio.play().catch(()=>notify('Tap the page to enable audio playback.'))}
 pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')notify('Voice connection failed. Leave and rejoin voice, or configure a TURN relay for this network.')}
 pc.onicecandidate=e=>{if(e.candidate&&send)send('signal',{to:id,data:{candidate:e.candidate.toJSON()}}).catch(()=>{})}
 if(self<id){await pc.setLocalDescription(await pc.createOffer());await send('signal',{to:id,data:{description:pc.localDescription.toJSON()}})}
 }
 for(const s of table.signals){if(gen!==generation)return;last=Math.max(last,s.seq);let p=peers.get(s.from);if(!p)continue;let {pc}=p
 if(s.data.description){await pc.setRemoteDescription(s.data.description);for(const c of p.queue)await pc.addIceCandidate(c);p.queue=[];if(s.data.description.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());await send('signal',{to:s.from,data:{description:pc.localDescription.toJSON()}})}}
 else if(s.data.candidate){if(pc.remoteDescription)await pc.addIceCandidate(s.data.candidate);else p.queue.push(s.data.candidate)}
 }
 }finally{busy=false}
}
