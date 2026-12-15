import {requestOptions} from './multi-core.js';
import {createIntro,paintIntro,clearIntroPaint} from './intro.js';
import {firstSurpriseEligible,nextSurpriseStage,surpriseMarkup,surpriseStore,surpriseKey} from './surprise.js';
import {dateLabel,moveInstruction,nextInstruction,dateStatusMarkup,settleCalendar,gateMarkup,calendarOverview,atGate,bonusMoveMarkup,feedbackAnswerMarkup,settleFeedbackAnswer} from './calendar-ui.js';
import {difficultySelect,updateDifficulty,modeLabels} from './difficulty.js';
import {profileStatsMarkup,championshipMarkup} from './statistics-ui.js';
import {invitationUrl,qrSvg} from './room-qr.js';
import {createRoomScanner} from './room-scanner.js';
import {categories,questions,playableQuestions} from './questions.js';
import {levelLabel,sourceMarkup} from './question-source-ui.js';
import {validName} from './results.js';
import {newRoom,mySeat,answerSeat,readSeat,role,joinRoom,reorder,startRoom,moveOne,drawCategory,mark,nextTurn,matchResult,standings,mergeSeen,eligibleQuestions,undoMark,undoRemaining,pauseRoom} from './multi-core.js';
import {soundOn,toggleSound,celebrate} from './effects.js';
const icons=['🎄','🌍','📚','🎵','🏆','🔬'],root=document.querySelector('#multi'),account=document.querySelector('#account');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let auth,authApi,fs,live,db,liveDb,user=null,profile=null,code='',room=null,unsub=null,loading=true,busy=false,error='',count=4,difficulty='mixed',showOptions=false,showAnswer=false,viewRound=-1,optionsUsed=false,saved=false,saving=false,saveError='',epoch=0,listenerError='',profileDraft='',joinDraft='',profileFailed=false,pollTimer=null,lastLive=0,pollBusy=false,revealTimer=null,revealRound=-1,revealing=false,menuView='home',resumeCode='',clockOffset=0,clockReady=false,menuHistory=null,menuHistoryError='',authGeneration=0;
const params=new URLSearchParams(location.search);
const validCode=x=>/^[A-F0-9]{16}$/.test(x);
const normalize=x=>x.toUpperCase().replace(/[^A-F0-9]/g,'');
joinDraft=normalize(params.get('room')||'');
const codeKey=()=> 'jula2026-room:'+user.uid;
const roomRef=c=>fs.doc(db,'quizRooms',c);
const scanner=createRoomScanner({onCode:async c=>{
 if(menuView!=='join'||!user||!profile||room||busy)return;
 joinDraft=c;busy=true;error='';render();
 try{await join(c)}catch(err){setError(err)}finally{busy=false;render()}
}});
let activeRooms=null,activeError='',activeRequest=0;
const activeKey=()=> 'jula2026-active-rooms:'+user.uid;
function rememberedRooms(){try{const stored=JSON.parse(localStorage.getItem(activeKey())||'[]');return [...new Set([localStorage.getItem(codeKey()),...(Array.isArray(stored)?stored:[])].filter(c=>typeof c==='string'&&validCode(c)))];}catch{return resumeCode&&validCode(resumeCode)?[resumeCode]:[]}}
function rememberRoom(c){try{localStorage.setItem(activeKey(),JSON.stringify([...new Set([c,...rememberedRooms()])]))}catch{}}
const activeRef=(uid,c)=>fs.doc(db,'quizUsers',uid,'activeRooms',c);
async function migrateRooms(uid,codes){
 const results=await Promise.allSettled(codes.map(async c=>{const snap=await fs.getDoc(roomRef(c));if(snap.exists()&&mySeat(snap.data(),uid)&&snap.data().phase!=='finished')await fs.setDoc(activeRef(uid,c),{code:c});}));
 return results.some(r=>r.status==='rejected');
}
async function loadActiveRooms(){const uid=user?.uid,request=++activeRequest;if(!uid)return;activeRooms=null;activeError='';render();const current=()=>user?.uid===uid&&request===activeRequest&&menuView==='active';try{
 const migrationFailed=await migrateRooms(uid,rememberedRooms());if(!current())return;
 const index=await fs.getDocs(fs.collection(db,'quizUsers',uid,'activeRooms'));if(!current())return;
 const codes=index.docs.map(d=>d.id).filter(validCode);
 const results=await Promise.allSettled(codes.map(async c=>{const snap=await fs.getDoc(roomRef(c));if(!snap.exists()||!mySeat(snap.data(),uid)||snap.data().phase==='finished'){await fs.deleteDoc(activeRef(uid,c));return null}const r=snap.data();return {code:c,room:r,id:mySeat(r,uid)}}));
 if(!current())return;activeRooms=results.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value).sort((a,b)=>b.room.createdAt-a.room.createdAt);if(migrationFailed||results.some(x=>x.status==='rejected'))activeError='Noen spill kunne ikke hentes eller migreres. Prøv å oppdatere listen.';
 }catch(err){if(!current())return;activeRooms=[];activeError='Kunne ikke hente spill fra Firebase: '+(err.code||err.message)}if(current())render()}
function activeMarkup(){return '<section class="panel"><p class="eyebrow">Dine pågående spill</p><h2>Aktive spill</h2><p>Fortsett der dere slapp. Spillene beholdes selv om du lukker appen.</p>'+(activeRooms===null?'<p>Henter spill …</p>':activeRooms.length?activeRooms.map(({code:c,room:r,id})=>'<article class="menu-result"><b>'+esc(r.order.map(k=>r.names[k]).join(' · '))+'</b><p>'+ (r.phase==='lobby'?'Venter på spillere · '+r.order.length+'/'+r.count:r.paused?'På pause · '+dateLabel(r.scores[id].pos):'Pågår · '+dateLabel(r.scores[id].pos)+' · '+r.scores[id].earned.length+'/6 kategorier')+'</p><p class="muted">Spillkode: '+esc(c)+'</p><button class="primary wide" data-a="open-active" data-code="'+esc(c)+'" '+(busy?'disabled':'')+'>Fortsett spill</button></article>').join(''):'<p>Ingen aktive spill funnet på kontoen din.</p>')+(activeError?'<p class="room-error">'+esc(activeError)+'</p>':'')+'<button class="wide" data-a="menu-active">Oppdater listen</button><a class="christmas-menu-item single-menu-button" href="/single.html"><span class="menu-icon">↻</span><span><b>Spill på én felles mobil</b><small>Åpne lokalt lagret spill</small></span><i>›</i></a></section>'}

const seenRef=uid=>fs.doc(db,'quizUsers',uid,'questionHistory','seen');
const serverNow=()=>Date.now()+clockOffset;
const remaining=()=>room?undoRemaining(room,serverNow()):0;
let autoNextKey='',autoNextRetryAt=0,previousWrongAnswer=null;
function tickUndo(){const ms=remaining(),pending=ms>0;for(const el of root.querySelectorAll('[data-undo-clock]'))el.textContent=pending?'Angrefrist: '+Math.ceil(ms/1000)+' sek.':'Svaret er låst.';for(const el of root.querySelectorAll('[data-undo-action]'))el.disabled=busy||!pending;for(const el of root.querySelectorAll('[data-next-action]'))el.disabled=busy||pending;for(const el of root.querySelectorAll('[data-move-instruction]'))el.textContent=pending?'Vent med å flytte brikken til angrefristen er ute.':el.dataset.moveInstruction;settleCalendar(root,pending);settleFeedbackAnswer(root,pending);if(!pending&&room?.phase==='feedback'&&room.feedback?.ok===false&&user&&role(room,user.uid)==='answer'&&!busy&&clockReady&&root.querySelector('[data-auto-next]')){const key=code+':'+room.round;if(key!==autoNextKey||Date.now()>=autoNextRetryAt){autoNextKey=key;autoNextRetryAt=Date.now()+3000;const round=room.round,uid=user.uid,e=epoch;queueMicrotask(()=>{if(e===epoch&&!busy&&room?.phase==='feedback'&&room.round===round&&role(room,uid)==='answer')void update(r=>r.round===round&&r.phase==='feedback'?nextTurn(r,uid,serverNow()):r)})}}}
setInterval(tickUndo,200);
const profileRef=()=>fs.doc(db,'quizUsers',user.uid);
function setError(e){error=e?.message||String(e);render()}
function stop(){previousWrongAnswer=null;autoNextKey='';autoNextRetryAt=0;scanner.close();multiIntro.close();epoch++;clockOffset=0;clockReady=false;if(revealTimer)clearTimeout(revealTimer);revealTimer=null;revealing=false;revealRound=-1;if(unsub)unsub();unsub=null;if(pollTimer)clearInterval(pollTimer);pollTimer=null;lastLive=0;pollBusy=false;room=null;code='';busy=false;saving=false;saved=false;saveError='';listenerError='';showOptions=false;showAnswer=false;viewRound=-1}
function forget(){joinDraft=code||joinDraft;resumeCode=code||resumeCode;const url=new URL(location.href);url.searchParams.delete('room');window.history.replaceState(null,'',url);if(user)try{if(room?.phase==='finished'){localStorage.removeItem(codeKey());resumeCode=''}else if(code)localStorage.setItem(codeKey(),code)}catch{};stop();menuView='home';error='';render()}
function name(id){return esc(room?.names[id]||id)}
function wall(id){const p=room.scores[id];return '<section class="panel"><div class="room-meta"><h2>'+name(id)+'</h2><span class="token">'+esc(id)+'</span></div><p class="scoreline">'+dateStatusMarkup(p,room.phase==='feedback'&&id===answerSeat(room)&&remaining()>0?room.feedback.before:null)+' · '+p.earned.length+'/6 kategorier</p><div class="category-wall">'+categories.map((c,i)=>'<div class="cat-tile '+(p.earned.includes(i)?'collected':'')+'"><span class="symbol">'+icons[i]+'</span><b>'+c+'</b><small>'+(p.earned.includes(i)?'✓ Samlet':'Mangler')+'</small></div>').join('')+'</div></section>'}
function howTo(){const steps=[['+1','Din tur','Flytt brikken én dag frem og bekreft den nye desemberdatoen på mobilen.'],['✦','Trekk kategori','Annenhver trekning er blant kategoriene du mangler fra starten av spillet, ellers blant alle seks. Personen til høyre leser spørsmålet.'],['+2/+1','Riktig svar','Flytt to datoer uten alternativer, eller én dato med alternativer, når angrefristen er ute. Behold turen og trekk igjen.'],['↪','Feil svar','Behold plasseringen. Neste spiller overtar.'],['24','Julaften','Stopp 23. desember hvis kategorier mangler. Flytt til 24. desember når alle seks er samlet.']];return '<section class="panel rules-mini"><p class="eyebrow">Veien til julaften</p><h2>Slik spiller dere</h2><div class="rule-steps">'+steps.map((s,i)=>'<article class="rule-step"><span class="step-mark '+(i===3?'step-red':'')+'">'+s[0]+'</span><div><h3>'+s[1]+'</h3><p>'+s[2]+'</p></div></article>').join('')+'</div><button class="wide" data-a="intro-replay">Se animert spillforklaring</button></section>'}
function waitingLobby(){return '<section class="panel" style="text-align:center;padding:clamp(24px,6vw,40px) 18px"><p class="eyebrow">JULA 2026</p><div aria-hidden="true" style="font-size:54px">🎄</div><h2>Du er med i spillet!</h2><p aria-hidden="true" style="font-size:34px">⏳</p><h3 style="font-size:clamp(22px,5vw,30px)">Venter på at quizmaster skal starte spillet</h3><p class="muted">Spillet starter automatisk når quizmasteren er klar.</p><div class="menu-result" style="padding:16px;margin-top:24px"><p class="eyebrow">Spillere i rommet</p><strong style="font-size:28px">'+room.order.length+' av '+room.count+'</strong></div></section>'}
function lobby(){return '<section class="panel"><p class="eyebrow">Spillrom · '+room.order.length+'/'+room.count+' deltakere</p><h2>Inviter de andre</h2><p>Skann QR-koden med mobilkameraet. Invitasjonen åpner dette spillrommet direkte etter Google-innlogging.</p><div class="invite-grid"><div class="invite-qr"><div class="qr-paper">'+qrSvg(invitationUrl(code))+'</div><small>Skann med mobilkameraet</small></div><div class="invite-details"><label>Spillkode</label><div class="room-code">'+esc(code)+'</div><div class="invite-actions"><button class="primary wide" data-a="invite">Del invitasjon</button><button class="wide" data-a="share">Kopier invitasjonslenke</button></div><p class="muted invite-note">Alle bruker sin egen Google-konto. Spillkoden kan også skrives inn manuelt.</p></div></div><h3>Sitterekkefølge</h3><p class="muted">Neste i listen sitter til høyre. Brikken tildeles automatisk, helst etter forbokstaven i navnet.</p>'+room.order.map((id,i)=>'<div class="lobby-person"><span class="token">'+id+'</span><strong>'+name(id)+(room.members[id]===user.uid?' (deg)':'')+'</strong>'+(room.host===user.uid?'<button data-move="'+i+':-1" '+(i===0||busy?'disabled':'')+' aria-label="Flytt opp">↑</button><button data-move="'+i+':1" '+(i===room.order.length-1||busy?'disabled':'')+' aria-label="Flytt ned">↓</button>':'')+'</div>').join('')+(room.host===user.uid?'<button class="primary wide" data-a="start" '+(room.order.length!==room.count||busy?'disabled':'')+'>Start julequizen</button>':'<p class="muted">Venter på at verten starter.</p>')+'</section>'}
function ceremony(){return '<section class="panel ceremony"><p class="eyebrow">Jula 2026 · Resultatseremoni</p><div class="winner-crown">🏆</div><h2>'+name(room.winner)+' vant!</h2><p>Julaften er nådd – alle seks kategorier samlet!</p><div class="rank-list">'+standings(room).map(p=>'<article class="rank-card '+(p.rank===1?'rank-winner':'')+'"><div class="rank-top"><b class="rank-number">'+(p.rank===1?'🥇':p.rank===2?'🥈':p.rank===3?'🥉':p.rank+'.')+'</b><strong>'+esc(p.name)+'</strong><span>'+dateLabel(p.pos)+' · '+p.categories+'/6</span></div><div class="rank-stats"><div><b>'+(p.stats?.right??'–')+'</b><small>Riktige svar</small></div><div><b>'+(p.stats?.accuracy==null?'–':p.stats.accuracy+'%')+'</b><small>Treffprosent</small></div><div><b>'+(p.stats?.best??'–')+'</b><small>Beste rekke</small></div></div></article>').join('')+'</div><p class="status-note">Sortert etter ruter, kategorier og riktige svar. Lik score gir delt plass.</p><p>'+(saved?'✓ Spillresultatet er lagret på kontoen din.':saving?'Lagrer resultat …':'Resultatet er ikke bekreftet lagret.')+'</p>'+(saveError?'<p class="room-error">'+esc(saveError)+'</p>':'')+(!saved&&!saving?'<button data-a="save">Prøv å lagre igjen</button>':'')+'<button class="primary wide" data-a="leave">Til spillrom</button></section>'}
function playEffect(){if(!room||!user)return;const own=role(room,user.uid)==='answer';const kind=room.phase==='finished'?'win':room.phase==='feedback'&&own?(room.feedback.ok?(room.feedback.newBadge?'badge':'right'):'wrong'):null;if(!kind)return;const k='jula2026-effect:'+user.uid+':'+code+':'+room.round+':'+kind;try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1')}catch{}celebrate(kind)}
function soundControl(compact=false){
 const on=soundOn(),state=on?'on':'off';
 const icon=on?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6m0-6-6 6"/></svg>';
 return '<button type="button" class="sound-control sound-'+state+(compact?' sound-compact':'')+'" data-a="sound" role="switch" aria-checked="'+on+'" aria-label="Lyd og vibrasjon">'+(compact?'<span class="sound-icon">'+icon+'</span><span class="sound-caption">Lyd</span>':'<span class="sound-icon">'+icon+'</span><span class="sound-copy"><strong>Lyd og vibrasjon</strong><small>'+(on?'Lydeffekter er aktivert':'Lydeffekter er deaktivert')+'</small></span>')+'<span class="sound-status">'+(on?'PÅ':'AV')+'</span><span class="sound-track" aria-hidden="true"><span></span></span></button>';
}
function singleMenuItem(){return '<a class="christmas-menu-item single-menu-button" href="/single.html"><span class="menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18h4"/></svg></span><span><b>Spill på én felles mobil</b><small>2–4 spillere på samme skjerm</small></span><i aria-hidden="true">›</i></a>'}
function menuItem(action,icon,title,sub,primary=false){return '<button class="christmas-menu-item '+(primary?'menu-gold':'')+'" data-a="'+action+'" '+(busy?'disabled':'')+'><span class="menu-icon">'+icon+'</span><span><b>'+title+'</b><small>'+sub+'</small></span><i>›</i></button>'}
function menuPage(){
 const back='<nav class="page-nav" aria-label="Navigasjon"><button class="menu-back" data-a="menu-home">‹ Hovedmeny</button><span>JULA 2026</span></nav>';
 if(menuView==='active')return back+activeMarkup();
 if(menuView==='create')return back+'<section class="panel"><h2>Opprett nytt spill</h2><p>Hvor mange skal spille?</p><div class="count-choice">'+[2,3,4].map(n=>'<button class="'+(n===count?'primary':'')+'" data-count="'+n+'">'+n+' spillere</button>').join('')+'</div>'+difficultySelect(difficulty,'data-difficulty')+'<button class="primary wide" data-a="create" '+(busy?'disabled':'')+'>Opprett spillrom</button></section>';
 if(menuView==='join')return back+'<section class="panel"><h2>Bli med i spill</h2><button class="primary wide qr-open" data-a="scan-room" '+(busy?'disabled':'')+'><span aria-hidden="true">▣</span> Skann QR-kode</button><p class="qr-divider">eller skriv inn spillkoden</p><label>Spillkode<input id="join-code" autocapitalize="characters" autocomplete="off" maxlength="20" value="'+esc(joinDraft)+'" placeholder="Skriv spillkoden"></label><button class="primary wide" data-a="join" '+(busy?'disabled':'')+'>Bli med</button></section>';
 if(menuView==='rules')return back+howTo()+'<section class="panel rule-extras"><p class="eyebrow">Greit å vite</p><article><span class="step-mark">3 s</span><div><h3>Angrefrist</h3><p>Leseren kan angre et svar i tre sekunder. Vent med fysisk flytting til fristen er ute.</p></div></article><article><span class="step-mark">↻</span><div><h3>Spørsmålshistorikk</h3><p>Kategorien trekkes tilfeldig. Nye spørsmål prioriteres innen den trukne kategorien, før gjenbruk.</p></div></article></section>';
 if(menuView==='settings')return back+'<section class="panel settings-panel"><p class="eyebrow">Tilpass spillet</p><h2>Innstillinger</h2><div class="settings-group"><h3>Lyd og effekter</h3>'+soundControl()+'<p class="muted settings-note">Trykk på bryteren for å slå lyd og vibrasjon av eller på. Valget huskes på denne mobilen.</p></div><div class="settings-install"><h3>Appvisning</h3><p class="muted">Legg Jula 2026 på hjemskjermen fra nettleserens meny.</p></div></section>';
 if(menuView==='championship')return back+'<section class="panel"><p class="eyebrow">Familiens mesterskap</p><h2>Julemesterskapet 2026</h2>'+(menuHistoryError?'<p class="room-error">'+esc(menuHistoryError)+'</p>':menuHistory===null?'<p>Henter resultater …</p>':championshipMarkup(menuHistory))+'</section>';
 if(menuView==='profile')return back+'<section class="panel"><h2>Min spillerprofil</h2><p><b>'+esc(profile.name)+'</b></p><p>Resultater knyttet til din Google-konto.</p>'+(menuHistoryError?'<p class="room-error">'+esc(menuHistoryError)+'</p>':menuHistory===null?'<p>Henter resultater …</p>':!menuHistory.length?'<p>Ingen fullførte spill ennå.</p>':profileStatsMarkup(menuHistory,profile.name)+menuHistory.map(r=>'<article class="menu-result"><b>Vinner: '+esc(r.players?.[r.winner]?.name||r.winner)+'</b><p>'+esc(new Date(r.finishedAt).toLocaleString('nb-NO'))+'</p></article>').join(''))+'</section>';
 return '<section class="christmas-home"><p class="home-kicker">VELKOMMEN TIL JULEQUIZEN</p><img class="home-emblem" src="/icons/jula-192.png" width="124" height="124" alt=""><h2>JULA <span>2026</span></h2><p class="home-sub">24 ruter · 6 kategorier · én vinner</p><div class="home-snow" aria-hidden="true">✦</div><p class="home-welcome">Velkommen, '+esc(profile.name)+'!</p><div class="christmas-menu">'+menuItem('menu-create','▶','Opprett nytt spill','Inviter 2–4 deltakere',true)+menuItem('menu-join','↗','Bli med i spill','Bruk invitasjonskode')+menuItem('menu-active','↻','Aktive spill','Fortsett pågående spill')+singleMenuItem()+menuItem('menu-championship','🏆','Julemesterskapet','Se resultater fra juleferien')+menuItem('menu-profile','♙','Min spillerprofil','Navn og tidligere resultater')+menuItem('intro-replay','🎬','Slik spiller du','Se animert spillforklaring')+menuItem('menu-rules','▤','Spilleregler','Les spillereglene')+menuItem('menu-settings','⚙','Innstillinger','Lyd og appvisning')+'</div></section>';
}
async function loadMenuHistory(){const uid=user?.uid,e=epoch;if(!uid)return;menuHistory=null;menuHistoryError='';render();try{const q=fs.query(fs.collection(db,'quizUsers',uid,'results'),fs.orderBy('finishedAt','desc'));const rows=(await fs.getDocs(q)).docs.map(d=>d.data());if(user?.uid!==uid||epoch!==e)return;menuHistory=rows}catch(err){if(user?.uid!==uid||epoch!==e)return;menuHistoryError='Kunne ikke hente resultater: '+(err.code||err.message)}render()}
const surpriseProgress=surpriseStore(()=>localStorage);
function multiSurpriseEligible(){return !!(room&&user&&code&&!busy&&role(room,user.uid)==='answer'&&firstSurpriseEligible(room.names[answerSeat(room)],room.scores[answerSeat(room)],room.phase,room.paused))}
function multiSurpriseStage(){return room&&user&&code&&role(room,user.uid)==='answer'&&firstSurpriseEligible(room.names[answerSeat(room)],room.scores[answerSeat(room)],room.phase,room.paused)?surpriseProgress.get(surpriseKey(code,user.uid)):''}
function multiSurpriseAction(action){if(!multiSurpriseEligible())return false;const old=multiSurpriseStage(),next=nextSurpriseStage(old,action);if(next===old||!next)return false;surpriseProgress.set(surpriseKey(code,user.uid),next);render();return true}
const multiIntro=createIntro(()=>localStorage);
const multiIntroScope=()=>user?'account:'+user.uid:null;
function render(){
 if(menuView!=='join'||!user||!profile||room||busy)scanner.close();
 const canPause=!!(user&&room&&user.uid===room.host&&['move','choose','question'].includes(room.phase));
 const pauseLabel=room?.paused?'Fortsett spillet':'Sett spillet på pause';
 const headerControls=room?'<button class="header-menu-button" data-a="leave">Hovedmeny</button>'+(canPause?'<button class="header-pause-button" data-a="pause" aria-label="'+pauseLabel+'" title="'+pauseLabel+'" '+(busy?'disabled':'')+'><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">'+(room.paused?'<path d="M8 4v16l13-8z"/>':'<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>')+'</svg></button>':''):'';
 account.innerHTML=user?'<div class="account"><span class="account-name">'+esc(profile?.name||'Google-innlogget')+'</span><div class="account-actions">'+soundControl(true)+headerControls+'<button class="logout-button" data-a="logout">Logg ut</button></div></div>':'';
 const intro=multiIntro.sync(multiIntroScope(),!!(user&&profile&&room&&(room.phase==='lobby'||(room.phase==='move'&&room.order.every(id=>room.scores[id].pos===0)))));
 if(intro&&user&&profile&&!loading){paintIntro(root,intro,'multi');return}clearIntroPaint(root);
 let out='';
 if(loading)out='<section class="panel">Kobler til Firebase …</section>';
 else if(!user)out='<section class="panel welcome-panel"><p class="eyebrow">Familiens julespill</p><img class="welcome-icon" src="/icons/jula-192.png" alt="" width="100" height="100"><h2>Velkommen til Jula 2026</h2><p>Spill sammen på hver deres mobil. Logg inn med Google for å opprette eller bli med i et spillrom.</p><button class="primary wide" data-a="login" '+(!auth||busy?'disabled':'')+'>Logg inn med Google</button><div class="christmas-menu">'+singleMenuItem()+'</div></section>';
 else if(!profile)out='<section class="panel"><h2>Din spillerprofil</h2>'+(profileFailed?'<p>Profilen kunne ikke hentes.</p><button data-a="retry-profile">Prøv igjen</button>':'<label>Ditt navn<input id="profile-name" maxlength="60" autocomplete="name" value="'+esc(profileDraft)+'" placeholder="Skriv navn"></label><button class="primary wide" data-a="name" '+(busy?'disabled':'')+'>Lagre navn</button>')+'</section>';
 else if(!room)out=menuPage();
 else{
 const id=mySeat(room,user.uid),r=role(room,user.uid),ans=answerSeat(room),reader=readSeat(room);
 out='<section class="panel room-meta"><span><b>'+name(id)+'</b> · brikke '+esc(id)+' · rom '+esc(code.slice(0,4))+'…</span></section>';
 out+='<p class="muted room-difficulty">Nivå: '+esc(modeLabels[room.difficulty||'mixed'])+'</p>';if(room.paused)out+='<section class="panel feedback-screen"><h2>Spillet er på pause</h2><p>Fremdriften er lagret. Verten kan fortsette når dere er klare.</p></section>'+wall(id);
 else if(room.phase==='lobby')out+=room.host===user.uid?lobby()+howTo():waitingLobby();
 else if(room.phase==='finished'){
 out+=ceremony()+wall(id);
 }else if(room.phase==='feedback'&&r==='answer'){
 const f=room.feedback,ok=f.ok,steps=f.steps??(ok?1:0),pending=remaining()>0;
 const p=room.scores[id],q=questions.find(q=>q.id===room.question);
 out+='<section class="panel feedback-screen '+(ok?'feedback-right':'feedback-wrong')+'"><p class="eyebrow">'+name(id)+'</p><div class="feedback-icon">'+(ok?icons[f.category]:'💪')+'</div><h2>'+(ok?'Helt riktig!':'Ikke helt denne gangen!')+'</h2><p><strong>'+(ok?(f.newBadge?'Du samlet '+categories[f.category]+'!':'Bra jobbet – enda et riktig svar!'):'Neste spørsmål er en ny sjanse!')+'</strong></p>'+(ok?bonusMoveMarkup(f.before?.pos??p.pos-steps,p.pos,pending,'multi')+'<p>'+(room.winner?'Siste flytting: julaften!':'Du beholder turen og får et nytt spørsmål.')+'</p>':'<p>'+moveInstruction(p.pos,p.pos)+' '+nextInstruction(p)+'</p>') +feedbackAnswerMarkup(q,pending)+'<p>'+p.earned.length+'/6 kategorier</p>'+gateMarkup(p,categories,icons)+'<p class="undo-status" data-undo-clock></p>'+(ok?'<button class="primary wide" data-a="next" data-next-action '+(busy||pending?'disabled':'')+'>'+(room.winner?'Jeg har flyttet – se resultatet':steps?'Jeg har flyttet – trekk igjen':'Trekk neste kategori')+'</button>':'<p class="muted" data-auto-next>Neste spiller overtar automatisk.</p>')+'</section>';
 }else if(room.phase==='feedback'&&r==='read'){
 out+='<section class="panel undo-panel"><p class="eyebrow">Du leste for '+name(ans)+'</p><h2>'+(room.feedback.ok?'✓ Riktig registrert':'✕ Feil registrert')+'</h2><p data-undo-clock class="undo-status"></p><button class="wide" data-a="undo" data-undo-action '+(busy||remaining()<=0?'disabled':'')+'>↶ Angre registrering</button><p class="muted">Angre åpner samme spørsmål igjen og gjenoppretter kategorier, ruter og statistikk.</p></section>'+wall(id);
 }else if(room.phase==='move'&&r==='answer'){
 const p=room.scores[id],target=Math.min(p.earned.length===6?24:23,p.pos+1),step=target-p.pos;
 out+='<section class="panel feedback-screen"><p class="eyebrow">Din tur · '+name(reader)+' leser</p><div class="move-banner"><span>+'+step+'</span><b>'+(step?moveInstruction(p.pos,target):'Du står på 23. desember')+'</b></div><h2>'+dateLabel(target)+'</h2><p>'+(step?'Fra '+dateLabel(p.pos)+' til '+dateLabel(target)+'. Flytt den fysiske brikken og bekreft.':'Ingen flytting nå.')+'</p>'+(step?'':gateMarkup(p,categories,icons))+'<button class="primary wide" data-a="move" '+(busy?'disabled':'')+'>'+(step?'Jeg har flyttet':'Fortsett til kategorivelgeren')+'</button></section>'+wall(id);
 }else if(['question','reveal'].includes(multiSurpriseStage())){out+=surpriseMarkup(multiSurpriseStage(),'multi');
 }else if(room.phase==='choose'&&r==='answer'){
 out+='<section class="panel draw-panel"><p class="eyebrow">'+dateLabel(room.scores[id].pos)+' · '+name(reader)+' leser</p><h2>Kategorivelgeren</h2><p>'+(room.scores[id].earned.length<6?'Annenhver trekning er blant kategoriene du mangler. Ellers trekkes blant alle seks.':'Alle kategorier er samlet. Hvilken kategori får du denne gangen?')+'</p>'+gateMarkup(room.scores[id],categories,icons)+(eligibleQuestions(room,playableQuestions).repeating?'<p class="muted">Alle tilgjengelige nye spørsmål er brukt. Kategorivelgeren gjenbruker tidligere spørsmål.</p>':'')+'<div class="draw-wheel">'+icons.map((s,i)=>'<span style="--i:'+i+'">'+s+'</span>').join('')+'<b>?</b></div><button class="primary wide draw-button" data-a="draw" '+(busy?'disabled':'')+'>'+(atGate(room.scores[id])?'✦ Trekk kategori':'✦ Trekk kategori')+'</button></section>'+wall(id);
 }else if(room.phase==='question'&&(r==='answer'||r==='read')&&revealing){
 out+='<section class="panel reveal-panel"><p class="eyebrow">Kategorivelgeren</p><div class="reveal-orb">'+icons.map((s,i)=>'<span style="--i:'+i+'">'+s+'</span>').join('')+'<b>'+icons[room.category]+'</b></div><h2 class="reveal-label">'+categories[room.category]+'</h2><p class="muted">Gjør deg klar …</p></section>';
 }else if(room.phase==='question'&&(r==='answer'||r==='read')){
 const q=questions.find(q=>q.id===room.question);
 if(!q)out+='<section class="panel">Fant ikke spørsmålet. Oppdater siden.</section>';
 else if(r==='answer')out+='<section class="panel answer-screen"><p class="eyebrow">'+dateLabel(room.scores[ans].pos)+' · '+icons[q.category]+' '+categories[q.category]+levelLabel(q)+'</p>'+gateMarkup(room.scores[ans],categories,icons)+'<p style="color:var(--gold);font-weight:700;border-top:1px solid #8c8055;padding-top:16px">'+name(reader)+' sitter til høyre for deg og leser spørsmålet.</p><div class="big-question">'+esc(q.question)+'</div><p class="muted">Svar muntlig. Leseren registrerer svaret.</p></section>';
 else out+='<section class="panel"><p class="eyebrow">Du leser for '+name(ans)+' · '+dateLabel(room.scores[ans].pos)+'</p><p>'+icons[q.category]+' '+categories[q.category]+levelLabel(q)+'</p>'+gateMarkup(room.scores[ans],categories,icons)+'<div class="reader-question">'+esc(q.question)+'</div><div class="actions"><button data-a="options" '+(room.optionsRequested||showAnswer||busy?'disabled':'')+'>'+(room.optionsRequested?'Alternativer valgt · +1':'Spør om svaralternativer')+'</button><button data-a="answer">'+(showAnswer?'Skjul fasit':'Vis fasit')+'</button></div>'+(room.optionsRequested?'<p class="muted">Med alternativer: én dato frem ved riktig svar.</p><div class="answers">'+optionsFor(q,room.round).map((o,i)=>'<div class="option">'+String.fromCharCode(65+i)+'. '+esc(o)+'</div>').join('')+'</div>':'')+(showAnswer?'<div class="solution"><strong>Fasit: '+esc(q.answer)+'</strong>'+sourceMarkup(q)+'</div>':'')+'<div class="multi-actions"><button class="primary" data-a="right" '+(busy||!showAnswer?'disabled':'')+'>✓ Riktig</button><button class="red" data-a="wrong" '+(busy||!showAnswer?'disabled':'')+'>✕ Feil</button></div><p class="muted">Spør spilleren før du viser alternativer. Riktig svar gir +2 uten alternativer og +1 med alternativer. Vis fasiten før du registrerer svaret. Fasiten vises for svareren når svaret er låst.</p></section>';
 }else out+='<section class="panel"><p class="eyebrow">'+(room.phase==='feedback'?'Venter på '+name(ans):r==='read'?name(ans)+' har turen – du leser neste spørsmål':name(ans)+' har turen')+'</p><p class="muted">'+(room.phase==='move'?name(ans)+' flytter brikken.':room.phase==='choose'?name(ans)+' trekker kategori.':room.phase==='feedback'?'Spilleren ser tilbakemeldingen.':'Spørsmålet er i gang.')+'</p></section>'+wall(id);
 if(previousWrongAnswer&&['move','choose'].includes(room.phase))out+='<section class="panel"><p class="eyebrow">Forrige spørsmål</p>'+feedbackAnswerMarkup(previousWrongAnswer,false)+'</section>';
 if(room.phase!=='lobby')out+=calendarOverview(room.order.map(k=>({id:k,name:room.names[k],...room.scores[k]})),room.phase==='finished'?null:ans,room.phase==='feedback'&&remaining()>0?room.feedback.before:null);
 }
 if(listenerError)out='<section class="panel room-error">'+esc(listenerError)+' <button data-a="refresh">Oppdater spill</button></section>'+out;
 if(error)out='<p class="room-error" role="alert">'+esc(error)+'</p>'+out;
 root.innerHTML=out;tickUndo();
}
function optionsFor(q,round){const a=[...q.options];let seed=(round*7919+Number(q.id)*31)>>>0;for(let i=a.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function accept(data){
 if(!user)return;
 if(room&&data.round<room.round)return;
 if(!mySeat(data,user.uid)){forget();return}
 if(data.markedAt?.toMillis&&(!room||room.round!==data.round||!clockReady)){clockOffset=0;clockReady=true;}if(data.phase!=='feedback'){clockOffset=0;clockReady=false;}if(room&&JSON.stringify(data)===JSON.stringify(room)){if(listenerError){listenerError='';render()}return}
 if(room?.phase==='feedback'&&room.feedback?.ok===false&&data.phase==='move'&&data.round===room.round+1){previousWrongAnswer=questions.find(q=>q.id===room.question)||null}else if(!['move','choose'].includes(data.phase))previousWrongAnswer=null;
 room=data;
 if(viewRound!==room.round){viewRound=room.round;showOptions=false;showAnswer=false;optionsUsed=false}
 if(room.phase==='question'&&!room.optionsRequested&&revealRound!==room.round&&(role(room,user.uid)==='answer'||role(room,user.uid)==='read')){
  revealRound=room.round;revealing=true;if(revealTimer)clearTimeout(revealTimer);
  const e=epoch,round=room.round;
  revealTimer=setTimeout(()=>{if(e===epoch&&room?.round===round){revealing=false;render()}},matchMedia('(prefers-reduced-motion: reduce)').matches?300:1900);
 }else if(room.phase!=='question'){revealing=false;if(revealTimer)clearTimeout(revealTimer);revealTimer=null}
 listenerError='';render();playEffect();if(room.phase==='finished')saveMatch()
}
// Server reads are a secondary sync path even when the live listener appears healthy.
async function syncRoom(force=false){
 const c=code,e=epoch;if(!c||!user||pollBusy||(!force&&(document.hidden||room?.phase==='finished')))return;
 pollBusy=true;let timer;
 try{const snap=await Promise.race([fs.getDoc(roomRef(c)),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Tidsavbrudd ved oppdatering.')),6500)})]);
  if(e!==epoch)return;
  if(!snap.exists()){forget();setError('Spillrommet finnes ikke.');return}
  accept(snap.data());
 }catch(err){if(e===epoch&&Date.now()-lastLive>5000){listenerError='Kunne ikke oppdatere spillrommet: '+(err.code||err.message);render()}}
 finally{clearTimeout(timer);if(e===epoch)pollBusy=false}
}
function listen(c){
 stop();code=c;resumeCode=c;rememberRoom(c);try{localStorage.setItem(codeKey(),c)}catch{};const e=epoch;
 lastLive=Date.now();
 unsub=live.onSnapshot(live.doc(liveDb,'quizRooms',c),{includeMetadataChanges:true},snap=>{if(e!==epoch||snap.metadata.fromCache)return;lastLive=Date.now();if(!snap.exists()){forget();setError('Spillrommet finnes ikke.');return}accept(snap.data())},err=>{if(e!==epoch)return;lastLive=0;listenerError='Sanntidsforbindelsen ble avbrutt. Prøver alternativ tilkobling.';render();void syncRoom(true)});
 pollTimer=setInterval(()=>{if(e===epoch)void syncRoom()},2500);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void syncRoom(true)});
window.addEventListener('online',()=>{void syncRoom(true)});
window.addEventListener('pageshow',()=>{void syncRoom(true)});
async function update(change){
 if(!code||busy)return;busy=true;error='';render();const c=code,e=epoch;
 try{const data=await fs.runTransaction(db,async tx=>{const ref=roomRef(c),snap=await tx.get(ref);if(!snap.exists())throw Error('Rommet finnes ikke.');const old=snap.data(),next=change(old);if(next!==old){const marked=next.phase==='feedback'&&old.phase==='question';tx.set(ref,marked?{...next,markedAt:fs.serverTimestamp()}:next);if(old.phase==='feedback'&&['move','choose','finished'].includes(next.phase)){tx.set(fs.doc(db,'quizRooms',c,'questionAttempts',String(old.round)),{question:old.question,correct:old.feedback.ok,optionsUsed:old.feedback.optionsUsed??null});}if(next.phase==='question'&&old.phase==='choose'){for(const uid of Object.values(old.members))tx.set(seenRef(uid),{seen:fs.arrayUnion(next.question),room:c},{merge:true})}}return next});if(e===epoch){accept(data);void syncRoom(true)}}
 catch(err){if(e===epoch){if(String(err.code||'').includes('permission-denied')||/missing or insufficient permissions/i.test(err.message||'')){setError(new Error('Firebase avviste oppdateringen. Svaret er ikke bekreftet lagret. Ikke flytt brikken ennå. Oppdater siden og prøv igjen. Hvis feilen fortsetter, må verten kontrollere at de nyeste Firestore-reglene er publisert.'))}else setError(err)}}finally{if(e===epoch){busy=false;render()}}
}
async function create(){const uid=user?.uid,g=authGeneration,name=profile?.name,n=count,level=difficulty;if(!uid||!validName(name))throw Error('Logg inn først.');const c=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();const data=await fs.runTransaction(db,async tx=>{if(g!==authGeneration||user?.uid!==uid)throw Error('Kontoen er endret.');const ref=roomRef(c),snap=await tx.get(ref),h=await tx.get(seenRef(uid));if(snap.exists())throw Error('Prøv å opprette rommet igjen.');if(g!==authGeneration||user?.uid!==uid)throw Error('Kontoen er endret.');const next=newRoom(uid,name,n,Date.now(),h.exists()?h.data().seen:[],level);tx.set(ref,next);tx.set(activeRef(uid,c),{code:c});return next});if(g===authGeneration&&user?.uid===uid){listen(c);accept(data)}}
async function join(c){if(!validCode(c))throw Error('Skriv inn hele spillkoden (16 tegn).');const uid=user?.uid,g=authGeneration,name=profile?.name;if(!uid||!validName(name))throw Error('Logg inn først.');const data=await fs.runTransaction(db,async tx=>{if(g!==authGeneration||user?.uid!==uid)throw Error('Kontoen er endret.');const ref=roomRef(c),snap=await tx.get(ref);if(!snap.exists())throw Error('Fant ikke spillrommet.');if(g!==authGeneration||user?.uid!==uid)throw Error('Kontoen er endret.');const old=snap.data();if(mySeat(old,uid)){if(old.phase!=='finished')tx.set(activeRef(uid,c),{code:c});return old;}const h=await tx.get(seenRef(uid));if(g!==authGeneration||user?.uid!==uid)throw Error('Kontoen er endret.');const next=joinRoom(old,uid,name,h.exists()?h.data().seen:[]);if(next!==old)tx.set(ref,next);tx.set(activeRef(uid,c),{code:c});return next});if(g===authGeneration&&user?.uid===uid){listen(c);accept(data)}}
async function saveMatch(){
 if(saved||saving||!room||!profile||room.phase!=='finished')return;const data=matchResult(room,profile.name),e=epoch,c=code,uid=user.uid;if(!data)return;saving=true;saveError='';render();
 try{await fs.setDoc(fs.doc(db,'quizUsers',uid,'results','room-'+c),data);if(e===epoch)saved=true}catch(err){if(e===epoch)saveError=err.code||err.message}finally{if(e===epoch){saving=false;render()}}
}
async function loadProfile(){const uid=user?.uid,g=authGeneration;if(!uid)return;const current=()=>user?.uid===uid&&g===authGeneration;loading=true;profileFailed=false;error='';render();try{const snap=await fs.getDoc(fs.doc(db,'quizUsers',uid));if(!current())return;profile=snap.exists()?snap.data():null;if(!validName(profile?.name))profile=null;if(profile){try{resumeCode=localStorage.getItem(codeKey())||''}catch{};await migrateRooms(uid,rememberedRooms());if(!current())return;const c=normalize(new URLSearchParams(location.search).get('room')||'');if(validCode(c))try{await join(c)}catch(err){if(current()){menuView='join';error='Kunne ikke åpne rommet: '+(err.code||err.message)}}}}catch(err){if(current()){profileFailed=true;setError(err)}}finally{if(current()){loading=false;render()}}}
document.querySelector('.brand')?.addEventListener('click',e=>{if(room){e.preventDefault();if(confirm('Vil du gå til hovedmenyen? Spillet beholdes i Firebase.'))forget()}else if(user&&profile){e.preventDefault();menuView='home';error='';render()}});
root.addEventListener('input',e=>{if(e.target.id==='profile-name')profileDraft=e.target.value;if(e.target.id==='join-code')joinDraft=e.target.value});
document.addEventListener('change',e=>{if(e.target.matches('[data-difficulty]'))difficulty=updateDifficulty(e.target,difficulty)});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.a;
 if(a==='intro-replay'&&user&&profile){multiIntro.replay(multiIntroScope());render();return}
 if(a?.startsWith('intro-')){if(multiIntro.action(multiIntroScope(),a.slice(6)))render();return}
 if(a==='surprise-reveal'||a==='surprise-finish'){multiSurpriseAction(a==='surprise-reveal'?'reveal':'finish');return}
 if(a==='draw'&&multiSurpriseEligible()&&multiSurpriseStage()!=='done'){if(!multiSurpriseStage())multiSurpriseAction('draw');return}
 if(a==='sound'){toggleSound();render();return}
 if(a==='scan-room'){if(!busy&&user&&profile&&menuView==='join'&&!room)scanner.open();return}
 if(a==='menu-home'){menuView='home';error='';render();return}
 if(a?.startsWith('menu-')){menuView=a.slice(5);error='';if(menuView==='active')return loadActiveRooms();if(['profile','championship'].includes(menuView))return loadMenuHistory();render();return}
 if(a==='pause'){const round=room.round,value=!room.paused;return update(r=>{if(r.round!==round)throw Error('Spillet er allerede endret.');return pauseRoom(r,user.uid,value)})}
 if(a==='undo'){const round=room.round;return update(r=>{if(r.round!==round)throw Error('Runden er allerede endret.');return undoMark(r,user.uid,serverNow())})}
 if(b.dataset.count){count=Number(b.dataset.count);render();return}
 if(a==='move'||a==='draw'){const round=room.round;return update(r=>{if(r.round!==round)throw Error('Runden er allerede endret.');return a==='move'?moveOne(r,user.uid):drawCategory(r,user.uid,playableQuestions)})}
 if(b.dataset.move){const [i,d]=b.dataset.move.split(':').map(Number);return update(r=>reorder(r,user.uid,i,d))}
 if(a==='start')return update(r=>startRoom(r,user.uid));
 if(a==='right'||a==='wrong'){if(!showAnswer||revealing)return;const round=room.round;return update(r=>{if(r.round!==round)throw Error('Spørsmålet er allerede avsluttet.');return mark(r,user.uid,a==='right',Date.now(),optionsUsed)})}
 if(a==='next'){const round=room.round;return update(r=>{if(r.round!==round)throw Error('Runden er allerede endret.');return nextTurn(r,user.uid,serverNow())})}
 if(a==='options'){if(!room||room.optionsRequested||showAnswer||busy)return;if(!confirm('Spør spilleren: Vil du bruke svaralternativer? Ved riktig svar får du da bare flytte én dato frem.'))return;const round=room.round;return update(r=>{if(r.round!==round)throw Error('Spørsmålet er allerede endret.');return requestOptions(r,user.uid)})}if(a==='answer'){showAnswer=!showAnswer;render();return}
 if(a==='save')return saveMatch();
 if(a==='leave'){if(confirm('Vil du gå til hovedmenyen? Spillet beholdes i Firebase.'))forget();return}
 if(a==='refresh'){await syncRoom(true);return}
 if(a==='invite'||a==='share'){const url=invitationUrl(code);if(a==='invite'&&navigator.share){try{await navigator.share({title:'Jula 2026',text:'Bli med i julequizen!',url});return}catch(e){if(e.name==='AbortError')return}}try{await navigator.clipboard.writeText(url);error='Invitasjonslenken er kopiert.';render()}catch{prompt('Kopier invitasjonslenken',url)}return}
 if(a==='retry-profile')return loadProfile();
 if(busy)return;busy=true;error='';render();
 try{
 if(a==='login'){const provider=new authApi.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await authApi.signInWithPopup(auth,provider);}
 if(a==='logout'){await authApi.signOut(auth);stop();profile=null;profileDraft='';joinDraft='';resumeCode='';menuView='home';menuHistory=null;}
 if(a==='name'){if(!validName(profileDraft))throw Error('Skriv et navn med 2–60 tegn.');await fs.setDoc(profileRef(),{name:profileDraft.trim()});profile={name:profileDraft.trim()};if(validCode(normalize(joinDraft)))await join(normalize(joinDraft))}
 if(a==='create')await create();
 if(a==='join')await join(normalize(joinDraft));
 if(a==='resume')await join(resumeCode);
 if(a==='open-active')await join(b.dataset.code||'');
 }catch(err){setError(err)}finally{busy=false;render()}
});
render();
(async()=>{try{const response=await fetch('/__/firebase/init.json');if(!response.ok)throw Error('Firebase Hosting er ikke konfigurert.');const config=await response.json();if(config.projectId!=='jula2026-1754b')throw Error('Feil Firebase-prosjekt.');const [f,a,l,s]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-lite.js')]);const instance=f.initializeApp(config);authApi=a;live=l;fs=s;db=fs.getFirestore(instance);liveDb=live.initializeFirestore(instance,{experimentalForceLongPolling:true,experimentalAutoDetectLongPolling:false});auth=a.getAuth(instance);a.onAuthStateChanged(auth,u=>{authGeneration++;activeRequest++;activeRooms=null;activeError='';stop();user=u;profile=null;menuHistory=null;menuHistoryError='';resumeCode='';menuView='home';error='';if(u)loadProfile();else{loading=false;render()}})}catch(err){loading=false;setError(err)}})();
