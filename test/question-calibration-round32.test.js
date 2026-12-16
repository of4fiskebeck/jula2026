import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifiedQuestions,playableQuestions} from '../public/questions.js';
import {questionRegions} from '../public/question-regions.js';
import {referenceFor,hasValidReference} from '../public/question-review.js';

const replacements=[["678","2798"],["1791","2799"],["917","2800"],["819","2801"],["197","2802"],["198","2803"],["199","2804"],["237","2805"],["306","2806"],["307","2807"],["363","2808"],["367","2809"],["409","2810"],["414","2811"],["416","2812"],["418","2813"],["496","2814"],["498","2815"],["531","2816"],["898","2817"],["575","2818"],["579","2819"],["587","2820"],["602","2821"]];

test('Round 32: 24 new Norwegian questions preserve category, level and historical IDs',()=>{
 const all=new Map(verifiedQuestions.map(q=>[q.id,q]));
 const active=new Set(playableQuestions.map(q=>q.id));
 for(const [oldId,newId] of replacements){
  const old=all.get(oldId), current=all.get(newId);
  assert.ok(old && current);
  assert.ok(!active.has(oldId)); assert.ok(active.has(newId));
  assert.equal(old.category,current.category); assert.equal(old.difficulty,current.difficulty);
  assert.equal(questionRegions[oldId],'world'); assert.equal(questionRegions[newId],'norway');
  assert.ok(hasValidReference(referenceFor(current))); assert.ok(current.locator.trim());
  assert.equal(new Set(current.options).size,4); assert.ok(current.options.includes(current.answer));
 }
 assert.equal(playableQuestions.length,2100);
 for(let i=0;i<6;i++) assert.equal(replacements.filter(([,id])=>all.get(id).category===i).length,4);
});
