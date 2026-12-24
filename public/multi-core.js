import {defaultTurnMode,validTurnMode,keepsTurn} from './turn-mode.js';
import {zeroCategories,categoryCounts,countCategory} from './category-stats.js';
import {validMode,levelPool} from './difficulty.js';
import {pickBalanced} from './question-review.js';
import {ids,gateMissingDraw} from './game.js';
import {validName} from './results.js';
export const emptyScore=()=>({pos:0,earned:[],right:0,wrong:0,streak:0,best:0,categoryRight:zeroCategories(),categoryWrong:zeroCategories()});
export function scoreStats(p){if(!['right','wrong','streak','best'].every(k=>Number.isInteger(p[k])&&p[k]>=0))return null;return {right:p.right,wrong:p.wrong,streak:p.streak,best:p.best,accuracy:p.right+p.wrong?Math.round(100*p.right/(p.right+p.wrong)):null}}
export function standings(r){const rows=r.order.map(id=>({id,name:r.names[id],pos:r.scores[id].pos,categories:r.scores[id].earned.length,stats:scoreStats(r.scores[id])}));rows.sort((a,b)=>Number(b.id===r.winner)-Number(a.id===r.winner)||b.pos-a.pos||b.categories-a.categories||(b.stats?.right??-1)-(a.stats?.right??-1));let rank=0;return rows.map((p,i)=>{const prev=rows[i-1];if(!prev||prev.id===r.winner||p.pos!==prev.pos||p.categories!==prev.categories||(p.stats?.right??-1)!==(prev.stats?.right??-1))rank=i+1;return {...p,rank}})}
export const mergeSeen=(...lists)=>[...new Set(lists.flat().filter(x=>typeof x==='string'))];
export const millis=v=>typeof v==='number'?v:v?.toMillis?.()??0;
export const undoRemaining=(r,now=Date.now())=>r.phase==='feedback'&&r.feedback?.before&&r.markedAt?Math.max(0,millis(r.markedAt)+3000-now):0;
export function newRoom(uid,name,count,now=Date.now(),seen=[],difficulty='mixed',turnMode=defaultTurnMode){
 if(![2,3,4].includes(count)||!validName(name)||!validMode(difficulty)||!validTurnMode(turnMode))throw Error('Velg antall spillere og navn.');
 const id=ids.includes(name.trim()[0].toUpperCase())?name.trim()[0].toUpperCase():ids[0];
 return {host:uid,count,difficulty,turnMode,paused:false,order:[id],members:{[id]:uid},names:{[id]:name.trim()},scores:{[id]:emptyScore()},phase:'lobby',turn:0,round:0,question:null,category:null,feedback:null,winner:null,used:[],history:mergeSeen(seen),markedAt:null,createdAt:now,finishedAt:null};
}
export const mySeat=(r,uid)=>r.order.find(id=>r.members[id]===uid);
export const answerSeat=r=>r.order[r.turn];
export const readSeat=r=>r.order[(r.turn+1)%r.order.length];
export function role(r,uid){const id=mySeat(r,uid);return !id?'none':id===answerSeat(r)?'answer':id===readSeat(r)?'read':'wait'}
export function joinRoom(r,uid,name,seen=[]){
 if(mySeat(r,uid))return r;
 if(r.phase!=='lobby'||r.order.length>=r.count||!validName(name))throw Error('Spillrommet er fullt eller har startet.');
 const initial=name.trim()[0].toUpperCase(),id=ids.includes(initial)&&!r.order.includes(initial)?initial:ids.find(i=>!r.order.includes(i));
 return {...r,round:r.round+1,history:mergeSeen(r.history||[],seen),order:[...r.order,id],members:{...r.members,[id]:uid},names:{...r.names,[id]:name.trim()},scores:{...r.scores,[id]:emptyScore()}};
}
export function reorder(r,uid,index,delta){
 if(uid!==r.host||r.phase!=='lobby')throw Error('Bare verten kan endre rekkefølgen.');
 const order=[...r.order],j=index+delta;if(j<0||j>=order.length)return r;[order[index],order[j]]=[order[j],order[index]];return {...r,round:r.round+1,order};
}
export const isRoomClosed=r=>r?.phase==='finished'||r?.phase==='cancelled';
export const canEndRoom=(r,uid)=>!!(uid&&r&&r.host===uid&&r.winner==null&&['lobby','move','choose','question','feedback'].includes(r.phase));
export function endRoom(r,uid,now=Date.now()){
 if(!canEndRoom(r,uid))throw Error('Bare verten kan avslutte et pågående spill uten avgjort vinner.');
 if(!Number.isInteger(now)||now<=0)throw Error('Ugyldig tidspunkt for avslutning.');
 return {...r,phase:'cancelled',round:r.round+1,paused:false,question:null,category:null,feedback:null,markedAt:null,optionsRequested:false,winner:null,finishedAt:now};
}
export function startRoom(r,uid){if(uid!==r.host||r.phase!=='lobby'||r.order.length!==r.count)throw Error('Alle må være med før start.');return {...r,phase:'move',round:r.round+1}}
export function moveOne(r,uid,now=Date.now()){if(r.paused)throw Error('Spillet er på pause.');
 if(r.phase!=='move'||role(r,uid)!=='answer')throw Error('Det er ikke din tur til å flytte.');
 const id=answerSeat(r),old=r.scores[id],pos=Math.min(old.earned.length===6?24:23,old.pos+1);
 return {...r,round:r.round+1,scores:{...r.scores,[id]:{...old,pos}},phase:pos===24?'finished':'choose',winner:pos===24?id:null,finishedAt:pos===24?now:null};
}
export function canChoose(r,c){const p=r.scores[answerSeat(r)];return Number.isInteger(c)&&c>=0&&c<6&&(!gateMissingDraw(p)||!p.earned.includes(c))}
export function eligibleQuestions(r,bank,c=null){
 const allowed=levelPool(bank,r.difficulty||'mixed').filter(q=>canChoose(r,q.category)&&(c===null||q.category===c));
 const seen=new Set([...(r.history||[]),...r.used]);
 const fresh=allowed.filter(q=>!seen.has(q.id));
 if(fresh.length)return {pool:fresh,repeating:false};
 const used=new Set(r.used),unused=allowed.filter(q=>!used.has(q.id));
 return {pool:unused.length?unused:allowed,repeating:true};
}
export function chooseQuestion(r,uid,c,bank,random=Math.random){if(r.paused)throw Error('Spillet er på pause.');
 if(r.phase!=='choose'||role(r,uid)!=='answer'||!canChoose(r,c))throw Error('Det er ikke din tur til å velge.');
 const {pool}=eligibleQuestions(r,bank,c);
 const candidates=pool.filter(q=>q.category===c);if(!candidates.length)throw Error('Ingen ubrukte spørsmål i kategorien.');
 const q=pickBalanced(candidates,random);if(!q)throw Error('Ingen spørsmål.');
 return {...r,phase:'question',question:q.id,category:c,used:mergeSeen(r.used,[q.id]),history:mergeSeen(r.history||[],[q.id]),feedback:null,optionsRequested:false,round:r.round+1};
}
export function drawCategory(r,uid,bank,random=Math.random){if(r.paused)throw Error('Spillet er på pause.');
 if(r.phase!=='choose'||role(r,uid)!=='answer')throw Error('Det er ikke din tur.');
 const pool=[...new Set(levelPool(bank,r.difficulty||'mixed').filter(q=>canChoose(r,q.category)).map(q=>q.category))];
 if(!pool.length)throw Error('Ingen tilgjengelige kategorier.');
 return chooseQuestion(r,uid,pool[Math.floor(random()*pool.length)],bank,random);
}
export function requestOptions(r,uid){if(r.paused||r.phase!=='question'||role(r,uid)!=='read')throw Error('Bare leseren kan registrere bruk av alternativer.');if(r.optionsRequested)return r;return {...r,optionsRequested:true,round:r.round+1}}
export function mark(r,uid,ok,now=Date.now(),optionsUsed=null){if(r.paused)throw Error('Spillet er på pause.');
 if(r.phase!=='question'||role(r,uid)!=='read'||typeof ok!=='boolean')throw Error('Bare leseren kan registrere svaret.');
 const id=answerSeat(r),old=r.scores[id],earned=ok?[...new Set([...old.earned,r.category])]:old.earned;
 optionsUsed=r.optionsRequested===true||optionsUsed===true;const pos=ok?Math.min(earned.length===6?24:23,old.pos+(optionsUsed?1:2)):old.pos;
 const stats=scoreStats(old);const streak=ok?(stats?.streak??0)+1:0;const counts=stats?{right:stats.right+Number(ok),wrong:stats.wrong+Number(!ok),streak,best:Math.max(stats.best,streak)}:{};
 return {...r,scores:{...r.scores,[id]:{...old,pos,earned,...counts,...countCategory(old,r.category,ok),...(old.earned.length<6?{gateDraws:(old.gateDraws??0)+1}:{})}},phase:'feedback',round:r.round+1,feedback:{id,ok,...(typeof optionsUsed==='boolean'?{optionsUsed}:{}),category:r.category,newBadge:ok&&!old.earned.includes(r.category),steps:pos-old.pos,before:{...old}},markedAt:now,winner:pos===24?id:null,finishedAt:pos===24?now:null};
}
export function undoMark(r,uid,now=Date.now()){if(r.paused)throw Error('Spillet er på pause.');
 if(r.phase!=='feedback'||role(r,uid)!=='read'||undoRemaining(r,now)<=0)throw Error('Angrefristen er utløpt eller du er ikke leseren.');
 return {...r,round:r.round+1,scores:{...r.scores,[r.feedback.id]:r.feedback.before},phase:'question',feedback:null,markedAt:null,winner:null,finishedAt:null};
}
export function nextTurn(r,uid,now=Date.now()){if(r.paused)throw Error('Spillet er på pause.');if(r.phase!=='feedback'||role(r,uid)!=='answer')throw Error('Vent på spilleren som svarte.');if(undoRemaining(r,now)>0)throw Error('Vent til angrefristen er ute.');const keep=keepsTurn(r.turnMode,r.feedback.ok);return {...r,round:r.round+1,phase:r.winner?'finished':keep?'choose':'move',turn:r.winner||keep?r.turn:(r.turn+1)%r.order.length,question:null,category:null,feedback:null,optionsRequested:false,markedAt:null}}
export function matchResult(r,name){if(r.phase==='cancelled'||!r.winner||!r.finishedAt||!validName(name))return null;return {type:'match',name:name.trim(),winner:r.winner,finishedAt:r.finishedAt,players:Object.fromEntries(r.order.map(id=>[id,{name:r.names[id],position:r.scores[id].pos,categories:r.scores[id].earned.length,...(scoreStats(r.scores[id])?{stats:scoreStats(r.scores[id])}:{}),...(categoryCounts(r.scores[id])?{categoryStats:categoryCounts(r.scores[id])}:{})}]))}}

export function pauseRoom(r,uid,value){if(uid!==r.host||typeof value!=='boolean'||!['move','choose','question'].includes(r.phase))throw Error('Bare verten kan pause mellom registrerte svar.');if(Boolean(r.paused)===value)return r;return {...r,paused:value,round:r.round+1}}
