import {questionRegions} from './question-regions.js';
import {sources} from './question-sources.js';

export const difficultyNames=['Enkel','Middels','Hard','Sinnsykt hard'];
// A source must have the bibliographic components needed for an APA 7 reference.
export function hasValidReference(s){
  return !!s&&typeof s.apa==='string'&&/\S.*\((?:\d{4}(?:, [^)]+)?|u\.å\.)\)\.\s+\S/.test(s.apa)
    &&!s.apa.includes('.. (')&&typeof s.italic==='string'&&!!s.italic.trim()&&s.apa.includes(s.italic)
    &&typeof s.url==='string'&&/^https:\/\/[^\s]+$/.test(s.url)
    &&/^\d{4}-\d{2}-\d{2}$/.test(s.metadataChecked||'');
}
export const isReviewed=q=>!!q&&!q.reserve&&Number.isInteger(q.difficulty)&&q.difficulty>=0&&q.difficulty<=3&&hasValidReference(sources[q.source])&&typeof q.locator==='string'&&q.locator.trim().length>0&&/^\d{4}-\d{2}-\d{2}$/.test(q.reviewed||'');
function weighted(values,weight,random){
  let roll=random()*values.reduce((n,v)=>n+weight(v),0);
  for(const v of values){roll-=weight(v);if(roll<0)return v}
  return values.at(-1);
}
export function pickBalanced(pool,random=Math.random){
  if(!pool.length)return undefined;
  // Select geography before difficulty. Otherwise the 70% Norwegian target is lost
  // whenever the initially selected level has few/no Norwegian questions.
  const groups=['norway','nordic','world'].filter(g=>pool.some(q=>questionRegions[q.id]===g));
  let candidates=pool;
  if(groups.length){
    const weights={norway:70,nordic:15,world:15};
    // Keep international breadth if only one of Nordic/world is available.
    if(groups.includes('norway')&&groups.length===2){
      for(const g of groups)if(g!=='norway')weights[g]=30;
    }
    const chosen=weighted(groups,g=>weights[g],random);
    candidates=pool.filter(q=>questionRegions[q.id]===chosen);
  }
  // Broad knowledge first within the chosen geography. Specialist questions
  // remain eligible only if the selected game levels have no core questions left.
  const core=candidates.filter(q=>!q.specialist);
  if(core.length)candidates=core;
  const levels=[...new Set(candidates.map(q=>q.difficulty))];
  const weights=[50,35,12,3];
  const level=weighted(levels,d=>weights[d]||0,random);
  candidates=candidates.filter(q=>q.difficulty===level);
  return candidates[Math.floor(random()*candidates.length)];
}
export function referenceFor(q){
  const s=sources[q?.source];
  return s?{...s,locator:q.locator,reviewed:q.reviewed}:null;
}
