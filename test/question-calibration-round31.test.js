import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifiedQuestions as baseline} from '../public/verified-questions.js';
import {ambitionQuestions,ambitionReserve} from '../public/ambition-bank.js';
import {applyQuestionRevision} from '../public/question-calibration-round30.js';
import {round31Levels,round31Options} from '../public/question-calibration-round31.js';
import {verifiedQuestions,playableQuestions} from '../public/questions.js';
import {referenceFor,hasValidReference} from '../public/question-review.js';
const original=new Map([...baseline,...ambitionQuestions].map(applyQuestionRevision).map(q=>[q.id,q]));
const active=new Set(playableQuestions.map(q=>q.id));
const normalize=s=>s.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
test('round 31 approves exactly 30 choice revisions and 12 difficulty changes without changing historical scoring',()=>{
 assert.equal(Object.keys(round31Options).length,30);assert.equal(Object.keys(round31Levels).length,12);
 for(const id of [...Object.keys(round31Options),...Object.keys(round31Levels)])assert.ok(active.has(id),id);
 for(const q of verifiedQuestions){const old=original.get(q.id);assert.ok(old,q.id);assert.equal(q.question,old.question,q.id);assert.equal(q.answer,old.answer,q.id);assert.equal(q.source,old.source,q.id);assert.equal(q.category,old.category,q.id);assert.equal(q.locator,old.locator,q.id);assert.deepEqual(q.options,round31Options[q.id]??old.options,q.id);assert.equal(q.difficulty,round31Levels[q.id]??old.difficulty,q.id);assert.equal(q.options.indexOf(q.answer),old.options.indexOf(old.answer),q.id);if(round31Options[q.id])assert.notDeepEqual(q.options,old.options,q.id);if(round31Levels[q.id]!==undefined)assert.equal(q.difficulty,old.difficulty+1,q.id);}
});
test('all six categories retain 350 unique, sourced questions with descending levels and four distinct choices',()=>{
 assert.equal(playableQuestions.length,2100);
 for(let c=0;c<6;c++){const pool=playableQuestions.filter(q=>q.category===c);assert.equal(pool.length,350);const n=[0,1,2,3].map(d=>pool.filter(q=>q.difficulty===d).length);assert.deepEqual(n,[[98,91,86,75],[132,113,71,34],[98,95,83,74],[117,114,77,42],[133,125,60,32],[126,116,57,51]][c]);assert.ok(n[0]>n[1]&&n[1]>n[2]&&n[2]>n[3]);}
 for(const q of playableQuestions){assert.equal(q.options.length,4,q.id);assert.equal(new Set(q.options.map(normalize)).size,4,q.id);assert.equal(q.options.filter(o=>o===q.answer).length,1,q.id);assert.ok(hasValidReference(referenceFor(q)),q.id);}
 for(const id of ambitionReserve)assert.ok(!active.has(id),id);
});
