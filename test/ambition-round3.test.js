import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ambitionQuestions,ambitionReserve} from '../public/ambition-bank.js';
import {verifiedQuestions,playableQuestions} from '../public/questions.js';
import {questionRegions} from '../public/question-regions.js';
import {hasValidReference,referenceFor} from '../public/question-review.js';
const round=ambitionQuestions.filter(q=>q.reviewBatch===28);
const normalize=s=>s.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
test('round 28 original reviewed questions remain active with distinct options and references',()=>{
 assert.equal(round.length,111);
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
test('round 28 leaves 350 active questions per category and a descending difficulty mix in the overall bank',()=>{
 assert.ok(ambitionReserve.length>=446);
 assert.equal(new Set(ambitionReserve).size,ambitionReserve.length);
 const minimum=[[205,33],[151,40],[178,28],[153,21],[120,18],[111,15]];
 for(let c=0;c<6;c++){
  const p=playableQuestions.filter(q=>q.category===c);assert.equal(p.length,350);
  assert.ok(p.filter(q=>questionRegions[q.id]==='norway').length>=minimum[c][0]);
  assert.ok(p.filter(q=>questionRegions[q.id]==='nordic').length>=minimum[c][1]);
 }
 const levels=[0,1,2,3].map(d=>playableQuestions.filter(q=>q.difficulty===d).length);
 assert.ok(levels[0]>levels[1]&&levels[1]>levels[2]&&levels[2]>levels[3]);
});
