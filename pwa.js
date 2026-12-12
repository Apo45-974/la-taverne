(()=>{'use strict';
let promptEvent=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const panel=document.getElementById('pwa-install');
const button=document.getElementById('pwa-install-button');
const help=document.getElementById('pwa-install-help');
const status=document.getElementById('pwa-status');
function sync(){if(panel)panel.hidden=standalone();if(button)button.textContent=promptEvent?'Installer La Taverne':"Comment installer l’application";}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;sync()});
window.addEventListener('appinstalled',()=>{promptEvent=null;sync();if(panel)panel.hidden=true});
if(button)button.addEventListener('click',async()=>{if(promptEvent){const p=promptEvent;promptEvent=null;try{await p.prompt();await p.userChoice}catch{}sync();return}if(help){help.hidden=!help.hidden;help.textContent=ios?'Dans Safari, touche Partager, puis Sur l’écran d’accueil. Active Ouvrir comme app web si proposé, puis Ajouter.':'Dans Chrome ou ton navigateur compatible, ouvre le menu ⋮ et choisis Installer l’application ou Ajouter à l’écran d’accueil.'}});
sync();
if('serviceWorker' in navigator&&window.isSecureContext){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{if(status)status.textContent='Les guides sont prêts pour une consultation hors connexion. Certaines images externes nécessitent une première consultation en ligne.'}).catch(()=>{if(status)status.textContent='Le mode hors connexion n’est pas encore disponible. Réessaie avec une connexion Internet.'})}
else if(status)status.textContent='Le mode hors connexion n’est pas pris en charge par ce navigateur.';
})();
// Mon Espace Taverne
(() => {
  const url = "https://la-taverne-espace.sebastien-rabut974.workers.dev/";
  document.querySelectorAll("nav.guild-nav").forEach(nav => {
    if (nav.querySelector('a[href="'+url+'"]')) return;
    const link = document.createElement("a");
    link.href = url;
    link.innerHTML = '<span class="nav-icon" aria-hidden="true">👤<img src="./logo-taverne-192.png" alt=""></span><span>Mon Espace Taverne</span>';
    link.style.setProperty("grid-column", "1 / -1", "important");
link.style.setProperty("width", "100%", "important");
link.style.setProperty("max-width", "none", "important");
link.style.setProperty("flex", "0 0 100%", "important");
link.style.setProperty("box-sizing", "border-box", "important");
    link.style.borderColor = "#b78aff";
    nav.appendChild(link);
  });
})();
