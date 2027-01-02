/* Felles for alle spillene (kopier fila til hver spillmappe ved endring): Gjetordslista, «Er du sikker?» og påbegynte oppgaver.
   lag.js må være lastet først. Den gir bygdelagene til spilleren, som har hver sin fane over lista.

   Gjetordslista viser de 20 beste tidene for hver oppgave: på startkortet over brettet, i vinnervinduet og bak knappen øverst. Lista er aldri høyere enn det er navn på den.
   En rad er {n: kallenavn, t: sekunder, w: når (ms)}. Et kallenavn står bare én gang per oppgave, med sin beste tid.
   Lagres i nettleseren, og deles gjennom databasen hos Claude eller gjennom skriptet hos Google når spillet ligger på bygdemoro.no. */

// Adressen til skriptet for lista (gjetordslista-skript.txt, ligger hos script.google.com). Tom alle andre steder, så prøvespill ikke havner på lista.
window.TELLER_URL=/(^|\.)bygdemoro\.no$/.test(location.hostname)?'https://script.google.com/macros/s/AKfycby8jQ-JPkkdS6SVs9u9Sc3oqA_QkUEGFcj1JP5TK0E_GiHATAft9MnRe0jhnXMAHI5Q/exec':'';

window.Gjetord=function({spill,teller=window.TELLER_URL}){
  const KEY='gjetord-'+spill,NAVN='valdres-kallenavn';
  const les=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},skriv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
  // maks: plassene på Gjetordslista. Et skript som ikke sier hvor mange det har, tar bare imot fem.
  // vises: lista som står på skjermen nå. kort: startkortet som ligger over brettet. hentet: når lista til en oppgave sist ble hentet. svar: om vi har fått svar på den
  let mine=les(KEY,{}),loyste=les(KEY+'-loyst',{}),navn=les(NAVN,''),andre={},delt=false,db=null,uid=null,vent=0,vises=null,kort=null,hentet={},svar={},maks=20,dbSvar=!!teller||!window.claude?.use;
  const klokke=s=>{const h=Math.floor(s/3600),m=Math.floor(s/60)%60,q=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+q:m+':'+q};
  const ok=e=>e&&typeof e.n==='string'&&e.n.trim()&&e.t>0&&e.t<360000&&e.w>0,lik=(a,b)=>!!a&&!!b&&a.toLowerCase()===b.toLowerCase();
  const topp=l=>{const sett=new Set;return l.filter(ok).sort((a,b)=>a.t-b.t||a.w-b.w).filter(e=>{const k=e.n.toLowerCase();return !sett.has(k)&&sett.add(k)}).slice(0,maks)};
  const L=window.Lag?.({spill}),fane=()=>L?.vald||'',medLag=()=>!!L?.paa&&L.lag.length>0; // fane: koden til bygdelaget som er valgt over lista, eller '' for Gjetordslista
  // Har skriptet hos Google svart, gjelder lista der, så et navn som er slettet, blir borte her også. Egne tider står i tillegg når de er på vei dit, ikke kom fram (u), eller er for seine til ei full liste
  const eigne=o=>{const s=teller&&andre[o];return(mine[o]||[]).filter(e=>!s||e.u||Date.now()-e.w<6e4||s.some(x=>lik(x.n,e.n))||s.length>=maks&&e.t>=s.at(-1).t)};
  const alle=o=>topp([...eigne(o),...(andre[o]||[])]),liste=o=>fane()?L.rad(o):alle(o);
  // Bygdelaget har plass til alle
  const plassI=(l,t,rom=maks)=>{const i=l.findIndex(e=>t<e.t);return i>=0?i+1:l.length<rom?l.length+1:0},plass=(o,t)=>plassI(liste(o),t,fane()?99:maks);
  const faner=()=>!medLag()?'':`<div class="gjF" role="group" aria-label="Vel liste">${[['','Gjetordslista'],...L.lag.map(x=>[x.k,x.n])].map(([k,n])=>`<button type="button" data-k="${k}" aria-pressed="${k===fane()}">${esc(n)}</button>`).join('')}</div>`;
  const visFane=el=>{const f=el.querySelector('.gjF'),b=f?.querySelector('[aria-pressed=true]');if(b)f.scrollLeft=Math.max(0,b.offsetLeft+b.offsetWidth+14-f.clientWidth)}; // hele den valgte fanen skal synes
  const stil=document.createElement('style');stil.textContent=`
.gj ol{position:relative;list-style:none;margin:8px 0 0;padding:0;max-height:240px;overflow-y:auto;border:solid rgba(60,40,20,.2);border-width:1px 0}
.gj li{display:grid;grid-template-columns:26px minmax(0,1fr) auto auto;gap:0 8px;align-items:baseline;padding:6px 8px}.gj li+li{border-top:1px solid rgba(60,40,20,.2)}
.gj li.meg{position:sticky;top:0;bottom:0;background:#f6da94;border-radius:6px}
.gj li b{overflow-wrap:anywhere}.gj li i{font:400 17px var(--slab,Georgia,serif)}.gj li small{font-size:14px}.gj li span{font-weight:700;font-variant-numeric:tabular-nums}
.gj h3{font-size:20px;margin-top:14px}.gj p{margin:6px 0 0}
.gj label{display:block;margin-top:4px;font-size:15px;line-height:1.35}
.gj input{grid-column:2/4;width:100%;min-width:0;font:700 16px Bitter,Georgia,serif;height:40px;padding:0 8px;border:2px solid #4a3a2a;border-radius:8px;background:#fff;color:#22282f}
.gj form li.meg{align-items:center}.gj form ol{max-height:clamp(130px,calc(100dvh - 430px),240px)}
.gj form button{width:100%;margin-top:10px}
dialog:has(#gjN) .acts .main{background:none;color:inherit;box-shadow:inset 0 0 0 2px currentColor}
#gjD p{margin-top:8px}#gjD>button{width:100%;margin-top:14px}#gjD ol{max-height:max(200px,calc(100dvh - 310px))}
.gjStart{position:absolute;top:0;left:0;right:0;min-height:100%;z-index:3;display:grid;place-items:start center;padding:12px;background:rgba(20,20,20,.88)}
@supports (backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px)){.gjStart{background:rgba(20,20,20,.22);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}}
.gjStart dialog{position:relative;inset:auto;margin:0;width:min(320px,100%);max-height:none;padding:16px;box-shadow:0 6px 22px rgba(0,0,0,.35)}
.gjHovud{scroll-margin:24px 0 8px}.gjTopp{display:flex;align-items:center;justify-content:center;gap:4px;min-height:44px;margin-top:-6px}.gjNamn{position:relative;flex:1;min-width:0;min-height:44px;display:grid;align-items:center}.gjTopp h2{font-size:23px;text-align:center}.gjTopp h2 span{color:#23783a;font-size:.8em}
.gjTopp .pil{flex:none;width:44px;height:44px;padding:0;display:grid;place-items:center}.gjTopp .pil:disabled{opacity:.25}
.gjNamn select{position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px;cursor:pointer}.gjNamn select:not([hidden])+h2::after{content:'▾';margin-left:6px;font-size:.8em}.gjNamn select:focus-visible+h2{outline:3px solid;border-radius:6px}
.gjHovud .main{width:100%;min-height:50px;margin-top:4px;font-size:19px}
.gjStart dialog>p{margin-top:10px;font-size:15px;text-align:center}.gjStart .gj ol{max-height:none}.gjStart .gj li{position:static;padding-block:5px}
@media(max-height:620px){.gjStart{padding-top:6px}.gjStart dialog{padding:10px 14px 12px}.gjStart .gj li{padding-block:2px}.gjStart dialog>p{margin-top:6px}.gjStart .gj ol{margin-top:4px}.gjHovud .main{min-height:44px}}
.gjF{position:relative;display:flex;gap:6px;margin:8px 0 0;overflow-x:auto;scrollbar-width:none}.gjF::-webkit-scrollbar{display:none}
.gjF button,#dlg .gjF button{flex:0 0 auto;min-height:38px;padding:4px 12px;font-size:15px;white-space:nowrap;background:none;color:inherit;box-shadow:inset 0 0 0 1.5px currentColor}.gjF button[aria-pressed=true],#dlg .gjF button[aria-pressed=true]{background:#f5bd3b;color:#22282f;box-shadow:none}
#tLev span{white-space:pre}#tLev[aria-pressed=true] span{display:none}#tLev[aria-pressed=true]::after{content:'▾';margin-left:7px}
#dlg .acts{display:flex;flex-wrap:wrap}#dlg .acts button{flex:1 1 40%;padding-inline:6px;font-size:15px}#dlg .acts .main:not(:has(+#gjOm:not([hidden]))){flex-basis:100%;font-size:16px}
#dlg .acts #gjUtan{flex-basis:100%;margin-top:-4px;background:none;color:inherit;box-shadow:none;text-decoration:underline;text-underline-offset:3px}`;document.head.append(stil);
  const d=document.createElement('dialog');d.id='gjD';d.setAttribute('aria-labelledby','gjT');d.innerHTML='<h2 id="gjT">Gjetordslista</h2><p></p><div class="gj"></div><p hidden>Vil du spele mot folk du kjenner? <a href="../#bygdelag">Lag eit bygdelag på framsida</a>.</p><button class="main">Lukk</button>';document.body.append(d);d.querySelector('button').onclick=()=>d.close();
  const rad=(i,e)=>{const t=new Date(e.w);return`<li${lik(e.n,vises?.meg)?' class="meg"':''}><i>${i}</i><b>${esc(e.n.slice(0,16))}</b><small>${t.getDate()}.${t.getMonth()+1}.${t.getFullYear()}</small><span>${klokke(e.t)}</span></li>`};
  const avsides=()=>fane()?L.nede?'<p>Får ikkje tak i bygdelaget no. Tidene dine blir sende seinare.</p>':'':delt?'':'<p>Førebels ser du berre tider frå denne eininga.</p>';
  function tegn(){
    if(kort)tegnKort();
    if(vises?.felt)return tegnFelt();
    if(!vises)return;const{el,o,meg,over,tid}=vises,l=liste(o);
    // Holdt ikke tiden, står spilleren under strek med sin egen tid
    const du=tid&&!l.some(e=>lik(e.n,meg)&&e.t===tid)?`<li class="meg"><i>–</i><b>Du</b><small></small><span>${klokke(tid)}</span></li>`:'';
    el.innerHTML=(over?.()||'')+faner()+(l.length||du?'<ol>'+l.map((e,i)=>rad(i+1,e)).join('')+du+'</ol>':fane()?'<p>Ingen i bygdelaget har tid her enno.</p>':'<p>Ingen har skaffa seg gjetord her enno. Lista er ledig.</p>')+avsides();visFane(el);if(over)framme(el);
  }
  // Er lista lenger enn vinnervinduet har plass til, rulles raden til spilleren midt fram når vinduet er åpent. Raden henger fast i kanten av lista (sticky) og må slippes løs mens plassen måles
  const framme=el=>requestAnimationFrame(()=>{const ol=el.querySelector('ol'),m=ol?.querySelector('.meg');if(!m)return;m.style.position='static';const y=m.offsetTop;m.style.position='';ol.scrollTop=y-(ol.clientHeight-m.offsetHeight)/2});
  // Tiden holder: hele lista med spillerens egen rad på rett plass, og feltet for kallenavn i den raden. I et bygdelag teller alle tidene
  function tegnFelt(){
    const{el,o,tid,felt,hva}=vises,iAlle=plassI(alle(o),tid);if(!iAlle&&!medLag())return ferdig(o,tid,hva);
    if(!iAlle&&!fane())L.vald=L.lag[0].k;
    const p=plass(o,tid),l=liste(o),nokkel=JSON.stringify([fane(),iAlle,l]);if(vises.nokkel===nokkel)return;vises.nokkel=nokkel;
    const aktiv=document.activeElement===felt.i;felt.t.textContent=`Du er nummer ${p} ${fane()?'i bygdelaget':'på lista'}${fane()&&iAlle?` og nummer ${iAlle} på Gjetordslista`:''}!`;felt.l.textContent=`Skriv kallenamnet ditt. Alle ${iAlle?'som spelar,':'i bygdelaget'} kan sjå det.`;felt.li.querySelector('i').textContent=p;
    felt.ol.innerHTML=l.slice(0,p-1).map((e,i)=>rad(i+1,e)).join('');felt.ol.append(felt.li);felt.ol.insertAdjacentHTML('beforeend',l.slice(p-1,fane()?99:maks-1).map((e,i)=>rad(p+1+i,e)).join(''));
    framme(felt.ol.parentNode);if(aktiv)felt.i.focus({preventScroll:true});
  }
  // «Ta denne på nytt» står ved siden av «Neste» når en øvingsoppgave er løst og navnet er på plass
  const omK=document.createElement('button');omK.id='gjOm';omK.textContent='Ta denne på nytt';omK.hidden=true;omK.onclick=()=>{omK.closest('dialog').close();document.getElementById('again').click()};
  // Så lenge spillet spør om kallenavn, fører «Neste» navnet som står i feltet, og knappen under går videre uten å føre verken navn eller tid
  const utan=document.createElement('button');utan.id='gjUtan';utan.hidden=true;
  // Fører tida på navnet i feltet. Er feltet tomt, blir ingenting ført
  function noter(){
    const{o,tid,hva,felt}=vises,n=felt.i.value.replace(/\s+/g,' ').trim().slice(0,16);if(!n)return false;
    const betre=liste(o).some(x=>lik(x.n,n)&&x.t<=tid);vises.felt=null;lagre(o,n,tid);ferdig(o,betre?0:tid,hva,n,betre?'<p>Du har alt ei betre tid her. Ho får stå.</p>':'');return true;
  }
  const ferdig=(o,tid,hva,meg=navn,tillegg='')=>{
    omK.hidden=o[0]==='d';utan.hidden=true;vises={el:vises.el,o,meg,tid,over(){
      const l=liste(o),mi=l.find(e=>lik(e.n,meg)),kom=!tid||mi?.t===tid?'':fane()?mi?'Du har alt ei betre tid. Ho får stå.':'':plass(o,tid)?'':`Du må under ${klokke(l.at(-1).t)} for å kome på lista.`;
      return`<h3>${medLag()?'Tidene på':'Gjetordslista for'} ${hva}</h3>${tillegg}${kom&&`<p>${kom}</p>`}`}};tegn()};
  // Startkortet er en åpen dialog. Så lenge den er der, står klokka i spillet, og brettet er uklart. «Start» står over lista, så knappen er i ro uansett hvor lang lista er
  const lag=document.createElement('div');lag.className='gjStart';const pil=(merke,d)=>`<button class="pil" aria-label="${merke}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></button>`;
  lag.innerHTML=`<dialog open aria-labelledby="gjS"><div class="gjHovud"><div class="gjTopp">${pil('Førre oppgåve','M15 5l-7 7 7 7')}<div class="gjNamn"><select aria-label="Vel oppgåve"></select><h2 id="gjS"></h2></div>${pil('Neste oppgåve','M9 5l7 7-7 7')}</div><button class="main"></button></div><p></p><div class="gj"></div></dialog>`;const[fyrre,neste,gaa]=lag.querySelectorAll('button'),valg=lag.querySelector('select'),lost=o=>loyste[o]||o[0]!=='d'&&mine[o]?.length;
  function tegnKort(){
    const{o,hva,ny,sek,tel=true,i,n,nk}=kort,f=fane(),l=liste(o),har=f&&L.svar(f),venter=f?!har&&!L.nede:teller?!svar[o]:!dbSvar,uten=f?!har&&L.nede:teller&&!venter&&!delt,nr=l.findIndex(e=>lik(e.n,navn))+1;
    lag.querySelector('h2').innerHTML=esc(hva)+(lost(o)?' <span role="img" aria-label="løyst">✓</span>':'');
    fyrre.hidden=neste.hidden=valg.hidden=!n;fyrre.disabled=!i;neste.disabled=i===n-1;
    // Tittelen er en velger, så spilleren kan hoppe rett til en oppgave. De løste har hake. Den tegnes bare på nytt når noe er endret, ellers lukkes den mens spilleren blar i den
    if(n){const namn=hva.replace(/\d+$/,''),h=Array.from({length:n},(_,j)=>`<option value="${j}">${esc(namn)+(j+1)}${nk&&lost(nk(j))?' ✓':''}</option>`).join('');if(valg.h!==h){valg.h=h;valg.innerHTML=h}valg.value=i}
    gaa.textContent=ny?'Start':`Hald fram frå ${klokke(sek)}`;
    const paa=f?'i bygdelaget':'på Gjetordslista',namnet=f?'bygdelaget':'Gjetordslista';
    lag.querySelector('p').textContent=!tel?'Tida di i dag er ført. No er det for moro.':nr?nr>1?`Du er nummer ${nr} ${paa}.`:`Du leier ${paa}.`:l.length?`${l[1]?'Desse':'Denne'} må du slå ${paa}:`:venter?`Hentar ${namnet} …`:uten?`Får ikkje tak i ${namnet} no.`:f?'Ingen i bygdelaget har tid her enno.':'Ingen står på Gjetordslista enno.';
    lag.querySelector('.gj').innerHTML=faner()+(l.length?'<ol>'+l.map((e,i)=>`<li${i===nr-1?' class="meg"':''}><i>${i+1}</i><b>${esc(e.n.slice(0,16))}</b><small></small><span>${klokke(e.t)}</span></li>`).join('')+'</ol>':'');
    visFane(lag);kort.el.style.minHeight='';kort.el.style.minHeight=lag.offsetHeight+'px'; // et lavt brett får plass til kortet, så det ikke ligger over knappene
  }
  const lukk=()=>{if(!kort)return;for(const x of kort.el.children)x.inert=false;lag.remove();kort.el.style.minHeight='';kort=null};
  // Har spilleren rullet ned på siden, rulles pilene og «Start» fram. Nettleseren skal ikke rulle tilbake ved omlasting
  const visKort=()=>lag.querySelector('.gjHovud').scrollIntoView({block:'nearest'});history.scrollRestoration='manual';
  // Får ikke brettet plass, ruller siden fram til det når spilleren går i gang
  const rull=()=>{if(document.getElementById('tools').getBoundingClientRect().bottom>innerHeight)scrollTo(0,document.getElementById('stat').getBoundingClientRect().top+scrollY-6)};
  let iSpel='';const tel=(h,o)=>window.Tel?.(h+(o[0]==='d'?'d':'')+'.'+spill); // iSpel: oppgaven som er i gang, så en løsning telles én gang i statistikken
  const iGang=()=>{const{el,byrja=rull,o,ny}=kort;iSpel=o;if(ny)tel('s',o);lukk();byrja();el.querySelector('canvas[tabindex]')?.focus({preventScroll:true})};
  gaa.onclick=iGang;fyrre.onclick=()=>kort.til(kort.i-1);neste.onclick=()=>kort.til(kort.i+1);valg.onchange=()=>kort.til(+valg.value);
  document.addEventListener('click',e=>{if(kort&&e.target.closest?.('#tools button'))iGang()},true); // trykker spilleren på en knapp under brettet, er han i gang
  const taImot=(o,r)=>{if(!Array.isArray(r.topp))throw 0;andre[o]=r.topp;maks=r.maks||5;delt=true};
  async function hent(o){
    if(!teller||Date.now()-(hentet[o]||0)<30e3)return;hentet[o]=Date.now();
    try{taImot(o,await(await fetch(teller+'?'+new URLSearchParams({spill,o}))).json())}catch{delt=false;delete hentet[o]}
    svar[o]=true;tegn();
  }
  // Fører en tid på lista hos Google. Kommer den ikke fram, får den merket u og blir sendt på nytt neste gang spillet åpnes
  async function send(o,e){
    e.u=1;skriv(KEY,mine);
    try{taImot(o,await(await fetch(teller+'?'+new URLSearchParams({spill,o,h:'tid',n:e.n,t:e.t}))).json());delete e.u;skriv(KEY,mine)}catch{delt=false}
    tegn();return!e.u;
  }
  if(teller)setTimeout(async()=>{for(const o in mine)for(const e of mine[o])if(e.u&&!await send(o,e))return},2500);
  async function lagre(o,n,t){
    const e={n,t,w:Date.now()};navn=n;skriv(NAVN,n);const held=plassI(alle(o),t);mine[o]=topp([...(mine[o]||[]),e]);
    const gml=Date.now()-60*864e5;for(const k in mine)if(k[0]==='d'&&mine[k].every(x=>x.w<gml))delete mine[k]; // gamle dagsbrett ryddes
    skriv(KEY,mine);L?.synkAlle();if(!held)return; // tida teller bare i bygdelaget
    if(teller)return send(o,e);
    try{if(db&&uid)await db.doc('tid/'+uid).set({l:mine,navn:n})}catch{delt=false;tegn()}
  }
  const klar=(async()=>{
    if(teller)return{};
    try{
      [db,uid]=await Promise.all([window.claude?.use?.('db'),window.claude?.use?.('user').then(u=>u?.id())]);if(!db){dbSvar=true;tegn();return{}}
      db.collection('tid').onSnapshot(q=>{andre={};for(const x of q.docs){const v=x.data(),l=v.l&&typeof v.l==='object'?v.l:{},eg=x.id===uid;
        if(eg&&!navn&&typeof v.navn==='string')navn=v.navn;
        for(const o in l)if(Array.isArray(l[o])){if(eg)mine[o]=topp([...(mine[o]||[]),...l[o]]);else(andre[o]??=[]).push(...l[o])}}
        skriv(KEY,mine);delt=dbSvar=true;tegn()},()=>{dbSvar=true;tegn()});
    }catch{dbSvar=true;tegn()}
    return{db,uid};
  })();
  // Fanene over lista, og alt som endrer seg i bygdelagene
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('.gjF button');if(!b)return;
    const gj=b.closest('.gj');L.vald=b.dataset.k;if(!fane())hent((kort&&lag.contains(b)?kort:vises).o);tegn();gj.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})});
  L?.lytt(()=>{navn=les(NAVN,navn);tegn()});window.Folg?.botn();
  const hentValgt=o=>fane()?L.hent():hent(o);
  // Lista på samlesiden lenker rett til en oppgave: sauesanking/#u=k0-15007. Spillet åpner den når inn er satt
  const inn=/^#u=([a-z][a-z0-9-]{1,20})$/.exec(location.hash)?.[1]||'';if(inn)history.replaceState(null,'',location.pathname+location.search);
  return{klokke,inn,hent:hentValgt,klar,lukk,get navn(){return navn},
    // Startkortet over brettet el (position:relative), når en oppgave åpnes eller spilleren vil bla. v: ny (ikke påbegynt), sek (klokka nå), tel (false når dagens alt er ført),
    // i, n, til(i) og nk(i), nøkkelen til oppgave i, for å velge mellom øvingsoppgavene, og byrja() i stedet for å rulle fram til brettet
    start(el,o,hva,v){
      const blar=kort?.el===el,fokus=!blar&&el.contains(document.activeElement);kort={el,o,hva,...v};
      if(!blar){for(const x of el.children)x.inert=true;el.append(lag)}
      tegnKort();visKort();
      if(fokus)gaa.focus({preventScroll:true});clearTimeout(vent);vent=setTimeout(()=>hentValgt(o),blar?300:0); // blar spilleren fort, hentes bare lista han stopper på
    },
    // Viser lista for en oppgave i et eget vindu
    vis(o,tittel){d.querySelector('h2').textContent=medLag()?'Tidene':'Gjetordslista';d.querySelector('p').textContent=tittel;d.querySelector('.gj+p').hidden=!L?.paa||medLag();vises={el:d.querySelector('.gj'),o,meg:navn};d.showModal();tegn();hentValgt(o)},
    // Etter en løst oppgave: hele lista, med spillerens plass. Holder tiden, spør spillet om kallenavn. t=0 betyr at tiden ikke teller.
    resultat(el,o,t,hva){
      if(iSpel===o){iSpel='';tel('l',o)}
      el.parentNode.querySelector('.rk')?.remove();if(o[0]==='d')el.insertAdjacentHTML('beforebegin',window.Rekke?.loyst(o)||'');
      el.classList.add('gj');vises={el};if(t){hent(o);if(fane())L.hent()}if(o[0]!=='d'){loyste[o]=1;skriv(KEY+'-loyst',loyste)}
      if(!omK.parentNode){
        const v=el.closest('dialog'),vidare=v.querySelector('.acts .main');vidare.after(omK,utan);v.addEventListener('close',()=>{if(!v.open){omK.hidden=utan.hidden=true;v.querySelector('.rk')?.remove()}});
        v.addEventListener('click',e=>{if(e.target.closest('.acts .main')&&vises?.felt?.i.isConnected)noter()},true); // før spillet selv går videre
        utan.onclick=()=>{vises=null;vidare.click()};
      }
      omK.hidden=utan.hidden=true;
      // Over boka: følg Valdresbok på Facebook. Spillet tegner #dBook på nytt hver gang, så kortet står bare når oppgaven er løst
      const bok=document.getElementById('dBook');bok?.querySelector('.fb')?.remove();if(!window.Folg?.trykt)bok?.insertAdjacentHTML('afterbegin',window.Folg?.kort(Object.keys(loyste).length+new Date().getDate())||'');
      if(!t)return ferdig(o,0,hva,navn,'<p>På dagens tel berre den første løysinga, og berre same dagen.</p>');
      if(!plassI(alle(o),t)){
        if(!medLag()&&navn){mine[o]=topp([...(mine[o]||[]),{n:navn,t,w:Date.now()}]);skriv(KEY,mine)} // tida huskes her, i tilfelle spilleren blir med i et bygdelag
        if(!medLag()||L.har(o,navn,t))return ferdig(o,t,hva);
      }
      el.innerHTML=`<form><h3></h3><label for="gjN"></label><ol></ol><button class="main">OK</button></form>`;
      const f=el.firstChild,li=document.createElement('li');li.className='meg';li.innerHTML=`<i></i><input id="gjN" maxlength="16" autocomplete="nickname" enterkeyhint="done" placeholder="Kallenamn"><span>${klokke(t)}</span>`;
      const i=li.querySelector('input');i.value=navn;vises={el,o,tid:t,hva,meg:'',felt:{t:f.querySelector('h3'),l:f.querySelector('label'),ol:f.querySelector('ol'),li,i}};utan.textContent='Ikkje registrer namn, gå '+(o[0]==='d'?'vidare':'til neste');utan.hidden=false;tegn();
      if(navn)setTimeout(()=>f.querySelector('button').focus({preventScroll:true}));
      f.onsubmit=e=>{e.preventDefault();if(!noter())i.focus()};
    }};
};

// Deling av resultatet. Spillet lager linjene om oppgaven, og her kommer en tørr replikk, utfordringen og lenka rett til samme brett.
// På telefonen åpnes delemenyen der. På PC, og der menyen ikke finnes, blir teksten kopiert.
window.Del=(()=>{
  // Replikkene må stemme for alle brett i spillet, og stå på egne bein for en som ikke har spilt
  const REPLIKK={
    rakfisk:['Naboen har opna vindauget att.','Lukta heldt seg innanfor kommunegrensa.','Tønna er tom. Jakka må brennast.'],
    blandevatn:['Bestemor har smakt på alt. Ho er her enno.','Kaffien er skild frå motorolja. Onkel merkar ingen skilnad.','Onkel har fått kjellarforbod.'],
    ved:['Naboen kom og målte. Han gjekk utan eit ord.','Stabelen min står. Naboen sin lener seg.','No kan vinteren berre kome.'],
    jordskifte:['Alle er like misnøgde. Slik ser rettferd ut.','Gjerdet står. Krangelen også.','Det tok berre nokre hundre år.'],
    uvener:['Ingen av kyrne helsar.','Kyrne er samde om éin ting: avstand.','Fred på stølen, i alle fall til mjølkinga.'],
    hytteko:['Alle kom fram. No manglar berre brøytinga.','Bilbergaren fekk ingenting å gjere.','Framme på hytta. Nøkkelen ligg heime.'],
    sauer:['Hunden vil ha betre løn.','Éin av sauene var ikkje min.','Alle er heime. Det har aldri skjedd før.'],
    mokk:['Jordet takkar. Hyttefolket klagar.','Kyrne har alt byrja på neste omgang.','Bestefar spør ikkje kvar gebisset låg.'],
    sjakk:['Kongen har gitt frå seg hytta.','Dei snakkar om meg på butikken.','Bonden vil ha æra for det.']};
  const meny=()=>!!navigator.share&&self===top&&matchMedia('(pointer:coarse)').matches;
  return{
    get namn(){return meny()?'Del resultatet':'Kopier resultatet'},
    // o: nøkkelen til oppgaven. Mottakeren får samme brett, og er dagens gått ut, får han det nye
    tekst(spill,o,linjer,url){const l=REPLIKK[spill]||[],i=[...o].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7);return[...linjer,l[i%l.length],'Greier du det raskare?',url+'#u='+o].filter(Boolean).join('\n')},
    async send(knapp,tekst,spill){
      const talt=()=>window.Tel?.('del.'+spill);
      if(meny())try{await navigator.share({text:tekst});return talt()}catch(e){if(e?.name==='AbortError')return} // lukket menyen uten å dele
      try{await navigator.clipboard.writeText(tekst);knapp.textContent='Kopiert';talt()}catch{knapp.textContent='Fekk ikkje kopiert'}
    }};
})();

// Spør før spilleren mister noe. «Nei» er den trygge knappen, og den som er valgt når vinduet åpner.
window.Sikker=(tekst,ja)=>{
  let d=document.getElementById('sikD');
  if(!d){d=document.createElement('dialog');d.id='sikD';d.setAttribute('aria-labelledby','sikT');d.innerHTML='<h2 id="sikT">Er du sikker?</h2><p></p><div class="acts"><button class="main">Nei, hald fram</button><button>Ja, start på nytt</button></div>';document.body.append(d)}
  const[nei,jaK]=d.querySelectorAll('button');d.querySelector('p').textContent=tekst;
  nei.onclick=()=>d.close();jaK.onclick=()=>{d.close();ja()};d.showModal();
};

// Legger spillet g under oppgavenøkkelen o. Beholder de 20 siste som er påbegynt, og bare dagens av dagsoppgavene.
window.huskOppgave=(lager,o,g,idag)=>{
  delete lager[o];for(const k in lager)if(k[0]==='d'&&k!=='d'+idag||!lager[k].sec)delete lager[k];
  const l=Object.keys(lager);if(l.length>19)delete lager[l[0]];lager[o]=g;
};
