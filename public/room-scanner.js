// Client-side QR scanning. Images and camera frames are never uploaded.
const codePattern=/^[A-F0-9]{16}$/i;
const allowedHosts=new Set(['jula2026-1754b.web.app','jula2026-1754b.firebaseapp.com']);
export function parseRoomQR(value){
 const raw=String(value??'').trim();
 if(codePattern.test(raw))return raw.toUpperCase();
 try{const u=new URL(raw);
  if(u.protocol!=='https:'||!allowedHosts.has(u.hostname)||u.port||u.username||u.password||!['/','/index.html','/multi.html'].includes(u.pathname))return null;
  const rooms=u.searchParams.getAll('room');
  return rooms.length===1&&codePattern.test(rooms[0])?rooms[0].toUpperCase():null;
 }catch{return null}
}
let decoderPromise;
function loadDecoder(){
 if(typeof globalThis.jsQR==='function')return Promise.resolve(globalThis.jsQR);
 if(!decoderPromise)decoderPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='/vendor/jsQR.js';script.async=true;
  script.onload=()=>{if(typeof globalThis.jsQR==='function')resolve(globalThis.jsQR);else reject(Error('QR-leseren kunne ikke lastes.'))};
  script.onerror=()=>{script.remove();reject(Error('QR-leseren kunne ikke lastes.'))};document.head.append(script);
 }).catch(e=>{decoderPromise=null;throw e});
 return decoderPromise;
}
export function createRoomScanner({onCode}){
 let session=null;
 function stopCamera(s){s.cameraGeneration++;if(s.raf)cancelAnimationFrame(s.raf);s.raf=0;if(s.stream)s.stream.getTracks().forEach(t=>t.stop());s.stream=null;s.video.pause();s.video.srcObject=null;s.video.hidden=true;}
 function close(){const s=session;if(!s)return;session=null;stopCamera(s);s.dialog.remove();if(s.previous?.isConnected)s.previous.focus();}
 const current=s=>session===s;
 function status(s,message){if(current(s))s.status.textContent=message}
 function accept(s,value){if(!current(s))return false;const c=parseRoomQR(value);if(!c){status(s,'Dette er ikke en gyldig QR-kode for Espen Quiz 2027. Prøv en annen kode.');return false}close();onCode(c);return true;}
 function decode(s,source,w,h,max=1280){if(!w||!h)return null;const scale=Math.min(1,max/Math.max(w,h));s.canvas.width=Math.max(1,Math.round(w*scale));s.canvas.height=Math.max(1,Math.round(h*scale));s.ctx.drawImage(source,0,0,s.canvas.width,s.canvas.height);const frame=s.ctx.getImageData(0,0,s.canvas.width,s.canvas.height);return s.decoder(frame.data,frame.width,frame.height,{inversionAttempts:'attemptBoth'})?.data||null;}
 async function camera(s){
  if(!current(s))return;stopCamera(s);const generation=s.cameraGeneration;const alive=()=>current(s)&&generation===s.cameraGeneration;
  if(!navigator.mediaDevices?.getUserMedia){status(s,'Kamera er ikke tilgjengelig her. Åpne i Safari eller Chrome, eller velg et bilde.');return}
  status(s,'Tillat kameratilgang for å skanne QR-koden.');
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   if(!alive()){stream.getTracks().forEach(t=>t.stop());return}
   s.stream=stream;s.video.srcObject=stream;s.video.hidden=false;await s.video.play();
   if(!alive())return;
   s.decoder=await loadDecoder();if(!alive())return;status(s,'Hold QR-koden innenfor kamerabildet.');
   let last=0;
   const scan=now=>{if(!alive())return;if(now-last>=200&&s.video.readyState>=2){last=now;try{const data=decode(s,s.video,s.video.videoWidth,s.video.videoHeight,960);if(data&&accept(s,data))return;}catch{status(s,'Kamerabildet kunne ikke leses. Prøv igjen eller velg et bilde.')}}if(alive())s.raf=requestAnimationFrame(scan)};
   s.raf=requestAnimationFrame(scan);
  }catch(err){if(alive()){stopCamera(s);status(s,err?.name==='NotAllowedError'?'Kameratilgang ble ikke gitt. Tillat kamera i nettleseren, eller velg et bilde.':'Kunne ikke åpne kameraet. Prøv Safari eller Chrome, eller velg et bilde.');}}
 }
 async function image(s,file){
  if(!current(s)||!file)return;stopCamera(s);const generation=s.cameraGeneration;const alive=()=>current(s)&&generation===s.cameraGeneration;
  status(s,'Leser QR-koden fra bildet …');let url;
  try{
   s.decoder=await loadDecoder();if(!alive())return;
   url=URL.createObjectURL(file);const img=new Image();img.src=url;await new Promise((resolve,reject)=>{if(img.complete&&img.naturalWidth)resolve();else{img.onload=resolve;img.onerror=reject}});
   if(!alive())return;const data=decode(s,img,img.naturalWidth,img.naturalHeight,1600);
   if(!data){status(s,'Fant ingen QR-kode i bildet. Velg et skarpere bilde med hele koden synlig.');return}accept(s,data);
  }catch{if(alive())status(s,'Bildet kunne ikke leses. Prøv et annet bilde eller skriv inn koden manuelt.');}finally{if(url)URL.revokeObjectURL(url);}
 }
 function open(){
  close();const dialog=document.createElement('dialog');dialog.className='room-scanner';dialog.setAttribute('aria-label','Skann QR-kode');
  dialog.innerHTML='<div class="scanner-panel"><h2>Skann QR-kode</h2><p>Skann invitasjonen til Espen Quiz 2027.</p><video playsinline muted autoplay hidden aria-label="Kameraforhåndsvisning"></video><p class="scanner-status" role="status" aria-live="polite"></p><button class="primary wide" type="button" data-scan="camera">Åpne kamera</button><label class="scanner-file">Velg QR-kode fra bilder<input type="file" accept="image/*" aria-label="Velg QR-kode fra bilder"></label><button class="wide" type="button" data-scan="close">Avbryt – skriv inn kode</button></div>';
  const canvas=document.createElement('canvas'),s={dialog,video:dialog.querySelector('video'),status:dialog.querySelector('.scanner-status'),canvas,ctx:canvas.getContext('2d',{willReadFrequently:true}),previous:document.activeElement,cameraGeneration:0,raf:0,stream:null,decoder:null};session=s;document.body.append(dialog);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.addEventListener('close',()=>{if(current(s))close()});
  dialog.querySelector('[data-scan="close"]').addEventListener('click',close);dialog.querySelector('[data-scan="camera"]').addEventListener('click',()=>camera(s));
  const input=dialog.querySelector('input');input.addEventListener('change',()=>{const file=input.files?.[0];input.value='';image(s,file)});
  if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');camera(s);
 }
 if(typeof window!=='undefined'){window.addEventListener('pagehide',close);document.addEventListener('visibilitychange',()=>{if(document.hidden&&session?.stream){stopCamera(session);status(session,'Kameraet er stoppet. Trykk Åpne kamera for å fortsette.')}})}
 return {open,close};
}
