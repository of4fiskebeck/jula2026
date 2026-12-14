export function validName(v){return typeof v==='string'&&v.trim().length>=2&&v.trim().length<=60}
export function makeResult(s){if(!s.winner||!s.owner||!s.gameId||!s.finishedAt)return null;const p=s.players.find(p=>p.id===s.owner.letter);if(!p)return null;return {name:s.owner.name,letter:p.id,position:p.pos,categories:p.earned.length,won:s.winner===p.id,winner:s.winner,finishedAt:s.finishedAt}}
