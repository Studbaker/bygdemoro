/* Bygdemoro som app på Android-telefoner: knappen «Få appen» øverst på samlesiden og hjelpen i vinduet. Lastes før bygdelag.js.
   All tekst til spillerne er på nynorsk, men navnene på menyvalgene står slik de står på en norsk telefon, altså på bokmål.
   Nettleseren sier fra når siden kan legges til (beforeinstallprompt), og da gjør knappen hele jobben. Ellers viser vi hvor det står i menyen.
   Facebook, Messenger og lignende har egne nettlesere som ikke kan legge noe på telefonen, så der hjelper vi spilleren over i Chrome først.
   Det han har med seg, ligger etter # i adressen og blir aldri sendt til nettstedet.
   Bare Android: på iPhone må spilleren gjøre alt selv i menyen, og det ble for tungvint (Erik, 29.12.2026). Oppskriften for iPhone ligger i utgaven ef262fe på GitHub.
   Symbolet tegnes av nye-spill/verktoy/app/ikon.py, og prøven er app_t.py samme sted. */
{
const UA=navigator.userAgent,FLAGG='valdres-app',KODE=/^[a-z0-9]{8}$/,android=/Android/.test(UA)&&/Mobile/.test(UA);
const somApp=matchMedia('(display-mode:standalone),(display-mode:minimal-ui)').matches,hosClaude=!!window.claude||/claude/.test(location.hostname),kan=android&&!somApp&&!hosClaude;
// Nettleseren inni en annen app: navnet på appen, eller ''
const inni=/Instagram/.test(UA)?'Instagram':/Orca|Messenger/i.test(UA)?'Messenger':/FBAN|FBAV|FB_IAB/.test(UA)?'Facebook':/Snapchat/.test(UA)?'Snapchat':/musical_ly|Bytedance|TikTok/i.test(UA)?'TikTok':/; wv\)/.test(UA)?'ein annan app':'';
const les=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},skriv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}},rens=(s,n)=>String(s??'').replace(/\s+/g,' ').trim().slice(0,n);

// ---------- Det spilleren har med seg fra Facebook til Chrome ----------
// {n: kallenavn, f: 1 når han har trykket på Følg, s: {spill: løste oppgaver, fem og fem som ett tegn}}
const flat=s=>Object.values(OPPGAVER[s].l).flat(),lag=()=>(les('valdres-lag')?.l||[]).filter(x=>KODE.test(x?.k)&&x.n);
function pakk(){
  const p={n:les('valdres-kallenavn')||'',f:les('valdres-folgt')?1:0,s:{}};
  for(const s in OPPGAVER){const l=les(`gjetord-${s}-loyst`)||{},b=flat(s).map(o=>l[o]?1:0).join('');if(b.includes(1))p.s[s]=b.match(/.{1,5}/g).map(b=>parseInt(b.padEnd(5,0),2).toString(32)).join('')}
  return JSON.stringify(p);
}
// Bygdelaget står for seg i adressen, for den kan hvem som helst lage. Da spør bygdelag.js før han blir meldt inn
const adresse=()=>{const h=new URLSearchParams({app:pakk()}),v=les('valdres-lag')?.vis,l=lag().find(x=>x.k===v)||lag()[0];if(l){h.set('lag',l.k);h.set('g',l.n)}return h.toString()};
// Fyller bare det som mangler
function pakkUt(t){
  let p;try{p=JSON.parse(t)}catch{}if(!p||typeof p!=='object')return;const n=rens(p.n,16);
  if(n&&!les('valdres-kallenavn'))skriv('valdres-kallenavn',n);if(p.f===1&&!les('valdres-folgt'))skriv('valdres-folgt',1);
  for(const s in OPPGAVER){const l=flat(s),b=String(p.s?.[s]??'');if(b.length!==Math.ceil(l.length/5)||!/^[0-9a-v]+$/.test(b))continue;
    const d=les(`gjetord-${s}-loyst`)||{},q=[...b].map(c=>parseInt(c,32).toString(2).padStart(5,0)).join('');l.forEach((o,i)=>{if(q[i]==='1')d[o]=1});skriv(`gjetord-${s}-loyst`,d)}
}
if(somApp)skriv(FLAGG,1);
const inn=new URLSearchParams(location.hash.slice(1)),framme=inn.has('app');if(framme)pakkUt(inn.get('app'));

// ---------- Knappen og vinduet ----------
let hending=null,knapp,D,sagt=false;
const st=document.createElement('style');st.textContent=`
.harapp{position:relative}#app:not([hidden])~p{padding-right:92px}@media(max-width:759px){#app:not([hidden])~p{margin-top:12px}#app:not([hidden])~.om{margin-top:22px}}
#app{position:absolute;right:18px;top:20px;width:82px;padding:0;border:0;background:none;display:grid;justify-items:center;gap:6px}#app[hidden]{display:none}
#app img{display:block;width:62px;height:62px;border-radius:14px;transform-origin:50% 90%}#app span{width:100%;padding:6px 0;border-radius:8px;background:#22282f;color:#fff3dc;font-size:15px;font-weight:700;line-height:1.3}
@media(max-width:350px){#app{justify-items:end}#app img{width:44px;height:44px;border-radius:10px}}@media(min-width:760px){#app{top:28px;width:96px}#app img{width:76px;height:76px;border-radius:17px}}
@media(prefers-reduced-motion:no-preference){#app img{animation:nikk .5s 1.4s 2}@keyframes nikk{25%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}}}
#appD{width:min(420px,calc(100vw - 24px));max-height:calc(100dvh - 20px);overflow:auto;border:0;border-radius:14px;padding:18px;background:#fffaf0;color:#22282f}#appD::backdrop{background:rgba(20,24,30,.72)}
#appD .tp{display:grid;grid-template-columns:68px minmax(0,1fr);gap:14px;align-items:center}#appD .tp img{display:block;width:68px;height:68px;border-radius:15px}#appD h2{font-size:25px}#appD p{margin-top:12px}
#appD ol{list-style:none;counter-reset:s;margin:14px 0 0;padding:0}#appD li{counter-increment:s;display:grid;grid-template-columns:26px minmax(0,1fr) 44px;gap:0 8px;align-items:center;padding:8px 0;border-top:1px solid rgba(34,40,47,.25);line-height:1.4}
#appD li::before{content:counter(s);font:400 25px/1 var(--slab);color:#8f2b20}#appD li svg{display:block;width:44px;height:44px;padding:9px;border-radius:11px;background:#fff;box-shadow:inset 0 0 0 1px rgba(34,40,47,.3);fill:none;stroke:#22282f;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#appD .btn{width:100%;margin-top:14px;background:#f5bd3b;color:#22282f}#appD .lite{margin-top:10px}#appD .lukk{width:100%;min-height:48px;margin-top:14px;border:0;border-radius:8px;background:none;box-shadow:inset 0 0 0 2px #22282f;font-weight:700}
@media(max-width:350px){#appD{padding:12px 14px}#appD .tp{grid-template-columns:50px minmax(0,1fr);gap:11px}#appD .tp img{width:50px;height:50px;border-radius:11px}#appD h2{font-size:21px}#appD p{margin-top:9px;font-size:16px}#appD ol{margin-top:9px}#appD li{grid-template-columns:22px minmax(0,1fr) 38px;padding:6px 0;font-size:15.5px;line-height:1.35}#appD li::before{font-size:21px}#appD li svg{width:38px;height:38px;padding:8px}#appD .lite{margin-top:7px;font-size:14px}#appD .btn.btn,#appD .lukk.lukk{margin-top:10px}}`;
const TEIKN={staande:'<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="3.4"/>',strekar:'<path d="M4 7h16M4 12h16M4 17h11"/>',hake:'<path d="m4.5 12.5 5 5 10-11"/>',ned:'<path d="M12 3v11M7.5 10l4.5 4.5L16.5 10M5 20h14"/>'};
const steg=l=>`<ol>${l.map(([t,i])=>`<li><span>${t}</span><svg viewBox="0 0 24 24" aria-hidden="true">${TEIKN[i]}</svg></li>`).join('')}</ol>`;
function vindu(tittel,html){
  if(!D){D=document.createElement('dialog');D.id='appD';D.setAttribute('aria-labelledby','appT');document.body.append(D);
    D.addEventListener('click',e=>{const r=D.getBoundingClientRect();if(e.target.closest('.lukk')||e.target===D&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))D.close()})}
  D.innerHTML=`<div class="tp"><img src="app/ikon-192.png" alt=""><h2 id="appT">${tittel}</h2></div>${html}<button class="lukk">Lukk</button>`;if(!D.open)D.showModal();D.scrollTop=0;
}

const ferdig=()=>{hending=null;skriv(FLAGG,1);knapp.hidden=true;if(!sagt){sagt=true;vindu('Geita er på veg!','<p>Snart ligg Bygdemoro mellom appane dine. Sjå etter denne geita.</p>')}};
async function legg(){ // telefonen spør selv spilleren om han er sikker
  const h=hending;hending=null;let svar;try{await h.prompt();svar=(await h.userChoice)?.outcome}catch{}
  svar==='accepted'?ferdig():D?.close();
}
function hjelp(){
  const FAA='Få Bygdemoro på telefonen',vanleg=!/SamsungBrowser|Firefox|EdgA|OPR/.test(UA);
  if(inni)return vindu(FAA,`<p>No er du inne i ${inni}, og derifrå slepp ikkje geita ut. Vi må innom Chrome først.</p><a class="btn" href="intent://bygdemoro.no/#${adresse()}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fbygdemoro.no%2F;end">Opne i Chrome</a><p class="lite">Skjer det ingenting? Opne Chrome og skriv <b>bygdemoro.no</b>.</p>`);
  if(hending)return legg();
  vindu(FAA,`<p>Då er dagens brett eitt trykk unna. Det er gratis, og du treng ikkje Play Butikk.</p><div class="maate">${steg(vanleg?[['Trykk på dei tre prikkane øvst til høgre.','staande'],['Vel «Installer og opprett snarvei».','ned'],['Trykk på «Installer».','hake']]:[['Opne menyen i nettlesaren.','strekar'],['Vel å installere sida eller leggje ho til på startskjermen.','ned'],['Sei ja når han spør.','hake']])}${vanleg?'<p class="lite">På eldre telefonar heiter det «Legg til på startskjermen». Finn du det ikkje, opnar du <b>bygdemoro.no</b> i Chrome.</p>':''}</div>`);
}

if(kan){
  document.head.append(st);const topp=document.querySelector('header .in');topp.classList.add('harapp');
  knapp=document.createElement('button');knapp.id='app';knapp.type='button';knapp.setAttribute('aria-label','Få appen. Legg Bygdemoro på telefonen');knapp.innerHTML='<img src="app/ikon-192.png" alt=""><span>Få appen</span>';knapp.hidden=!!les(FLAGG);knapp.onclick=hjelp;topp.querySelector('h1').after(knapp);
  // Hendelsen kommer bare når appen ikke er på telefonen, ofte først etter et halvt minutt. Står oppskriften åpen da, får den en knapp i stedet
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();hending=e;skriv(FLAGG,0);knapp.hidden=false;const m=D?.open&&D.querySelector('.maate');if(m){m.innerHTML='<button class="btn">Legg til no</button>';m.firstChild.onclick=legg}});
  addEventListener('appinstalled',ferdig);
}
// Lenken bygdemoro.no/#app åpner hjelpen av seg selv, men etter spørsmålet om bygdelaget. På andre telefoner og på PC viser den bare samlesiden
if(framme)addEventListener('load',()=>{inn.delete('app');history.replaceState(null,'',location.pathname+location.search+(inn.has('lag')?'#'+inn:''));if(!kan)return;const b=document.getElementById('blD');b?.open?b.addEventListener('close',()=>setTimeout(hjelp,50),{once:true}):hjelp()});
}
