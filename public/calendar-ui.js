// Calendar labels are derived from the existing authoritative board position.
// Position 0 is before December 1; no separate persisted counter is needed.
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const dateLabel=pos=>pos===0?'Start':Number.isInteger(pos)&&pos>=1&&pos<=24?pos+'. desember':'Ukjent dato';
export const missingCategories=p=>[0,1,2,3,4,5].filter(i=>!p.earned.includes(i));
export const atGate=p=>p.pos===23&&missingCategories(p).length>0;
export const moveInstruction=(from,to)=>to>from?'Flytt frem til '+dateLabel(to)+(to===24?' – julaften!':'!'):'Bli stående på '+dateLabel(from)+'.';
export const nextInstruction=p=>atGate(p)?'Du får ikke flytte videre før du har klart alle kategoriene du mangler.':'Neste gang det er din tur, flytter du én dag frem.';
export function dateStatusMarkup(p,before=null){
 const pending=before&&before.pos!==p.pos;
 const text=pending?dateLabel(before.pos)+' → '+dateLabel(p.pos):dateLabel(p.pos);
 return '<span class="calendar-date"'+(pending?' data-calendar-final="'+escape(dateLabel(p.pos))+'"':'')+'>'+escape(text)+'</span>'+(pending?'<small class="calendar-pending" data-calendar-pending>Avventer angrefristen</small>':'');
}
export function settleCalendar(root,pending){
 if(pending)return;
 for(const el of root.querySelectorAll('[data-calendar-final]')){el.textContent=el.dataset.calendarFinal;el.removeAttribute('data-calendar-final')}
 for(const el of root.querySelectorAll('[data-calendar-pending]'))el.remove();
}
export function gateMarkup(p,categories,icons){
 if(!atGate(p))return '';
 const missing=missingCategories(p);
 return '<section class="calendar-gate"><p class="calendar-kicker">23. DESEMBER · SPERRET</p><h3>Du må samle alle seks kategoriene</h3><p>Du får ikke flytte til 24. desember før du har svart riktig i '+(missing.length===1?'kategorien du mangler':'alle kategoriene du mangler')+'. Kategorivelgeren trekker bare blant disse:</p><div class="calendar-missing">'+missing.map(i=>'<span>'+escape(icons[i])+' '+escape(categories[i])+'</span>').join('')+'</div><p>Riktig svar gir fortsatt tur. Feil svar gir turen videre. Når siste kategori er samlet, kan du flytte til julaften.</p></section>';
}
export function calendarOverview(rows,active,before=null){
 return '<section class="panel calendar-overview"><h3>Alle spillernes desemberdato</h3><div class="calendar-rows">'+rows.map(p=>'<div class="calendar-row '+(p.id===active?'calendar-active':'')+'"><div class="calendar-person"><span class="token">'+escape(p.id)+'</span><div><strong>'+escape(p.name)+'</strong>'+(p.id===active?'<small>Har turen</small>':'')+'</div></div><div class="calendar-score">'+dateStatusMarkup(p,p.id===active?before:null)+'<small>'+p.earned.length+'/6 kategorier'+(atGate(p)?' · Sperret':'')+'</small></div></div>').join('')+'</div></section>';
}
