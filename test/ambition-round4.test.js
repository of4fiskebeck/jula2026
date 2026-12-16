import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ambitionQuestions,ambitionReserve} from '../public/ambition-bank.js';
import {verifiedQuestions,playableQuestions} from '../public/questions.js';
import {questionRegions} from '../public/question-regions.js';
import {hasValidReference,referenceFor} from '../public/question-review.js';
const round=ambitionQuestions.filter(q=>q.reviewBatch===29);
const retired=["712","675","789","790","793","691","693","702","703","711","1980","1981","235","1944","1634","361","362","1812","1813","523","524","529","1869","1870","1917","1918","554","563","564","565","566","1334","570","574","639","640","641","1124","1258","1436","1437","1441","1492","1493","1797","1099","956","1507","1380","1382","1520","1635","1639","1688","1731","1951","1995","964","965","1059","1184","1290","1392","1393","1454","1600","1959","755","756","757","758","2016"];
const normalize=s=>s.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
test('round 29 includes 72 new standalone questions, with checked sources and four unique options',()=>{
  assert.equal(round.length,72);
  const active=new Set(playableQuestions.map(q=>q.id));
  const seen=new Map();
  for(const q of verifiedQuestions){const key=normalize(q.question);seen.set(key,(seen.get(key)||0)+1)}
  for(const q of round){
    assert.ok(active.has(q.id),q.id);assert.equal(seen.get(normalize(q.question)),1,q.id);
    assert.ok(q.question.endsWith('?'),q.id);
    assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(normalize)).size,4);
    assert.equal(q.options.filter(a=>a===q.answer).length,1);
    assert.ok(!(' '+normalize(q.question)+' ').includes(' '+normalize(q.answer)+' '),q.id);
    assert.ok(hasValidReference(referenceFor(q)),q.id);
    assert.ok(q.locator.trim(),q.id);assert.equal(q.reviewed,'2026-12-16');
  }
  assert.equal(round.filter(q=>questionRegions[q.id]==='norway').length,60);
  assert.equal(round.filter(q=>questionRegions[q.id]==='nordic').length,12);
});
test('round 29 replaces 72 world questions without changing category totals or deleting historical IDs',()=>{
  const byId=new Map(verifiedQuestions.map(q=>[q.id,q]));
  const active=new Set(playableQuestions.map(q=>q.id));
  assert.equal(retired.length,72);assert.equal(new Set(retired).size,72);
  for(const id of retired){
    assert.ok(byId.has(id),id);assert.equal(questionRegions[id],'world',id);
    assert.ok(ambitionReserve.includes(id)&&byId.get(id).reserve&&!active.has(id),id);
  }
  const minima=[[215,35],[159,43],[190,30],[164,22],[130,20],[120,17]];
  for(let c=0;c<6;c++){
    const p=playableQuestions.filter(q=>q.category===c);assert.equal(p.length,350);
    assert.ok(p.filter(q=>questionRegions[q.id]==='norway').length>=minima[c][0]);
    assert.ok(p.filter(q=>questionRegions[q.id]==='nordic').length>=minima[c][1]);
  }
  assert.equal(playableQuestions.length,2100);
  const levels=[0,1,2,3].map(d=>playableQuestions.filter(q=>q.difficulty===d).length);
  assert.ok(levels[0]>levels[1]&&levels[1]>levels[2]&&levels[2]>levels[3]);
  const jul=[0,1,2,3].map(d=>playableQuestions.filter(q=>q.category===0&&q.difficulty===d).length);
  assert.ok(jul[0]>jul[1]&&jul[1]>jul[2]&&jul[2]>jul[3]);
});
