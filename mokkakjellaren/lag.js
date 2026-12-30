/* Bygdelag på Bygdemoro: laget har si eiga liste ved siden av Gjetordslista, i alle spillene og på samlesiden.
   Kopier fila til alle spillmappene og samlesiden ved endring. Lastes før gjetord.js. Vinduene for å lage lag og invitere ligger i samleside/bygdelag.js.

   Et lag er en kode på åtte tegn og et navn. Den som har koden (i lenka eller QR-koden), kan bli med. Tidene ligger i et skript hos Google
   (lag-skript.txt), som svarer med {navn, m: [kallenavn], t: {'spill|oppgave': [medlem, sekunder, dag, medlem, sekunder, dag ...]}}.
   I nettleseren ligger lagene (valdres-lag), siste svar fra skriptet (valdres-lagdata-<kode>) og hva laget har fått av spillerens tider (valdres-lagsendt-<kode>).
   Tidene til spilleren hentes fra listene i alle spillene (gjetord-<spill>), så laget får også de han hadde før han ble med. */

// Adressen til skriptet for lagene. Er den tom, finnes ikke bygdelag på siden
window.LAG_URL??=/(^|\.)bygdemoro\.no$/.test(location.hostname)?'https://script.google.com/macros/s/AKfycbwAiNFkXY30kuIE49H8TIbALgSx6JG2HTS4X5QcGPpLIq9_co3CtK8lcJD-fQUw08lr/exec':'';

window.Lag=function({spill=''}={}){
  const LAGER='valdres-lag',DATA='valdres-lagdata-',SENDT='valdres-lagsendt-',NAVN='valdres-kallenavn',KODE=/^[a-z0-9]{8}$/;
  const les=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},skriv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const rens=(s,n)=>String(s||'').replace(/\s+/g,' ').trim().slice(0,n),lik=(a,b)=>!!a&&!!b&&a.toLowerCase()===b.toLowerCase();
  const url=window.LAG_URL,paa=!!url,lytt=new Set,meld=()=>lytt.forEach(f=>f());
  let S,data,nede=false;const opne=()=>{const x=les(LAGER,{});S={l:(Array.isArray(x.l)?x.l:[]).filter(x=>KODE.test(x?.k)&&x.n),vis:x.vis||''};data={}};opne(); // l: lagene, vis: laget som er valgt over listene ('' er Gjetordslista)
  addEventListener('pageshow',e=>{if(e.persisted){opne();meld()}}); // tilbake til siden med tilbakeknappen
  const lagre=()=>skriv(LAGER,S),hentet={},opptatt={},svarFraa=k=>data[k]??=les(DATA+k,null),spor=async p=>(await fetch(url+'?'+new URLSearchParams(p))).json();
  const taImot=(k,r)=>{if(!Array.isArray(r?.m)||!r.t)return false;data[k]=r;skriv(DATA+k,r);hentet[k]=Date.now();const x=S.l.find(x=>x.k===k);if(x&&r.navn&&x.n!==r.navn){x.n=r.navn;lagre()}return true};

  async function hent(k=S.vis,no=false){ // no: også når det er kort tid siden sist
    if(!paa||!KODE.test(k)||!no&&Date.now()-(hentet[k]||0)<30e3)return;hentet[k]=Date.now();
    try{if(!taImot(k,await spor({lag:k})))throw 0;nede=false}catch{nede=true;delete hentet[k]}meld();
  }
  // Tidene som står på dette kallenavnet i alle spillene her i nettleseren. Av dagsoppgavene teller bare dagens
  function egne(n){
    const ut={},d=new Date,dag='d'+(d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate());
    if(n)try{for(let i=0;i<localStorage.length;i++){const m=/^gjetord-([a-z]{2,12})$/.exec(localStorage.key(i)),l=m?les(m[0],{}):{};
      for(const o in l){const e=(o[0]!=='d'||o===dag)&&Array.isArray(l[o])&&l[o].find(e=>lik(e.n,n));if(e)ut[m[1]+'|'+o]=e}}}catch{}
    return ut;
  }
  // Melder spilleren inn i laget og fører tidene laget mangler. Er han uten nett, blir det gjort neste gang. Gir en feil fra skriptet, eller ''
  async function synk(k){
    const n=les(NAVN,''),x=S.l.find(x=>x.k===k);if(!paa||!n||!x||opptatt[k])return'';
    let s=les(SENDT+k,{});if(!lik(s.n,n))s={n:'',t:{}};const e=egne(n),nye=Object.keys(e).filter(o=>!(s.t[o]<=e[o].t));if(s.n&&!nye.length)return'';
    opptatt[k]=true;try{
      do{const del=nye.splice(0,60),r=await spor({h:'med',lag:k,g:x.n,n,tider:del.map(o=>o.replace('|','.')+'.'+e[o].t).join('_')});
        if(r.feil)return r.feil;if(!taImot(k,r))throw 0;s.n=n;for(const o of del)s.t[o]=e[o].t;for(const o in s.t)if(/\|d/.test(o)&&!e[o])delete s.t[o];skriv(SENDT+k,s)}while(nye.length);
      nede=false}catch{nede=true}finally{opptatt[k]=false;meld()}
    return'';
  }
  // Det laget har, med spillerens egne tider på plass med en gang
  function full(k){
    const r=svarFraa(k),n=les(NAVN,''),m=[...(r?.m||[])],t={...(r?.t||{})},e=egne(n);
    if(n){let i=m.findIndex(x=>lik(x,n));if(i<0)i=m.push(n)-1;
      for(const o in e){const l=[...(t[o]||[])],j=l.findIndex((v,q)=>q%3===0&&v===i),ny=[i,e[o].t,Math.floor((e[o].w-Date.UTC(2026,0,1))/864e5)];if(j<0)l.push(...ny);else if(e[o].t<l[j+1])l.splice(j,3,...ny);t[o]=l}}
    return{m,t};
  }
  const rader=(r,o)=>{const l=r.t[o]||[],ut=[];for(let i=0;i<l.length;i+=3)if(r.m[l[i]])ut.push({n:r.m[l[i]],t:l[i+1],w:Date.UTC(2026,0,1,12)+l[i+2]*864e5});return ut.sort((a,b)=>a.t-b.t||a.w-b.w)};

  if(paa&&S.l.length)setTimeout(()=>S.l.forEach(x=>synk(x.k)),1200); // noe kan være spilt uten nett
  return{paa,hent,synk,full,rader,navn:()=>les(NAVN,''),lytt:f=>lytt.add(f),
    rad:o=>rader(full(S.vis),spill+'|'+o),har:(o,n,t)=>S.l.every(x=>rader(full(x.k),spill+'|'+o).some(e=>lik(e.n,n)&&e.t<=t)),
    synkAlle(){S.l.forEach(x=>synk(x.k))},svar:k=>svarFraa(k),
    get lag(){return S.l},get nede(){return nede},get vald(){return paa&&S.l.some(x=>x.k===S.vis)?S.vis:''},set vald(k){S.vis=k;lagre();hent()},
    // Hvem som er raskest på flest oppgaver, og hvor mange hver har løst. k: koden til laget, eller et svar fra skriptet. med(o): om oppgaven skal telles
    tavle(k,med=()=>true){
      const r=k.m?k:full(k),ut=r.m.map(n=>({n,forst:0,loyst:0}));
      for(const o in r.t){const l=r.t[o];let best=1e9;if(!med(o))continue;for(let i=1;i<l.length;i+=3)best=Math.min(best,l[i]);for(let i=0;i<l.length;i+=3){const x=ut[l[i]];if(x){x.loyst++;if(l[i+1]===best)x.forst++}}}
      return ut.filter(x=>x.n!=='-').sort((a,b)=>b.forst-a.forst||b.loyst-a.loyst||a.n.localeCompare(b.n,'nn'));
    },
    kode:()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join(''), // til et nytt lag
    // Blir med i laget med koden k. Laget blir til når den første blir med. Gir {k, feil}
    async bli(k,g,n){
      skriv(NAVN,rens(n,16));const ny=!S.l.some(x=>x.k===k),for_=S.vis;if(ny)S.l=[...S.l,{k,n:rens(g,24)||'Bygdelaget'}];S.vis=k;lagre();
      const feil=await synk(k);if(feil&&ny){S.l=S.l.filter(x=>x.k!==k);S.vis=for_;lagre()}meld();return{k,feil};
    },
    // Går ut av laget. Kallenavnet og tidene blir slettet fra lista til laget. Gir false når skriptet ikke svarer, og da er spilleren fortsatt med
    async ut(k){const n=les(NAVN,'');try{if(n&&!Array.isArray((await spor({h:'ut',lag:k,n})).m))return false}catch{return false}S.l=S.l.filter(x=>x.k!==k);if(S.vis===k)S.vis=S.l[0]?.k||'';lagre();delete data[k];try{localStorage.removeItem(DATA+k);localStorage.removeItem(SENDT+k)}catch{}meld();return true}};
};

/* Valdresbok på Facebook, og linja helt nederst. Ligger her fordi lag.js lastes på alle sidene.
   Kortet er en vanlig lenke, så ingenting hentes fra Facebook før spilleren trykker. Facebook forbyr å gi fordeler i spillet til dem som følger siden. */
window.Folg=(()=>{
  const URL='https://www.facebook.com/ValdresBok',KEY='valdres-folgt',les=k=>{try{return localStorage.getItem(k)}catch{return null}};
  const TEKST=['<b>Neste spel er på veg.</b> Følg Valdresbok, så veit du det før naboen.','<b>Bestemor har fått Facebook.</b> Følg Valdresbok, så får ho selskap.','<b>Det kjem fleire spel.</b> Følg Valdresbok, så slepp du å spørje på butikken.','<b>Naboen følgjer oss alt.</b> Han kallar det å halde auge med oss.','<b>Før vart nytt ropt ut på kyrkjebakken.</b> No må du følgje Valdresbok.'];
  const DRIFT='Bygdemoro blir drifta av Valdresbok, eit merkenamn i Eggum AS. Heile konsernet får plass rundt kjøkkenbordet, og børsnoteringa er utsett til etter slåtten.';
  const st=document.createElement('style');st.textContent=`
.fb{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:0 12px;align-items:center;max-width:460px;margin-top:16px;padding:10px 10px 10px 12px;border-radius:12px;background:#fff;color:#1c1e21;font-size:15px;line-height:1.3;text-align:left;text-decoration:none;box-shadow:0 0 0 1px rgba(28,30,33,.14)}
.fb svg{display:block;width:38px;height:38px}.fb i{display:grid;place-items:center;min-height:44px;padding:0 16px;border-radius:8px;background:#0866ff;color:#fff;font-style:normal;font-weight:700}
#books .fb{margin-top:32px}.drift{max-width:52ch;margin:10px auto 0;font-size:14px;line-height:1.45;text-wrap:balance}.pv{display:inline-flex;align-items:center;min-height:44px;margin-top:2px;font-size:14px;text-underline-offset:3px}
@media(max-width:350px){.fb{grid-template-columns:30px minmax(0,1fr) auto;gap:0 9px;padding-inline:9px 8px;font-size:14.5px}.fb svg{width:30px;height:30px}.fb i{padding:0 12px}}`;document.head.append(st);
  // Har spilleren trykket på lenken én gang, blir han ikke spurt i vinnervinduet eller øverst på samlesiden igjen
  for(const h of['click','auxclick'])document.addEventListener(h,e=>{if(e.target.closest?.(`a[href="${URL}"]`))try{localStorage.setItem(KEY,1)}catch{}},true);
  const merke=`<svg viewBox="0 0 24 24" role="img" aria-label="Facebook"><path fill="#0866ff" d="M24 12.044C24 5.417 18.627.044 12 .044S0 5.417 0 12.044c0 5.628 3.874 10.35 9.101 11.647v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044Z"/></svg>`,kort=(i=0)=>`<a class="fb" href="${URL}" target="_blank" rel="noopener">${merke}<span>${TEKST[i%TEKST.length]}</span><i>Følg</i></a>`;
  return{merke,kort,get trykt(){return!!les(KEY)},
    // Nederst på siden: kortet under bøkene i spillene, og hvem som driver nettstedet
    botn(){document.querySelector('#books .shelf')?.insertAdjacentHTML('afterend',kort());document.querySelector('footer')?.insertAdjacentHTML('beforeend',`<p class="drift">${DRIFT}</p><a class="pv" href="https://bygdemoro.no/personvern/">Personvern</a>`)}};
})();

/* Appen på telefonen (samleside/app/): spillsidene viser til den samme appen, så «Legg til på Hjem-skjermen» gir Bygdemoro med geita herfra også.
   Knappen står bare på samlesiden. Chrome kan ellers legge sitt eget tilbud over brettet, og det stopper vi her. */
if(/(^|\.)bygdemoro\.no$/.test(location.hostname)&&!document.querySelector('link[rel=manifest]')){
  document.head.insertAdjacentHTML('beforeend','<link rel="manifest" href="/app/bygdemoro.webmanifest"><link rel="apple-touch-icon" href="/app/ikon-180.png"><meta name="apple-mobile-web-app-title" content="Bygdemoro">');
  addEventListener('beforeinstallprompt',e=>e.preventDefault());
  if(navigator.standalone===true||matchMedia('(display-mode:standalone)').matches){const m=document.createElement('meta');m.name='theme-color';m.content=getComputedStyle(document.body).backgroundColor;document.head.append(m)} // linja øverst på telefonen får samme farge som spillet
}

/* Teller for statistikken til Erik (bygdemoro.no/statistikk/). Ligger her fordi lag.js lastes på alle sidene.
   Sender bare antall til skriptet statistikk-skript.txt hos Google, samlet når spilleren går videre: ingen id, og ingenting lagres i nettleseren til spilleren.
   Tallene: b (besøk, altså kommet utenfra), v.<side> (visning), s.<spill> og l.<spill> (startet og løst, sd og ld er dagens), k.<butikk>.<bok>, k.sudokurs og k.facebook (klikk). */
// Adressen til skriptet. Er den tom, telles ingenting
window.STAT_URL??=/(^|\.)bygdemoro\.no$/.test(location.hostname)?'https://script.google.com/macros/s/AKfycbzJg4GC_krWrBQEWMXuC8WKD9W0xP3cIZiaUGtEmjYTHKS8Ii0NBVl8ZjC59G_XkFX-/exec':'';
window.Tel=(()=>{
  const url=window.STAT_URL;let tal={},med=!!url&&!navigator.webdriver;
  try{if(localStorage.getItem('bygdemoro-statistikk'))med=false}catch{} // Erik har åpnet statistikksiden her, så hans egne besøk telles ikke
  const tel=k=>{if(med)tal[k]=(tal[k]||0)+1};if(!med)return tel;
  const send=()=>{if(!Object.keys(tal).length)return;const t=JSON.stringify(tal);tal={};try{if('keepalive'in Request.prototype)fetch(url,{method:'POST',mode:'no-cors',credentials:'omit',keepalive:true,body:t}).catch(()=>{});else navigator.sendBeacon(url,t)}catch{}}; // sendBeacon ville tatt med informasjonskapslene til Google
  document.addEventListener('visibilitychange',()=>{if(document.hidden)send()});addEventListener('pagehide',send);
  let fra='';try{fra=new URL(document.referrer).hostname}catch{}
  const maate=performance.getEntriesByType?.('navigation')[0]?.type;
  if(maate!=='reload'&&maate!=='back_forward'){if(!/(^|\.)bygdemoro\.no$/.test(fra))tel('b');tel('v.'+(location.pathname.split('/')[1].replace(/[^a-z-]/g,'')||'framside'))}
  const klikk=e=>{
    const a=e.type==='auxclick'&&e.button!==1?null:e.target.closest?.('a[href]');if(!a)return;
    const butikk=/(?:^|\.)(?:(ark|norli|valdresbok|sudokurs)\.no|(facebook)\.com)$/.exec(a.hostname)?.slice(1).find(Boolean),bok=/stemmen-sa-snu|hytteforeningen|en-sekk-rug/.exec(a.pathname)?.[0];
    if(butikk)tel('k.'+butikk+(bok?'.'+bok:''))};
  document.addEventListener('click',klikk,true);document.addEventListener('auxclick',klikk,true);
  return tel;
})();
