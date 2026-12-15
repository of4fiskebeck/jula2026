import {categories,questions,playableQuestions} from './questions.js';
import {levelLabel,sourceMarkup} from './question-source-ui.js';
import {ids,validOrder,fresh,player,reader,allowed,advance,draw} from './game.js';
import {validName,makeResult,playerName,hasPlayerNames,applyNames} from './results.js';
let setupOrder=['J','E','P','I'],draftNames={};
function rememberNames(){try{localStorage.setItem(key()+':names',JSON.stringify(draftNames))}catch{}}
function loadNames(){try{const data=JSON.parse(localStorage.getItem(key()+':names'));draftNames=Object.fromEntries(ids.filter(id=>validName(data?.[id])).map(id=>[id,data[id].trim()]))}catch{draftNames={}}}
function seedProfileName(){const name=profile?.name;if(!validName(name))return;const initial=name.trim()[0].toUpperCase();if(ids.includes(initial)&&!validName(draftNames[initial]))draftNames[initial]=name.trim()}
function nameInput(id,i){return '<label>Navn på spiller '+(i+1)+'<input data-player-name="'+id+'" maxlength="60" minlength="2" required placeholder="Skriv navn" value="'+esc(draftNames[id]||'')+'"></label>'}
function namePanel(){return '<section class="panel"><h2>Navn på deltakerne</h2><p>Legg inn navn for å fortsette det lagrede spillet. Fremdriften beholdes.</p><div class="seat">'+state.players.map((p,i)=>'<div class="seat-entry"><strong>Brikke '+esc(p.id)+'</strong>'+nameInput(p.id,i)+'</div>').join('')+'</div><p id="seaterror" class="error"></p><button class="primary wide" data-act="save-names">Fortsett spillet</button></section>'}
function needsNames(){return state&&!state.cloudSaved&&!hasPlayerNames(state)}

function setCount(n){if(![2,3,4].includes(n))return;setupOrder=setupOrder.slice(0,n);for(const id of ids){if(setupOrder.length===n)break;if(!setupOrder.includes(id))setupOrder.push(id)}render()}
function seatOptions(order,i){return ids.map(v=>'<option value="'+v+'" '+(order[i]===v?'selected':'')+'>'+esc(validName(draftNames[v])?draftNames[v].trim()+' ('+v+')':v)+'</option>').join('')}
function setupPanel(){return '<section class="panel"><p class="eyebrow">Nytt spill</p><h2>Hvem er med?</h2><p>Velg antall spillere, brikker og navn. Neste spiller i listen sitter til høyre for den forrige.</p><div class="count-choice" role="group" aria-label="Antall spillere">'+[2,3,4].map(n=>'<button data-count="'+n+'" aria-pressed="'+(setupOrder.length===n)+'" class="'+(setupOrder.length===n?'primary':'')+'">'+n+' spillere</button>').join('')+'</div><div class="seat">'+setupOrder.map((id,i)=>'<div class="seat-entry"><label>Plass '+(i+1)+(i===0?' (starter)':'')+'<select data-seat="'+i+'">'+seatOptions(setupOrder,i)+'</select></label>'+nameInput(id,i)+'</div>').join('')+'</div>'+'<p id="seaterror" class="error"></p><button data-act="start" class="primary wide">Start julequizen</button></section>'}
const symbols=['🎄','🌍','📚','🎵','🏆','🔬'];
const app=document.getElementById('app'),account=document.getElementById('account');
let auth=null,api=null,user=null,mode=null,state=null,error='',ready=false;
let db=null,fs=null,profile=null,busy=false,profileError='',history=null,historyError='',historyBusy=false,showHistory=false,syncBusy=false,syncError='',session=0;
const deadline=p=>{let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Firebase svarte ikke innen 30 sekunder. Prøv igjen.')),30000)})]).finally(()=>clearTimeout(timer))};
const active=(uid,epoch)=>mode==='google'&&user?.uid===uid&&session===epoch;
const profileRef=uid=>fs.doc(db,'quizUsers',uid);
const resultRef=(uid,id)=>fs.doc(db,'quizUsers',uid,'results',id);
async function loadProfile(){
 if(mode!=='google'||!user||busy)return;
 const uid=user.uid,epoch=session;busy=true;profileError='';render();
 try{const snap=await deadline(fs.getDoc(profileRef(uid)));if(!active(uid,epoch))return;profile=snap.exists()?snap.data():null;if(profile&&!validName(profile.name))profile=null;seedProfileName()}
 catch(err){if(active(uid,epoch))profileError='Kunne ikke hente profilen. '+(err.code||err.message)}
 finally{if(active(uid,epoch)){busy=false;render();if(profile&&state?.winner&&!needsNames())syncResult()}}
}
async function registerName(value){
 if(!validName(value)||busy)return;
 const uid=user.uid,epoch=session,name=value.trim();busy=true;profileError='';render();
 try{await deadline(fs.setDoc(profileRef(uid),{name}));if(active(uid,epoch)){profile={name};seedProfileName()}}
 catch(err){if(active(uid,epoch))profileError='Kunne ikke lagre navnet. '+(err.code||err.message)}
 finally{if(active(uid,epoch)){busy=false;render();if(profile&&state?.winner&&!needsNames())syncResult()}}
}
async function loadHistory(){
 if(mode!=='google'||!profile||historyBusy)return;
 const uid=user.uid,epoch=session;historyBusy=true;historyError='';render();
 try{const q=fs.query(fs.collection(db,'quizUsers',uid,'results'),fs.orderBy('finishedAt','desc'),fs.limit(50));const snap=await deadline(fs.getDocs(q));if(active(uid,epoch))history=snap.docs.map(d=>d.data())}
 catch(err){if(active(uid,epoch))historyError='Kunne ikke hente resultater. '+(err.code||err.message)}
 finally{if(active(uid,epoch)){historyBusy=false;render()}}
}
async function syncResult(){
 if(mode!=='google'||!profile||!state?.winner||needsNames()||state.cloudSaved||syncBusy)return;
 const uid=user.uid,epoch=session;
 if(!state.gameId)state.gameId=crypto.randomUUID();
 if(!state.finishedAt)state.finishedAt=Date.now();
 const gameId=state.gameId;save();
 const result=makeResult(state,profile.name);if(!result)return;
 syncBusy=true;syncError='';render();
 try{await deadline(fs.setDoc(resultRef(uid,gameId),result));if(active(uid,epoch)&&state?.gameId===gameId){state.cloudSaved=true;save();if(showHistory)loadHistory()}}
 catch(err){if(active(uid,epoch))syncError='Resultatet ligger fortsatt på denne enheten. Kunne ikke lagre i Firebase: '+(err.code||err.message)}
 finally{if(active(uid,epoch)){syncBusy=false;render()}}
}
function resultCard(r){
 const date=esc(new Date(r.finishedAt).toLocaleString('nb-NO'));
 if(r.type==='match'&&r.players&&typeof r.players==='object'){
 const rows=Object.entries(r.players).sort((a,b)=>b[1].position-a[1].position||b[1].categories-a[1].categories).map(([id,p])=>'<div>'+esc(playerName({id,name:p.name}))+' ('+esc(id)+')'+(id===r.winner?' 🏆':'')+' · '+esc(p.position)+'/24 ruter · '+esc(p.categories)+'/6 kategorier'+(p.stats?'<small> · '+esc(p.stats.right)+' riktige · '+(p.stats.accuracy==null?'–':esc(p.stats.accuracy)+'%')+' · Beste rekke '+esc(p.stats.best)+'</small>':'')+'</div>').join('');
 return '<article><strong>Vinner: '+esc(playerName({id:r.winner,name:r.players[r.winner]?.name}))+'</strong>'+rows+'<small>'+date+' · Registrert av '+esc(r.name)+'</small></article>';
 }
 return '<article><strong>'+esc(r.name)+' · '+(r.won?'🏆 Seier':'Fullført spill')+'</strong><div>'+esc(r.letter)+' · '+esc(r.position)+'/24 ruter · '+esc(r.categories)+'/6 kategorier</div><small>'+date+' · Vinner: '+esc(r.winner)+' · Tidligere personlig resultat</small></article>';
}
function historyPanel(){
 if(!showHistory)return '';
 return '<section class="panel"><div class="actions"><button data-act="history-refresh" '+(historyBusy?'disabled':'')+'>'+(historyBusy?'Henter …':'Oppdater')+'</button><button data-act="history">Lukk</button></div><h2>Mine resultater</h2><p class="muted">Dine siste 50 fullførte spill, lagret i Firebase og knyttet til Google-kontoen din.</p>'+(historyError?'<p class="error">'+esc(historyError)+'</p>':history===null?'<p>Henter resultater …</p>':history.length?'<div class="result-list">'+history.map(resultCard).join('')+'</div>':'<p>Ingen fullførte spill lagret ennå.</p>')+'</section>';
}
function resetSession(){setupOrder=['J','E','P','I'];draftNames={};session++;profile=null;busy=false;profileError='';history=null;historyError='';historyBusy=false;showHistory=false;syncBusy=false;syncError=''}
function resultStatus(){if(mode!=='google')return '';return '<p class="muted">'+(state.cloudSaved?'✓ Spillresultatet er lagret i Firebase.':syncBusy?'Lagrer resultat …':'Resultatet er ikke bekreftet lagret i Firebase.')+'</p>'+(syncError?'<p class="error">'+esc(syncError)+'</p>':'')+(!state.cloudSaved&&!syncBusy?'<button data-act="sync">Prøv å lagre resultatet igjen</button>':'')}

const key=()=> 'jula2026-v1:'+(mode==='google'?user.uid:'guest');
function save(){try{localStorage.setItem(key(),JSON.stringify(state))}catch{error='Nettleseren kunne ikke lagre spillet.'}}
function startMode(m){resetSession();mode=m;loadNames();try{const x=JSON.parse(localStorage.getItem(key()));state=x?.version===1&&Array.isArray(x.players)&&validOrder(x.players.map(p=>p.id))&&Number.isInteger(x.turn)&&x.turn>=0&&x.turn<x.players.length?x:null}catch{state=null}if(state)for(const p of state.players)if(validName(p.name))draftNames[p.id]=p.name;render();if(m==='google')loadProfile()}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const token=id=>'<span class="token" title="'+esc(playerName(state?.players.find(p=>p.id===id)||{id}))+'">'+esc(id)+'</span>';
function playerCard(p){return '<div class="player '+(p.id===player(state).id&&!state.winner?'active':'')+'"><div class="playerhead">'+token(p.id)+'<span class="player-name">'+esc(playerName(p))+'</span><span>'+p.pos+'/24 · '+p.earned.length+'/6</span></div><div class="badges">'+symbols.map((s,i)=>'<span class="badge '+(p.earned.includes(i)?'earned':'')+'" title="'+categories[i]+'" aria-label="'+categories[i]+(p.earned.includes(i)?' samlet':' mangler')+'">'+s+'</span>').join('')+'</div><div class="track"><i style="width:'+p.pos/24*100+'%"></i></div></div>'}
function board(){let cells='';for(let row=0;row<4;row++)for(let col=0;col<6;col++){const n=row*6+(row%2===0?col+1:6-col);cells+='<div class="cell '+(n===24?'finish':'')+'">'+n+(n===24?' ★':'')+'<div class="tokens">'+state.players.filter(p=>p.pos===n).map(p=>token(p.id)).join('')+'</div></div>'}return '<section class="panel"><h3>Veien til julaften</h3><p class="muted">Start: '+(state.players.filter(p=>p.pos===0) .map(p=>esc(playerName(p))).join(', ')||'Ingen')+'</p><div class="board">'+cells+'</div></section>'}
function render(){
 account.innerHTML=mode?'<div class="account">'+(mode==='google'?(profile?esc(profile.name):'Google-innlogget'):'Lokalt spill')+' <button data-act="logout">'+(mode==='google'?'Logg ut':'Tilbake')+'</button></div>':'';
 if(!mode){app.innerHTML='<section class="panel"><p class="eyebrow">Velkommen til julequizen</p><h2>Hvem kommer først til julaften?</h2><p>To til fire spillere, 24 ruter og seks kategorier. Bruk én mobil rundt bordet sammen med det fysiske spillebrettet.</p><div class="actions"><button class="primary wide" data-act="login" '+(!ready||!auth?'disabled':'')+'>Logg inn med Google</button><button class="wide" data-act="guest">Spill lokalt uten innlogging</button></div><p class="muted">Logg inn for å registrere navn og lagre fullførte spill på kontoen din i Firebase. Gjestespill lagres bare lokalt.</p>'+(error?'<p class="error">'+esc(error)+'</p>':'')+'</section>';return}
 if(mode==='google'&&!profile){app.innerHTML='<section class="panel"><h2>Din spillerprofil</h2>'+(busy?'<p>Kontakter Firebase …</p>':profileError?'<p class="error">'+esc(profileError)+'</p><button data-act="profile-retry">Prøv igjen</button>':'<p>Skriv inn navnet ditt før du starter. Navnet knyttes til din Google-konto.</p><label>Ditt navn<input id="profilename" autocomplete="name" maxlength="60" minlength="2" required placeholder="Fornavn eller fullt navn"></label><p id="nameerror" class="error"></p><button class="primary wide" data-act="profile-save">Lagre navn</button>')+'</section>';return}
 const nav=mode==='google'?'<section class="panel profilebar"><strong>'+esc(profile.name)+'</strong><button data-act="history">'+(showHistory?'Skjul resultater':'Mine resultater')+'</button></section>'+historyPanel():'';
 if(!state){app.innerHTML=nav+setupPanel();return}
 if(needsNames()){app.innerHTML=nav+namePanel();return}
 let out=nav+'<section class="panel"><div class="players">'+state.players.map(playerCard).join('')+'</div></section>';
 if(state.winner){out+='<section class="panel"><p class="eyebrow">God jul!</p><h2>'+token(state.winner)+' '+esc(playerName(state.players.find(p=>p.id===state.winner)))+' vant Jula 2026!</h2><p>Alle seks kategorier samlet og rute 24 nådd.</p>'+resultStatus()+'<button class="primary" data-act="reset" '+(mode==='google'&&!state.cloudSaved?'disabled':'')+'>Nytt spill</button></section>'}
 else if(!state.current){out+='<section class="panel"><p class="eyebrow">'+esc(playerName(player(state)))+' svarer · '+esc(playerName(reader(state)))+' leser</p><h2>Velg kategori</h2><p class="muted">'+(player(state).pos===23&&player(state).earned.length<6?'Samle kategoriene som mangler før du kan gå til julaften.':'Riktig svar gir ett steg og et kategorimerke hvis det ikke er samlet før.')+'</p><div class="cats">'+categories.map((c,i)=>'<button data-cat="'+i+'" '+(!allowed(state,i)?'disabled':'')+'><b>'+symbols[i]+' '+c+'</b><span class="muted">'+(player(state).earned.includes(i)?'✓ Samlet':'Ikke samlet')+'</span></button>').join('')+'</div></section>'}
 else{const x=state.current,q=questions.find(q=>q.id===x.id);out+='<section class="panel"><p class="eyebrow">'+symbols[q.category]+' '+categories[q.category]+levelLabel(q)+' · '+esc(playerName(player(state)))+' svarer · '+esc(playerName(reader(state)))+' leser</p><p class="question">'+esc(q.question)+'</p>'+(x.showOptions?'<div class="answers">'+x.options.map((v,i)=>'<div class="option '+(x.revealed&&v===q.answer?'correct':'')+'">'+String.fromCharCode(65+i)+'. '+esc(v)+'</div>').join('')+'</div>':'')+(x.revealed?'<div class="solution"><strong>Fasit: '+esc(q.answer)+'</strong>'+sourceMarkup(q)+'</div><p class="muted">Leseren registrerer om svaret var riktig.</p><div class="actions"><button class="primary" data-act="right">✓ Riktig</button><button class="red" data-act="wrong">✕ Feil</button></div>':'<div class="actions"><button data-act="options">'+(x.showOptions?'Skjul alternativer':'Vis svaralternativer')+'</button><button class="primary" data-act="reveal">Vis fasit</button></div>')+'</section>'}
 out+=board()+'<section class="panel"><h3>Spilleregler</h3><p class="muted">Personen til høyre leser. Svar muntlig, med eller uten alternativer. Riktig svar gir én rute frem og kategorimerke. Feil gir ingen bevegelse. Turen går alltid videre til neste deltaker. Ved to spillere leser dere for hverandre. Du kan ikke gå til rute 24 før alle seks kategorier er samlet. Flytt den fysiske brikken slik appen viser.</p><button data-act="reset">Start på nytt</button></section>';if(error)out+='<p class="error">'+esc(error)+'</p>';app.innerHTML=out;
}
document.addEventListener('input',e=>{const id=e.target.dataset.playerName;if(ids.includes(id))draftNames[id]=e.target.value});
document.addEventListener('change',e=>{if(state)return;const el=e.target;if(el.dataset.seat!==undefined){const i=Number(el.dataset.seat),id=el.value,other=setupOrder.indexOf(id);if(!ids.includes(id)||i<0||i>=setupOrder.length)return;if(other>=0&&other!==i)setupOrder[other]=setupOrder[i];setupOrder[i]=id;render()}});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.act;if(b.dataset.count!==undefined&&!state){setCount(Number(b.dataset.count));return}
 if(a==='profile-save'){const input=document.getElementById('profilename');if(!validName(input.value)){document.getElementById('nameerror').textContent='Skriv et navn med 2–60 tegn.';return}registerName(input.value);return}
 if(a==='profile-retry'){loadProfile();return}
 if(a==='history'){showHistory=!showHistory;if(showHistory)loadHistory();else render();return}
 if(a==='history-refresh'){loadHistory();return}
 if(a==='sync'){syncResult();return}
 if(a==='save-names'&&needsNames()){if(!applyNames(state,draftNames)){document.getElementById('seaterror').textContent='Skriv inn navn på alle deltakerne (2–60 tegn).';return}rememberNames();save();render();if(state.winner)syncResult();return}
 if(b.dataset.cat!==undefined){draw(state,Number(b.dataset.cat),playableQuestions);save();render();return}if(a==='guest'){startMode('guest');return}if(a==='login'){if(!auth)return;b.disabled=true;try{await api.signInWithPopup(auth,new api.GoogleAuthProvider())}catch(err){error='Innlogging mislyktes: '+(err.code||err.message);render()}return}if(a==='logout'){if(mode==='google'&&auth){try{await api.signOut(auth)}catch{error='Kunne ikke logge ut.';render();return}}resetSession();mode=null;state=null;render();return}if(a==='start'){const order=[...setupOrder];if(!validOrder(order)){document.getElementById('seaterror').textContent='Velg to til fire ulike brikker.';return}const next=fresh(order);if(!applyNames(next,draftNames)){document.getElementById('seaterror').textContent='Skriv inn navn på alle deltakerne (2–60 tegn).';return}state=next;rememberNames();if(mode==='google')state.gameId=crypto.randomUUID();save();render();return}if(a==='reset'){if(mode==='google'&&state?.winner&&!state.cloudSaved){syncResult();return}if(confirm('Vil du avslutte dette spillet og starte på nytt?')){state=null;try{localStorage.removeItem(key())}catch{}render()}return}if(a==='options'&&state.current&&!state.current.revealed){state.current.showOptions=!state.current.showOptions;save();render()}if(a==='reveal'&&state.current){state.current.revealed=true;save();render()}if((a==='right'||a==='wrong')&&state.current?.revealed&&!state.winner){const q=questions.find(q=>q.id===state.current.id);advance(state,a==='right',q.category);if(state.winner)state.finishedAt=Date.now();save();render();if(state.winner)syncResult()}});
render();
(async()=>{try{const response=await fetch('/__/firebase/init.json',{cache:'no-store'});if(!response.ok)throw Error('Firebase Hosting er ikke konfigurert');const config=await response.json();if(config.projectId!=='jula2026-1754b')throw Error('Feil Firebase-prosjekt');const [firebase,a,f]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-lite.js')]);api=a;fs=f;const instance=firebase.initializeApp(config);db=fs.getFirestore(instance);auth=api.getAuth(instance);ready=true;api.onAuthStateChanged(auth,u=>{user=u;if(u){error='';startMode('google')}else if(mode==='google'){resetSession();mode=null;state=null;render()}else render()})}catch(err){ready=true;error='Google-innlogging er ikke tilgjengelig ennå. Du kan spille lokalt.';render()}})();
