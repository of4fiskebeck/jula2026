import {invitationUrl,qrSvg} from './room-qr.js';
import {categories,questions,playableQuestions} from './questions.js';
import {levelLabel,sourceMarkup} from './question-source-ui.js';
import {validName} from './results.js';
import {newRoom,mySeat,answerSeat,readSeat,role,joinRoom,reorder,startRoom,moveOne,drawCategory,mark,nextTurn,matchResult,standings,mergeSeen,eligibleQuestions,undoMark,undoRemaining} from './multi-core.js';
import {soundOn,toggleSound,celebrate} from './effects.js';
const icons=['🎄','🌍','📚','🎵','🏆','🔬'],root=document.querySelector('#multi'),account=document.querySelector('#account');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let auth,authApi,fs,live,db,liveDb,user=null,profile=null,code='',room=null,unsub=null,loading=true,busy=false,error='',count=4,showOptions=false,showAnswer=false,viewRound=-1,saved=false,saving=false,saveError='',epoch=0,listenerError='',profileDraft='',joinDraft='',profileFailed=false,pollTimer=null,lastLive=0,pollBusy=false,revealTimer=null,revealRound=-1,revealing=false,menuView='home',resumeCode='',clockOffset=0,clockReady=false,menuHistory=null,menuHistoryError='';
const params=new URLSearchParams(location.search);
const validCode=x=>/^[A-F0-9]{16}$/.test(x);
const normalize=x=>x.toUpperCase().replace(/[^A-F0-9]/g,'');
joinDraft=normalize(params.get('room')||'');
const codeKey=()=> 'jula2026-room:'+user.uid;
const roomRef=c=>fs.doc(db,'quizRooms',c);
const seenRef=uid=>fs.doc(db,'quizUsers',uid,'questionHistory','seen');
const serverNow=()=>Date.now()+clockOffset;
const remaining=()=>room?undoRemaining(room,serverNow()):0;
function tickUndo(){const ms=remaining(),pending=ms>0;for(const el of root.querySelectorAll('[data-undo-clock]'))el.textContent=pending?'Angrefrist: '+Math.ceil(ms/1000)+' sek.':'Svaret er låst.';for(const el of root.querySelectorAll('[data-undo-action]'))el.disabled=busy||!pending;for(const el of root.querySelectorAll('[data-next-action]'))el.disabled=busy||pending;for(const el of root.querySelectorAll('[data-move-instruction]'))el.textContent=pending?'Vent med å flytte brikken til angrefristen er ute.':el.dataset.moveInstruction;}
setInterval(tickUndo,200);
const profileRef=()=>fs.doc(db,'quizUsers',user.uid);
function setError(e){error=e?.message||String(e);render()}
function stop(){epoch++;clockOffset=0;clockReady=false;if(revealTimer)clearTimeout(revealTimer);revealTimer=null;revealing=false;revealRound=-1;if(unsub)unsub();unsub=null;if(pollTimer)clearInterval(pollTimer);pollTimer=null;lastLive=0;pollBusy=false;room=null;code='';busy=false;saving=false;saved=false;saveError='';listenerError='';showOptions=false;showAnswer=false;viewRound=-1}
function forget(){joinDraft=code||joinDraft;resumeCode=code||resumeCode;const url=new URL(location.href);url.searchParams.delete('room');window.history.replaceState(null,'',url);if(user)try{if(room?.phase==='finished'){localStorage.removeItem(codeKey());resumeCode=''}else if(code)localStorage.setItem(codeKey(),code)}catch{};stop();menuView='home';error='';render()}
function name(id){return esc(room?.names[id]||id)}
function wall(id){const p=room.scores[id];return '<section class="panel"><div class="room-meta"><h2>'+name(id)+'</h2><span class="token">'+esc(id)+'</span></div><p class="scoreline">'+p.pos+'/24 ruter · '+p.earned.length+'/6 kategorier</p><div class="category-wall">'+categories.map((c,i)=>'<div class="cat-tile '+(p.earned.includes(i)?'collected':'')+'"><span class="symbol">'+icons[i]+'</span><b>'+c+'</b><small>'+(p.earned.includes(i)?'✓ Samlet':'Mangler')+'</small></div>').join('')+'</div></section>'}
function howTo(){const steps=[['+1','Din tur','Flytt brikken én rute og bekreft på mobilen.'],['✦','Trekk kategori','Kategorihjulet avslører kategorien. Personen til høyre leser spørsmålet.'],['+2','Riktig svar','Flytt to ekstra ruter når angrefristen er ute. Behold turen og trekk igjen.'],['↪','Feil svar','Behold plasseringen. Neste spiller overtar.'],['24','Julaften','Samle alle seks kategorier for å nå rute 24 og vinne.']];return '<section class="panel rules-mini"><p class="eyebrow">Veien til julaften</p><h2>Slik spiller dere</h2><div class="rule-steps">'+steps.map((s,i)=>'<article class="rule-step"><span class="step-mark '+(i===3?'step-red':'')+'">'+s[0]+'</span><div><h3>'+s[1]+'</h3><p>'+s[2]+'</p></div></article>').join('')+'</div></section>'}
function lobby(){return '<section class="panel"><p class="eyebrow">Spillrom · '+room.order.length+'/'+room.count+' deltakere</p><h2>Inviter de andre</h2><p>Skann QR-koden med mobilkameraet. Invitasjonen åpner dette spillrommet direkte etter Google-innlogging.</p><div class="invite-grid"><div class="invite-qr"><div class="qr-paper">'+qrSvg(invitationUrl(code))+'</div><small>Skann med mobilkameraet</small></div><div class="invite-details"><label>Spillkode</label><div class="room-code">'+esc(code)+'</div><div class="invite-actions"><button class="primary wide" data-a="invite">Del invitasjon</button><button class="wide" data-a="share">Kopier invitasjonslenke</button></div><p class="muted invite-note">Alle bruker sin egen Google-konto. Spillkoden kan også skrives inn manuelt.</p></div></div><h3>Sitterekkefølge</h3><p class="muted">Neste i listen sitter til høyre. Brikken tildeles automatisk, helst etter forbokstaven i navnet.</p>'+room.order.map((id,i)=>'<div class="lobby-person"><span class="token">'+id+'</span><strong>'+name(id)+(room.members[id]===user.uid?' (deg)':'')+'</strong>'+(room.host===user.uid?'<button data-move="'+i+':-1" '+(i===0||busy?'disabled':'')+' aria-label="Flytt opp">↑</button><button data-move="'+i+':1" '+(i===room.order.length-1||busy?'disabled':'')+' aria-label="Flytt ned">↓</button>':'')+'</div>').join('')+(room.host===user.uid?'<button class="primary wide" data-a="start" '+(room.order.length!==room.count||busy?'disabled':'')+'>Start julequizen</button>':'<p class="muted">Venter på at verten starter.</p>')+'</section>'}
function ceremony(){return '<section class="panel ceremony"><p class="eyebrow">Jula 2026 · Resultatseremoni</p><div class="winner-crown">🏆</div><h2>'+name(room.winner)+' vant!</h2><p>Julaften er nådd – alle seks kategorier samlet!</p><div class="rank-list">'+standings(room).map(p=>'<article class="rank-card '+(p.rank===1?'rank-winner':'')+'"><div class="rank-top"><b class="rank-number">'+(p.rank===1?'🥇':p.rank===2?'🥈':p.rank===3?'🥉':p.rank+'.')+'</b><strong>'+esc(p.name)+'</strong><span>'+p.pos+'/24 · '+p.categories+'/6</span></div><div class="rank-stats"><div><b>'+(p.stats?.right??'–')+'</b><small>Riktige svar</small></div><div><b>'+(p.stats?.accuracy==null?'–':p.stats.accuracy+'%')+'</b><small>Treffprosent</small></div><div><b>'+(p.stats?.best??'–')+'</b><small>Beste rekke</small></div></div></article>').join('')+'</div><p class="status-note">Sortert etter ruter, kategorier og riktige svar. Lik score gir delt plass.</p><p>'+(saved?'✓ Spillresultatet er lagret på kontoen din.':saving?'Lagrer resultat …':'Resultatet er ikke bekreftet lagret.')+'</p>'+(saveError?'<p class="room-error">'+esc(saveError)+'</p>':'')+(!saved&&!saving?'<button data-a="save">Prøv å lagre igjen</button>':'')+'<button class="primary wide" data-a="leave">Til spillrom</button></section>'}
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
 if(menuView==='create')return back+'<section class="panel"><h2>Opprett nytt spill</h2><p>Hvor mange skal spille?</p><div class="count-choice">'+[2,3,4].map(n=>'<button class="'+(n===count?'primary':'')+'" data-count="'+n+'">'+n+' spillere</button>').join('')+'</div><button class="primary wide" data-a="create" '+(busy?'disabled':'')+'>Opprett spillrom</button></section>';
 if(menuView==='join')return back+'<section class="panel"><h2>Bli med i spill</h2><label>Spillkode<input id="join-code" autocapitalize="characters" autocomplete="off" maxlength="20" value="'+esc(joinDraft)+'" placeholder="Skriv spillkoden"></label><button class="primary wide" data-a="join" '+(busy?'disabled':'')+'>Bli med</button></section>';
 if(menuView==='rules')return back+howTo()+'<section class="panel rule-extras"><p class="eyebrow">Greit å vite</p><article><span class="step-mark">10 s</span><div><h3>Angrefrist</h3><p>Leseren kan angre et svar i ti sekunder. Vent med fysisk flytting til fristen er ute.</p></div></article><article><span class="step-mark">↻</span><div><h3>Spørsmålshistorikk</h3><p>Nye spørsmål prioriteres for hele gruppen. Gjenbruk først når tilgjengelige spørsmål er brukt.</p></div></article></section>';
 if(menuView==='settings')return back+'<section class="panel settings-panel"><p class="eyebrow">Tilpass spillet</p><h2>Innstillinger</h2><div class="settings-group"><h3>Lyd og effekter</h3>'+soundControl()+'<p class="muted settings-note">Trykk på bryteren for å slå lyd og vibrasjon av eller på. Valget huskes på denne mobilen.</p></div><div class="settings-install"><h3>Appvisning</h3><p class="muted">Legg Jula 2026 på hjemskjermen fra nettleserens meny.</p></div></section>';
 if(menuView==='profile')return back+'<section class="panel"><h2>Min spillerprofil</h2><p><b>'+esc(profile.name)+'</b></p><p>Resultater knyttet til din Google-konto.</p>'+(menuHistoryError?'<p class="room-error">'+esc(menuHistoryError)+'</p>':menuHistory===null?'<p>Henter resultater …</p>':!menuHistory.length?'<p>Ingen fullførte spill ennå.</p>':menuHistory.map(r=>'<article class="menu-result"><b>Vinner: '+esc(r.players?.[r.winner]?.name||r.winner)+'</b><p>'+esc(new Date(r.finishedAt).toLocaleString('nb-NO'))+'</p></article>').join(''))+'</section>';
 return '<section class="christmas-home"><p class="home-kicker">VELKOMMEN TIL JULEQUIZEN</p><img class="home-emblem" src="/icons/jula-192.png" width="124" height="124" alt=""><h2>JULA <span>2026</span></h2><p class="home-sub">24 ruter · 6 kategorier · én vinner</p><div class="home-snow" aria-hidden="true">✦</div><p class="home-welcome">Velkommen, '+esc(profile.name)+'!</p><div class="christmas-menu">'+menuItem('menu-create','▶','Opprett nytt spill','Inviter 2–4 deltakere',true)+menuItem('menu-join','↗','Bli med i spill','Bruk invitasjonskode')+(resumeCode?menuItem('resume','↻','Fortsett spill','Åpne sist brukte spillrom'):'')+singleMenuItem()+menuItem('menu-profile','♙','Min spillerprofil','Navn og tidligere resultater')+menuItem('menu-rules','▤','Spilleregler','Slik spiller dere')+menuItem('menu-settings','⚙','Innstillinger','Lyd og appvisning')+'</div></section>';
}
async function loadMenuHistory(){menuHistory=null;menuHistoryError='';render();try{const q=fs.query(fs.collection(db,'quizUsers',user.uid,'results'),fs.orderBy('finishedAt','desc'),fs.limit(50));menuHistory=(await fs.getDocs(q)).docs.map(d=>d.data())}catch(e){menuHistoryError='Kunne ikke hente resultater: '+(e.code||e.message)}render()}
function render(){
 account.innerHTML=user?'<div class="account"><span class="account-name">'+esc(profile?.name||'Google-innlogget')+'</span><div class="account-actions">'+soundControl(true)+'<button class="logout-button" data-a="logout">Logg ut</button></div></div>':'';
 let out='';
 if(loading)out='<section class="panel">Kobler til Firebase …</section>';
 else if(!user)out='<section class="panel welcome-panel"><p class="eyebrow">Familiens julespill</p><img class="welcome-icon" src="/icons/jula-192.png" alt="" width="100" height="100"><h2>Velkommen til Jula 2026</h2><p>Spill sammen på hver deres mobil. Logg inn med Google for å opprette eller bli med i et spillrom.</p><button class="primary wide" data-a="login" '+(!auth||busy?'disabled':'')+'>Logg inn med Google</button><div class="christmas-menu">'+singleMenuItem()+'</div></section>';
 else if(!profile)out='<section class="panel"><h2>Din spillerprofil</h2>'+(profileFailed?'<p>Profilen kunne ikke hentes.</p><button data-a="retry-profile">Prøv igjen</button>':'<label>Ditt navn<input id="profile-name" maxlength="60" autocomplete="name" value="'+esc(profileDraft)+'" placeholder="Skriv navn"></label><button class="primary wide" data-a="name" '+(busy?'disabled':'')+'>Lagre navn</button>')+'</section>';
 else if(!room)out=menuPage();
 else{
 const id=mySeat(room,user.uid),r=role(room,user.uid),ans=answerSeat(room),reader=readSeat(room);
 out='<section class="panel room-meta"><span><b>'+name(id)+'</b> · brikke '+esc(id)+' · rom '+esc(code.slice(0,4))+'…</span><button data-a="leave">Hovedmeny</button></section>';
 if(room.phase==='lobby')out+=lobby()+howTo();
 else if(room.phase==='finished'){
 out+=ceremony()+wall(id);
 }else if(room.phase==='feedback'&&r==='answer'){
 const f=room.feedback,ok=f.ok,steps=f.steps??(ok?1:0),pending=remaining()>0;
 const moveText=steps===2?'Flytt brikken to ruter frem!':steps===1?'Flytt brikken én rute frem!':'Bli stående på rute 23 til du har alle kategoriene.';
 out+='<section class="panel feedback-screen '+(ok?'feedback-right':'feedback-wrong')+'"><p class="eyebrow">'+name(id)+'</p><div class="feedback-icon">'+(ok?icons[f.category]:'💪')+'</div><h2>'+(ok?'Helt riktig!':'Ikke helt denne gangen!')+'</h2><p><strong>'+(ok?(f.newBadge?'Du samlet '+categories[f.category]+'!':'Bra jobbet – enda et riktig svar!'):'Neste spørsmål er en ny sjanse!')+'</strong></p>'+(ok?'<div class="move-banner"><span>+'+steps+'</span><b data-move-instruction="'+esc(moveText)+'">'+(pending?'Vent med å flytte brikken til angrefristen er ute.':moveText)+'</b></div><p>'+(room.winner?'Du har nådd julaften!':'Du beholder turen og får et nytt spørsmål.')+'</p>':'<p>Stå på! Neste gang det er din tur, flytter du én rute frem som vanlig.</p>')+'<p>'+room.scores[id].pos+'/24 ruter · '+room.scores[id].earned.length+'/6 kategorier</p><p class="undo-status" data-undo-clock></p><button class="primary wide" data-a="next" data-next-action '+(busy||pending?'disabled':'')+'>'+(room.winner?'Se resultatet':ok?'Neste kategoritrekk':'Gi turen videre')+'</button></section>';
 }else if(room.phase==='feedback'&&r==='read'){
 out+='<section class="panel undo-panel"><p class="eyebrow">Du leste for '+name(ans)+'</p><h2>'+(room.feedback.ok?'✓ Riktig registrert':'✕ Feil registrert')+'</h2><p data-undo-clock class="undo-status"></p><button class="wide" data-a="undo" data-undo-action '+(busy||remaining()<=0?'disabled':'')+'>↶ Angre registrering</button><p class="muted">Angre åpner samme spørsmål igjen og gjenoppretter kategorier, ruter og statistikk.</p></section>'+wall(id);
 }else if(room.phase==='move'&&r==='answer'){
 const p=room.scores[id],target=Math.min(p.earned.length===6?24:23,p.pos+1),step=target-p.pos;
 out+='<section class="panel feedback-screen"><p class="eyebrow">Din tur · '+name(reader)+' leser</p><div class="move-banner"><span>+'+step+'</span><b>'+(step?'Flytt brikken én rute frem!':'Samle kategoriene du mangler!')+'</b></div><h2>Rute '+target+'</h2><p>'+(step?'Flytt den fysiske brikken først.':'Du må ha alle seks kategoriene før rute 24.')+'</p><button class="primary wide" data-a="move" '+(busy?'disabled':'')+'>'+(step?'Jeg har flyttet':'Fortsett til kategorivelgeren')+'</button></section>'+wall(id);
 }else if(room.phase==='choose'&&r==='answer'){
 out+='<section class="panel draw-panel"><p class="eyebrow">Rute '+room.scores[id].pos+' · '+name(reader)+' leser</p><h2>Kategorivelgeren</h2><p>Hvilken kategori får du denne gangen?</p>'+(eligibleQuestions(room,playableQuestions).repeating?'<p class="muted">Alle tilgjengelige nye spørsmål er brukt. Kategorivelgeren gjenbruker tidligere spørsmål.</p>':'')+'<div class="draw-wheel">'+icons.map((s,i)=>'<span style="--i:'+i+'">'+s+'</span>').join('')+'<b>?</b></div><button class="primary wide draw-button" data-a="draw" '+(busy?'disabled':'')+'>✦ Trekk kategori</button></section>'+wall(id);
 }else if(room.phase==='question'&&(r==='answer'||r==='read')&&revealing){
 out+='<section class="panel reveal-panel"><p class="eyebrow">Kategorivelgeren</p><div class="reveal-orb">'+icons.map((s,i)=>'<span style="--i:'+i+'">'+s+'</span>').join('')+'<b>'+icons[room.category]+'</b></div><h2 class="reveal-label">'+categories[room.category]+'</h2><p class="muted">Gjør deg klar …</p></section>';
 }else if(room.phase==='question'&&(r==='answer'||r==='read')){
 const q=questions.find(q=>q.id===room.question);
 if(!q)out+='<section class="panel">Fant ikke spørsmålet. Oppdater siden.</section>';
 else if(r==='answer')out+='<section class="panel answer-screen"><p class="eyebrow">'+icons[q.category]+' '+categories[q.category]+levelLabel(q)+' · '+name(reader)+' leser</p><div class="big-question">'+esc(q.question)+'</div><p class="muted">Svar muntlig. Leseren registrerer svaret.</p></section>';
 else out+='<section class="panel"><p class="eyebrow">Du leser for '+name(ans)+'</p><p>'+icons[q.category]+' '+categories[q.category]+levelLabel(q)+'</p><div class="reader-question">'+esc(q.question)+'</div><div class="actions"><button data-a="options">'+(showOptions?'Skjul alternativer':'Vis alternativer')+'</button><button data-a="answer">'+(showAnswer?'Skjul fasit':'Vis fasit')+'</button></div>'+(showOptions?'<div class="answers">'+optionsFor(q,room.round).map((o,i)=>'<div class="option">'+String.fromCharCode(65+i)+'. '+esc(o)+'</div>').join('')+'</div>':'')+(showAnswer?'<div class="solution"><strong>Fasit: '+esc(q.answer)+'</strong>'+sourceMarkup(q)+'</div>':'')+'<div class="multi-actions"><button class="primary" data-a="right" '+(busy||!showAnswer?'disabled':'')+'>✓ Riktig</button><button class="red" data-a="wrong" '+(busy||!showAnswer?'disabled':'')+'>✕ Feil</button></div><p class="muted">Vis fasiten før du registrerer svaret. Alternativer og fasit vises bare i leservisningen.</p></section>';
 }else out+='<section class="panel"><p class="eyebrow">'+(room.phase==='feedback'?'Venter på '+name(ans):r==='read'?'Du leser neste spørsmål':name(ans)+' har turen')+'</p><p class="muted">'+(room.phase==='move'?name(ans)+' flytter brikken.':room.phase==='choose'?name(ans)+' trekker kategori.':room.phase==='feedback'?'Spilleren ser tilbakemeldingen.':'Spørsmålet er i gang.')+'</p></section>'+wall(id);
 }
 if(listenerError)out+='<section class="panel room-error">'+esc(listenerError)+' <button data-a="refresh">Koble til på nytt</button></section>';
 if(error)out+='<p class="room-error" role="alert">'+esc(error)+'</p>';
 root.innerHTML=out;tickUndo();
}
function optionsFor(q,round){const a=[...q.options];let seed=(round*7919+Number(q.id)*31)>>>0;for(let i=a.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function accept(data){
 if(!user)return;
 if(room&&data.round<room.round)return;
 if(!mySeat(data,user.uid)){forget();return}
 if(data.markedAt?.toMillis&&(!room||room.round!==data.round||!clockReady)){clockOffset=0;clockReady=true;}if(data.phase!=='feedback'){clockOffset=0;clockReady=false;}if(room&&JSON.stringify(data)===JSON.stringify(room)){if(listenerError){listenerError='';render()}return}
 room=data;
 if(viewRound!==room.round){viewRound=room.round;showOptions=false;showAnswer=false}
 if(room.phase==='question'&&revealRound!==room.round&&(role(room,user.uid)==='answer'||role(room,user.uid)==='read')){
  revealRound=room.round;revealing=true;if(revealTimer)clearTimeout(revealTimer);
  const e=epoch,round=room.round;
  revealTimer=setTimeout(()=>{if(e===epoch&&room?.round===round){revealing=false;render()}},matchMedia('(prefers-reduced-motion: reduce)').matches?300:1900);
 }else if(room.phase!=='question'){revealing=false;if(revealTimer)clearTimeout(revealTimer);revealTimer=null}
 listenerError='';render();playEffect();if(room.phase==='finished')saveMatch()
}
function listen(c){
 stop();code=c;resumeCode=c;try{localStorage.setItem(codeKey(),c)}catch{};const e=epoch;
 lastLive=Date.now();
 unsub=live.onSnapshot(live.doc(liveDb,'quizRooms',c),{includeMetadataChanges:true},snap=>{if(e!==epoch||snap.metadata.fromCache)return;lastLive=Date.now();if(!snap.exists()){forget();setError('Spillrommet finnes ikke.');return}accept(snap.data())},err=>{if(e!==epoch)return;lastLive=0;listenerError='Sanntidsforbindelsen ble avbrutt. Prøver alternativ tilkobling.';render()});
 pollTimer=setInterval(async()=>{if(e!==epoch||pollBusy||document.hidden||room?.phase==='finished'||Date.now()-lastLive<10000)return;pollBusy=true;try{const s=await fs.getDoc(roomRef(c));if(e===epoch&&s.exists())accept(s.data())}catch(err){if(e===epoch){listenerError='Kunne ikke oppdatere spillrommet: '+(err.code||err.message);render()}}finally{if(e===epoch)pollBusy=false}},4000);
}
async function update(change){
 if(!code||busy)return;busy=true;error='';render();const c=code,e=epoch;
 try{const data=await fs.runTransaction(db,async tx=>{const ref=roomRef(c),snap=await tx.get(ref);if(!snap.exists())throw Error('Rommet finnes ikke.');const old=snap.data(),next=change(old);if(next!==old){const marked=next.phase==='feedback'&&old.phase==='question';tx.set(ref,marked?{...next,markedAt:fs.serverTimestamp()}:next);if(next.phase==='question'&&old.phase==='choose'){for(const uid of Object.values(old.members))tx.set(seenRef(uid),{seen:fs.arrayUnion(next.question),room:c},{merge:true})}}return next});if(e===epoch)accept(data)}
 catch(err){if(e===epoch)setError(err)}finally{if(e===epoch){busy=false;render()}}
}
async function create(){const c=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();const data=await fs.runTransaction(db,async tx=>{const ref=roomRef(c),snap=await tx.get(ref),h=await tx.get(seenRef(user.uid));if(snap.exists())throw Error('Prøv å opprette rommet igjen.');const next=newRoom(user.uid,profile.name,count,Date.now(),h.exists()?h.data().seen:[]);tx.set(ref,next);return next});listen(c);accept(data)}
async function join(c){if(!validCode(c))throw Error('Skriv inn hele spillkoden (16 tegn).');const data=await fs.runTransaction(db,async tx=>{const ref=roomRef(c),snap=await tx.get(ref);if(!snap.exists())throw Error('Fant ikke spillrommet.');const old=snap.data();if(mySeat(old,user.uid))return old;const h=await tx.get(seenRef(user.uid)),next=joinRoom(old,user.uid,profile.name,h.exists()?h.data().seen:[]);if(next!==old)tx.set(ref,next);return next});listen(c);accept(data)}
async function saveMatch(){
 if(saved||saving||!room||!profile||room.phase!=='finished')return;const data=matchResult(room,profile.name),e=epoch,c=code,uid=user.uid;if(!data)return;saving=true;saveError='';render();
 try{await fs.setDoc(fs.doc(db,'quizUsers',uid,'results','room-'+c),data);if(e===epoch)saved=true}catch(err){if(e===epoch)saveError=err.code||err.message}finally{if(e===epoch){saving=false;render()}}
}
async function loadProfile(){loading=true;profileFailed=false;error='';render();try{const snap=await fs.getDoc(profileRef());profile=snap.exists()?snap.data():null;if(!validName(profile?.name))profile=null;if(profile){resumeCode=localStorage.getItem(codeKey())||'';const c=normalize(new URLSearchParams(location.search).get('room')||'');if(validCode(c))try{await join(c)}catch(err){menuView='join';error='Kunne ikke åpne rommet: '+(err.code||err.message)}}}catch(err){profileFailed=true;setError(err)}finally{loading=false;render()}}
document.querySelector('.brand')?.addEventListener('click',e=>{if(room){e.preventDefault();if(confirm('Vil du gå til hovedmenyen? Spillet beholdes i Firebase.'))forget()}else if(user&&profile){e.preventDefault();menuView='home';error='';render()}});
root.addEventListener('input',e=>{if(e.target.id==='profile-name')profileDraft=e.target.value;if(e.target.id==='join-code')joinDraft=e.target.value});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.a;
 if(a==='sound'){toggleSound();render();return}
 if(a==='menu-home'){menuView='home';error='';render();return}
 if(a?.startsWith('menu-')){menuView=a.slice(5);error='';if(menuView==='profile')return loadMenuHistory();render();return}
 if(a==='undo'){const round=room.round;return update(r=>{if(r.round!==round)throw Error('Runden er allerede endret.');return undoMark(r,user.uid,serverNow())})}
 if(b.dataset.count){count=Number(b.dataset.count);render();return}
 if(a==='move'||a==='draw'){const round=room.round;return update(r=>{if(r.round!==round)throw Error('Runden er allerede endret.');return a==='move'?moveOne(r,user.uid):drawCategory(r,user.uid,playableQuestions)})}
 if(b.dataset.move){const [i,d]=b.dataset.move.split(':').map(Number);return update(r=>reorder(r,user.uid,i,d))}
 if(a==='start')return update(r=>startRoom(r,user.uid));
 if(a==='right'||a==='wrong'){if(!showAnswer||revealing)return;const round=room.round;return update(r=>{if(r.round!==round)throw Error('Spørsmålet er allerede avsluttet.');return mark(r,user.uid,a==='right')})}
 if(a==='next'){const round=room.round;return update(r=>{if(r.round!==round)throw Error('Runden er allerede endret.');return nextTurn(r,user.uid,serverNow())})}
 if(a==='options'){showOptions=!showOptions;render();return}if(a==='answer'){showAnswer=!showAnswer;render();return}
 if(a==='save')return saveMatch();
 if(a==='leave'){if(confirm('Vil du gå til hovedmenyen? Spillet beholdes i Firebase.'))forget();return}
 if(a==='refresh'){const c=code;if(c){try{await join(c)}catch(err){setError(err)}}return}
 if(a==='invite'||a==='share'){const url=invitationUrl(code);if(a==='invite'&&navigator.share){try{await navigator.share({title:'Jula 2026',text:'Bli med i julequizen!',url});return}catch(e){if(e.name==='AbortError')return}}try{await navigator.clipboard.writeText(url);error='Invitasjonslenken er kopiert.';render()}catch{prompt('Kopier invitasjonslenken',url)}return}
 if(a==='retry-profile')return loadProfile();
 if(busy)return;busy=true;error='';render();
 try{
 if(a==='login')await authApi.signInWithPopup(auth,new authApi.GoogleAuthProvider());
 if(a==='logout'){await authApi.signOut(auth);stop();profile=null;profileDraft='';joinDraft='';resumeCode='';menuView='home';menuHistory=null;}
 if(a==='name'){if(!validName(profileDraft))throw Error('Skriv et navn med 2–60 tegn.');await fs.setDoc(profileRef(),{name:profileDraft.trim()});profile={name:profileDraft.trim()};if(validCode(normalize(joinDraft)))await join(normalize(joinDraft))}
 if(a==='create')await create();
 if(a==='join')await join(normalize(joinDraft));
 if(a==='resume')await join(resumeCode);
 }catch(err){setError(err)}finally{busy=false;render()}
});
render();
(async()=>{try{const response=await fetch('/__/firebase/init.json');if(!response.ok)throw Error('Firebase Hosting er ikke konfigurert.');const config=await response.json();if(config.projectId!=='jula2026-1754b')throw Error('Feil Firebase-prosjekt.');const [f,a,l,s]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-lite.js')]);const instance=f.initializeApp(config);authApi=a;live=l;fs=s;db=fs.getFirestore(instance);liveDb=live.initializeFirestore(instance,{experimentalForceLongPolling:true,experimentalAutoDetectLongPolling:false});auth=a.getAuth(instance);a.onAuthStateChanged(auth,u=>{stop();user=u;profile=null;error='';if(u)loadProfile();else{loading=false;render()}})}catch(err){loading=false;setError(err)}})();
