// Each row is a completed match from the signed-in user's private history.
// Exact names identify shared-phone players; no global collection or public personal data.
const norm=n=>String(n||'').trim().normalize('NFC').toLocaleLowerCase('nb-NO');
const start=Date.parse('2026-12-01T00:00:00+01:00'),end=Date.parse('2027-01-07T00:00:00+01:00');
export function summarizeMatches(matches,{season=false}={}){
 const map=new Map();
 for(const r of matches||[]){
  if(r.type!=='match'||!r.players||!r.players[r.winner]||!Number.isFinite(r.finishedAt)||(season&&(r.finishedAt<start||r.finishedAt>=end)))continue;
  const seen=new Set();
  for(const [id,p] of Object.entries(r.players)){
   const key=norm(p.name);if(!key||seen.has(key))continue;seen.add(key);
   const x=map.get(key)||{name:p.name,games:0,wins:0,right:0,wrong:0,best:0,measured:0,categoryMeasured:0,categoryRight:[0,0,0,0,0,0],categoryWrong:[0,0,0,0,0,0]};
   x.games++;x.wins+=Number(id===r.winner);
   if(p.stats&&Number.isInteger(p.stats.right)&&Number.isInteger(p.stats.wrong)&&Number.isInteger(p.stats.best)){x.measured++;x.right+=p.stats.right;x.wrong+=p.stats.wrong;x.best=Math.max(x.best,p.stats.best)}
   if(p.categoryStats&&['right','wrong'].every(k=>Array.isArray(p.categoryStats[k])&&p.categoryStats[k].length===6&&p.categoryStats[k].every(n=>Number.isInteger(n)&&n>=0))){x.categoryMeasured++;for(let c=0;c<6;c++){x.categoryRight[c]+=p.categoryStats.right[c];x.categoryWrong[c]+=p.categoryStats.wrong[c]}}
   map.set(key,x);
  }
 }
 return [...map.values()].map(x=>({...x,accuracy:x.right+x.wrong?Math.round(100*x.right/(x.right+x.wrong)):null})).sort((a,b)=>b.wins-a.wins||b.right-a.right||(b.accuracy??-1)-(a.accuracy??-1)||a.name.localeCompare(b.name,'nb'));
}
export function personalStats(matches,name){return summarizeMatches(matches).find(x=>norm(x.name)===norm(name))||null}
