import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,moveOneLocal,advance,continueLocal,undoLocal} from '../public/game.js';
import {newRoom,joinRoom,startRoom,moveOne,mark,nextTurn,undoMark} from '../public/multi-core.js';
import {newTeamRoom,joinTeam,startTeam} from '../public/team-core.js';
import {turnModeLabel,turnModeSelect} from '../public/turn-mode.js';
const modes=['streak','single'];
test('local: both modes preserve scoring, undo and correct/incorrect turn transitions',()=>{
 for(const mode of modes)for(const ok of [true,false])for(const options of [true,false]){
  const s=fresh(['J','E'],'mixed',mode);
  moveOneLocal(s);s.phase='question';s.current={revealed:true,optionsUsed:options};
  assert.ok(advance(s,ok,0,1000));
  assert.equal(s.players[0].pos,1+(ok?(options?1:2):0));
  assert.equal(continueLocal(s,1500),false);
  const snapshot=structuredClone(s);
  assert.ok(undoLocal(snapshot,1500));assert.equal(snapshot.players[0].pos,1);
  assert.ok(continueLocal(s,4001));assert.equal(s.turn,ok&&mode==='streak'?0:1);assert.equal(s.phase,ok&&mode==='streak'?'choose':'move');
 }
});
test('individual and team rooms share the selected turn mode and retain existing rules',()=>{
 for(const team of [false,true])for(const mode of modes)for(const ok of [true,false])for(const options of [true,false]){
  let r=team?startTeam(joinTeam(newTeamRoom('h','Host',[{name:'Nord',limit:2},{name:'Sør',limit:2}],'mixed',1000,[],mode),'g','Guest','E'),'h'):startRoom(joinRoom(newRoom('h','Host',2,1000,[],'mixed',mode),'g','Guest'),'h');
  r=moveOne(r,'h');const id=r.order[0];r={...r,phase:'question',question:'144',category:0,optionsRequested:options};
  const f=mark(r,'g',ok,1000);assert.equal(f.scores[id].pos,1+(ok?(options?1:2):0));
  assert.throws(()=>nextTurn(f,'h',1500));assert.deepEqual(undoMark(f,'g',1500).scores,r.scores);
  const n=nextTurn(f,'h',4001);assert.equal(n.turn,ok&&mode==='streak'?0:1);assert.equal(n.phase,ok&&mode==='streak'?'choose':'move');
 }
});
test('winning overrides single-question rotation and invalid selection is rejected',()=>{
 const s=fresh(['J','E'],'mixed','single');s.players[0].pos=23;s.players[0].earned=[0,1,2,3,4];s.phase='question';s.current={revealed:true};
 advance(s,true,5,1000);continueLocal(s,4001);assert.equal(s.winner,'J');assert.equal(s.phase,'finished');
 assert.throws(()=>fresh(['J','E'],'mixed','invalid'));
 assert.throws(()=>newRoom('h','Host',2,1000,[],'mixed','invalid'));
 assert.match(turnModeSelect('single'),/value="single" selected/);
 assert.equal(turnModeLabel(undefined),'Fortsett til feil svar');
});
