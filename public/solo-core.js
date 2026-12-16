import {levelPool,validMode} from './difficulty.js';
import {pickBalanced} from './question-review.js';
import {shuffle} from './game.js';
const zeros=n=>Array(n).fill(0);
const limit=s=>s.earned.length===6?24:23;
export function drawSolo(s,bank,random=Math.random){
 const allowed=levelPool(bank,s.difficulty).filter(q=>s.earned.length===6||s.draws%2===0||!s.earned.includes(q.category));
 const seen=new Set(s.seen?s.seen.split(','):[]);
 // Prioritize unseen questions across eligible categories, then balance category selection.
 const fresh=allowed.filter(q=>!seen.has(q.id)),pool=fresh.length?fresh:allowed;
 const cats=[...new Set(pool.map(q=>q.category))];
 if(!cats.length)throw Error('Fant ingen spørsmål for valgte nivåer.');
 const cat=cats[Math.floor(random()*cats.length)],q=pickBalanced(pool.filter(q=>q.category===cat),random);
 if(!q||q.options.length!==4)throw Error('Ugyldig spørsmål.');
 seen.add(q.id);
 return {...s,seen:[...seen].slice(-3000).join(','),current:q.id,order:shuffle([0,1,2,3],random),picked:-1,phase:'question'};
}
export function startSolo(previous,difficulty,bank,random=Math.random){
 if(!validMode(difficulty))throw Error('Velg minst ett nivå.');
 return drawSolo({version:1,revision:(previous?.revision??0)+1,difficulty,pos:1,earned:[],seen:previous?.seen||'',current:'',order:[0,1,2,3],picked:-1,phase:'question',draws:0,right:0,wrong:0,streak:0,best:0,categoryRight:zeros(6),categoryWrong:zeros(6),levelRight:zeros(4),levelWrong:zeros(4),record:previous?.record??0,completed:previous?.completed??0},bank,random);
}
export function answerSolo(s,index,bank){
 if(s.phase!=='question'||!Number.isInteger(index)||index<0||index>3)return null;
 const q=bank.find(q=>q.id===s.current);if(!q)return null;
 const ok=q.options[s.order[index]]===q.answer,earned=ok?[...new Set([...s.earned,q.category])]:[...s.earned];
 const next={...s,revision:s.revision+1,phase:'feedback',picked:index,earned,right:s.right+Number(ok),wrong:s.wrong+Number(!ok),streak:ok?s.streak+1:0,draws:s.draws+1};
 next.best=Math.max(s.best,next.streak);next.pos=ok?Math.min(limit(next),s.pos+2):s.pos;
 for(const field of ['categoryRight','categoryWrong','levelRight','levelWrong'])next[field]=[...s[field]];
 next[ok?'categoryRight':'categoryWrong'][q.category]++;next[ok?'levelRight':'levelWrong'][q.difficulty]++;
 return next;
}
export function nextSolo(s,bank,random=Math.random,lookup=bank){
 if(s.phase!=='feedback')return null;
 const q=lookup.find(q=>q.id===s.current);if(!q)return null;
 const ok=q.options[s.order[s.picked]]===q.answer;
 const next={...s,revision:s.revision+1,pos:ok?s.pos:Math.min(limit(s),s.pos+1)};
 if(next.pos===24){next.phase='finished';next.completed++;next.record=s.record?Math.min(s.record,s.right+s.wrong):s.right+s.wrong;return next;}
 return drawSolo(next,bank,random);
}
export const soloAccuracy=s=>s.right+s.wrong?Math.round(100*s.right/(s.right+s.wrong)):0;
