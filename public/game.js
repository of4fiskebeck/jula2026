import {defaultTurnMode,validTurnMode,keepsTurn} from './turn-mode.js';
import {zeroCategories,countCategory} from './category-stats.js';
import {validMode,levelPool} from './difficulty.js';
import {pickBalanced} from './question-review.js';
export const ids=['J','E','P','I'];
export const validOrder=order=>Array.isArray(order)&&order.length>=2&&order.length<=4&&new Set(order).size===order.length&&order.every(id=>ids.includes(id));
export const fresh=(order,difficulty='mixed',turnMode=defaultTurnMode)=>{if(!validOrder(order)||!validMode(difficulty)||!validTurnMode(turnMode))throw new Error('Velg 2–4 ulike brikker');return {version:1,ruleVersion:2,difficulty,turnMode,paused:false,players:order.map(id=>({id,pos:0,earned:[],right:0,wrong:0,streak:0,best:0,categoryRight:zeroCategories(),categoryWrong:zeroCategories()})),turn:0,phase:'move',used:[],current:null,feedback:null,winner:null}};
export const player=s=>s.players[s.turn];
export const reader=s=>s.players[(s.turn+1)%s.players.length];
export const gateMissingDraw=p=>p.earned.length<6&&(p.gateDraws??0)%2===1;
export const allowed=(s,c)=>Number.isInteger(c)&&c>=0&&c<6&&(!gateMissingDraw(player(s))||!player(s).earned.includes(c));
export const moveTarget=(s,steps=1)=>Math.min(player(s).earned.length===6?24:23,player(s).pos+steps);
export function migrateGame(s){if(s.ruleVersion===2)return s;s.ruleVersion=2;s.phase=s.winner?'finished':s.current?'question':'move';s.feedback=null;return s}
export function moveOneLocal(s,now=Date.now()){if(s.paused)return false;if(s.winner||s.phase!=='move')return false;const p=player(s);p.pos=moveTarget(s);if(p.pos===24){s.winner=p.id;s.finishedAt=now;s.phase='finished'}else s.phase='choose';return true}
export function shuffle(a,random=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function eligibleLocal(s,questions,c=null){const pool=levelPool(questions,s.difficulty||'mixed').filter(q=>allowed(s,q.category)&&(c===null||q.category===c));const fresh=pool.filter(q=>!s.used.includes(q.id));return fresh.length?fresh:pool}
export function draw(s,c,questions,random=Math.random){if(s.paused)return false;if(s.phase!=='choose'||s.current||s.winner||!allowed(s,c))return false;const pool=eligibleLocal(s,questions,c);if(!pool.length)return false;const q=pickBalanced(pool,random);if(!q)return false;if(!s.used.includes(q.id))s.used.push(q.id);s.current={id:q.id,options:shuffle(q.options,random),showOptions:false,optionsUsed:false,revealed:false};s.phase='question';return true}
export function drawRandomLocal(s,questions,random=Math.random){if(s.paused)return false;if(s.phase!=='choose')return false;const cats=[...new Set(levelPool(questions,s.difficulty||'mixed').filter(q=>allowed(s,q.category)).map(q=>q.category))];return cats.length?draw(s,cats[Math.floor(random()*cats.length)],questions,random):false}
export function advance(s,ok,c,now=Date.now()){if(s.paused)return false;if(s.winner||s.phase!=='question'||!s.current?.revealed||typeof ok!=='boolean'||!allowed(s,c))return false;const p=player(s),before={...p,earned:[...p.earned]};if(ok){if(!p.earned.includes(c))p.earned.push(c);p.pos=moveTarget(s,s.current.optionsUsed||s.current.showOptions?1:2)}if(Number.isInteger(p.right)&&Number.isInteger(p.wrong)){p.right+=Number(ok);p.wrong+=Number(!ok);p.streak=ok?p.streak+1:0;p.best=Math.max(p.best,p.streak)}Object.assign(p,countCategory(p,c,ok));if(before.earned.length<6)p.gateDraws=(before.gateDraws??0)+1;s.feedback={ok,optionsUsed:!!(s.current.optionsUsed||s.current.showOptions),category:c,steps:p.pos-before.pos,before,markedAt:now};s.phase='feedback';return true}
export const remainingLocal=(s,now=Date.now())=>s?.phase==='feedback'?Math.max(0,s.feedback.markedAt+3000-now):0;
export function undoLocal(s,now=Date.now()){if(s.paused)return false;if(s.phase!=='feedback'||remainingLocal(s,now)<=0)return false;const p=player(s);Object.assign(p,s.feedback.before,{earned:[...s.feedback.before.earned]});if(!Object.hasOwn(s.feedback.before,'gateDraws'))delete p.gateDraws;s.feedback=null;s.phase='question';return true}
export function continueLocal(s,now=Date.now()){if(s.paused)return false;if(s.phase!=='feedback'||remainingLocal(s,now)>0)return false;const ok=s.feedback.ok;s.feedback=null;s.current=null;if(player(s).pos===24){s.winner=player(s).id;s.finishedAt=now;s.phase='finished'}else if(keepsTurn(s.turnMode,ok))s.phase='choose';else{s.turn=(s.turn+1)%s.players.length;s.phase='move'}return true}

export function pauseLocal(s,value){if(!s||typeof value!=='boolean'||!['move','choose','question'].includes(s.phase))return false;s.paused=value;return true}
