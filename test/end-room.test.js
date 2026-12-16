import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newRoom,joinRoom,startRoom,moveOne,drawCategory,mark,nextTurn,requestOptions,pauseRoom,reorder,undoMark,matchResult,endRoom,canEndRoom,isRoomClosed} from '../public/multi-core.js';
import {playableQuestions as bank} from '../public/questions.js';

const lobby=()=>joinRoom(newRoom('host','Espen',2,100,['prior']),'guest','Jens');
const move=()=>startRoom(lobby(),'host');
const choose=()=>moveOne(move(),'host');
const question=()=>drawCategory(choose(),'host',bank,()=>0);
const feedback=()=>mark(requestOptions(question(),'guest'),'guest',true,1000);
const guestTurn=()=>nextTurn(mark(question(),'guest',false,1000),'host',5000);

for(const [label,make] of Object.entries({emptyLobby:()=>newRoom('host','Espen',2,100),lobby,move,choose,question,feedback,paused:()=>pauseRoom(question(),'host',true),guestTurn})){
 test('only creator can end '+label+' and preserve game data',()=>{
   const old=make();
   assert.ok(canEndRoom(old,'host'));
   for(const uid of ['guest','stranger',null]){
     assert.equal(canEndRoom(old,uid),false);
     assert.throws(()=>endRoom(old,uid,6000));
   }
   const r=endRoom(old,'host',6000);
   assert.deepEqual(r,{...old,phase:'cancelled',round:old.round+1,paused:false,question:null,category:null,feedback:null,markedAt:null,optionsRequested:false,winner:null,finishedAt:6000});
   assert.ok(isRoomClosed(r));
   assert.equal(matchResult(r,'Espen'),null);
   assert.equal(canEndRoom(r,'host'),false);
   assert.throws(()=>endRoom(r,'host',6001));
   assert.throws(()=>startRoom(r,'host'));
   assert.throws(()=>pauseRoom(r,'host',true));
   assert.throws(()=>moveOne(r,'host'));
   assert.throws(()=>drawCategory(r,'host',bank));
   assert.throws(()=>mark(r,'guest',true));
   assert.throws(()=>requestOptions(r,'guest'));
   assert.throws(()=>undoMark(r,'guest'));
   assert.throws(()=>nextTurn(r,'host'));
   assert.throws(()=>reorder(r,'host',0,1));
   assert.throws(()=>joinRoom(r,'stranger','Per'));
   assert.deepEqual(joinRoom(r,'host','Espen'),r);
 });
}
test('a game with an already awarded winner cannot be cancelled',()=>{
 const r=move();
 r.scores[r.order[0]]={...r.scores[r.order[0]],pos:23,earned:[0,1,2,3,4,5]};
 const finished=moveOne(r,'host',2000);
 assert.equal(finished.phase,'finished');
 assert.ok(isRoomClosed(finished));
 assert.equal(canEndRoom(finished,'host'),false);
 assert.throws(()=>endRoom(finished,'host',3000));
 assert.ok(matchResult(finished,'Espen'));
 const q=question();
 q.scores[q.order[0]]={...q.scores[q.order[0]],pos:23,earned:[0,1,2,3,4,5]};
 const pending=mark(q,'guest',true,2000);
 assert.equal(pending.phase,'feedback');
 assert.ok(pending.winner);
 assert.equal(canEndRoom(pending,'host'),false);
 assert.throws(()=>endRoom(pending,'host',3000));
 assert.equal(nextTurn(pending,'host',5000).phase,'finished');
});
test('cancellation requires a positive integer timestamp',()=>{
 for(const time of [0,-1,1.2,NaN,null])assert.throws(()=>endRoom(lobby(),'host',time));
});
test('Firestore cancellation authorization and closed-room index guard are present (static checks, not emulator)',()=>{
 const rules=readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
 const cancel=rules.match(/function cancelValid\(old,d\) \{([\s\S]*?)\n      \}/)?.[1];
 assert.ok(cancel);
 assert.match(cancel,/member\(old\) && request\.auth\.uid == old\.host/);
 assert.match(cancel,/old\.phase in \['lobby','move','choose','question','feedback'\] && old\.winner == null/);
 assert.match(cancel,/changes\(\['phase','round','paused','question','category','feedback','markedAt','optionsRequested','winner','finishedAt'\]\)/);
 assert.match(cancel,/d\.phase == 'cancelled'/);
 assert.match(cancel,/d\.winner == null/);
 assert.match(rules,/cancelValid\(resource\.data,request\.resource\.data\) \|\| phaseUpdate/);
 assert.match(rules,/getAfter\(roomPath\(\)\)\.data\.phase in \['lobby','move','choose','question','feedback'\]/);
});
test('UI routes cancellation to confirmation and shared room update and removes it from active games',()=>{
 const ui=readFileSync(new URL('../public/multi.js',import.meta.url),'utf8');
 assert.match(ui,/canEndRoom\(room,user\?\.uid\)\?'<button class="header-end-button" data-a="end-game"/);
 assert.match(ui,/if\(a==='end-game'\).*?confirm\(.*?update\(r=>endRoom\(r,uid\)/);
 assert.match(ui,/if\(room\.phase==='cancelled'\).*?Spillet er avsluttet/);
 assert.match(ui,/if\(room\.phase==='cancelled'\)\{multiIntro\.close\(\);unrememberRoom\(code\)/);
 assert.match(ui,/\|\|isRoomClosed\(snap\.data\(\)\)/);
});
