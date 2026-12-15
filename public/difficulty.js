const levels=['easy','medium','hard','expert'];
export const modes=['mixed',...levels];
export const modeLabels={mixed:'Blandet – alle nivåer',easy:'Enkel',medium:'Middels',hard:'Hard',expert:'Sinnsykt hard'};
// Keep the existing string field; combinations are canonical, in level order.
for(let mask=1;mask<15;mask++){
 const selected=levels.filter((_,i)=>mask&(1<<i));
 if(selected.length>1)modeLabels[selected.join('+')]=selected.map(k=>modeLabels[k]).join(' + ');
}
export const validMode=m=>typeof m==='string'&&Object.hasOwn(modeLabels,m);
export const selectedLevels=m=>m==='mixed'?[...levels]:validMode(m)?m.split('+'):[];
export function modeForSelection(values){const selected=levels.filter(k=>values.includes(k));return selected.length===4?'mixed':selected.join('+');}
export const levelPool=(bank,mode='mixed')=>{const chosen=selectedLevels(mode);return bank.filter(q=>chosen.includes(levels[q.difficulty]));};
export function difficultySelect(value,attr){
 const selected=selectedLevels(value);
 return '<fieldset class="difficulty-picker"><legend>Vanskelighetsgrad</legend><p class="muted">Velg ett eller flere nivåer.</p><div class="difficulty-options">'+levels.map(k=>'<label class="difficulty-option"><input type="checkbox" '+attr+' value="'+k+'" '+(selected.includes(k)?'checked':'')+'><span>'+modeLabels[k]+'</span></label>').join('')+'</div><p class="muted difficulty-summary" aria-live="polite">Valgt: '+modeLabels[value]+'</p></fieldset>';
}
export function updateDifficulty(input,previous){
 const group=input.closest('.difficulty-picker');if(!group)return previous;
 const chosen=Array.from(group.querySelectorAll('input:checked'),el=>el.value);
 const next=modeForSelection(chosen);
 if(!validMode(next)){input.checked=true;return previous;}
 group.querySelector('.difficulty-summary').textContent='Valgt: '+modeLabels[next];
 return next;
}
