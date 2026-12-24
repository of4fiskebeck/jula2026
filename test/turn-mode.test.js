import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,moveOneLocal,draw,advance,continueLocal,undoLocal,player} from '../public/game.js';
import {newRoom,joinRoom,startRoom,moveOne,chooseQuestion,mark,nextTurn,undoMark,answerSeat} from '../public/multi-core.js';
import {newTeamRoom,joinTeam,startTeam,teamRole} from '../public/team-core.js';
import {defaultTurnMode,validTurnMode,turnModeSelect,turnModeLabel} from '../public/turn-mode.js';

const bank=[{id:'test-q',category:5,difficulty:0,options:['a','b','c','d'],answer:'a'}];
function local(mode,win=false){
 const s=fresh(['J','E','P'],'mixed',mode);
 if(mode===undefined)delete s.turnMode; // Existing saved game, without the new field.
 if(win){player(s).pos=22;player(s).earned=[0,1,2,3,4]}
 moveOneLocal(s);assert.ok(draw(s,5,bank,()=>0));s.current.revealed=true;return s;
}
function remote(mode,team=false,win=false){
 let r=team?newTeamRoom('h','Host',[{name:'Nord',limit:2},{name:'Sør',limit:2}], 'mixed',1,[],mode):newRoom('h','Host',2,1,[],'mixed',mode);
 if(mode===undefined)delete r.turnMode;
 r=team?joinTeam(joinTeam(r,'mate','Mate','J'),'r','Reader','E'):joinRoom(r,'r','Reader');
 r=team?startTeam(r,'h'):startRoom(r,'h');
 if(win){r.scores[answerSeat(r)].pos=22;r.scores[answerSeat(r)].earned=[0,1,2,3,4]}
 return chooseQuestion(moveOne(r,'h'),'h',5,bank,()=>0);
}
for(const mode of ['untilWrong','single',undefined])for(const ok of [false,true]){
 const keeps=ok&&mode!=='single';
 test('local: '+mode+', correct='+ok,()=>{
  const s=local(mode),p=player(s);
  assert.ok(advance(s,ok,5,1000));assert.equal(p.pos,ok?3:1);assert.equal(s.turn,0);
  assert.equal(continueLocal(s,3999),false);
  assert.ok(undoLocal(s,2000));assert.equal(p.pos,1);assert.equal(s.phase,'question');
  assert.ok(advance(s,ok,5,3000));assert.ok(continueLocal(s,6000));
  assert.equal(s.turn,keeps?0:1);assert.equal(s.phase,keeps?'choose':'move');assert.equal(s.current,null);assert.equal(p.right,Number(ok));
 });
 for(const team of [false,true])test((team?'team':'online')+': '+mode+', correct='+ok,()=>{
  let r=remote(mode,team),id=answerSeat(r);
  const scored=mark(r,'r',ok,1000,true);assert.equal(scored.scores[id].pos,ok?2:1);
  assert.throws(()=>nextTurn(scored,'h',3999));assert.throws(()=>nextTurn(scored,'r',4000));
  if(team)assert.throws(()=>nextTurn(scored,'mate',4000));
  const undone=undoMark(scored,'r',2000);assert.deepEqual(undone.scores,r.scores);assert.equal(undone.question,r.question);
  r=nextTurn(mark(undone,'r',ok,3000,true),'h',6000);
  assert.equal(r.turn,keeps?0:1);assert.equal(r.phase,keeps?'choose':'move');
  assert.equal(r.turnMode,mode);assert.equal(r.question,null);assert.equal(r.scores[id].right,Number(ok));
  if(team)assert.equal(teamRole(r,'mate'),keeps?'answer':'wait');
 });
}
test('single-question mode ends the game instead of rotating when a player wins',()=>{
 const s=local('single',true);advance(s,true,5,1000);continueLocal(s,4000);assert.equal(s.phase,'finished');assert.equal(s.winner,'J');assert.equal(s.turn,0);
 for(const team of [false,true]){let r=remote('single',team,true),id=answerSeat(r);r=nextTurn(mark(r,'r',true,1000),'h',4000);assert.equal(r.phase,'finished');assert.equal(r.winner,id);assert.equal(r.turn,0)}
});
test('valid settings, selection, default and invalid values',()=>{
 assert.equal(defaultTurnMode,'untilWrong');assert.equal(turnModeLabel(undefined),'Fortsett til feil svar');
 assert.equal(validTurnMode('single'),true);assert.equal(validTurnMode('invalid'),false);
 assert.throws(()=>fresh(['J','E'],'mixed','invalid'));assert.throws(()=>newRoom('h','Host',2,1,[],'mixed','invalid'));assert.throws(()=>newTeamRoom('h','Host',[{name:'Nord',limit:1},{name:'Sør',limit:1}],'mixed',1,[],'invalid'));
 assert.match(turnModeSelect('single','data-test'),/value="single" selected/);
});
test('single mode rotates through all seats, including wraparound, in 2–4 player games',()=>{
 for(const n of [2,3,4]){
  let r=newRoom('h','Host',n,1,[],'mixed','single');
  for(let i=1;i<n;i++)r=joinRoom(r,'p'+i,'Player '+i);
  r=startRoom(r,'h');
  const s=fresh(['J','E','P','I'].slice(0,n),'mixed','single');
  for(let i=0;i<n;i++){
   const uid=r.members[r.order[i]],reader=r.members[r.order[(i+1)%n]];
   r=chooseQuestion(moveOne(r,uid),uid,5,bank,()=>0);
   r=nextTurn(mark(r,reader,true,1000),uid,4000);
   assert.equal(r.turn,(i+1)%n);assert.equal(r.phase,'move');
   moveOneLocal(s);draw(s,5,bank,()=>0);s.current.revealed=true;
   advance(s,true,5,1000);continueLocal(s,4000);
   assert.equal(s.turn,(i+1)%n);assert.equal(s.phase,'move');
  }
 }
});
