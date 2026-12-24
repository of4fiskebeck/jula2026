import {categories,questions,playableQuestions} from './questions.js';
import {dateLabel} from './calendar-ui.js';
import {defaultTurnMode,validTurnMode,turnModeLabel,turnModeSelect,keepsTurn} from './turn-mode.js';
import {difficultySelect,updateDifficulty,modeLabels} from './difficulty.js';
import {levelLabel,sourceMarkup} from './question-source-ui.js';
import {qrSvg} from './room-qr.js';
import {shuffle} from './game.js';
import {validName} from './results.js';
import {newTeamRoom,joinTeam,startTeam,reorderTeams,ready,teamOf,teamRole,isCaptain,rosterFor,teamStandings,moveOne,drawCategory,requestOptions,mark,undoMark,nextTurn,pauseRoom,endRoom,answerSeat,readSeat,undoRemaining} from './team-core.js';

const root=document.querySelector('#team'),account=document.querySelector('#account');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons=['🎄','🌍','📚','🎵','🏆','🔬'];
const validCode=c=>/^[A-F0-9]{16}$/.test(c),normalize=c=>String(c||'').toUpperCase().replace(/[^A-F0-9]/g,'').slice(0,16);
const invite=c=>location.origin+'/team.html?room='+c;
const qMap=new Map(questions.map(q=>[q.id,q]));
let auth,authApi,fs,db,user,unsub,room=null,preview=null,code='',view='home',busy=false,loading=true,error='',name='',count=2,difficulty='mixed',turnMode=defaultTurnMode,joinCode=normalize(new URLSearchParams(location.search).get('room')),drafts=Array.from({length:4},(_,i)=>({name:'Lag '+(i+1),limit:2})),rooms=[],timer=null,epoch=0;
const ref=c=>fs.doc(db,'teamRooms',c),index=(uid,c)=>fs.doc(db,'quizUsers',uid,'teamRooms',c),seenRef=uid=>fs.doc(db,'quizUsers',uid,'questionHistory','seen');
const key=()=> 'jula-team-room:'+user?.uid;
const btn=(action,label,primary=false,disabled=false,attrs='')=>'<button class="'+(primary?'primary ':'')+'wide" data-action="'+action+'" '+(busy||disabled?'disabled':'')+' '+attrs+'>'+esc(label)+'</button>';
const title=(k,h)=>'<p class="eyebrow">'+esc(k)+'</p><h2>'+esc(h)+'</h2>';
const panel=s=>'<section class="panel">'+s+'</section>';
const playerName=()=>'<label for="team-name">Ditt navn</label><input id="team-name" maxlength="60" value="'+esc(name)+'" autocomplete="name">';
function draftForm(){return panel(title('Opprett lagspill','Sett opp lagene')+playerName()+'<label for="team-count">Antall lag</label><select id="team-count">'+[2,3,4].map(n=>'<option '+(n===count?'selected':'')+'>'+n+'</option>').join('')+'</select><p class="muted">Verten blir kaptein på første lag. Velg maks antall deltakere per lag (1–6); én felles mobil per lag er også mulig.</p>'+drafts.slice(0,count).map((t,i)=>'<div class="team-setup"><label for="tn'+i+'">Lagnavn</label><input id="tn'+i+'" data-team-name="'+i+'" maxlength="60" value="'+esc(t.name)+'"><label for="tl'+i+'">Maks antall spillere</label><select id="tl'+i+'" data-team-limit="'+i+'">'+[1,2,3,4,5,6].map(k=>'<option '+(k===t.limit?'selected':'')+'>'+k+'</option>').join('')+'</select></div>').join('')+difficultySelect(difficulty,'data-level')+turnModeSelect(turnMode,'data-turn-mode')+btn('create','Opprett lagspill',true)+btn('home','Tilbake'))}
function joinForm(){return panel(title('Bli med i lagspill','Skriv inn spillkoden')+playerName()+'<label for="team-code">Spillkode</label><input id="team-code" maxlength="16" value="'+esc(joinCode)+'" autocapitalize="characters" autocomplete="off">'+btn('find','Finn lagspill',true,!validCode(joinCode))+btn('home','Tilbake'))}
function previewForm(){return panel(title('Velg laget ditt','Bli med på et lag')+playerName()+preview.order.map(id=>'<article class="team-row"><div><strong>'+esc(preview.names[id])+'</strong><p>'+preview.sizes[id]+' / '+preview.limits[id]+' spillere</p></div>'+btn('join','Bli med',true,preview.sizes[id]>=preview.limits[id],'data-team="'+id+'"')+'</article>').join('')+btn('join-form','Tilbake'))}
function rows(r,edit=false){return r.order.map((id,i)=>{const p=r.scores[id],mine=teamOf(r,user.uid)===id;return '<article class="team-row'+(mine?' my-team':'')+'"><div><span class="token">'+id+'</span> <strong>'+esc(r.names[id])+'</strong>'+(mine?' <small>Mitt lag</small>':'')+'<p>'+rosterFor(r,id).map(x=>esc(x.name)+(x.captain?' (kaptein)':'')).join(' · ')+'</p><p>'+ (r.phase==='lobby'?r.sizes[id]+' / '+r.limits[id]+' spillere':dateLabel(p.pos)+' · '+p.earned.length+'/6 kategorier')+'</p>'+(r.phase==='lobby'?'':'<div class="team-categories">'+icons.map((v,c)=>'<span class="'+(p.earned.includes(c)?'earned':'')+'" title="'+esc(categories[c])+'">'+v+'</span>').join('')+'</div>')+'</div>'+(edit&&r.host===user.uid?'<div class="team-arrows">'+btn('reorder','↑',false,i===0,'data-team="'+id+'" data-delta="-1"')+btn('reorder','↓',false,i===r.order.length-1,'data-team="'+id+'" data-delta="1"')+'</div>':'')+'</article>'}).join('')}
function lobby(){return panel(title('Lagspill · '+room.count+' lag','Inviter lagmedlemmene')+'<p class="muted">Regel for turskifte: '+turnModeLabel(room.turnMode)+'</p>'+'<div class="invite-grid"><div class="qr-paper">'+qrSvg(invite(code))+'</div><div><label>Spillkode</label><div class="room-code">'+esc(code)+'</div>'+btn('share','Del invitasjon',true)+'<p class="muted">Skann QR-koden med mobilkameraet og velg lag.</p></div></div><h3>Lag og spillerekkefølge</h3>'+rows(room,true)+(room.host===user.uid?btn('start','Start lagspillet',true,!ready(room))+'<p class="muted">Minst én deltaker på hvert lag før start.</p>':'<p>Venter på at verten starter.</p>'))}
function optionsFor(q){let seed=0;for(const ch of code+q.id)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;return shuffle(q.options,()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296})}
function play(){const me=teamOf(room,user.uid),answer=answerSeat(room),reader=readSeat(room),role=teamRole(room,user.uid),captain=isCaptain(room,user.uid),q=qMap.get(room.question);
 const head='<div class="room-meta"><span>'+esc(room.names[answer])+' har tur</span><span>'+esc(room.names[reader])+ ' leser</span></div><p class="muted">'+turnModeLabel(room.turnMode)+'</p>';
 if(room.paused)return panel(head+title('Pause','Spillet er satt på pause')+(room.host===user.uid?btn('resume','Fortsett',true):'<p>Venter på verten.</p>'))+panel(rows(room));
 let content=head;
 if(room.phase==='move')content+=title('Flytt brikken',room.names[answer]+' flytter ett felt')+(role==='answer'&&captain?btn('move','Vi har flyttet',true):'<p>Venter på lagkapteinen.</p>');
 if(room.phase==='choose')content+=title('Trekk kategori',room.names[answer]+' trekker neste spørsmål')+(role==='answer'&&captain?btn('draw','Trekk kategori',true):'<p>Venter på lagkapteinen.</p>');
 if(room.phase==='question'){
  if(!q)content+='<p>Spørsmålet finnes ikke. Kontakt verten.</p>';
  else if(role==='answer'||role==='read'){
   content+=title(icons[q.category]+' '+categories[q.category]+levelLabel(q),role==='read'?'Du leser spørsmålet':'Diskuter med laget ditt')+'<p class="team-question">'+esc(q.question)+'</p>';
   if(room.optionsRequested)content+='<ol class="team-options">'+optionsFor(q).map(o=>'<li>'+esc(o)+'</li>').join('')+'</ol>';
   if(role==='read'){content+='<div class="team-answer"><strong>Fasit:</strong> '+esc(q.answer)+'</div>'+(!room.optionsRequested?btn('options','Laget ønsker svaralternativer'): '')+'<div class="team-answer-buttons">'+btn('correct','Riktig svar',true)+btn('wrong','Galt svar')+'</div>';}
   else content+='<p class="muted">Laget svarer muntlig. Quizmasteren registrerer svaret.</p>';
  }else content+=title('Vent på din tur',room.names[answer]+' svarer')+'<p>Quizmaster: '+esc(room.roster[room.members[reader]]?.name||room.names[reader])+'</p>';
 }
 if(room.phase==='feedback'){let f=room.feedback;content+=title(f.ok?'Riktig svar!':'Galt svar',f.ok?room.names[f.id]+' flytter '+f.steps+' felt frem':room.names[f.id]+' gir turen videre')+(q?'<p><strong>Fasit:</strong> '+esc(q.answer)+'</p>'+sourceMarkup(q):'')+(f.newBadge?'<p>Ny kategori vunnet! '+icons[f.category]+'</p>':'')+'<p>'+(room.winner?'Lagspillet er avgjort.':keepsTurn(room.turnMode,f.ok)?'Laget beholder turen.':'Neste lag overtar turen.')+'</p>'+(role==='read'?btn('undo','Angre svaret',false,undoRemaining(room)<=0):'')+'<p class="muted" data-team-clock>Venter på at svaret låses.</p>'+(role==='answer'&&captain?btn('next',room.winner?'Se resultatet':keepsTurn(room.turnMode,f.ok)?'Trekk neste kategori':'Neste lag',true,!room.markedAt||undoRemaining(room)>0):'');}
 return panel(content)+panel(title('Status','Lagene')+rows(room));
}
function finish(){return panel(title(room.phase==='cancelled'?'Spill avsluttet':'🏆 Resultatseremoni',room.winner?room.names[room.winner]+' vant!':'Lagspillet er avsluttet')+teamStandings(room).map(p=>'<article class="team-row"><div><strong>'+p.rank+'. '+esc(p.name)+'</strong><p>'+p.members.map(x=>esc(x.name)).join(' · ')+'</p><p>' +dateLabel(p.pos)+' · '+p.categories+'/6 kategorier · '+(p.stats?.right??0)+' riktige · '+(p.stats?.accuracy??0)+' % treff · beste rekke '+(p.stats?.best??0)+'</p></div></article>').join('')+btn('home','Tilbake til lagspill',true))}
function home(){return panel(title('Espen Quiz 2027','Lagspill')+'<p>2–4 lag · 1–6 deltakere per lag · én brikke per lag</p>'+btn('create-form','Opprett lagspill',true)+btn('join-form','Bli med i lagspill')+btn('active','Mine lagspill')+'<a class="wide team-link" href="/">Til hovedmenyen</a>')}
function list(){return panel(title('Dine lagspill','Fortsett eller se tidligere resultater')+(rooms.length?rooms.map(({code:c,r})=>'<article class="team-row"><div><strong>'+esc(r.order.map(id=>r.names[id]).join(' mot '))+'</strong><p>'+ (r.phase==='finished'?'Ferdig':r.phase==='cancelled'?'Avsluttet':r.phase==='lobby'?'Venter på spillere':'Pågår')+'</p></div>'+btn('open','Åpne',true,false,'data-code="'+c+'"')+'</article>').join(''):'<p>Ingen lagspill ennå.</p>')+btn('home','Tilbake'))}
function render(){
 account.innerHTML=user?'<button data-action="logout">Logg ut</button>':'';
 let out=loading?panel('<p>Kobler til Espen Quiz 2027 …</p>'):!user?panel(title('Espen Quiz 2027','Spill på lag')+'<p>Logg inn med Google for å opprette eller bli med.</p>'+btn('login','Logg inn med Google',true,!auth)+'<a href="/">Til hovedmenyen</a>'):room? (room.phase==='lobby'?lobby():['finished','cancelled'].includes(room.phase)?finish():play())+(!['finished','cancelled'].includes(room.phase)?panel((room.host===user.uid?((['move','choose','question'].includes(room.phase)&&!room.paused)?btn('pause','Pause'):'')+btn('cancel','Avslutt lagspill',false,!!room.winner):'')+btn('home','Til lagmenyen')):''):view==='create'?draftForm():view==='join'?joinForm():view==='preview'&&preview?previewForm():view==='active'?list():home();
 root.innerHTML=(error?'<p class="room-error" role="alert">'+esc(error)+'</p>':'')+out;
}
function detach(){epoch++;if(unsub)unsub();unsub=null;clearTimeout(timer);timer=null;room=null;preview=null;code='';}
function remember(c){try{localStorage.setItem(key(),c)}catch{}}
function listener(c){detach();code=c;remember(c);const e=epoch;unsub=fs.onSnapshot(ref(c),{includeMetadataChanges:true},snap=>{if(e!==epoch||!user)return;if(!snap.exists()||!teamOf(snap.data(),user.uid)){error='Du er ikke medlem i dette lagspillet.';detach();render();return}room=snap.data();render();schedule()},err=>{if(e===epoch){error='Kunne ikke synkronisere: '+(err.code||err.message);render()}})}
async function history(tx,uid){const s=await tx.get(seenRef(uid));return s.exists()?s.data().seen:[]}
async function create(){if(!validName(name))throw Error('Skriv inn navnet ditt.');const uid=user.uid,rule=turnMode,c=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();await fs.runTransaction(db,async tx=>{const seen=await history(tx,uid);const old=await tx.get(ref(c));if(old.exists())throw Error('Prøv igjen.');tx.set(ref(c),newTeamRoom(uid,name,drafts.slice(0,count),difficulty,Date.now(),seen,rule));tx.set(index(uid,c),{code:c})});listener(c)}
async function lookup(c){if(!validCode(c))throw Error('Ugyldig spillkode.');const snap=await fs.getDoc(ref(c));if(!snap.exists())throw Error('Fant ikke lagspillet.');const r=snap.data();if(teamOf(r,user.uid)){listener(c);return}if(r.phase!=='lobby')throw Error('Lagspillet har allerede startet.');preview=r;joinCode=c;view='preview'}
async function join(id){const uid=user.uid,c=joinCode;if(!validName(name))throw Error('Skriv inn navnet ditt.');await fs.runTransaction(db,async tx=>{const s=await tx.get(ref(c));if(!s.exists())throw Error('Fant ikke lagspillet.');const old=s.data(),seen=await history(tx,uid);const next=joinTeam(old,uid,name,id,seen);if(next!==old)tx.set(ref(c),next);tx.set(index(uid,c),{code:c})});listener(c)}
async function change(fn){const uid=user.uid,c=code,e=epoch;await fs.runTransaction(db,async tx=>{const s=await tx.get(ref(c));if(!s.exists()||e!==epoch||uid!==user?.uid)throw Error('Spillrommet er byttet.');const old=s.data(),next=fn(old,uid);if(next!==old)tx.set(ref(c),next.phase==='feedback'&&old.phase==='question'?{...next,markedAt:fs.serverTimestamp()}:next)});}
async function active(){view='active';const uid=user.uid;const ix=await fs.getDocs(fs.collection(db,'quizUsers',uid,'teamRooms'));const result=await Promise.allSettled(ix.docs.map(async d=>{const snap=await fs.getDoc(ref(d.id));return snap.exists()&&teamOf(snap.data(),uid)?{code:d.id,r:snap.data()}:null}));rooms=result.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value).sort((a,b)=>b.r.createdAt-a.r.createdAt)}
function schedule(){clearTimeout(timer);if(room?.phase!=='feedback'||!room.markedAt)return;const e=epoch,round=room.round;const tick=()=>{if(e!==epoch||room?.round!==round||room.phase!=='feedback')return;const ms=undoRemaining(room);const clock=root.querySelector('[data-team-clock]');if(clock)clock.textContent=ms>0?'Angrefrist: '+Math.ceil(ms/1000)+' sek.':'Svaret er låst.';const u=root.querySelector('[data-action=undo]');if(u)u.disabled=busy||ms<=0;const n=root.querySelector('[data-action=next]');if(n)n.disabled=busy||ms>0;if(ms<=0&&teamRole(room,user.uid)==='answer'&&isCaptain(room,user.uid)&&!busy){busy=true;change((r,uid)=>r.round===round&&r.phase==='feedback'?nextTurn(r,uid):r).catch(()=>{}).finally(()=>{busy=false;if(epoch===e){render();timer=setTimeout(schedule,700)}});return}timer=setTimeout(tick,ms>0?Math.min(ms+50,250):500)};timer=setTimeout(tick,100)}
root.addEventListener('input',e=>{const t=e.target;if(t.id==='team-name')name=t.value;if(t.id==='team-code'){joinCode=normalize(t.value);t.value=joinCode;const b=root.querySelector('[data-action=find]');if(b)b.disabled=busy||!validCode(joinCode)}if(t.dataset.teamName!==undefined)drafts[Number(t.dataset.teamName)].name=t.value});
root.addEventListener('change',e=>{const t=e.target;if(t.id==='team-count'){count=Number(t.value);render()}if(t.dataset.teamLimit!==undefined)drafts[Number(t.dataset.teamLimit)].limit=Number(t.value);if(t.hasAttribute('data-level'))difficulty=updateDifficulty(t,difficulty);if(t.hasAttribute('data-turn-mode')&&validTurnMode(t.value))turnMode=t.value});
async function click(e){const b=e.target.closest('[data-action]');if(!b||busy)return;const a=b.dataset.action;busy=true;error='';render();try{
 if(a==='login'){const provider=new authApi.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await authApi.signInWithPopup(auth,provider)}
 else if(a==='logout'){detach();await authApi.signOut(auth)}
 else if(a==='home'){detach();view='home';historyReplace()}
 else if(a==='create-form'){view='create'}
 else if(a==='join-form'){view='join';preview=null}
 else if(a==='create')await create();
 else if(a==='find')await lookup(joinCode);
 else if(a==='join')await join(b.dataset.team);
 else if(a==='active')await active();
 else if(a==='open')await lookup(b.dataset.code);
 else if(a==='share'){let url=invite(code);if(navigator.share)await navigator.share({title:'Espen Quiz 2027 – Lagspill',url});else if(navigator.clipboard)await navigator.clipboard.writeText(url);else throw Error('Kopier spillkoden manuelt.')}
 else if(a==='start')await change(startTeam);
 else if(a==='reorder')await change((r,uid)=>reorderTeams(r,uid,b.dataset.team,Number(b.dataset.delta)));
 else if(a==='move')await change(moveOne);
 else if(a==='draw')await change((r,uid)=>drawCategory(r,uid,playableQuestions));
 else if(a==='options')await change(requestOptions);
 else if(a==='correct'||a==='wrong')await change((r,uid)=>mark(r,uid,a==='correct'));
 else if(a==='undo')await change(undoMark);
 else if(a==='next')await change(nextTurn);
 else if(a==='pause'||a==='resume')await change((r,uid)=>pauseRoom(r,uid,a==='pause'));
 else if(a==='cancel'&&confirm('Avslutte lagspillet for alle?'))await change(endRoom);
 }catch(err){if(err.name!=='AbortError')error=err.message||String(err)}finally{busy=false;render();schedule()}}
function historyReplace(){const u=new URL(location.href);u.searchParams.delete('room');window.history.replaceState(null,'',u)}
root.addEventListener('click',click);account.addEventListener('click',click);
(async()=>{try{const response=await fetch('/__/firebase/init.json');if(!response.ok)throw Error('Firebase er ikke konfigurert.');const config=await response.json();if(config.projectId!=='jula2026-1754b')throw Error('Feil Firebase-prosjekt.');const [app,a,f]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js')]);const appInstance=app.initializeApp(config);fs=f;authApi=a;db=f.initializeFirestore(appInstance,{experimentalForceLongPolling:true,experimentalAutoDetectLongPolling:false});auth=a.getAuth(appInstance);a.onAuthStateChanged(auth,async u=>{detach();user=u;view='home';error='';loading=false;name=u?.displayName||'';if(u){try{const p=await fs.getDoc(fs.doc(db,'quizUsers',u.uid));if(u===user&&p.exists()&&validName(p.data().name))name=p.data().name;if(u===user&&joinCode)await lookup(joinCode)}catch(err){if(u===user)error=err.message}}render()});}catch(err){loading=false;error=err.message;render()}})();
