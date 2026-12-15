import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,player,moveOneLocal,drawRandomLocal,advance,continueLocal,undoLocal,allowed} from '../public/game.js';
import {newRoom,joinRoom,startRoom,moveOne,drawCategory,mark,nextTurn,undoMark,answerSeat,canChoose} from '../public/multi-core.js';
import {feedbackAnswerMarkup,settleFeedbackAnswer} from '../public/calendar-ui.js';
const bank=Array.from({length:6},(_,category)=>({id:String(category),category,difficulty:0,question:'Test?',answer:'A',options:['A','B','C','D']}));
for(const pos of [0,10,23])test('local alternation at '+pos+' persists per player, wrong answers count, undo does not',()=>{
 const s=fresh(['E','J']);player(s).pos=pos;player(s).earned=[0,1,2,3,4];moveOneLocal(s);
 assert.ok(drawRandomLocal(s,bank,()=>0));assert.equal(s.current.id,'0');s.current.revealed=true;assert.ok(advance(s,false,0,1000));assert.equal(player(s).gateDraws,1);
 assert.ok(undoLocal(s,1001));assert.equal(player(s).gateDraws,undefined);assert.ok(advance(s,false,0,2000));assert.ok(continueLocal(s,5000));
 moveOneLocal(s);drawRandomLocal(s,bank,()=>0);s.current.revealed=true;advance(s,false,0,6000);continueLocal(s,9000);
 const restored=JSON.parse(JSON.stringify(s));moveOneLocal(restored);assert.equal(allowed(restored,0),false);assert.ok(drawRandomLocal(restored,bank,()=>0));assert.equal(restored.current.id,'5');
 restored.current.revealed=true;advance(restored,false,5,10000);assert.equal(player(restored).gateDraws,2);continueLocal(restored,13000);
 moveOneLocal(restored);drawRandomLocal(restored,bank,()=>0);restored.current.revealed=true;advance(restored,false,0,14000);continueLocal(restored,17000);moveOneLocal(restored);
 assert.ok(drawRandomLocal(restored,bank,()=>0));assert.equal(restored.current.id,'0');
});
for(const pos of [0,10,23])test('multiplayer alternation at '+pos+' persists across turns and counts only committed answers',()=>{
 let r=newRoom('a','Espen',2);r=joinRoom(r,'b','Joho');r=startRoom(r,'a');const id=answerSeat(r);r.scores[id].pos=pos;r.scores[id].earned=[0,1,2,3,4];r=moveOne(r,'a');r=drawCategory(r,'a',bank,()=>0);assert.equal(r.category,0);
 r=mark(r,'b',false,1000);assert.equal(r.scores[id].gateDraws,1);r=undoMark(r,'b',1001);assert.equal(r.scores[id].gateDraws,undefined);r=mark(r,'b',false,2000);r=nextTurn(r,'a',5000);
 r=moveOne(r,'b');r=drawCategory(r,'b',bank,()=>0);r=mark(r,'a',false,6000);r=nextTurn(r,'b',9000);
 r=JSON.parse(JSON.stringify(r));r=moveOne(r,'a');assert.equal(canChoose(r,0),false);r=drawCategory(r,'a',bank,()=>0);assert.equal(r.category,5);r=mark(r,'b',false,10000);assert.equal(r.scores[id].gateDraws,2);r=nextTurn(r,'a',13000);
 r=moveOne(r,'b');r=drawCategory(r,'b',bank,()=>0);r=mark(r,'a',false,14000);r=nextTurn(r,'b',17000);r=moveOne(r,'a');r=drawCategory(r,'a',bank,()=>0);assert.equal(r.category,0);
});
test('feedback shows escaped correct answer only after lock',()=>{const q={answer:'A < B'};assert.match(feedbackAnswerMarkup(q,true),/data-feedback-answer hidden/);assert.match(feedbackAnswerMarkup(q,false),/A &lt; B/);assert.doesNotMatch(feedbackAnswerMarkup(q,false),/ hidden/);const el={hidden:true};settleFeedbackAnswer({querySelectorAll:()=>[el]},false);assert.equal(el.hidden,false)});

test('when all six categories are collected, every category is allowed even with odd counter',()=>{const s=fresh(['E','J']);player(s).earned=[0,1,2,3,4,5];player(s).gateDraws=7;for(let c=0;c<6;c++)assert.ok(allowed(s,c));let r=newRoom('a','Espen',2);r=joinRoom(r,'b','Joho');r=startRoom(r,'a');r.scores[answerSeat(r)].earned=[0,1,2,3,4,5];r.scores[answerSeat(r)].gateDraws=7;for(let c=0;c<6;c++)assert.ok(canChoose(r,c))});
