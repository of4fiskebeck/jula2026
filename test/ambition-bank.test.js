import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifiedQuestions as baseline} from '../public/verified-questions.js';
import {ambitionQuestions,ambitionReserve} from '../public/ambition-bank.js';
import {verifiedQuestions,playableQuestions} from '../public/questions.js';
import {questionRegions} from '../public/question-regions.js';
import {referenceFor,hasValidReference} from '../public/question-review.js';

import {revisedStems} from '../public/question-calibration-round30.js';
import {round31Options} from '../public/question-calibration-round31.js';

test('replacement bank contains exactly 350 active questions per category',()=>{
  assert.equal(playableQuestions.length,2100);
  for(let c=0;c<6;c++)assert.equal(playableQuestions.filter(q=>q.category===c).length,350);
});
test('historical IDs and original facts remain readable, and reserves are excluded from fresh draws',()=>{
  const current=new Map(verifiedQuestions.map(q=>[q.id,q]));
  for(const q of baseline){
    const item=current.get(q.id);assert.ok(item,q.id);
    assert.equal(item.question,revisedStems[q.id]??q.question,q.id);
    assert.deepEqual(item.options,round31Options[q.id]??q.options,q.id);
    assert.equal(item.options.indexOf(item.answer),q.options.indexOf(q.answer),q.id);
    assert.equal(item.answer,q.answer,q.id);
    if(q.reserve)assert.ok(item.reserve,q.id);
  }
  const active=new Set(playableQuestions.map(q=>q.id));
  for(const id of ambitionReserve){assert.ok(current.has(id));assert.equal(questionRegions[id],'world');assert.ok(!active.has(id));}
});
test('replacement questions have individually recorded references and are active',()=>{
  const active=new Set(playableQuestions.map(q=>q.id));
  for(const q of ambitionQuestions){
    assert.ok(active.has(q.id),q.id);
    assert.ok(hasValidReference(referenceFor(q)),q.id);
    assert.ok(q.locator.trim());
    assert.ok(['norway','nordic'].includes(questionRegions[q.id]));
  }
});
test('bank improves the Norwegian share and reduces the hardest-question share',()=>{
  const norwegian=p=>p.filter(q=>questionRegions[q.id]==='norway').length/p.length;
  const hardest=p=>p.filter(q=>q.difficulty===3).length/p.length;
  const old=baseline.filter(q=>!q.reserve);
  for(let c=0;c<6;c++){
    const before=old.filter(q=>q.category===c),after=playableQuestions.filter(q=>q.category===c);
    assert.ok(norwegian(after)>norwegian(before),c);
    assert.ok(hardest(after)<=hardest(before),c);
  }
});
