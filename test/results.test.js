import {test} from 'node:test';import assert from 'node:assert/strict';import {validName,makeResult} from '../public/results.js';
const state={gameId:'test',winner:'J',finishedAt:123,players:[{id:'J',pos:24,earned:[0,1,2,3,4,5]},{id:'E',pos:19,earned:[0,1,2]}]};
test('name required and bounded',()=>{assert.equal(validName('   '),false);assert.equal(validName('E'),false);assert.equal(validName('Espen'),true);assert.equal(validName('x'.repeat(61)),false)});
test('whole match saved without selecting own token',()=>{assert.deepEqual(makeResult(state,'Espen'),{type:'match',name:'Espen',winner:'J',players:{J:{position:24,categories:6},E:{position:19,categories:3}},finishedAt:123})});
test('incomplete game not saved',()=>{assert.equal(makeResult({...state,winner:null},'Espen'),null)});
test('all participating players included',()=>{for(const extra of [[],[{id:'P',pos:3,earned:[0]}],[{id:'P',pos:3,earned:[0]},{id:'I',pos:1,earned:[]}]]){const s={...state,players:[...state.players,...extra]};assert.equal(Object.keys(makeResult(s,'Espen').players).length,s.players.length)}});
