import {test} from 'node:test';import assert from 'node:assert/strict';import {questions,legacyQuestions,verifiedQuestions,playableQuestions} from '../public/questions.js';import {sources} from '../public/question-sources.js';import {isReviewed,pickBalanced,referenceFor} from '../public/question-review.js';
test('every new playable question has a checked source, locator and four distinct options',()=>{assert.equal(playableQuestions.length,verifiedQuestions.filter(q=>!q.reserve).length);for(const q of playableQuestions){assert.ok(isReviewed(q));assert.ok(sources[q.source].url.startsWith('https://'));assert.ok(sources[q.source].apa);assert.ok(referenceFor(q).locator);assert.equal(new Set(q.options.map(s=>s.toLowerCase())).size,4);assert.ok(q.options.includes(q.answer));assert.ok(q.id.length<=4)}});
test('question ids unique and legacy excluded from new draws',()=>{assert.equal(legacyQuestions.length,144);assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);assert.ok(legacyQuestions.every(q=>!isReviewed(q)));assert.equal(new Set(verifiedQuestions.map(q=>q.question.toLowerCase())).size,verifiedQuestions.length)});
test('all six categories contain all four difficulty levels',()=>{for(let c=0;c<6;c++)for(let d=0;d<4;d++)assert.ok(playableQuestions.some(q=>q.category===c&&q.difficulty===d))});
test('random selection respects the remaining difficulty pool',()=>{const p=playableQuestions.filter(q=>q.category===0);for(const v of [0,.3,.6,.99])assert.ok(p.includes(pickBalanced(p,()=>v)));assert.equal(pickBalanced([],()=>0),undefined)});

test('reserve IDs remain excluded',()=>assert.ok(verifiedQuestions.filter(q=>q.reserve).every(q=>!playableQuestions.includes(q))));

test('1940 active questions remain in all six categories',()=>{assert.ok(playableQuestions.length>=1940);for(let c=0;c<6;c++)assert.ok(playableQuestions.filter(q=>q.category===c).length>=323)});

test('batch 9 has three new questions in each category and difficulty with checked references',()=>{const added=playableQuestions.filter(q=>q.reviewBatch===9);assert.equal(added.length,72);for(const q of added){const s=referenceFor(q);assert.ok(s.metadataChecked);assert.ok(s.apa.includes('Hentet 15. desember 2026 fra'));assert.ok(s.url.startsWith('https://snl.no/'));assert.ok(s.locator)}});

test('batch 10 has two new questions per category and difficulty',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===10);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 11 adds four questions per category and level, all with source metadata',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===11);assert.equal(a.length,96);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(referenceFor(q).apa);if(referenceFor(q).url.startsWith('https://snl.no/'))assert.ok(referenceFor(q).apa.includes('Hentet 15. desember 2026 fra'));assert.ok(q.locator)}});

test('batch 12 adds two questions per category and level, with reviewed references',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===12);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 13 adds two questions per category and level, with reviewed references',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===13);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 14 adds two questions per category and level, with reviewed references',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===14);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 15 adds two questions per category and level with source metadata and locator',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===15);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator);assert.ok(referenceFor(q).versionStatus)}});

test('batch 16 adds one question per category and level with source metadata',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===16);assert.equal(a.length,24);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 17 includes two per category and level and references',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===17);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 18 includes two per category and level and references',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===18);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 19 includes two per category and level and references',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===19);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});
test('active question IDs fit current history capacity',()=>assert.ok(questions.length<=8192));

test('batch 20 includes two per category and level and references',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===20);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 21 includes two per category and level and references',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===21);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 22 completes interim bank with balanced levels and references',()=>{const a=playableQuestions.filter(q=>q.reviewBatch===22);assert.equal(a.length,68);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

// The stem must stand on its own: do not refer to unspoken choices or unnamed sources.
test('active questions avoid references to unspoken alternatives and unnamed articles',()=>{for(const q of playableQuestions)assert.ok(!/av (?:disse|følgende|alternativene)|\\b(?:ifølge|i) (?:artikkelen|leksikonet|tabellen|oversikten|listen|teksten)\\b/i.test(q.question),q.id+': '+q.question)});

test('active quiz questions do not depend on unspoken options or unnamed articles',()=>{
 const dependent=/av (?:disse|følgende|alternativene)|\b(?:ifølge|i) (?:artikkelen|leksikonet|tabellen|oversikten|listen|teksten)\b/i;
 for(const q of playableQuestions){
  assert.ok(!dependent.test(q.question),q.id+': '+q.question);
  assert.ok(!/ifølge Store norske leksikon/i.test(q.question)||sources[q.source].url.startsWith('https://snl.no/'),q.id+': incorrect source attribution');
  assert.ok(q.question.endsWith('?'),q.id+': missing question mark');
 }
});
test('representative sport questions explicitly name the sport or event',()=>{
 const required={'882':/fotball-VM/,'899':/fotball-VM/,'900':/fotball-VM/,'901':/fotballspiller/,'999':/volleyball/,'1003':/volleyball/,'1326':/konkurranseroing/,'1826':/bridge/};
 for(const [id,pattern] of Object.entries(required))assert.match(playableQuestions.find(q=>q.id===id).question,pattern);
});

test('family draw weights are 50/35/12/3 and respect available levels',()=>{const p=[0,1,2,3].map(difficulty=>({difficulty}));const counts=[0,0,0,0];for(let i=0;i<10000;i++)counts[pickBalanced(p,()=> (i+.5)/10000).difficulty]++;assert.deepEqual(counts,[5000,3500,1200,300]);const sub=[p[0],p[2]];for(const v of [0,.5,.99])assert.ok(sub.includes(pickBalanced(sub,()=>v)));});
test('calibrated representative levels',()=>{for(const [id,d] of Object.entries({'144':0,'194':1,'556':3,'725':1,'833':2,'855':0,'930':2,'1212':3,'1562':3}))assert.equal(playableQuestions.find(q=>q.id===id).difficulty,d,id)});

import {questionRegions} from '../public/question-regions.js';
test('geographic weighting is 70/15/15 when all groups are available',()=>{const p=[{id:'182',difficulty:0},{id:'183',difficulty:0},{id:'186',difficulty:0}],n={norway:0,nordic:0,world:0};for(let i=0;i<10000;i++)n[questionRegions[pickBalanced(p,()=> (i+.5)/10000).id]]++;assert.deepEqual(n,{norway:7000,nordic:1500,world:1500});assert.equal(pickBalanced([p[2]],()=>0).id,'186')});
test('all active questions have a geographic tag',()=>{for(const q of playableQuestions)assert.ok(['norway','nordic','world'].includes(questionRegions[q.id]),q.id)});

test('second calibration preserves representative family quiz thresholds',()=>{for(const [id,d] of Object.entries({'144':0,'772':0,'754':0,'2159':0,'774':2,'483':1,'2024':2,'2144':3,'1580':3,'1370':3,'734':1}))assert.equal(playableQuestions.find(q=>q.id===id).difficulty,d,id)});

test('football World Cup questions always identify the sport',()=>{
 const vague=/VM-finalen|finalen i VM|kvinne-VM/i;
 for(const q of playableQuestions.filter(q=>q.category===4))assert.ok(!vague.test(q.question),q.id+': '+q.question);
});
test('Oscar questions specify the award ceremony year',()=>{
 for(const q of playableQuestions.filter(q=>q.source==='oscar'))assert.match(q.question,/ved utdelingen i \d{4}\?$/);
});
test('revised factual and contextual questions retain a distinct correct answer',()=>{
 const expected={'1156':'Fysikk','1901':'Litt over ett år','990':'Null','2014':'Ett'};
 for(const [id,a] of Object.entries(expected)){
   const q=playableQuestions.find(q=>q.id===id);
   assert.equal(q.answer,a);
   assert.equal(q.options.filter(o=>o===a).length,1);
 }
});
