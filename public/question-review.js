import {sources} from './question-sources.js';
export const difficultyNames=['Enkel','Middels','Hard','Sinnsykt hard'];
export const isReviewed=q=>!!q&&!q.reserve&&Number.isInteger(q.difficulty)&&q.difficulty>=0&&q.difficulty<=3&&!!sources[q.source]&&typeof q.locator==='string'&&q.locator.length>0&&typeof q.reviewed==='string';
export function pickBalanced(pool,random=Math.random){const levels=[...new Set(pool.map(q=>q.difficulty))];if(!levels.length)return undefined;const weights=[50,35,12,3],total=levels.reduce((n,d)=>n+weights[d],0);let roll=random()*total;let level=levels[levels.length-1];for(const d of levels){roll-=weights[d];if(roll<0){level=d;break}}const candidates=pool.filter(q=>q.difficulty===level);return candidates[Math.floor(random()*candidates.length)]}
export function referenceFor(q){const s=sources[q?.source];return s?{...s,locator:q.locator,reviewed:q.reviewed}:null}
