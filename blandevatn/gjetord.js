/* Felles for alle spillene (kopier fila til hver spillmappe ved endring): Gjetordslista, «Er du sikker?» og påbegynte oppgaver.

   Gjetordslista viser de fem beste tidene for hver oppgave: på startkortet over brettet, i vinnervinduet og bak knappen øverst.
   En rad er {n: kallenavn, t: sekunder, w: når (ms)}. Et kallenavn står bare én gang per oppgave, med sin beste tid.
   Lagres i nettleseren, og deles gjennom databasen hos Claude eller gjennom skriptet hos Google når spillet ligger på bygdemoro.no. */

// Adressen til skriptet (teller.gs i mappa rakfisk-ut, ligger hos script.google.com). Tom alle andre steder, så prøvespill ikke havner på lista.
window.TELLER_URL=/(^|\.)bygdemoro\.no$/.test(location.hostname)?'https://script.google.com/macros/s/AKfycbwexIGA0HtRvzStUYHEL94_z9m4KcoHWOB97R_r9f1G1EaenoeWFnuBWZsIYRahg-f-/exec':'';

window.Gjetord=function({spill,teller=window.TELLER_URL}){
  const KEY='gjetord-'+spill,NAVN='valdres-kallenavn';
  const les=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},skriv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
  // vises: lista som står på skjermen nå. kort: startkortet som ligger over brettet. hentet: når lista til en oppgave sist ble hentet. svar: om vi har fått svar på den
  let mine=les(KEY,{}),navn=les(NAVN,''),andre={},delt=false,db=null,uid=null,vises=null,kort=null,hentet={},svar={},dbSvar=!!teller||!window.claude?.use;
  const klokke=s=>{const h=Math.floor(s/3600),m=Math.floor(s/60)%60,q=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+q:m+':'+q};
  const ok=e=>e&&typeof e.n==='string'&&e.n.trim()&&e.t>0&&e.t<360000&&e.w>0,lik=(a,b)=>!!a&&!!b&&a.toLowerCase()===b.toLowerCase();
  const topp=l=>{const sett=new Set;return l.filter(ok).sort((a,b)=>a.t-b.t||a.w-b.w).filter(e=>{const k=e.n.toLowerCase();return !sett.has(k)&&sett.add(k)}).slice(0,5)};
  const liste=o=>topp([...(mine[o]||[]),...(andre[o]||[])]);
  const plass=(o,t)=>{const l=liste(o),i=l.findIndex(e=>t<e.t);return i>=0?i+1:l.length<5?l.length+1:0};
  const stil=document.createElement('style');stil.textContent=`
.gj ol{list-style:none;margin:8px 0 0;padding:0}
.gj li{display:grid;grid-template-columns:20px minmax(0,1fr) auto auto;gap:0 10px;align-items:baseline;padding:6px 8px;border-top:1px solid rgba(60,40,20,.2)}
.gj li.meg{background:rgba(245,189,59,.5);border-radius:6px}
.gj li b{overflow-wrap:anywhere}.gj li i{font:400 17px var(--slab,Georgia,serif)}.gj li small{font-size:14px}.gj li span{font-weight:700;font-variant-numeric:tabular-nums}
.gj li.tom b{font-weight:400;opacity:.75}
.gj h3{font-size:20px;margin-top:14px}.gj p{margin:6px 0 0}
.gj label{display:block;margin-top:4px;font-size:15px;line-height:1.35}
.gj input{grid-column:2/4;width:100%;min-width:0;font:700 16px Bitter,Georgia,serif;height:40px;padding:0 8px;border:2px solid #4a3a2a;border-radius:8px;background:#fff;color:#22282f}
.gj form li.meg{align-items:center}
.gj form button{width:100%;margin-top:10px}
dialog:has(#gjN) .acts .main{background:none;color:inherit;box-shadow:inset 0 0 0 2px currentColor}
#gjD p{margin-top:8px}#gjD button{width:100%;margin-top:14px}
.gjStart{position:absolute;top:0;left:0;right:0;min-height:100%;z-index:1;display:grid;place-items:start center;padding:12px;background:rgba(20,20,20,.88)}
@supports (backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px)){.gjStart{background:rgba(20,20,20,.22);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}}
.gjStart dialog{position:relative;inset:auto;margin:0;width:min(320px,100%);max-height:none;padding:16px;box-shadow:0 6px 22px rgba(0,0,0,.35)}
.gjStart h2{font-size:24px}.gjStart dialog>p{margin-top:4px;font-size:15px}
.gjStart button{width:100%;min-height:50px;margin-top:12px;font-size:19px}
@media(max-height:620px){.gjStart{padding-top:6px}.gjStart dialog{padding:10px 14px 12px}.gjStart li{padding-block:2px}.gjStart h2{font-size:21px}.gjStart dialog>p{margin-top:0}.gjStart ol{margin-top:4px}.gjStart button{min-height:44px;margin-top:8px}}`;document.head.append(stil);
  const d=document.createElement('dialog');d.id='gjD';d.setAttribute('aria-labelledby','gjT');d.innerHTML='<h2 id="gjT">Gjetordslista</h2><p></p><div class="gj"></div><button class="main">Lukk</button>';document.body.append(d);d.querySelector('button').onclick=()=>d.close();
  const rad=(i,e)=>{const t=new Date(e.w);return`<li${lik(e.n,vises?.meg)?' class="meg"':''}><i>${i}</i><b>${esc(e.n.slice(0,16))}</b><small>${t.getDate()}.${t.getMonth()+1}.${t.getFullYear()}</small><span>${klokke(e.t)}</span></li>`};
  const avsides=()=>delt?'':'<p>Førebels ser du berre tider frå denne eininga.</p>';
  function tegn(){
    if(kort)tegnKort();
    if(vises?.felt)return tegnFelt();
    if(!vises)return;const{el,o,meg,over='',tid}=vises,l=liste(o);
    // Holdt ikke tiden, står spilleren under strek med sin egen tid
    const du=tid&&!l.some(e=>lik(e.n,meg)&&e.t===tid)?`<li class="meg"><i>–</i><b>Du</b><small></small><span>${klokke(tid)}</span></li>`:'';
    el.innerHTML=over+(l.length||du?'<ol>'+l.map((e,i)=>rad(i+1,e)).join('')+du+'</ol>':'<p>Ingen har skaffa seg gjetord her enno. Lista er ledig.</p>')+avsides();
  }
  // Tiden holder: hele lista med spillerens egen rad på rett plass, og feltet for kallenavn i den raden
  function tegnFelt(){
    const{el,o,tid,felt,hva}=vises,p=plass(o,tid),l=liste(o),nokkel=JSON.stringify(l);if(vises.nokkel===nokkel)return;vises.nokkel=nokkel;
    if(!p)return ferdig(o,tid,hva);
    const aktiv=document.activeElement===felt.i;felt.t.textContent=`Du er nummer ${p} på lista!`;felt.li.querySelector('i').textContent=p;
    felt.ol.innerHTML=l.slice(0,p-1).map((e,i)=>rad(i+1,e)).join('');felt.ol.append(felt.li);felt.ol.insertAdjacentHTML('beforeend',l.slice(p-1,4).map((e,i)=>rad(p+1+i,e)).join(''));
    if(aktiv)felt.i.focus({preventScroll:true});
  }
  const ferdig=(o,tid,hva,meg=navn,tillegg='')=>{const l=liste(o);vises={el:vises.el,o,meg,tid,over:`<h3>Gjetordslista for ${hva}</h3>${tillegg}${tid&&!plass(o,tid)&&!l.some(e=>lik(e.n,meg)&&e.t===tid)?`<p>Du må under ${klokke(l[4].t)} for å kome på lista.</p>`:''}`};tegn()};
  // Startkortet er en åpen dialog. Så lenge den er der, står klokka i spillet, og brettet er uklart
  const lag=document.createElement('div');lag.className='gjStart';lag.innerHTML='<dialog open aria-labelledby="gjS"><h2 id="gjS"></h2><p></p><div class="gj"></div><button class="main">Start</button></dialog>';
  function tegnKort(){
    const{o,hva,tel}=kort,l=liste(o),venter=teller?!svar[o]:!dbSvar,uten=teller&&!venter&&!delt,tom=venter||uten?'…':'Ledig';
    lag.querySelector('h2').textContent=hva;
    lag.querySelector('p').textContent=!tel?'Tida di i dag er ført. No er det for moro.':lik(l[0]?.n,navn)?'Du leier på Gjetordslista.':l.length?(l[1]?'Desse':'Denne')+' må du slå på Gjetordslista:':venter?'Hentar Gjetordslista …':uten?'Får ikkje tak i Gjetordslista no.':'Ingen står på Gjetordslista enno.';
    lag.querySelector('.gj').innerHTML='<ol>'+[0,1,2,3,4].map(i=>l[i]?`<li${lik(l[i].n,navn)?' class="meg"':''}><i>${i+1}</i><b>${esc(l[i].n.slice(0,16))}</b><small></small><span>${klokke(l[i].t)}</span></li>`:`<li class="tom"><i>${i+1}</i><b>${tom}</b></li>`).join('')+'</ol>';
  }
  const lukk=()=>{if(!kort)return;for(const x of kort.el.children)x.inert=false;lag.remove();kort=null};
  lag.querySelector('button').onclick=()=>{const b=kort?.el.querySelector('canvas[tabindex]');lukk();b?.focus({preventScroll:true})};
  document.addEventListener('click',e=>{if(kort&&e.target.closest?.('#tools button'))lukk()},true); // trykker spilleren på en knapp under brettet, er han i gang
  async function hent(o){
    if(!teller||Date.now()-(hentet[o]||0)<30e3)return;hentet[o]=Date.now();
    try{const r=await(await fetch(teller+'?'+new URLSearchParams({spill,o}))).json();if(!Array.isArray(r.topp))throw 0;andre[o]=r.topp;delt=true}catch{delt=false;delete hentet[o]}
    svar[o]=true;tegn();
  }
  async function lagre(o,n,t){
    const e={n,t,w:Date.now()};navn=n;skriv(NAVN,n);mine[o]=topp([...(mine[o]||[]),e]);
    const gml=Date.now()-60*864e5;for(const k in mine)if(k[0]==='d'&&mine[k].every(x=>x.w<gml))delete mine[k]; // gamle dagsbrett ryddes
    skriv(KEY,mine);
    try{if(teller){const r=await(await fetch(teller+'?'+new URLSearchParams({spill,o,h:'tid',n,t}))).json();if(Array.isArray(r.topp)){andre[o]=r.topp;delt=true;tegn()}}
      else if(db&&uid)await db.doc('tid/'+uid).set({l:mine,navn:n})}catch{delt=false;tegn()}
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
  return{klokke,liste,plass,hent,klar,get navn(){return navn},
    // Kalles når en oppgave åpnes. el er brettet (position:relative). Er oppgaven ny, ligger startkortet over til spilleren trykker «Start». tel=false: dagens er alt ført
    start(el,o,hva,ny,tel=true){
      lukk();hent(o);if(!ny)return;const fokus=el.contains(document.activeElement);
      kort={el,o,hva,tel};for(const x of el.children)x.inert=true;el.append(lag);tegnKort();if(fokus)lag.querySelector('button').focus({preventScroll:true});
    },
    // Viser lista for en oppgave i et eget vindu
    vis(o,tittel){d.querySelector('p').textContent=tittel;vises={el:d.querySelector('.gj'),o,meg:navn};tegn();hent(o);d.showModal()},
    // Etter en løst oppgave: hele lista, med spillerens plass. Holder tiden, spør spillet om kallenavn. t=0 betyr at tiden ikke teller.
    resultat(el,o,t,hva){
      el.classList.add('gj');vises={el};if(t)hent(o);
      if(!t)return ferdig(o,0,hva,navn,'<p>På dagens tel berre den første løysinga, og berre same dagen.</p>');
      if(!plass(o,t))return ferdig(o,t,hva);
      el.innerHTML=`<form><h3></h3><label for="gjN">Skriv kallenamnet ditt. Alle som spelar, kan sjå det.</label><ol></ol><button class="main">OK</button></form>`;
      const f=el.firstChild,li=document.createElement('li');li.className='meg';li.innerHTML=`<i></i><input id="gjN" maxlength="16" autocomplete="nickname" enterkeyhint="done" placeholder="Kallenamn"><span>${klokke(t)}</span>`;
      const i=li.querySelector('input');i.value=navn;vises={el,o,tid:t,hva,meg:'',felt:{t:f.querySelector('h3'),ol:f.querySelector('ol'),li,i}};tegn();
      if(navn)setTimeout(()=>f.querySelector('button').focus({preventScroll:true}));
      f.onsubmit=e=>{e.preventDefault();const n=i.value.replace(/\s+/g,' ').trim().slice(0,16);if(!n){i.focus();return}
        const betre=liste(o).some(x=>lik(x.n,n)&&x.t<=t);lagre(o,n,t);ferdig(o,betre?0:t,hva,n,betre?'<p>Du har alt ei betre tid her. Ho får stå.</p>':'')};
    }};
};

// Spør før spilleren mister noe. «Nei» er den trygge knappen, og den som er valgt når vinduet åpner.
window.Sikker=(tekst,ja)=>{
  let d=document.getElementById('sikD');
  if(!d){d=document.createElement('dialog');d.id='sikD';d.setAttribute('aria-labelledby','sikT');d.innerHTML='<h2 id="sikT">Er du sikker?</h2><p></p><div class="acts"><button class="main">Nei, hald fram</button><button>Ja, start på nytt</button></div>';document.body.append(d)}
  const[nei,jaK]=d.querySelectorAll('button');d.querySelector('p').textContent=tekst;
  nei.onclick=()=>d.close();jaK.onclick=()=>{d.close();ja()};d.showModal();
};

// Legger det påbegynte spillet g under oppgavenøkkelen o. Beholder de 20 siste, og bare dagens av dagsoppgavene.
window.huskOppgave=(lager,o,g,idag)=>{
  delete lager[o];for(const k in lager)if(k[0]==='d'&&k!=='d'+idag)delete lager[k];
  const l=Object.keys(lager);if(l.length>19)delete lager[l[0]];lager[o]=g;
};
