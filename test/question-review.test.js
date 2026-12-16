import {test} from 'node:test';import assert from 'node:assert/strict';import {questions,legacyQuestions,verifiedQuestions,playableQuestions} from '../public/questions.js';import {sources} from '../public/question-sources.js';import {isReviewed,pickBalanced,referenceFor,hasValidReference} from '../public/question-review.js';
test('every new playable question has a checked source, locator and four distinct options',()=>{assert.equal(playableQuestions.length,verifiedQuestions.filter(q=>!q.reserve).length);for(const q of playableQuestions){assert.ok(isReviewed(q));assert.ok(sources[q.source].url.startsWith('https://'));assert.ok(sources[q.source].apa);assert.ok(referenceFor(q).locator);assert.equal(new Set(q.options.map(s=>s.toLowerCase())).size,4);assert.ok(q.options.includes(q.answer));assert.ok(q.id.length<=4)}});
test('question ids unique and legacy excluded from new draws',()=>{assert.equal(legacyQuestions.length,144);assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);assert.ok(legacyQuestions.every(q=>!isReviewed(q)));assert.equal(new Set(verifiedQuestions.map(q=>q.question.toLowerCase())).size,verifiedQuestions.length)});
test('all six categories contain all four difficulty levels',()=>{for(let c=0;c<6;c++)for(let d=0;d<4;d++)assert.ok(playableQuestions.some(q=>q.category===c&&q.difficulty===d))});
test('random selection respects the remaining difficulty pool',()=>{const p=playableQuestions.filter(q=>q.category===0);for(const v of [0,.3,.6,.99])assert.ok(p.includes(pickBalanced(p,()=>v)));assert.equal(pickBalanced([],()=>0),undefined)});

test('reserve IDs remain excluded',()=>assert.ok(verifiedQuestions.filter(q=>q.reserve).every(q=>!playableQuestions.includes(q))));

test('1940 active questions remain in all six categories',()=>{assert.ok(playableQuestions.length>=1940);for(let c=0;c<6;c++)assert.ok(playableQuestions.filter(q=>q.category===c).length>=323)});

test('batch 9 has three new questions in each category and difficulty with checked references',()=>{const added=verifiedQuestions.filter(q=>q.reviewBatch===9);assert.equal(added.length,72);for(const q of added){const s=referenceFor(q);assert.ok(s.metadataChecked);assert.ok(s.apa.includes('Hentet 16. desember 2026 fra'));assert.ok(s.url.startsWith('https://snl.no/'));assert.ok(s.locator)}});

test('batch 10 has two new questions per category and difficulty',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===10);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 11 adds four questions per category and level, all with source metadata',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===11);assert.equal(a.length,96);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(referenceFor(q).apa);if(referenceFor(q).url.startsWith('https://snl.no/'))assert.ok(referenceFor(q).apa.includes('Hentet 16. desember 2026 fra'));assert.ok(q.locator)}});

test('batch 12 adds two questions per category and level, with reviewed references',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===12);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 13 adds two questions per category and level, with reviewed references',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===13);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 14 adds two questions per category and level, with reviewed references',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===14);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 15 adds two questions per category and level with source metadata and locator',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===15);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator);assert.ok(referenceFor(q).versionStatus)}});

test('batch 16 adds one question per category and level with source metadata',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===16);assert.equal(a.length,24);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 17 includes two per category and level and references',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===17);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 18 includes two per category and level and references',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===18);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 19 includes two per category and level and references',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===19);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});
test('active question IDs fit current history capacity',()=>assert.ok(questions.length<=8192));

test('batch 20 includes two per category and level and references',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===20);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 21 includes two per category and level and references',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===21);assert.equal(a.length,48);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

test('batch 22 completes interim bank with balanced levels and references',()=>{const a=verifiedQuestions.filter(q=>q.reviewBatch===22);assert.equal(a.length,68);for(const q of a){assert.ok(referenceFor(q).metadataChecked);assert.ok(q.locator)}});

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
test('calibrated representative levels',()=>{for(const [id,d] of Object.entries({'144':0,'194':1,'556':2,'725':1,'833':1,'855':0,'930':2,'1212':3,'1562':3}))assert.equal(playableQuestions.find(q=>q.id===id).difficulty,d,id)});

import {questionRegions} from '../public/question-regions.js';
test('geographic weighting is 70/15/15 when all groups are available',()=>{const p=[{id:'182',difficulty:0},{id:'183',difficulty:0},{id:'186',difficulty:0}],n={norway:0,nordic:0,world:0};for(let i=0;i<10000;i++)n[questionRegions[pickBalanced(p,()=> (i+.5)/10000).id]]++;assert.deepEqual(n,{norway:7000,nordic:1500,world:1500});assert.equal(pickBalanced([p[2]],()=>0).id,'186')});
test('all active questions have a geographic tag',()=>{for(const q of playableQuestions)assert.ok(['norway','nordic','world'].includes(questionRegions[q.id]),q.id)});

test('recalibration preserves representative family quiz thresholds',()=>{for(const [id,d] of Object.entries({'144':0,'772':0,'754':0,'2159':0,'774':1,'483':1,'2024':1,'2144':3,'1580':3,'1370':3,'734':1}))assert.equal(playableQuestions.find(q=>q.id===id).difficulty,d,id)});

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

test('APA 7 metadata, title to italicize and stable source location required',()=>{
 for(const q of playableQuestions){assert.ok(hasValidReference(sources[q.source]),q.id);assert.ok(q.locator.trim(),q.id)}
 assert.equal(hasValidReference({apa:'Text only',url:'https://example.org'}),false);
});
test('region is selected before difficulty even with disjoint difficulty pools',()=>{
 const p=[{id:'182',difficulty:0},{id:'183',difficulty:2},{id:'186',difficulty:3}];
 const n={norway:0,nordic:0,world:0};
 for(let i=0;i<10000;i++)n[questionRegions[pickBalanced(p,()=> (i+.5)/10000).id]]++;
 assert.deepEqual(n,{norway:7000,nordic:1500,world:1500});
});
test('where Nordic questions are unavailable, world retains 30% share',()=>{
 const p=[{id:'182',difficulty:0},{id:'186',difficulty:3}];const n={norway:0,world:0};
 for(let i=0;i<10000;i++)n[questionRegions[pickBalanced(p,()=> (i+.5)/10000).id]]++;
 assert.deepEqual(n,{norway:7000,world:3000});
});
test('core question precedes specialist in the region; specialist remains accessible on exhaustion',()=>{
 const special={id:'182',difficulty:1,specialist:true},core={id:'182',difficulty:0};
 assert.equal(pickBalanced([special,core],()=>0),core);
 assert.equal(pickBalanced([special],()=>0),special);
});
test('new Nordic and Norwegian questions have checked references and distinct answers',()=>{
 const batch=playableQuestions.filter(q=>q.reviewBatch===25);
 assert.equal(batch.length,50);assert.equal(batch.filter(q=>questionRegions[q.id]==='norway').length,45);
 for(const q of batch){assert.ok(hasValidReference(referenceFor(q)));assert.ok(q.question.endsWith('?'));assert.ok(q.options.includes(q.answer));}
});
test('reserved ambiguous or source-specific questions cannot be freshly drawn',()=>{
 for(const id of ['760','921','1243','1681','1682','1710','1866','1919','1942','2079'])assert.ok(!playableQuestions.some(q=>q.id===id),id);
});
test('reference italics distinguish corporate author from encyclopedia title',async()=>{
 const {sourceMarkup}=await import('../public/question-source-ui.js');
 const q=playableQuestions.find(q=>q.source==='tvjul24');
 assert.ok(q);assert.match(sourceMarkup(q),/Redaksjonen i Store norske leksikon\. \(.*I <i>Store norske leksikon<\/i>/);
});

import {readFileSync} from 'node:fs';
import {verifiedQuestions as originalVerifiedQuestions} from '../public/verified-questions.js';
const finalAudit=JSON.parse(readFileSync(new URL('../docs/question-final-changes-2026-12-16.json',import.meta.url),'utf8'));
const newlyReserved=new Set(Object.keys(finalAudit.newlyReserved));
test('difficulty audit covers every question with unique ID, correct level and clear evidence status',()=>{
 const rows=readFileSync(new URL('../docs/difficulty-audit-2026-12-16.csv',import.meta.url),'utf8').trim().split('\n').slice(1).map(l=>l.split(','));
 assert.equal(rows.length,originalVerifiedQuestions.length);
 const index=new Map(rows.map(r=>[r[0],r]));assert.equal(index.size,rows.length);
 for(const q of originalVerifiedQuestions){const r=index.get(q.id);assert.ok(r,q.id);assert.equal(+r[1],q.category);assert.equal(+r[3],q.difficulty);assert.ok(['0','1','2','3'].includes(r[2]));assert.equal(q.reserve===true,r[6]==='yes'||newlyReserved.has(q.id),q.id);if(r[5])assert.ok(+r[5]>=0&&+r[5]<=100);if(r[6]==='yes')assert.equal(r[4],'reserve-excluded');}
 assert.equal(rows.filter(r=>r[5]!=='').length,344);
 assert.equal(rows.filter(r=>r[2]!==r[3]).length,775);
});
test('calibration separates familiar school knowledge from specialist recall',()=>{
 const examples={'182':0,'184':0,'194':1,'248':3,'301':1,'312':2,'391':1,'425':3,'482':0,'511':0,'512':0,'538':3,'553':0,'578':1,'573':3,'589':3,'902':2,'1006':0,'1012':3,'1643':0,'1710':3,'2159':0};
 for(const [id,d] of Object.entries(examples))assert.equal(verifiedQuestions.find(q=>q.id===id).difficulty,d,id);
 for(const q of playableQuestions.filter(q=>q.source==='chem'&&/atomnummer/.test(q.question)))assert.equal(q.difficulty,3,q.id);
});

test('final audit excludes duplicates and weak questions without losing historical IDs',()=>{
 assert.equal(originalVerifiedQuestions.length,2105);
 assert.equal(originalVerifiedQuestions.filter(q=>!q.reserve).length,2069);
 assert.equal(originalVerifiedQuestions.filter(q=>q.reserve).length,36);
 for (const id of newlyReserved){
  assert.ok(questions.some(q=>q.id===id&&q.reserve),id);
  assert.ok(!playableQuestions.some(q=>q.id===id),id);
 }
 for(const id of ['1479','2222','687','2056','2058'])assert.ok(playableQuestions.some(q=>q.id===id),id);
});
test('final active question options are unique after normalization and no complete answer is disclosed in the stem',()=>{
 const n=s=>s.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const words=s=>s.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 for(const q of playableQuestions){
  assert.equal(new Set(q.options.map(n)).size,4,q.id);
  const answer=words(q.answer);
  if(answer.length>=4)assert.ok(!(' '+words(q.question)+' ').includes(' '+answer+' '),q.id);
  assert.ok(!/ifølge (?:Store norske leksikon|NASA|ThisisFINLAND|IHO)|Store norske leksikons (?:oversikt|artikkel)/i.test(q.question),q.id);
 }
});
test('final questions explicitly distinguish the formal capital of Benin and highest peak of Peru',()=>{
 const b=playableQuestions.find(q=>q.id==='256'),h=playableQuestions.find(q=>q.id==='1580');
 assert.match(b.question,/formelle hovedstad/); assert.equal(referenceFor(b).url,'https://snl.no/Benin');assert.equal(b.answer,'Porto-Novo');
 assert.match(h.question,/Perus høyeste fjell/);assert.equal(h.answer,'Huascarán');assert.match(referenceFor(h).url,/Huascar/);
});
test('rounded astronomy values are consistent with precision requested',()=>{
 const required={'549':'6 800 km','550':'143 000 km','552':'2 300 km'};
 for(const [id,answer] of Object.entries(required)){const q=playableQuestions.find(q=>q.id===id);assert.equal(q.answer,answer);assert.match(q.question,/avrundet til nærmeste/);}
});
test('all active references render as APA sources and no normalized choices overlap',async()=>{
 const {sourceMarkup}=await import('../public/question-source-ui.js');
 const norm=s=>s.normalize('NFKD').toLowerCase().replace(/\p{Diacritic}/gu,'').replace(/[^\p{L}\p{N}]/gu,'');
 for(const q of playableQuestions){
  const markup=sourceMarkup(q),ref=referenceFor(q);
  assert.ok(hasValidReference(ref),q.id);
  assert.match(markup,/APA 7/);
  assert.match(markup,/<i>[^<]+<\/i>/);
  assert.ok(markup.includes('Kildeplassering:'),q.id);
  assert.equal(new Set(q.options.map(norm)).size,4,q.id);
 }
});
test('all six categories contain non-specialist active questions at every level',()=>{
 for(let c=0;c<6;c++)for(let d=0;d<4;d++)assert.ok(playableQuestions.some(q=>q.category===c&&q.difficulty===d&&!q.specialist),c+':'+d);
});
