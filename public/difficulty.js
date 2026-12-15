export const modes=['mixed','easy','medium','hard','expert'];
export const modeLabels={mixed:'Blandet – alle nivåer',easy:'Enkel',medium:'Middels',hard:'Hard',expert:'Sinnsykt hard'};
export const validMode=m=>modes.includes(m);
export const levelPool=(bank,mode='mixed')=>mode==='mixed'?bank:bank.filter(q=>q.difficulty===modes.indexOf(mode)-1);
export function difficultySelect(value,attr){return '<label class="difficulty-label">Vanskelighetsgrad<select '+attr+'>'+modes.map(m=>'<option value="'+m+'" '+(m===value?'selected':'')+'>'+modeLabels[m]+'</option>').join('')+'</select></label>'}
