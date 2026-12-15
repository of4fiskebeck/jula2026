import {categoryCounts} from './category-stats.js';
export function validName(v){return typeof v==='string'&&v.trim().length>=2&&v.trim().length<=60}
export function playerName(p){return validName(p?.name)?p.name.trim():(p?.id||'Ukjent')}
export function hasPlayerNames(s){return Array.isArray(s?.players)&&s.players.every(p=>validName(p.name))}
export function applyNames(s,names){if(!s.players.every(p=>validName(names[p.id])))return false;for(const p of s.players)p.name=names[p.id].trim();return true}
export function makeResult(s,name){if(!s.winner||!validName(name)||!s.gameId||!s.finishedAt||!hasPlayerNames(s))return null;const players=Object.fromEntries(s.players.map(p=>[p.id,{name:playerName(p),position:p.pos,categories:p.earned.length,...(Number.isInteger(p.right)&&Number.isInteger(p.wrong)?{stats:{right:p.right,wrong:p.wrong,streak:p.streak,best:p.best,accuracy:p.right+p.wrong?Math.round(100*p.right/(p.right+p.wrong)):null}}:{}),...(categoryCounts(p)?{categoryStats:categoryCounts(p)}:{})}]));if(!players[s.winner]||Object.keys(players).length<2||Object.keys(players).length>4)return null;return {type:'match',name:name.trim(),winner:s.winner,players,finishedAt:s.finishedAt}}
