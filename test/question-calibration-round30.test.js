import {test} from 'node:test';
import assert from 'node:assert/strict';
import {revisedLevels,revisedStems,applyQuestionRevision} from '../public/question-calibration-round30.js';
import {verifiedQuestions as baseline} from '../public/verified-questions.js';
import {ambitionQuestions} from '../public/ambition-bank.js';
import {playableQuestions,verifiedQuestions} from '../public/questions.js';
import {levelPool} from '../public/difficulty.js';
import {hasValidReference,referenceFor} from '../public/question-review.js';
const old=new Map([...baseline,...ambitionQuestions].map(q=>[q.id,q]));
const activeIds=new Set(playableQuestions.map(q=>q.id));
// Historical round-30 snapshot, independent of subsequent approved revisions.
const snapshot=[...old.values()].map(applyQuestionRevision);
const round30Active=snapshot.filter(q=>activeIds.has(q.id));
const current=new Map(round30Active.map(q=>[q.id,q]));
test('round 30 calibrates 252 questions and clarifies seven stems without changing answer identity, choices or sources',()=>{
 assert.equal(Object.keys(revisedLevels).length,252);assert.equal(Object.keys(revisedStems).length,7);
 for(const [id,d] of Object.entries(revisedLevels)){
  assert.ok(current.has(id),id);assert.notEqual(old.get(id).difficulty,d,id);assert.equal(current.get(id).difficulty,d,id);
  assert.ok(Number.isInteger(d)&&d>=0&&d<=3,id);
 }
 for(const [id,stem] of Object.entries(revisedStems)){assert.ok(current.has(id));assert.notEqual(old.get(id).question,stem);assert.equal(current.get(id).question,stem);assert.ok(stem.endsWith('?'))}
 for(const q of snapshot){const orig=old.get(q.id);assert.equal(q.answer,orig.answer,q.id);assert.deepEqual(q.options,orig.options,q.id);assert.equal(q.source,orig.source,q.id);assert.equal(q.locator,orig.locator,q.id);assert.equal(q.category,orig.category,q.id);}
});
test('round 30 has 350 questions per category and descending calibrated difficulty in every category',()=>{
 assert.equal(round30Active.length,2100);
 for(let category=0;category<6;category++){
  const pool=round30Active.filter(q=>q.category===category);assert.equal(pool.length,350);
  const n=[0,1,2,3].map(d=>pool.filter(q=>q.difficulty===d).length);assert.deepEqual(n,[[98,93,84,75],[132,115,69,34],[98,97,81,74],[117,116,75,42],[133,127,58,32],[126,118,55,51]][category]);assert.ok(n[0]>n[1]&&n[1]>n[2]&&n[2]>n[3]);
  for(const mode of ['easy','medium','hard','expert'])assert.ok(levelPool(pool,mode).some(q=>!q.specialist),category+' '+mode);
 }
 for(const q of playableQuestions){assert.ok(hasValidReference(referenceFor(q)),q.id);assert.equal(q.options.filter(a=>a===q.answer).length,1,q.id)}
});
