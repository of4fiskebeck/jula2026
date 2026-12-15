import {pickBalanced} from './question-review.js';
export const ids=['J','E','P','I'];
export const validOrder=order=>Array.isArray(order)&&order.length>=2&&order.length<=4&&new Set(order).size===order.length&&order.every(id=>ids.includes(id));
export const fresh=order=>{if(!validOrder(order))throw new Error('Velg 2–4 ulike brikker');return ({version:1,players:order.map(id=>({id,pos:0,earned:[]})),turn:0,used:[],current:null,winner:null})};
export const player=s=>s.players[s.turn];
export const reader=s=>s.players[(s.turn+1)%s.players.length];
export const allowed=(s,c)=>!(player(s).pos===23&&player(s).earned.length<6&&player(s).earned.includes(c));
export function advance(s,ok,c){if(s.winner)return s;const p=player(s);if(ok){if(!p.earned.includes(c))p.earned.push(c);p.pos=Math.min(p.earned.length===6?24:23,p.pos+1);if(p.pos===24)s.winner=p.id}if(!s.winner)s.turn=(s.turn+1)%s.players.length;s.current=null;return s}
export function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function draw(s,c,questions){if(s.current||s.winner||!allowed(s,c))return;let pool=questions.filter(q=>q.category===c&&!s.used.includes(q.id));if(!pool.length){const old=new Set(questions.filter(q=>q.category===c).map(q=>q.id));s.used=s.used.filter(id=>!old.has(id));pool=questions.filter(q=>q.category===c)}if(!pool.length)return;const q=pickBalanced(pool);s.used.push(q.id);s.current={id:q.id,options:shuffle(q.options),showOptions:false,revealed:false}}
