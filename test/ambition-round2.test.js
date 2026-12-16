import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ambitionQuestions,ambitionReserve} from '../public/ambition-bank.js';
import {verifiedQuestions,playableQuestions} from '../public/questions.js';
import {questionRegions} from '../public/question-regions.js';
import {hasValidReference,referenceFor} from '../public/question-review.js';
const round=ambitionQuestions.filter(q=>q.reviewBatch===27);
const normalize=s=>s.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
test('round 27 contains 163 active original questions with non-leading standalone wording and checked references',()=>{
 assert.equal(round.length,163);
 const active=new Set(playableQuestions.map(q=>q.id)),seen=new Map();
 for(const q of verifiedQuestions){const key=normalize(q.question);seen.set(key,(seen.get(key)||0)+1)}
 for(const q of round){
  assert.ok(active.has(q.id),q.id);assert.equal(seen.get(normalize(q.question)),1,q.id);
  assert.ok(q.question.endsWith('?'),q.id);
  assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(normalize)).size,4);
  assert.equal(q.options.filter(a=>a===q.answer).length,1);
  assert.ok(!(' '+normalize(q.question)+' ').includes(' '+normalize(q.answer)+' '),q.id);
  assert.ok(hasValidReference(referenceFor(q)),q.id);
  assert.ok(q.locator.trim().length,q.id);
  assert.equal(q.reviewed,'2026-12-16');assert.ok(['norway','nordic'].includes(questionRegions[q.id]));
 }
});
test('round 27 and later revisions keep earlier reserves and exactly 350 active questions per category',()=>{
 assert.ok(ambitionReserve.length>=335);
 assert.equal(new Set(ambitionReserve).size,ambitionReserve.length);
 for(const id of ambitionReserve)assert.equal(questionRegions[id],'world',id);
 const before=[[198,25,127],[141,34,175],[170,22,158],[136,18,196],[102,12,236],[93,11,246]];
 for(let c=0;c<6;c++){
  const p=playableQuestions.filter(q=>q.category===c);assert.equal(p.length,350);
  assert.ok(p.filter(q=>questionRegions[q.id]==='norway').length>=before[c][0]);
  assert.ok(p.filter(q=>questionRegions[q.id]==='nordic').length>=before[c][1]);
  assert.ok(p.filter(q=>questionRegions[q.id]==='world').length<=before[c][2]);
 }
});
