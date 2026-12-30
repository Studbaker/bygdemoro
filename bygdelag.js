/* Bygdelag på samlesiden: lage et lag, invitere med QR-kode, SMS eller e-post, og bli med. Den som driver siden, kan også bla i listene til alle lagene.
   Tidene kommer fra lag.js, navnet på oppgavene fra oppgaver.js og QR-koden fra qr.js. All tekst til spillerne er på nynorsk.
   Spilleren sender SMS og e-post selv, fra sin egen telefon eller PC. Siden ser verken numre eller adresser.
   Lenka til et lag er https://bygdemoro.no/#lag=<kode>&g=<navnet på laget>. Det som står etter #, blir aldri sendt til nettstedet. */
{
const NETT='https://bygdemoro.no/',L=Lag(),boks=document.getElementById('bygdelag'),NAMN={},KJEND=k=>!!NAMN[k]||OPPGAVER[k.split('|')[0]]&&/\|d\d{8}$/.test(k);let heile=false,valt=L.vald||L.lag[0]?.k||'',hilsen='',D;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),rens=s=>String(s||'').replace(/\s+/g,' ').trim(),lik=(a,b)=>!!a&&!!b&&a.toLowerCase()===b.toLowerCase();
const klokke=s=>{const h=Math.floor(s/3600),m=Math.floor(s/60)%60,q=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+q:m+':'+q};
const og=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' og '+l.at(-1),mobil=matchMedia('(pointer:coarse)').matches,IAPP=navigator.standalone===true,laget=k=>L.lag.find(x=>x.k===k),iDag=()=>(d=>d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate())(new Date);
for(const s in OPPGAVER)for(const st in OPPGAVER[s].l)OPPGAVER[s].l[st].forEach((o,i)=>NAMN[s+'|'+o]=st+' '+(i+1));
const REKKJE=Object.keys(NAMN); // nøklene i samme rekkefølge som i spillene

// ---------- Ruta på samlesiden ----------
function tegn(){
  if(!L.paa)return;boks.hidden=false;
  if(!laget(valt))valt=L.vald||L.lag[0]?.k||'';const x=laget(valt),jeg=L.navn();
  if(!x){boks.firstElementChild.innerHTML=`<div class="bl"><div><h2>Bygdelag</h2><p>Laget får si eiga liste i alle spela.</p></div>
<ol class="steg"><li>Lag eit lag, og gje det eit namn.</li><li>Inviter med QR, SMS eller e-post.</li><li>Spel, og sjå kven som er raskast.</li></ol>
<div><button class="btn" data-gjer="nytt">Lag eit bygdelag</button>${IAPP?'<p class="valg"><button data-gjer="lim">Har du fått ein invitasjon? Lim inn lenka her</button></p>':'<p class="lite">Har du fått ein invitasjon? Skann koden eller trykk på lenka, så er du med.</p>'}</div></div>`;return}
  const t=L.tavle(valt,KJEND),namn=esc(x.n),eg=t.findIndex(m=>lik(m.n,jeg)),nr=t.length<8||heile?t.map((_,i)=>i):[0,1,2,3,Math.max(4,eg)]; // et stort lag vises kort til spilleren vil se alle
  boks.firstElementChild.innerHTML=`<div class="bl"><div><h2>${L.lag.length>1?'Bygdelaga dine':'Bygdelag'}</h2>
${hilsen&&`<p class="hilsen" role="status">${esc(hilsen)}</p>`}
${L.lag.length>1?`<div class="faner" role="group" aria-label="Vel bygdelag">${L.lag.map(l=>`<button data-gjer="vel" data-k="${l.k}" aria-pressed="${l.k===valt}">${esc(l.n)}</button>`).join('')}</div>`:`<h3>${namn}</h3>`}
${tavla(t,nr,eg)}${nr.length<t.length?`<p class="valg"><button data-gjer="heile">Vis alle ${t.length} i laget</button></p>`:''}
${L.nede?'<p class="lite">Får ikkje tak i bygdelaget no. Tidene dine blir sende seinare.</p>':''}</div>
<div class="gjer">${t.some(m=>m.loyst)?'':'<p>Ingen i laget har løyst noko enno. Vel eit spel lenger nede, så kjem tida di på lista.</p>'}
<button class="btn" data-gjer="inviter">Inviter til ${namn}</button><p class="lite">${t.length<2?'Du er åleine i laget enno. ':''}Du kan bruke QR-kode, SMS eller e-post.</p>
<p class="valg"><button data-gjer="nytt">Lag eit bygdelag til</button>${IAPP?'<button data-gjer="lim">Lim inn ein invitasjon</button>':''}<button data-gjer="ut">Gå ut av ${namn}</button></p></div></div>`;
}
// Medlemmene i et lag. t er lagtavla, nr plassene som skal vises, og eg plassen til spilleren
const tavla=(t,nr,eg)=>`<table><thead><tr><th scope="col" colspan="2">Medlem</th><th scope="col">Raskast på</th><th scope="col">Har løyst</th></tr></thead><tbody>${nr.map(i=>`<tr${i===eg?' class="meg"':''}><td>${i+1}</td><th scope="row">${esc(t[i].n)}</th><td>${t[i].forst}</td><td>${t[i].loyst}</td></tr>`).join('')}</tbody></table>`;

// ---------- For den som driver siden ----------
// Knappen på statistikksiden åpner /?lister. Ligger nøkkelen til statistikken i nettleseren, kommer alle lagene fram her, med tidene i hvert spill. Skriptet sjekker nøkkelen. Alle andre ser bare ruta over
async function alleLaga(){
  let N='';try{N=/[?&]lister\b/.test(location.search)&&localStorage.getItem('bygdemoro-statistikk')||''}catch{}if(!N)return;
  boks.insertAdjacentHTML('afterend','<section id="lister"><div class="in"><div class="bl"><h2>Listene til bygdelaga</h2><p>Berre du ser dette, fordi du kom frå statistikken.</p><p class="svar" role="status">Hentar laga …</p><p class="valg"><a href="statistikk/">Tilbake til statistikken</a></p></div></div></section>');
  const s=document.getElementById('lister'),svar=s.querySelector('.svar'),hent=async p=>(await fetch(LAG_URL+'?'+new URLSearchParams(p))).json(),NEDE='Får ikkje tak i bygdelaga no. Last sida på nytt om litt.';let l,sist=0;s.scrollIntoView();
  try{l=(await hent({h:'alle',nokkel:N})).lag}catch{svar.textContent=NEDE;return}
  if(!l){s.remove();return} // nøkkelen stemmer ikke
  if(!l.length){svar.textContent='Ingen har laga eit bygdelag enno.';return}
  svar.outerHTML=`<label>Vel bygdelag<select>${l.map((x,i)=>`<option value="${i}">${esc(x.navn)} (${x.m.length})</option>`).join('')}</select></label><p class="lite">${l.length>1?`Det er ${l.length} bygdelag. Det som sist var i bruk, står øvst.`:'Det er eitt bygdelag.'}</p><div class="svar"></div>`;
  const vel=s.querySelector('select'),flate=s.querySelector('.svar'),vis=async()=>{
    const x=l[vel.value],nr=++sist;let r;flate.innerHTML='<p role="status">Hentar tidene …</p>';try{r=await hent({lag:x.kode})}catch{}if(nr!==sist)return;if(!r?.t){flate.innerHTML=`<p role="status">${NEDE}</p>`;return}
    const t=L.tavle(r,KJEND),jeg=L.navn(),d=new Date(Date.UTC(2026,0,1+x.brukt));
    flate.innerHTML=tavla(t,t.map((_,i)=>i),t.findIndex(m=>lik(m.n,jeg)))+(x.brukt?`<p class="lite">Sist i bruk ${d.getUTCDate()}.${d.getUTCMonth()+1}.${d.getUTCFullYear()}.</p>`:'')+(listene(r,jeg)||'<p>Ingen i laget har løyst noko enno.</p>')};
  vel.onchange=vis;vis();
}
// Tidene i et lag, spill for spill
const listene=(r,jeg)=>Object.keys(OPPGAVER).map(s=>{const o=OPPGAVER[s],l=[...Object.keys(r.t).filter(k=>k.startsWith(s+'|d')&&KJEND(k)).sort().reverse(),...REKKJE.filter(k=>r.t[k]&&k.startsWith(s+'|'))];if(!l.length)return'';
  return`<details data-s="${s}"><summary><b>${o.namn}</b> <span>${l.length} ${l.length===1?'liste':'lister'}</span></summary><div class="lister">${l.map(k=>{
    const q=k.split('|')[1],dag=q[0]==='d'?+q.slice(1):0,tittel=dag?dag===iDag()?o.dag:`${o.dag} ${dag%100}.${Math.floor(dag/100)%100}.`:NAMN[k];
    return`<div><h4>${dag&&dag!==iDag()?esc(tittel):`<a href="${o.sti}/#u=${q}">${esc(tittel)}</a>`}</h4><ol>${L.rader(r,k).map((x,i)=>`<li${lik(x.n,jeg)?' class="meg"':''}><i>${i+1}</i><b>${esc(x.n)}</b><span>${klokke(x.t)}</span></li>`).join('')}</ol></div>`}).join('')}</div></details>`}).join('');

// ---------- Vinduene ----------
function vindu(html){
  if(!D){D=document.createElement('dialog');D.id='blD';D.setAttribute('aria-labelledby','blT');document.body.append(D);D.addEventListener('click',e=>{if(e.target.closest('[data-lukk]'))D.close()});D.addEventListener('close',()=>{clearInterval(D.vakt);tegn()})}
  D.innerHTML=html;if(!D.open)D.showModal();D.scrollTop=0;return s=>D.querySelector(s);
}
const FEIL={fullt:'Bygdelaget er fullt. Det er plass til 40.',plass:'Det er ikkje plass til fleire bygdelag akkurat no. Prøv att i morgon.'};
const lite='<p class="lite">Alle i laget kan sjå kallenamnet og tidene dine.</p><p class="feil" role="alert"></p>',namnefelt=()=>`<label>Kva skal vi kalle deg?<input name="n" maxlength="16" required autocomplete="nickname" enterkeyhint="done" placeholder="Kallenamn" value="${esc(L.navn())}"></label>`;
// Skriptet kan bruke noen sekunder. Kommer det ikke noe svar, går vi videre, og laget blir ført når nettet er tilbake
const bli=(k,g,n)=>Promise.race([L.bli(k,g,n),new Promise(f=>setTimeout(f,6000,{k}))]);

function nytt(){
  const $=vindu(`<h2 id="blT">Lag eit bygdelag</h2><form><label>Kva skal laget heite?<input name="g" maxlength="24" required autocomplete="off" enterkeyhint="next" placeholder="Til dømes Hyttenaboane"></label>${namnefelt()}${lite}<button class="btn">Lag laget</button><button type="button" data-lukk>Avbryt</button></form>`),f=$('form');
  f.onsubmit=async e=>{e.preventDefault();const g=rens(f.g.value),n=rens(f.n.value);if(!g)return f.g.focus();if(!n)return f.n.focus();
    const b=$('.btn');b.disabled=true;b.textContent='Lagar laget …';const r=await bli(L.kode(),g,n);if(r.feil){b.disabled=false;b.textContent='Lag laget';$('.feil').textContent=FEIL[r.feil]||'Det gjekk ikkje. Prøv att.';return}
    valt=r.k;hilsen='';tegn();inviter(true)};
}

function inviter(nytt){
  const x=laget(valt),adr=NETT+'#lag='+x.k+'&g='+encodeURIComponent(x.n),tekst=`Bli med i bygdelaget «${x.n}» på Bygdemoro, så ser vi kven som er raskast:`,ios=/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  const $=vindu(`<h2 id="blT">${nytt?'Laget er klart!':`Inviter til ${esc(x.n)}`}</h2>${nytt?`<p>No kan du invitere folk til ${esc(x.n)}.</p>`:''}
<h3>Sit de saman?</h3><p>Be dei opne kameraet på telefonen og halde det over koden. Så trykkjer dei på lenka som kjem opp.</p><div class="qr" role="img" aria-label="QR-kode med lenka til bygdelaget">${QR(adr)}</div><p id="blNye" role="status"></p>
<h3>Er dei ein annan stad?</h3>
${mobil?`<a class="btn" id="blSms" href="sms:${ios?'&':'?'}body=${encodeURIComponent(tekst+' '+adr)}">Send SMS</a><p class="lite">Meldinga er ferdig skriven. Du vel berre kven som skal få henne.</p>`:''}
<form><label>E-post til<input type="email" name="til" required autocomplete="off" autocapitalize="off" enterkeyhint="go" placeholder="namn@epost.no"></label><button class="btn">Send e-post</button></form><p class="lite">E-posten opnar seg ferdig skriven, og du trykkjer på send. Vi lagrar ikkje adressa.</p>
<p class="to"><button id="blDel">${navigator.share&&mobil?'Andre måtar':'Kopier lenka'}</button><button data-lukk>${nytt?'Ferdig':'Lukk'}</button></p>`);
  $('form').onsubmit=e=>{e.preventDefault();const til=e.target.til.value.trim().replace(/[^\w.+@-]/g,encodeURIComponent);location.href=`mailto:${til}?subject=${encodeURIComponent(`Bli med i bygdelaget «${x.n}»`)}&body=${encodeURIComponent(`Hei!\n\n${tekst}\n\n${adr}\n\nTrykk på lenka og vel eit kallenamn, så er du med. Spela er gratis.\n\nHelsing ${L.navn()}`)}`};
  $('#blDel').onclick=async()=>{const b=$('#blDel');try{if(navigator.share&&mobil)return await navigator.share({title:'Bygdemoro',text:tekst,url:adr})}catch(e){if(e.name==='AbortError')return}
    try{await navigator.clipboard.writeText(tekst+' '+adr);b.textContent='Kopiert. Lim ho inn i ei melding'}catch{b.textContent='Fekk ikkje kopiert'}};
  // Mens koden står på skjermen, ser vi etter nye medlemmer
  const med=()=>L.full(x.k).m.map(n=>n.toLowerCase()),kjende=new Set(med()),nye=[],start=Date.now();let sist=start;clearInterval(D.vakt);
  D.vakt=setInterval(async()=>{const no=Date.now();if(document.hidden||no-sist<(no-start<18e4?0:3e4)||no-start>18e5)return;sist=no;await L.hent(x.k,true);if(!D.open||!$('#blNye'))return;
    for(const n of L.full(x.k).m)if(!kjende.has(n.toLowerCase())){kjende.add(n.toLowerCase());nye.push(n)}if(nye.length)$('#blNye').textContent=`${og(nye)} er med!`},5000);
}

function bliMed(k,g){
  const $=vindu(`<h2 id="blT">Bli med i bygdelaget «${esc(g)}»?</h2><p id="blHvem">Laget har si eiga liste i alle spela på Bygdemoro, så de ser kven som er raskast. Det er gratis.</p><form>${namnefelt()}${lite}<button class="btn">Bli med</button><button type="button" data-nei>Nei takk</button></form>`),f=$('form');
  let spurt='';const henta=L.hent(k,true).then(()=>{const m=(L.svar(k)?.m||[]).filter(n=>n!=='-');if(m.length&&$('#blHvem'))$('#blHvem').insertAdjacentHTML('beforebegin',`<p><b>Med no: ${esc(og(m.length>6?[...m.slice(0,5),m.length-5+' til']:m))}</b></p>`)});
  $('[data-nei]').onclick=()=>{history.replaceState(null,'',location.pathname+location.search);D.close()};
  f.onsubmit=async e=>{e.preventDefault();const n=rens(f.n.value),b=$('.btn');if(!n)return f.n.focus();b.disabled=true;b.textContent='Eit lite augneblink …';
    const attende=t=>{b.disabled=false;b.textContent='Bli med';$('.feil').textContent=t};await Promise.race([henta,new Promise(f=>setTimeout(f,4000))]);
    if(spurt!==n.toLowerCase()&&(L.svar(k)?.m||[]).some(m=>lik(m,n))){spurt=n.toLowerCase();attende(`Det er alt ein ${n} i laget. Er det deg, trykkjer du på «Bli med» ein gong til. Elles må du velje eit anna namn.`);return}
    const r=await bli(k,g,n);if(r.feil)return attende(FEIL[r.feil]||'Det gjekk ikkje. Prøv att.');
    valt=k;hilsen=`Du er med i ${laget(k).n}! Vel eit spel lenger nede, så kjem tida di på lista.`;D.close();boks.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
}

// Appen på iPhone har sitt eget lager, og en lenke åpner seg i Safari og ikke her. Derfor kan invitasjonen limes inn
function lim(){
  const $=vindu(`<h2 id="blT">Lim inn invitasjonen</h2><form><label>Kopier lenka du har fått, og lim ho inn her<input name="l" required autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="https://bygdemoro.no/#lag="></label><p class="feil" role="alert"></p><button class="btn">Hald fram</button><button type="button" data-lukk>Avbryt</button></form>`),f=$('form');
  f.onsubmit=e=>{e.preventDefault();if(!inn(/#\S+/.exec(f.l.value)?.[0]))$('.feil').textContent='Dette er ikkje ein invitasjon til eit bygdelag. Kopier heile lenka.'};
}

function gaaUt(){
  const x=laget(valt),$=vindu(`<h2 id="blT">Er du sikker?</h2><p>Du går ut av ${esc(x.n)}, og tidene dine forsvinn frå lista til laget. Vil du inn att, må du opne ein invitasjon på nytt.</p><p class="feil" role="alert"></p><p class="to"><button class="btn" data-lukk>Nei, bli verande</button><button id="blUt">Ja, gå ut</button></p>`);
  $('#blUt').onclick=async()=>{const b=$('#blUt');b.disabled=true;b.textContent='Går ut …';if(!await L.ut(x.k)){b.disabled=false;b.textContent='Ja, gå ut';$('.feil').textContent='Får ikkje tak i bygdelaget no. Prøv att litt seinare.';return}valt='';hilsen='';if(/^#lag=/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);D.close()};
}

// Åpner invitasjonen som står i en adresse. Er han alt med, viser vi laget
function inn(h=location.hash){const p=new URLSearchParams(String(h).slice(1)),k=p.get('lag')||'';if(!/^[a-z0-9]{8}$/.test(k))return false;if(laget(k)){L.vald=valt=k;D?.close();tegn();boks.scrollIntoView()}else bliMed(k,rens(p.get('g')).slice(0,24)||'Bygdelaget');return true}

if(!L.paa)document.getElementById('saman').remove(); // toppen av siden nevner ikke bygdelag når de ikke finnes
else{
  boks.onclick=e=>{const b=e.target.closest('[data-gjer]');if(!b)return;({nytt,lim,inviter:()=>inviter(),ut:gaaUt,heile(){heile=true;tegn()},vel(){L.vald=valt=b.dataset.k;hilsen='';heile=false;tegn();boks.querySelector('.faner [aria-pressed=true]').focus({preventScroll:true})}})[b.dataset.gjer]()};
  L.lytt(()=>{if(!D?.open)tegn()});tegn();if(valt)L.hent(valt,true);if(location.hash==='#bygdelag')boks.scrollIntoView();
  inn();alleLaga();addEventListener('hashchange',()=>inn());document.addEventListener('visibilitychange',()=>{if(!document.hidden&&valt)L.hent(valt)});
}
}
