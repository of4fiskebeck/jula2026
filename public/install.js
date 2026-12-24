let promptEvent=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
const footer=document.querySelector('footer'),panel=document.createElement('div');panel.className='install-strip';
const button=document.createElement('button');button.type='button';button.textContent='Legg Espen Quiz 2027 på hjemskjermen';button.className='install-button';
const help=document.createElement('div');help.className='install-help';help.hidden=true;help.setAttribute('role','status');
panel.append(button,help);footer?.before(panel);
function refresh(){panel.hidden=standalone();if(promptEvent)button.textContent='Installer Espen Quiz 2027';else button.textContent='Legg Espen Quiz 2027 på hjemskjermen'}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;refresh()});
window.addEventListener('appinstalled',()=>{promptEvent=null;panel.hidden=true});
button.addEventListener('click',async()=>{if(promptEvent){const p=promptEvent;promptEvent=null;try{await p.prompt();const result=await p.userChoice;if(result.outcome==='accepted')panel.hidden=true;else refresh()}catch{refresh();help.hidden=false;help.textContent='Bruk nettleserens meny for å installere appen.'}return}help.hidden=!help.hidden;help.textContent=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1?'Åpne i Safari, trykk Del, velg Legg til på Hjem-skjerm og slå på Åpne som nettapp hvis valget vises.':'Åpne nettleserens meny og velg Installer app eller Legg til på startskjermen.'});
refresh();if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
