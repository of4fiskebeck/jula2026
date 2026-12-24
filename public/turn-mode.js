export const turnModeLabel=mode=>mode==='single'?'Ett spørsmål per tur':'Fortsett til feil svar';
export function turnModeSelect(mode='streak'){
 return '<fieldset class="difficulty-picker"><legend>Runderegel</legend><label for="turn-mode">Hvordan skal turen gjennomføres?</label><select id="turn-mode" data-turn-mode><option value="streak" '+(mode!=='single'?'selected':'')+'>Fortsett til feil svar</option><option value="single" '+(mode==='single'?'selected':'')+'>Ett spørsmål per tur</option></select><p class="muted">Riktig svar gir fortsatt to datoer frem uten alternativer, eller én med alternativer.</p></fieldset>';
}
