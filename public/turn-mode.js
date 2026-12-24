// Room-wide setting, immutable once created. Older games keep their original rule.
export const defaultTurnMode='untilWrong';
export const turnModeLabels={untilWrong:'Fortsett til feil svar',single:'Ett spørsmål per tur'};
export const validTurnMode=mode=>typeof mode==='string'&&Object.hasOwn(turnModeLabels,mode);
export const turnModeLabel=mode=>turnModeLabels[validTurnMode(mode)?mode:defaultTurnMode];
export const keepsTurn=(mode,correct)=>correct===true&&mode!=='single';
export function turnModeSelect(value,attr){
 return '<label>Regel for turskifte<select '+attr+'>'+Object.entries(turnModeLabels).map(([mode,label])=>'<option value="'+mode+'" '+(mode===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label><p class="muted">Velg om turen går videre etter hvert svar, eller først ved feil svar.</p>';
}
