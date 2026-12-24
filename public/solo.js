import {categories,questions,playableQuestions} from './questions.js';
import {dateLabel} from './calendar-ui.js';
import {difficultySelect,updateDifficulty,modeLabels} from './difficulty.js';
import {levelLabel,sourceMarkup} from './question-source-ui.js';
import {startSolo,answerSolo,nextSolo,soloAccuracy} from './solo-core.js';
import {celebrate,soundOn,toggleSound} from './effects.js';
const root=document.getElementById('solo'),account=document.getElementById('account');
const symbols=['🎄','🌍','📚','🎵','🏆','🔬'];
const key='jula2026-solo-v1:guest';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=null,difficulty='mixed',mode=null,user=null,auth=null,authApi=null,fs=null,db=null,loading=true,busy=false,error='',paused=false,epoch=0,setup=false;
const valid=s=>s?.version===1&&Number.isInteger(s.revision)&&['question','feedback','finished'].includes(s.phase)&&questions.some(q=>q.id===s.current);
function guest(){epoch++;mode='guest';error='';busy=false;paused=false;setup=false;try{const s=JSON.parse(localStorage.getItem(key));state=valid(s)?s:null}catch{state=null}difficulty=state?.difficulty||'mixed';render()}
const docRef=uid=>fs.doc(db,'quizUsers',uid,'soloGames','current');
async function cloud(u){const e=++epoch;mode='cloud';user=u;busy=true;state=null;error='';setup=false;paused=false;render();
 try{const snap=await fs.getDoc(docRef(u.uid));if(e!==epoch)return;if(snap.exists()){const {updatedAt,...s}=snap.data();if(!valid(s))throw Error('Det lagrede spillet kunne ikke leses.');state=s;difficulty=s.difficulty}}
 catch(err){if(e===epoch)error='Kunne ikke hente spillet fra Firebase. Prøv igjen, eller velg lokalt spill.'}
 finally{if(e===epoch){busy=false;render()}}
}
async function save(next,kind){if(!next||busy)return;const e=epoch,old=state;busy=true;error='';render();
 try{if(mode==='cloud'){const ref=docRef(user.uid);await fs.runTransaction(db,async tx=>{const snap=await tx.get(ref);if((snap.exists()?snap.data().revision:0)!==(old?.revision??0))throw Error('Spillet er endret på en annen enhet. Hent siste fremdrift.');tx.set(ref,{...next,updatedAt:fs.serverTimestamp()})})}else localStorage.setItem(key,JSON.stringify(next));
 if(e!==epoch)return;state=next;setup=false;if(kind)celebrate(kind);
 }catch(err){if(e===epoch)error='Kunne ikke lagre. Ingen nytt svar er registrert. '+(err.message||'Prøv igjen.')}
 finally{if(e===epoch){busy=false;render()}}
}
const button=(action,label,cls='')=>'<button class="'+cls+'" data-solo="'+action+'" '+(busy?'disabled':'')+'>'+label+'</button>';
function stats(s){return '<div class="solo-stat"><div><strong>'+s.right+'</strong>Riktige</div><div><strong>'+s.wrong+'</strong>Feil</div><div><strong>'+soloAccuracy(s)+'%</strong>Treffprosent</div><div><strong>'+s.best+'</strong>Beste rekke</div></div>'}
function breakdown(s){return '<details><summary>Statistikk per kategori og nivå</summary>'+categories.map((c,i)=>'<p>'+esc(c)+': '+s.categoryRight[i]+' riktige / '+s.categoryWrong[i]+' feil</p>').join('')+['Enkel','Middels','Hard','Sinnsykt hard'].map((c,i)=>'<p>'+c+': '+s.levelRight[i]+' riktige / '+s.levelWrong[i]+' feil</p>').join('')+'</details>'}
function progress(s){return '<section class="panel"><div class="solo-top"><strong>' +dateLabel(s.pos)+'</strong><b>'+s.earned.length+'/6 kategorier</b></div><div class="track"><i style="width:'+(s.pos/24*100)+'%"></i></div><div class="solo-board" aria-label="Spillebrett med 24 luker">'+Array.from({length:24},(_,i)=>'<div class="solo-cell '+(i+1===s.pos?'here':i+1<s.pos?'past':'')+'" '+(i+1===s.pos?'aria-current="step"':'')+'>'+(i+1)+(i===23?' ★':'')+'</div>').join('')+'</div><div class="solo-cats">'+categories.map((c,i)=>'<div class="solo-cat '+(s.earned.includes(i)?'earned':'')+'"><span>'+symbols[i]+'</span>'+esc(c)+(s.earned.includes(i)?' ✓':'')+'</div>').join('')+'</div>'+(s.pos===23&&s.earned.length<6?'<p>Samle de manglende kategoriene før du kan gå til Luke 24.</p>':'')+'</section>'}
function render(){
 account.innerHTML='<div class="account"><a href="/">Hovedmeny</a> '+button('sound',soundOn()?'Lyd på':'Lyd av')+'</div>';
 let html='';
 if(!mode){html='<section class="panel"><p class="eyebrow">Én spiller</p><h2>Spill alene</h2><p>Velg svaralternativer og samle seks kategorier før målgang på Luke 24.</p>'+(!loading&&auth?button('login','Logg inn med Google','primary wide'):'')+button('guest','Spill lokalt','wide')+'</section>'}
 else if(busy&&!state){html='<section class="panel"><p>Henter eller lagrer spillet …</p></section>'}
 else if(mode==='cloud'&&!state&&error){html='<section class="panel"><h2>Firebase kunne ikke åpnes</h2>'+button('reload','Prøv igjen','primary wide')+button('guest','Spill lokalt i stedet','wide')+'</section>'}
 else if(!state||setup){html='<section class="panel"><p class="eyebrow">Én spiller</p><h2>Veien til mål</h2><p>Riktig svar gir to ruter og kategorien. Feil svar gir én rute først når du starter neste runde. Alle seks kategorier kreves for målgang.</p>'+difficultySelect(difficulty,'data-solo-level')+button('start','Start quizen','primary wide')+(state?button('resume','Tilbake til spillet','wide'):'')+'</section>'}
 else if(paused){html=progress(state)+'<section class="panel"><h2>Spillet er på pause</h2>'+button('pause','Fortsett spillet','primary wide')+'</section>'}
 else if(state.phase==='finished'){html=progress(state)+'<section class="panel feedback-screen feedback-right"><p class="eyebrow">Gratulerer!</p><div class="feedback-icon">🏆</div><h2>Du nådde Luke 24!</h2>'+stats(state)+'<p>Personlig rekord: '+state.record+' spørsmål · '+state.completed+' fullførte spill</p>'+breakdown(state)+button('new','Spill igjen','primary wide')+'</section>'}
 else{const q=questions.find(q=>q.id===state.current),feedback=state.phase==='feedback',correct=q.options[state.order[state.picked]]===q.answer;
 html='<section class="panel solo-reveal"><div class="solo-top"><b>' +dateLabel(state.pos)+'</b>'+button('pause','Pause')+'</div><p class="eyebrow">'+symbols[q.category]+' '+esc(categories[q.category])+levelLabel(q)+'</p><h2 class="solo-question">'+esc(q.question)+'</h2><div class="solo-options">'+state.order.map((option,i)=>'<button data-solo="answer" data-choice="'+i+'" class="option '+(feedback&&q.options[option]===q.answer?'correct':feedback&&state.picked===i?'solo-miss':'')+'" '+(feedback||busy?'disabled':'')+'><span class="solo-letter">'+('ABCD'[i])+'.</span>'+esc(q.options[option])+(feedback&&q.options[option]===q.answer?' ✓':'')+'</button>').join('')+'</div>'+(feedback?'<div class="solo-feedback '+(correct?'':'wrong')+'"><h3>'+(correct?'Helt riktig!':'Ikke helt denne gangen!')+'</h3><p>Fasit: <strong>'+esc(q.answer)+'</strong></p><p>'+(correct?'Du står nå på ' +dateLabel(state.pos)+'.':'Neste runde starter med ett steg frem.')+'</p>'+sourceMarkup(q)+'</div>'+button('next',state.pos===24?'Se resultatet':'Trekk neste kategori','primary wide'):'')+'</section>'+progress(state)+'<section class="panel"><h3>Din statistikk</h3>'+stats(state)+breakdown(state)+'</section>'}
 html+='<section class="panel"><p class="muted">'+(mode==='cloud'?'Google-konto · fremdrift lagres i Firebase':mode==='guest'?'Lokalt spill · fremdrift lagres på denne enheten':'Velg hvordan du vil spille')+'</p>'+(mode==='guest'&&auth?(user?button('reload','Åpne skyspillet ditt','wide'):button('login','Logg inn for eget skyspill','wide')):mode==='cloud'?button('reload','Hent fremdrift','wide')+button('logout','Logg ut','wide'):'')+(state&&!setup&&state.phase!=='finished'?button('new','Start nytt spill','wide'):'')+'</section>';
 if(error)html+='<p role="alert" class="error">'+esc(error)+'</p>';root.innerHTML=html;
}
root.addEventListener('change',e=>{if(e.target.matches('[data-solo-level]'))difficulty=updateDifficulty(e.target,difficulty)});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-solo]');if(!b||b.disabled)return;const a=b.dataset.solo;
 if(a==='guest'){guest();return}if(a==='sound'){toggleSound();render();return}
 if(a==='login'&&auth){try{const p=new authApi.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});const result=await authApi.signInWithPopup(auth,p);if(mode==='guest')await cloud(result.user)}catch(err){error='Innlogging mislyktes. Prøv igjen.';render()}return}
 if(a==='logout'){await authApi.signOut(auth);return}
 if(a==='reload'&&user){await cloud(user);return}if(busy)return;
 if(a==='pause'){paused=!paused;render();return}
 if(a==='new'){if(state.phase==='finished'||confirm('Vil du avslutte dette spillet og starte et nytt?')){setup=true;paused=false;render()}return}
 if(a==='resume'){setup=false;render();return}
 if(a==='start'){try{await save(startSolo(state,difficulty,playableQuestions))}catch(err){error=err.message;render()}return}
 if(a==='answer'&&state){const next=answerSolo(state,Number(b.dataset.choice),questions);if(next)await save(next,next.right>state.right?(next.earned.length>state.earned.length?'badge':'right'):'wrong');return}
 if(a==='next'&&state){const next=nextSolo(state,playableQuestions,Math.random,questions);if(next)await save(next,next.phase==='finished'?'win':null)}
});
render();
(async()=>{try{const res=await fetch('/__/firebase/init.json',{cache:'no-store'});if(!res.ok)throw Error('Firebase utilgjengelig');const config=await res.json();if(config.projectId!=='jula2026-1754b')throw Error('Feil prosjekt');const [f,a,s]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js')]);const app=f.initializeApp(config);authApi=a;fs=s;db=fs.getFirestore(app);auth=a.getAuth(app);a.onAuthStateChanged(auth,u=>{loading=false;user=u;if(u){if(mode!=='guest')cloud(u);else render()}else if(mode==='cloud'){epoch++;mode=null;state=null;busy=false;error='';render()}else render()})}catch{loading=false;render()}})();
