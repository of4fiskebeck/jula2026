import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newTeamRoom,joinTeam,startTeam,reorderTeams,teamRole,teamOf,isCaptain,moveOne,drawCategory,requestOptions,mark,undoMark,nextTurn,rosterFor,teamStandings,pauseRoom,endRoom} from '../public/team-core.js';
import {playableQuestions} from '../public/questions.js';
const setup=()=>newTeamRoom('h','Espen',[{name:'Nord',limit:2},{name:'Sør',limit:2}]);
function full(){let r=setup();r=joinTeam(r,'n','Inger-Johanne','J');r=joinTeam(r,'s','Per-Einar','E');return joinTeam(r,'s2','Juho','E')}
test('2–4 teams, 1–6 players; captain selection, capacity and unique membership',()=>{
 const r=full();assert.equal(teamOf(r,'n'),'J');assert.equal(isCaptain(r,'h'),true);assert.equal(isCaptain(r,'n'),false);assert.equal(r.members.E,'s');assert.equal(r.sizes.J,2);assert.equal(rosterFor(r,'E').length,2);
 assert.throws(()=>joinTeam(r,'x','Ekstra','E'));assert.equal(joinTeam(r,'n','Inger-Johanne','E'),r);assert.throws(()=>startTeam(setup(),'h'));assert.throws(()=>startTeam(r,'s'));
 assert.throws(()=>newTeamRoom('h','Espen',[{name:'Nord',limit:7},{name:'Sør',limit:1}]));assert.throws(()=>newTeamRoom('h','Espen',[{name:'Nord',limit:1},{name:'nord',limit:1}]));
 let max=newTeamRoom('h','Espen',Array.from({length:4},(_,i)=>({name:'Lag '+i,limit:6})));for(const id of max.order)while(max.sizes[id]<6)max=joinTeam(max,id+max.sizes[id],'Deltaker '+id+max.sizes[id],id);assert.equal(Object.keys(max.roster).length,24);assert.equal(startTeam(max,'h').phase,'move');
});
test('shared question and score; only captains can draw and next reader can mark',()=>{
 let r=startTeam(full(),'h');assert.equal(teamRole(r,'h'),'answer');assert.equal(teamRole(r,'n'),'answer');assert.equal(teamRole(r,'s'),'read');assert.equal(teamRole(r,'s2'),'wait');
 assert.throws(()=>moveOne(r,'n'));r=moveOne(r,'h');assert.throws(()=>drawCategory(r,'n',playableQuestions));r=drawCategory(r,'h',playableQuestions,()=>0);assert.ok(r.question);assert.equal(r.used.length,1);
 assert.throws(()=>requestOptions(r,'n'));assert.throws(()=>mark(r,'s2',true));assert.throws(()=>mark(r,'h',true));r=requestOptions(r,'s');const scored=mark(r,'s',true,1000);assert.equal(scored.scores.J.pos,2);assert.equal(scored.scores.J.right,1);assert.equal(scored.scores.E.right,0);assert.equal(scored.feedback.steps,1);assert.deepEqual(undoMark(scored,'s',1001).scores,r.scores);
 r=nextTurn(scored,'h',4001);assert.equal(r.phase,'choose');assert.equal(r.turn,0);r=drawCategory(r,'h',playableQuestions,()=>0);assert.notEqual(r.question,scored.question);r=mark(r,'s',false,5000);r=nextTurn(r,'h',8001);assert.equal(r.phase,'move');assert.equal(teamRole(r,'s2'),'answer');assert.equal(teamRole(r,'h'),'read');
});
test('host reorders, pauses, cancels; members keep identity and score',()=>{
 let r=full();assert.throws(()=>reorderTeams(r,'n','J',1));r=reorderTeams(r,'h','E',-1);assert.equal(r.order[0],'E');r=startTeam(r,'h');assert.throws(()=>pauseRoom(r,'n',true));r=pauseRoom(r,'h',true);assert.throws(()=>moveOne(r,'s'));r=pauseRoom(r,'h',false);r=moveOne(r,'s');assert.throws(()=>endRoom(r,'n'));r=endRoom(r,'h',1234);assert.equal(r.phase,'cancelled');assert.equal(teamStandings(r).length,2);assert.equal(r.scores.E.pos,1);
});
