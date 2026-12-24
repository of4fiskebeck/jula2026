// First-run tutorial is presentation only; it never writes scores or room state.
export const introSteps=[
 {title:'Først til julaften!',text:'Bruk det fysiske brettet og mobilen sammen. Målet er 24. desember – med alle seks kategoriene samlet.',visual:'welcome'},
 {title:'Din tur: +1 dag',text:'Flytt brikken én dag frem når turen starter. Første gang går du fra Start til 1. desember. Bekreft flyttingen på mobilen.',visual:'move'},
 {title:'Snurr kategorihjulet',text:'Fra starten av spillet er annenhver trekning blant kategoriene du mangler, ellers blant alle seks. Spilleren til høyre for deg leser spørsmålet og registrerer svaret. Med to spillere leser dere for hverandre.',visual:'wheel'},
 {title:'Riktig svar: +2 eller +1 dag',text:'Uten alternativer får du +2 dager. Velger du alternativer, får du +1 ved riktig svar. Vent til angrefristen på 3 sekunder er ute. Flytt til datoen appen viser. Turen fortsetter eller går videre etter valgt runderegel. Ved fortsatt tur trekkes nytt spørsmål uten et nytt +1-steg.',visual:'right'},
 {title:'Feil svar: neste spiller',text:'Du blir stående på samme dato. Neste spiller flytter én dag frem og trekker kategori. Leseren kan angre et registrert svar i 3 sekunder.',visual:'wrong'},
 {title:'Alle seks før julaften',text:'Mangler du kategorier på 23. desember, blir du stående. Den samme regelen for kategoritrekk gjelder gjennom hele spillet. Når den siste er samlet, flytter du til 24. desember og vinner!',visual:'gate'}
];
const icons=['🎄','🌍','📚','🎵','🏆','🔬'];
const names=['Jul','Geografi','Historie','Musikk og film','Sport og spill','Natur'];
function cells(labels,from,to){return '<div class="intro-board" style="--from:'+from+';--to:'+to+'"><div class="intro-token">♟</div>'+labels.map((n,i)=>'<div class="intro-cell '+(i===to?'intro-target':'')+'"><b>'+n+'</b><small>'+(n==='Start'?'':'des.')+'</small></div>').join('')+'</div>'}
function visual(type){
 if(type==='welcome')return '<div class="intro-welcome"><span>🎄</span><strong>24. desember</strong><div class="intro-badges">'+icons.map(x=>'<span>'+x+'</span>').join('')+'</div></div>';
 if(type==='move')return cells(['Start','1','2','3'],0,1)+'<strong class="intro-number">+1 → 1. desember</strong>';
 if(type==='wheel')return '<div class="intro-wheel">'+icons.map((x,i)=>'<span style="--i:'+i+'">'+x+'</span>').join('')+'<b>?</b></div><div class="intro-reader">👤 Svarer <span>→</span> 👤 Leser</div>';
 if(type==='right')return cells(['1','2','3','4'],0,2)+'<strong class="intro-number">✓ +2 → 3. desember</strong><small>Med alternativer: +1. Samme spiller fortsetter.</small>';
 if(type==='wrong')return '<div class="intro-turn"><span>👤</span><b>✕ →</b><span>👤</span></div><strong class="intro-number">0 dager ekstra</strong><small>Ny spiller: +1 ved turstart</small>';
 return cells(['21','22','23','24'],2,3)+'<div class="intro-badges intro-unlock">'+icons.map((x,i)=>'<span class="'+(i===5?'intro-last-badge':'')+'">'+x+'</span>').join('')+'</div><strong class="intro-number">6 av 6 → 🎄</strong>';
}
export function introMarkup(step,mode){
 const n=Math.max(0,Math.min(introSteps.length-1,step)),s=introSteps[n],attr=mode==='local'?'data-act':'data-a',last=n===introSteps.length-1;
 return '<section class="panel intro-panel" aria-label="Slik spiller du"><div class="intro-top"><p class="eyebrow">SLIK SPILLER DU · '+(n+1)+' AV '+introSteps.length+'</p><button '+attr+'="intro-skip">Hopp over</button></div><div class="intro-progress" aria-hidden="true">'+introSteps.map((_,i)=>'<span class="'+(i<=n?'filled':'')+'"></span>').join('')+'</div><div class="intro-visual" aria-hidden="true">'+visual(s.visual)+'</div><h2>'+s.title+'</h2><p class="intro-copy">'+s.text+'</p><div class="intro-nav"><button '+attr+'="intro-back" '+(n===0?'disabled':'')+'>Tilbake</button><button class="primary" '+attr+'="intro-next">'+(last?'Klar til å spille!':'Neste →')+'</button></div></section>';
}
export function createIntro(storage){
 const done=new Set();let active=null;
 const key=scope=>'jula2026-intro-v1:'+scope;
 const seen=scope=>{if(done.has(scope))return true;try{return storage()?.getItem(key(scope))==='done'}catch{return false}};
 return {
  sync(scope,eligible){if(active&&active.scope!==scope)active=null;if(scope&&eligible&&!active&&!seen(scope))active={scope,step:0};return active},
  replay(scope){if(scope)active={scope,step:0};return active},
  close(){active=null},
  action(scope,action){if(!active||active.scope!==scope)return false;
   if(action==='back')active.step=Math.max(0,active.step-1);
   else if(action==='next'&&active.step<introSteps.length-1)active.step++;
   else if(action==='skip'||action==='next'){done.add(scope);try{storage()?.setItem(key(scope),'done')}catch{}active=null}
   else return false;return true
  }
 };
}
// Prevent live room updates restarting the same animation or stealing focus.
export function paintIntro(root,session,mode){const html=introMarkup(session.step,mode);if(root.dataset.introStep!==String(session.step)||!root.querySelector('.intro-panel')){root.innerHTML=html;root.dataset.introStep=String(session.step)}}
export function clearIntroPaint(root){delete root.dataset.introStep}
