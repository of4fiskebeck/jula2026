import {sources} from './question-sources.js';
export const difficultyNames=['Enkel','Middels','Hard','Sinnsykt hard'];
export const isReviewed=q=>!!q&&!q.reserve&&Number.isInteger(q.difficulty)&&q.difficulty>=0&&q.difficulty<=3&&!!sources[q.source]&&typeof q.locator==='string'&&q.locator.length>0&&typeof q.reviewed==='string';
export function pickBalanced(pool,random=Math.random){const levels=[...new Set(pool.map(q=>q.difficulty))];if(!levels.length)return undefined;const level=levels[Math.floor(random()*levels.length)];const candidates=pool.filter(q=>q.difficulty===level);return candidates[Math.floor(random()*candidates.length)]}
export function referenceFor(q){const s=sources[q?.source];return s?{...s,locator:q.locator,reviewed:q.reviewed}:null}
