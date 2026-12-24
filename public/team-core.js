import {defaultTurnMode,validTurnMode} from './turn-mode.js';
import {ids} from './game.js';
import {validName} from './results.js';
import {validMode} from './difficulty.js';
import {emptyScore,mergeSeen,startRoom,moveOne,drawCategory,requestOptions,mark,undoMark,nextTurn,pauseRoom,endRoom,answerSeat,readSeat,undoRemaining,standings} from './multi-core.js';

export const maxTeams=4,maxMembers=6;
export function newTeamRoom(uid,name,teams,difficulty='mixed',now=Date.now(),seen=[],turnMode=defaultTurnMode){
 if(!uid||!validName(name)||!Array.isArray(teams)||teams.length<2||teams.length>maxTeams||!validMode(difficulty)||!validTurnMode(turnMode)||teams.some(t=>!validName(t.name)||!Number.isInteger(t.limit)||t.limit<1||t.limit>maxMembers)||new Set(teams.map(t=>t.name.trim().toLowerCase())).size!==teams.length)throw Error('Velg 2–4 ulike lagnavn og 1–6 spillere per lag.');
 const order=ids.slice(0,teams.length),first=order[0];
 const names=Object.fromEntries(order.map((id,i)=>[id,teams[i].name.trim()]));
 const limits=Object.fromEntries(order.map((id,i)=>[id,teams[i].limit]));
 const sizes=Object.fromEntries(order.map(id=>[id,Number(id===first)]));
 return {host:uid,count:order.length,difficulty,turnMode,paused:false,order,members:{[first]:uid},names,limits,sizes,roster:{[uid]:{name:name.trim(),team:first}},scores:Object.fromEntries(order.map(id=>[id,emptyScore()])),phase:'lobby',turn:0,round:0,question:null,category:null,feedback:null,winner:null,used:[],history:mergeSeen(seen),markedAt:null,createdAt:now,finishedAt:null,optionsRequested:false};
}
export const teamOf=(r,uid)=>r?.roster?.[uid]?.team;
export const isCaptain=(r,uid)=>!!teamOf(r,uid)&&r.members[teamOf(r,uid)]===uid;
export function teamRole(r,uid){let id=teamOf(r,uid);return !id?'none':id===answerSeat(r)?'answer':id===readSeat(r)&&isCaptain(r,uid)?'read':'wait'}
export function joinTeam(r,uid,name,team,seen=[]){
 if(teamOf(r,uid))return r;
 if(r.phase!=='lobby'||!validName(name)||!r.order.includes(team)||r.sizes[team]>=r.limits[team])throw Error('Laget er fullt, eller spillet har startet.');
 return {...r,round:r.round+1,roster:{...r.roster,[uid]:{name:name.trim(),team}},sizes:{...r.sizes,[team]:r.sizes[team]+1},members:r.members[team]?r.members:{...r.members,[team]:uid},history:mergeSeen(r.history,seen)};
}
export const ready=r=>r.order.every(id=>r.sizes[id]>0);
export function startTeam(r,uid){if(!ready(r))throw Error('Alle lag må ha minst én deltaker.');return startRoom(r,uid)}
export function reorderTeams(r,uid,id,delta){
 if(uid!==r.host||r.phase!=='lobby'||![-1,1].includes(delta))throw Error('Bare verten kan endre rekkefølgen i lobbyen.');
 const order=[...r.order],i=order.indexOf(id),j=i+delta;if(i<0||j<0||j>=order.length)return r;
 [order[i],order[j]]=[order[j],order[i]];return {...r,round:r.round+1,order};
}
export const rosterFor=(r,id)=>Object.entries(r.roster).filter(([,p])=>p.team===id).map(([uid,p])=>({...p,captain:r.members[id]===uid}));
export const teamStandings=r=>standings(r).map(p=>({...p,members:rosterFor(r,p.id)}));
export {moveOne,drawCategory,requestOptions,mark,undoMark,nextTurn,pauseRoom,endRoom,answerSeat,readSeat,undoRemaining};
