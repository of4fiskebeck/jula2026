// Run only against a demo Firestore emulator, never production.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,serverTimestamp,Timestamp,runTransaction,collection,getDocs,deleteDoc} from 'firebase/firestore';
import {startSolo,answerSolo,nextSolo} from '../public/solo-core.js';
import {playableQuestions} from '../public/questions.js';
import {newRoom,joinRoom,startRoom,moveOne,mark,undoMark,nextTurn,answerSeat} from '../public/multi-core.js';
if(!process.env.FIRESTORE_EMULATOR_HOST)throw Error('Start Firestore-emulatoren først.');
const env=await initializeTestEnvironment({projectId:'demo-jula2026',firestore:{rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
const code='1234567890ABCDEF';
const ref=db=>doc(db,'quizRooms',code);
const as=uid=>env.authenticatedContext(uid).firestore();
async function seed(r){await env.withSecurityRulesDisabled(async ctx=>setDoc(ref(ctx.firestore()),r))}
function room(n,legacy=false){let r=newRoom('host','Espen',n,123,[],'mixed');for(let i=1;i<n;i++)r=joinRoom(r,'reader'+i,['','Joho','Per-Einar','Inger-Johanne'][i]);r=startRoom(r,'host');r=moveOne(r,'host');r={...r,phase:'question',round:r.round+1,question:'1352',category:5,used:['1352'],history:['1352']};if(legacy)for(const p of Object.values(r.scores)){delete p.categoryRight;delete p.categoryWrong}return r}
async function markAs(db,uid,ok){return runTransaction(db,async tx=>{const snap=await tx.get(ref(db));const next=mark(snap.data(),uid,ok);tx.set(ref(db),{...next,markedAt:serverTimestamp()});return next})}
let checks=0;
try{
 // Solo storage: owner-only access, exact schema, revision and transition validation.
 const soloDb=as('soloOwner'),soloRef=db=>doc(db,'quizUsers','soloOwner','soloGames','current');
 const solo=startSolo(null,'easy',playableQuestions,()=>0);
 const payload=s=>({...s,updatedAt:serverTimestamp()});
 await assertFails(setDoc(soloRef(as('stranger')),payload(solo)));
 await assertFails(setDoc(soloRef(env.unauthenticatedContext().firestore()),payload(solo)));
 await assertFails(setDoc(soloRef(soloDb),payload({...solo,pos:24})));
 await assertFails(setDoc(soloRef(soloDb),payload({...solo,order:[0,0,1,2]})));
 await assertSucceeds(setDoc(soloRef(soloDb),payload(solo)));
 await assertSucceeds(getDoc(soloRef(soloDb)));
 await assertFails(getDoc(soloRef(as('stranger'))));
 await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(),'quizUsers','soloOwner','soloGames')));
 await assertFails(deleteDoc(soloRef(soloDb)));
 const question=playableQuestions.find(q=>q.id===solo.current);
 const scored=answerSolo(solo,solo.order.indexOf(question.options.indexOf(question.answer)),playableQuestions);
 for(const invalid of [{...scored,revision:99},{...scored,extra:true},{...scored,seen:'x'.repeat(15001)},{...scored,right:-1},{...scored,phase:'finished'},{...scored,updatedAt:'bad'},{...scored,categoryRight:[0,0,0,0,0,'bad']}])
   await assertFails(setDoc(soloRef(soloDb),{...payload(invalid),...(invalid.updatedAt?{updatedAt:invalid.updatedAt}:{})}));
 await assertSucceeds(setDoc(soloRef(soloDb),payload(scored)));
 await assertFails(setDoc(soloRef(soloDb),payload(scored)));
 const continued=nextSolo(scored,playableQuestions,()=>0);
 await assertSucceeds(setDoc(soloRef(soloDb),payload(continued)));
 await assertFails(setDoc(soloRef(as('stranger')),payload({...continued,revision:continued.revision+1})));
 console.log('Bestått: énspillermodus, isolasjon, validering og revisjonslås.');
 // Mixed difficulty subsets are valid persisted room settings.
 const subsetDb=as('subsetHost'),subsetRef=doc(subsetDb,'quizRooms','ABCDEF0123456789');
 await assertSucceeds(setDoc(subsetRef,newRoom('subsetHost','Test',2,123,[],'easy+hard')));
 const subsetInvalid=doc(subsetDb,'quizRooms','ABCDEF0123456790');
 await assertFails(setDoc(subsetInvalid,{...newRoom('subsetHost','Test',2,123),difficulty:'easy+easy'}));
 console.log('Bestått: kombinerte vanskelighetsgrader.');
 // Active-room index: atomic creation/join, account isolation, legacy migration.
 const hostDb=as('indexHost'),guestDb=as('indexGuest'),outsiderDb=as('indexOutsider');
 const indexCode='ABCDEF1234567890', roomAt=db=>doc(db,'quizRooms',indexCode);
 const indexAt=(db,uid)=>doc(db,'quizUsers',uid,'activeRooms',indexCode);
 const initial=newRoom('indexHost','Espen',2,123,[],'mixed');
 await assertSucceeds(runTransaction(hostDb,async tx=>{tx.set(roomAt(hostDb),initial);tx.set(indexAt(hostDb,'indexHost'),{code:indexCode})}));
 await assertFails(setDoc(indexAt(outsiderDb,'indexOutsider'),{code:indexCode}));
 await assertFails(getDoc(indexAt(guestDb,'indexHost')));
 await assertFails(getDocs(collection(guestDb,'quizUsers','indexHost','activeRooms')));
 await assertSucceeds(runTransaction(guestDb,async tx=>{const snap=await tx.get(roomAt(guestDb));tx.set(roomAt(guestDb),joinRoom(snap.data(),'indexGuest','Joho'));tx.set(indexAt(guestDb,'indexGuest'),{code:indexCode})}));
 const otherDevice=as('indexGuest');
 assert.equal((await assertSucceeds(getDocs(collection(otherDevice,'quizUsers','indexGuest','activeRooms')))).size,1);
 await assertFails(setDoc(indexAt(guestDb,'indexGuest'),{code:indexCode,extra:true}));
 await assertSucceeds(deleteDoc(indexAt(guestDb,'indexGuest')));
 await assertSucceeds(setDoc(indexAt(guestDb,'indexGuest'),{code:indexCode}));
 await assertFails(deleteDoc(indexAt(guestDb,'indexHost')));
 console.log('Bestått: aktiv spillindeks, kontoisolasjon og migrering.');
 for(const n of [2,3,4])for(const legacy of [false,true])for(const ok of [false,true]){
   const r=room(n,legacy),reader=as('reader1'),host=as('host'),outsider=as('outsider');
   await seed(r);
   const next=mark(r,'reader1',ok);
   await assertFails(setDoc(ref(host),{...next,markedAt:serverTimestamp()}));
   await assertFails(setDoc(ref(outsider),{...next,markedAt:serverTimestamp()}));
   const id=answerSeat(r);
   const fake={...next,scores:{...next.scores,[id]:{...next.scores[id],pos:20}}};
   await assertFails(setDoc(ref(reader),{...fake,markedAt:serverTimestamp()}));
   if(!legacy){
     const badCategory={...next,scores:{...next.scores,[id]:{...next.scores[id],categoryRight:[99,0,0,0,0,0]}}};
     await assertFails(setDoc(ref(reader),{...badCategory,markedAt:serverTimestamp()}));
   }
   for(const altered of [{...next,host:'reader1'},{...next,names:{...next.names,[id]:'Changed'}},{...next,history:['9999']},{...next,paused:true},{...next,round:next.round+1}]){
     await assertFails(setDoc(ref(reader),{...altered,markedAt:serverTimestamp()}));
   }
   console.log('Testing valid mark:',{n,legacy,ok});
   await assertSucceeds(markAs(reader,'reader1',ok));
   await assertFails(setDoc(ref(reader),{...next,markedAt:serverTimestamp()}));
   const stored=(await getDoc(ref(reader))).data();
   assert.equal(stored.phase,'feedback');assert.equal(stored.scores[id].pos,ok?3:1);
   assert.equal(stored.scores[id].right,Number(ok));assert.equal(stored.scores[id].wrong,Number(!ok));
   assert.ok(stored.markedAt instanceof Timestamp);
   if(!legacy)assert.equal(stored.scores[id][ok?'categoryRight':'categoryWrong'][5],1);
   // Seed a fresh server-equivalent timestamp to test undo without a network timing race.
   const fresh={...stored,markedAt:Timestamp.now()};await seed(fresh);
   await assertSucceeds(setDoc(ref(reader),undoMark(fresh,'reader1',Date.now())));
   assert.deepEqual((await getDoc(ref(reader))).data().scores[id],r.scores[id]);
   // Expired undo must be rejected; correct continuation must be accepted.
   const expired={...stored,markedAt:Timestamp.fromMillis(Date.now()-20000)};await seed(expired);
   await assertFails(setDoc(ref(reader),{...undoMark({...expired,markedAt:Date.now()},'reader1'),round:expired.round+1}));
   await assertSucceeds(setDoc(ref(host),nextTurn(expired,'host',Date.now())));
   assert.equal((await getDoc(ref(host))).data().phase,ok?'choose':'move');
   checks++;
 }

 // Alternation at early dates and the gate; undo restores the prior counter.
 for(const pos of [1,12,23]){
 const gate=room(2),gid=answerSeat(gate),greader=as('reader1'),ghost=as('host');
 gate.scores[gid].pos=pos;gate.scores[gid].earned=[0,1,2,3,4];gate.category=0;
 await seed(gate);await assertSucceeds(markAs(greader,'reader1',true));
 const gateMarked=(await getDoc(ref(greader))).data();assert.equal(gateMarked.scores[gid].gateDraws,1);
 const gateFresh={...gateMarked,markedAt:Timestamp.now()};await seed(gateFresh);
 await assertSucceeds(setDoc(ref(greader),undoMark(gateFresh,'reader1',Date.now())));
 assert.equal((await getDoc(ref(greader))).data().scores[gid].gateDraws,undefined);
 const gateExpired={...gateMarked,markedAt:Timestamp.fromMillis(Date.now()-20000)};await seed(gateExpired);
 await assertSucceeds(setDoc(ref(ghost),nextTurn(gateExpired,'host',Date.now())));
 const choose=(await getDoc(ref(ghost))).data();
 // Direct room write must not bypass the missing-category restriction.
 const forbidden={...choose,phase:'question',question:'1352',category:0,round:choose.round+1};
 await assertFails(setDoc(ref(ghost),forbidden));
 const valid={...forbidden,category:5};
 await assertSucceeds(setDoc(ref(ghost),valid));
 console.log('Bestått: vekslende kategoritrekk på dag '+pos+' og angre.');
 }

 // Turn rule is set on creation and never mutable; enforce the exact next turn for
 // both individual and team rooms, including pre-existing rooms without the field.
 {
 const {newTeamRoom,joinTeam,startTeam}=await import('../public/team-core.js');
 for(const team of [false,true]){
   const hUid='turnHost'+Number(team),rUid='turnReader'+Number(team),h=as(hUid),reader=as(rUid),outsider=as('turnOutsider');
   const path=team?'teamRooms':'quizRooms';
   const refAt=(db,c)=>doc(db,path,c);
   const make=mode=>team?newTeamRoom(hUid,'Vert',[{name:'Nord',limit:1},{name:'Sør',limit:1}],'mixed',123,[],mode):newRoom(hUid,'Vert',2,123,[],'mixed',mode);
   const join=r=>team?joinTeam(r,rUid,'Leser','E'):joinRoom(r,rUid,'Leser');
   const start=r=>team?startTeam(r,hUid):startRoom(r,hUid);
   const badCode='ABCDEF0000000099';
   for(const invalid of ['bad',null,1,{},'x'.repeat(1000)])
     await assertFails(setDoc(refAt(h,badCode),{...make('single'),turnMode:invalid}));
   for(const [i,mode] of ['single','untilWrong',undefined].entries())for(const ok of [true,false]){
     const c='ABCDEF00000000'+i+Number(ok),at=db=>refAt(db,c);
     let r=make(mode);
     if(mode===undefined)delete r.turnMode;
     await assertSucceeds(setDoc(at(h),r));
     const joined=join(r);
     await assertFails(setDoc(at(reader),{...joined,turnMode:mode==='single'?'untilWrong':'single'}));
     await assertSucceeds(setDoc(at(reader),joined));
     r=start(joined);
     await assertFails(setDoc(at(h),{...r,turnMode:mode==='single'?'untilWrong':'single'}));
     await assertSucceeds(setDoc(at(h),r));
     r=moveOne(r,hUid);await assertSucceeds(setDoc(at(h),r));
     // Seed only the question to isolate the new transition from question selection.
     r={...r,phase:'question',round:r.round+1,question:'1352',category:5,used:['1352'],history:['1352']};
     await env.withSecurityRulesDisabled(ctx=>setDoc(at(ctx.firestore()),r));
     const marked=mark(r,rUid,ok);
     await assertFails(setDoc(at(reader),{...marked,turnMode:mode==='single'?'untilWrong':'single',markedAt:serverTimestamp()}));
     await assertSucceeds(setDoc(at(reader),{...marked,markedAt:serverTimestamp()}));
     const expired={...marked,markedAt:Timestamp.fromMillis(Date.now()-20000)};
     await env.withSecurityRulesDisabled(ctx=>setDoc(at(ctx.firestore()),expired));
     const next=nextTurn(expired,hUid);
     const wrong=next.phase==='choose'?{...next,phase:'move',turn:1}:{...next,phase:'choose',turn:0};
     await assertFails(setDoc(at(h),wrong));
     await assertFails(setDoc(at(outsider),next));
     await assertFails(setDoc(at(h),{...next,turnMode:mode==='single'?'untilWrong':'single'}));
     await assertSucceeds(setDoc(at(h),next));
     assert.equal((await getDoc(at(h))).data().phase,ok&&mode!=='single'?'choose':'move');
   }
 }
 console.log('Bestått: begge turregler, gamle rom, uforanderlig valg og autoriserte turskift for spillere og lag.');
 }

 // Team game: create, roster and capacity, roles, exact score/option transition, resume and isolation.
 {
 const {newTeamRoom,joinTeam,startTeam,reorderTeams,moveOne:teamMove,drawCategory:teamDraw,requestOptions:teamOptions,mark:teamMark,undoMark:teamUndo,nextTurn:teamNext}=await import('../public/team-core.js');
 const tc='AABBCCDDEEFF0011',tr=db=>doc(db,'teamRooms',tc),ti=(db,uid)=>doc(db,'quizUsers',uid,'teamRooms',tc);
 const h=as('teamHost'),n=as('teamMate'),s=as('teamReader'),s2=as('teamOther'),x=as('teamOutsider'),anon=env.unauthenticatedContext().firestore();
 let t=newTeamRoom('teamHost','Espen',[{name:'Nord',limit:2},{name:'Sør',limit:2}]);
 await assertFails(setDoc(tr(x),t));
 await assertFails(setDoc(tr(h),{...t,limits:{...t.limits,E:7}}));
 await assertFails(setDoc(tr(h),{...t,scores:{...t.scores,E:{...t.scores.E,pos:23}}}));
 await assertFails(setDoc(tr(h),{...t,extra:true}));
 await assertSucceeds(runTransaction(h,async tx=>{tx.set(tr(h),t);tx.set(ti(h,'teamHost'),{code:tc})}));
 await assertFails(getDoc(tr(anon)));await assertFails(getDocs(collection(x,'teamRooms')));
 await assertFails(setDoc(ti(x,'teamOutsider'),{code:tc}));
 const joined=joinTeam(t,'teamMate','Inger-Johanne','J');
 await assertFails(setDoc(tr(n),{...joined,members:{...joined.members,J:'teamMate'}}));
 await assertFails(setDoc(tr(n),{...joined,host:'teamMate'}));
 await assertFails(setDoc(tr(n),{...joined,roster:{...joined.roster,extra:{name:'Fake',team:'E'}}}));
 await assertSucceeds(runTransaction(n,async tx=>{tx.set(tr(n),joined);tx.set(ti(n,'teamMate'),{code:tc})}));t=joined;
 let r=joinTeam(t,'teamReader','Per-Einar','E');await assertSucceeds(setDoc(tr(s),r));t=r;
 r=joinTeam(t,'teamOther','Juho','E');await assertSucceeds(setDoc(tr(s2),r));t=r;
 await assertFails(setDoc(tr(x),{...t,round:t.round+1,roster:{...t.roster,teamOutsider:{name:'Ekstra',team:'E'}},sizes:{...t.sizes,E:3}}));
 await assertFails(setDoc(tr(n),startTeam(t,'teamHost')));
 r=startTeam(t,'teamHost');await assertSucceeds(setDoc(tr(h),r));t=r;
 await assertFails(getDoc(tr(x)));await assertSucceeds(getDoc(tr(n)));await assertFails(getDoc(ti(x,'teamHost')));
 r=teamMove(t,'teamHost');await assertFails(setDoc(tr(n),r));await assertSucceeds(setDoc(tr(h),r));t=r;
 r=teamDraw(t,'teamHost',playableQuestions,()=>0);await assertFails(setDoc(tr(n),r));await assertSucceeds(setDoc(tr(h),r));t=r;
 assert.equal((await getDoc(tr(n))).data().question,t.question);
 r=teamOptions(t,'teamReader');await assertFails(setDoc(tr(s2),r));await assertSucceeds(setDoc(tr(s),r));t=r;
 r=teamMark(t,'teamReader',true);await assertFails(setDoc(tr(n),{...r,markedAt:serverTimestamp()}));
 await assertFails(setDoc(tr(s),{...r,markedAt:serverTimestamp(),scores:{...r.scores,J:{...r.scores.J,pos:23}}}));
 await assertSucceeds(setDoc(tr(s),{...r,markedAt:serverTimestamp()}));
 let actual=(await getDoc(tr(n))).data();assert.equal(actual.scores.J.pos,2);assert.equal(actual.scores.J.right,1);assert.equal(actual.scores.E.right,0);
 await assertSucceeds(setDoc(tr(s),teamUndo(actual,'teamReader',Date.now())));
 actual=(await getDoc(tr(h))).data();r=teamMark(actual,'teamReader',false);await assertSucceeds(setDoc(tr(s),{...r,markedAt:serverTimestamp()}));
 actual=(await getDoc(tr(h))).data();
 await env.withSecurityRulesDisabled(async ctx=>setDoc(tr(ctx.firestore()),{...actual,markedAt:Timestamp.fromMillis(Date.now()-20000)}));
 actual=(await getDoc(tr(h))).data();r=teamNext(actual,'teamHost');await assertFails(setDoc(tr(n),r));await assertSucceeds(setDoc(tr(h),r));assert.equal(r.turn,1);
 await assertFails(deleteDoc(tr(h)));console.log('Bestått: lagspill, 24-spillergrense, romisolasjon, lagkaptein, felles spørsmål, alternativer, poeng og angre.');
 }
 console.log('Bestått: '+checks+' scenarier for svarregistrering, autorisasjon, angre og videre spill.');
}finally{await env.cleanup()}
