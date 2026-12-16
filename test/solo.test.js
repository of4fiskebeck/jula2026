import test from 'node:test';
import assert from 'node:assert/strict';
import {startSolo,answerSolo,nextSolo,soloAccuracy} from '../public/solo-core.js';
import {playableQuestions} from '../public/questions.js';
const bank=Array.from({length:6},(_,category)=>Array.from({length:3},(_,i)=>({id:String(category*10+i),category,difficulty:0,answer:'A',options:['A','B','C','D']}))).flat();
const random=()=>0;
const q=s=>bank.find(q=>q.id===s.current);
const correct=s=>s.order.indexOf(q(s).options.indexOf(q(s).answer));
test('solo starts on date one with four shuffled choices; correct answer gives two steps',()=>{
 const s=startSolo(null,'easy',bank,random);assert.equal(s.pos,1);assert.equal(new Set(s.order).size,4);
 const a=answerSolo(s,correct(s),bank);assert.equal(a.pos,3);assert.deepEqual(a.earned,[q(s).category]);assert.equal(a.right,1);assert.equal(a.categoryRight[q(s).category],1);assert.equal(a.levelRight[0],1);assert.equal(answerSolo(a,0,bank),null);assert.equal(s.right,0);
});
test('wrong answer reveals feedback and only next round gives base step',()=>{
 const s=startSolo(null,'easy',bank,random),a=answerSolo(s,(correct(s)+1)%4,bank);assert.equal(a.pos,1);assert.equal(a.wrong,1);assert.equal(a.streak,0);assert.equal(a.earned.length,0);assert.equal(nextSolo(a,bank,random).pos,2);assert.equal(soloAccuracy(a),0);
});
test('missing category every second draw, no duplicate while fresh eligible questions exist',()=>{
 let s=startSolo(null,'easy',bank,random);const first=s.current;s=nextSolo(answerSolo(s,correct(s),bank),bank,random);assert.notEqual(s.current,first);assert.notEqual(q(s).category,0);
});
test('gate blocks date 24 until all categories collected, then records completion once',()=>{
 let s={...startSolo(null,'easy',bank,random),pos:23,earned:[1,2,3,4]};let a=answerSolo(s,correct(s),bank);assert.equal(a.pos,23);assert.equal(a.earned.length,5);s=nextSolo(a,bank,random);assert.equal(q(s).category,5);a=answerSolo(s,correct(s),bank);assert.equal(a.pos,24);const end=nextSolo(a,bank,random);assert.equal(end.phase,'finished');assert.equal(end.completed,1);assert.equal(end.record,2);assert.equal(nextSolo(end,bank,random),null);const again=startSolo(end,'easy',bank,random);assert.equal(again.record,2);assert.equal(again.completed,1);assert.ok(again.seen.includes(end.current));assert.equal(again.right,0);
});
test('real reviewed bank supports each difficulty and all categories',()=>{
 for(const mode of ['easy','medium','hard','expert','mixed','easy+hard']){let s=startSolo(null,mode,playableQuestions,random);assert.equal(s.order.length,4);assert.ok(playableQuestions.some(q=>q.id===s.current));}
});
test('saved question and answer survive serialization without duplicate answer',()=>{const s=startSolo(null,'easy',bank,random),a=answerSolo(s,correct(s),bank),restored=JSON.parse(JSON.stringify(a));assert.deepEqual(a,restored);assert.equal(answerSolo(restored,0,bank),null);assert.equal(nextSolo(restored,bank,random).revision,3)});
