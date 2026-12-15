// One-off private joke, deliberately outside the quiz engine and question bank.
const aliases=new Set(['ingerjohanne','ingerjohanna','ingerjohane','ingerjoanne','inger','johanne','ij']);
export function isSurpriseName(name){
 const words=String(name??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[a-z]+/g)||[];
 if(!words.length)return false;
 // Full name, initials, hyphens, periods, spaces, and optional surnames.
 return aliases.has(words[0])||words[0]+(words[1]||'')==='ij'||aliases.has(words.join(''));
}
export function firstSurpriseEligible(name,score,phase,paused){
 return phase==='choose'&&!paused&&isSurpriseName(name)&&score?.pos===1&&score.earned?.length===0&&(score.right??0)===0&&(score.wrong??0)===0;
}
export function nextSurpriseStage(stage,action){
 if(!stage&&action==='draw')return 'question';
 if(stage==='question'&&action==='reveal')return 'reveal';
 if(stage==='reveal'&&action==='finish')return 'done';
 return stage||'';
}
const question='Dersom en kognitivt dysfunksjonell julenisse optimaliserer brukerreisen til et emosjonelt ustabilt reinsdyr, hvilken algoritmisk pepperkakefaktor må implementeres for å unngå kvantedrevet julestress?';
const options=['Den omvendte Rudolf-protokollen','3,14 kilo intuitiv ribbeflyt','Schrödingers adaptive julegrensesnitt','En semantisk nisseiterasjon i fjerde dimensjon'];
export function surpriseMarkup(stage,mode){
 const attr=mode==='local'?'data-act':'data-a';
 if(stage==='question')return '<section class="panel"><p class="eyebrow">🔬 Natur og allmennkunnskap · Sinnsykt hard</p><p class="question">'+question+'</p><div class="answers">'+options.map((o,i)=>'<div class="option">'+String.fromCharCode(65+i)+'. '+o+'</div>').join('')+'</div><button class="primary wide" '+attr+'="surprise-reveal">Vis fasit</button></section>';
 if(stage==='reveal')return '<section class="panel feedback-screen surprise-reveal"><div class="surprise-animation" aria-hidden="true">'+Array.from({length:30},(_,i)=>'<i style="--x:'+((i*37)%100)+'%;--delay:'+((i%9)*-0.17)+'s;--drift:'+((i%5-2)*22)+'px">'+['✨','🎉','⭐','❄️','🎄'][i%5]+'</i>').join('')+'<div class="surprise-santa">🎅</div></div><p class="eyebrow">Du ble lurt!</p><h2>GOD JUL, INGER-JOHANNE!</h2><p>Du skulle sett ansiktsuttrykket ditt!</p><p>Selv en UX-designer kan ikke redde et spørsmål med så elendig brukeropplevelse.</p><h3>Hilsen pappa ❤️</h3><p class="muted">Ingen poeng tapt. Ingen kategorier tapt. Du står fortsatt på 1. desember.</p><button class="primary wide surprise-next" '+attr+'="surprise-finish">🎡 La meg få et ordentlig spørsmål!</button></section>';
 return '';
}
// The multiplayer marker is intentionally scoped to this room and account in
// browser storage. It never adds fields to Firestore or writes quiz statistics.
export function surpriseStore(storage){
 const fallback=new Map();
 return {get(key){if(fallback.has(key))return fallback.get(key);try{return storage()?.getItem(key)||''}catch{return ''}},set(key,stage){fallback.set(key,stage);try{storage()?.setItem(key,stage)}catch{}}};
}
export const surpriseKey=(room,uid)=>'jula2026-surprise:'+room+':'+uid;
