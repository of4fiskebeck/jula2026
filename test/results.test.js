import {test} from 'node:test';import assert from 'node:assert/strict';import {validName,makeResult} from '../public/results.js';
const state={gameId:'test',owner:{name:'Espen',letter:'E'},winner:'J',finishedAt:123,players:[{id:'J',pos:24,earned:[0,1,2,3,4,5]},{id:'E',pos:19,earned:[0,1,2]}]};
test('name required and bounded',()=>{assert.equal(validName('   '),false);assert.equal(validName('E'),false);assert.equal(validName('Espen'),true);assert.equal(validName('x'.repeat(61)),false)});
test('result belongs to signed-in player, not winner',()=>{assert.deepEqual(makeResult(state),{name:'Espen',letter:'E',position:19,categories:3,won:false,winner:'J',finishedAt:123})});
test('winner and incomplete game',()=>{assert.equal(makeResult({...state,owner:{name:'J',letter:'J'}}).won,true);assert.equal(makeResult({...state,winner:null}),null)});
