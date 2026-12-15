import {ids} from './game.js';
import {validName} from './results.js';
export function newRoom(uid,name,count,now=Date.now()){
 if(![2,3,4].includes(count)||!validName(name))throw Error('Velg antall spillere og navn.');
 const id=ids.includes(name.trim()[0].toUpperCase())?name.trim()[0].toUpperCase():ids[0];
 return {host:uid,count,order:[id],members:{[id]:uid},names:{[id]:name.trim()},scores:{[id]:{pos:0,earned:[]}},phase:'lobby',turn:0,round:0,question:null,category:null,feedback:null,winner:null,used:[],createdAt:now,finishedAt:null};
}
export const mySeat=(r,uid)=>r.order.find(id=>r.members[id]===uid);
export const answerSeat=r=>r.order[r.turn];
export const readSeat=r=>r.order[(r.turn+1)%r.order.length];
export function role(r,uid){const id=mySeat(r,uid);return !id?'none':id===answerSeat(r)?'answer':id===readSeat(r)?'read':'wait'}
export function joinRoom(r,uid,name){
 if(mySeat(r,uid))return r;
 if(r.phase!=='lobby'||r.order.length>=r.count||!validName(name))throw Error('Spillrommet er fullt eller har startet.');
 const initial=name.trim()[0].toUpperCase(),id=ids.includes(initial)&&!r.order.includes(initial)?initial:ids.find(i=>!r.order.includes(i));
 return {...r,round:r.round+1,order:[...r.order,id],members:{...r.members,[id]:uid},names:{...r.names,[id]:name.trim()},scores:{...r.scores,[id]:{pos:0,earned:[]}}};
}
export function reorder(r,uid,index,delta){
 if(uid!==r.host||r.phase!=='lobby')throw Error('Bare verten kan endre rekkefølgen.');
 const order=[...r.order],j=index+delta;if(j<0||j>=order.length)return r;[order[index],order[j]]=[order[j],order[index]];return {...r,round:r.round+1,order};
}
export function startRoom(r,uid){if(uid!==r.host||r.phase!=='lobby'||r.order.length!==r.count)throw Error('Alle må være med før start.');return {...r,phase:'move',round:r.round+1}}
export function moveOne(r,uid,now=Date.now()){
 if(r.phase!=='move'||role(r,uid)!=='answer')throw Error('Det er ikke din tur til å flytte.');
 const id=answerSeat(r),old=r.scores[id],pos=Math.min(old.earned.length===6?24:23,old.pos+1);
 return {...r,round:r.round+1,scores:{...r.scores,[id]:{...old,pos}},phase:pos===24?'finished':'choose',winner:pos===24?id:null,finishedAt:pos===24?now:null};
}
export function canChoose(r,c){const p=r.scores[answerSeat(r)];return Number.isInteger(c)&&c>=0&&c<6&&!(p.pos===23&&p.earned.length<6&&p.earned.includes(c))}
export function chooseQuestion(r,uid,c,bank,random=Math.random){
 if(r.phase!=='choose'||role(r,uid)!=='answer'||!canChoose(r,c))throw Error('Det er ikke din tur til å velge.');
 let used=r.used,pool=bank.filter(q=>q.category===c&&!used.includes(q.id));if(!pool.length){const set=new Set(bank.filter(q=>q.category===c).map(q=>q.id));used=used.filter(id=>!set.has(id));pool=bank.filter(q=>q.category===c)}
 if(!pool.length)throw Error('Ingen spørsmål.');
 const q=pool[Math.floor(random()*pool.length)];
 return {...r,phase:'question',question:q.id,category:c,used:[...used,q.id],feedback:null,round:r.round+1};
}
export function drawCategory(r,uid,bank,random=Math.random){
 if(r.phase!=='choose'||role(r,uid)!=='answer')throw Error('Det er ikke din tur.');
 const pool=[0,1,2,3,4,5].filter(c=>canChoose(r,c));
 if(!pool.length)throw Error('Ingen tilgjengelige kategorier.');
 return chooseQuestion(r,uid,pool[Math.floor(random()*pool.length)],bank,random);
}
export function mark(r,uid,ok,now=Date.now()){
 if(r.phase!=='question'||role(r,uid)!=='read'||typeof ok!=='boolean')throw Error('Bare leseren kan registrere svaret.');
 const id=answerSeat(r),old=r.scores[id],earned=ok?[...new Set([...old.earned,r.category])]:old.earned;
 const pos=ok?Math.min(earned.length===6?24:23,old.pos+2):old.pos;
 return {...r,scores:{...r.scores,[id]:{pos,earned}},phase:'feedback',round:r.round+1,feedback:{id,ok,category:r.category,newBadge:ok&&!old.earned.includes(r.category),steps:pos-old.pos},winner:pos===24?id:null,finishedAt:pos===24?now:null};
}
export function nextTurn(r,uid){if(r.phase!=='feedback'||role(r,uid)!=='answer')throw Error('Vent på spilleren som svarte.');return {...r,round:r.round+1,phase:r.winner?'finished':r.feedback.ok?'choose':'move',turn:r.winner||r.feedback.ok?r.turn:(r.turn+1)%r.order.length,question:null,category:null,feedback:null}}
export function matchResult(r,name){if(!r.winner||!r.finishedAt||!validName(name))return null;return {type:'match',name:name.trim(),winner:r.winner,finishedAt:r.finishedAt,players:Object.fromEntries(r.order.map(id=>[id,{name:r.names[id],position:r.scores[id].pos,categories:r.scores[id].earned.length}]))}}
