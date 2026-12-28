/* Felles for alle spillene (kopier fila til hver spillmappe ved endring): Gjetordslista, «Er du sikker?» og påbegynte oppgaver.

   Gjetordslista viser de fem beste tidene for hver oppgave.
   En rad er {n: kallenavn, t: sekunder, w: når (ms)}. Et kallenavn står bare én gang per oppgave, med sin beste tid.
   Lagres i nettleseren, og deles gjennom databasen hos Claude eller gjennom skriptet hos Google når spillet ligger på bygdemoro.no. */

// Adressen til skriptet (teller.gs i mappa rakfisk-ut, ligger hos script.google.com). Tom alle andre steder, så prøvespill ikke havner på lista.
window.TELLER_URL=/(^|\.)bygdemoro\.no$/.test(location.hostname)?'https://script.google.com/macros/s/AKfycbwexIGA0HtRvzStUYHEL94_z9m4KcoHWOB97R_r9f1G1EaenoeWFnuBWZsIYRahg-f-/exec':'';

window.Gjetord=function({spill,teller=window.TELLER_URL}){
  const KEY='gjetord-'+spill,NAVN='valdres-kallenavn',MND=['januar','februar','mars','april','mai','juni','juli','august','september','oktober','november','desember'];
  const les=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},skriv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
  let mine=les(KEY,{}),navn=les(NAVN,''),andre={},delt=false,db=null,uid=null,vises=null; // vises: lista som står på skjermen nå
  const klokke=s=>{const h=Math.floor(s/3600),m=Math.floor(s/60)%60,q=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+q:m+':'+q};
  const ok=e=>e&&typeof e.n==='string'&&e.n.trim()&&e.t>0&&e.t<360000&&e.w>0;
  const topp=l=>{const sett=new Set;return l.filter(ok).sort((a,b)=>a.t-b.t||a.w-b.w).filter(e=>{const k=e.n.toLowerCase();return !sett.has(k)&&sett.add(k)}).slice(0,5)};
  const liste=o=>topp([...(mine[o]||[]),...(andre[o]||[])]);
  const plass=(o,t)=>{const l=liste(o),i=l.findIndex(e=>t<e.t);return i>=0?i+1:l.length<5?l.length+1:0};
  const stil=document.createElement('style');stil.textContent=`
.gj ol{list-style:none;margin:10px 0 0;padding:0}
.gj li{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:0 8px;align-items:baseline;padding:7px 8px;border-top:1px solid rgba(60,40,20,.2)}
.gj li.meg{background:rgba(245,189,59,.45);border-radius:6px}
.gj li b{overflow-wrap:anywhere}.gj li i{font:400 18px var(--slab,Georgia,serif)}.gj li span{font-weight:700;font-variant-numeric:tabular-nums}.gj li small{grid-column:2/4;font-size:14px}
.gj h3{font-size:20px;margin-top:14px}.gj p{margin:8px 0 0}
.gj form{margin-top:12px;padding:12px;border-radius:10px;background:rgba(245,189,59,.35)}
.gj label{font-weight:700;display:block}.gj form div{display:flex;gap:8px;margin-top:6px}
.gj input{flex:1;min-width:0;font:600 16px Bitter,Georgia,serif;height:44px;padding:0 10px;border:2px solid #4a3a2a;border-radius:8px;background:#fff;color:#22282f}
.gj form small{display:block;margin-top:6px;font-size:14px}
.gj form button{min-width:72px}
#gjD p{margin-top:8px}#gjD button{width:100%;margin-top:14px}`;document.head.append(stil);
  const d=document.createElement('dialog');d.id='gjD';d.setAttribute('aria-labelledby','gjT');d.innerHTML='<h2 id="gjT">Gjetordslista</h2><p></p><div class="gj"></div><button class="main">Lukk</button>';document.body.append(d);d.querySelector('button').onclick=()=>d.close();
  const rader=(o,meg)=>{const l=liste(o);return(l.length?'<ol>'+l.map((e,i)=>{const t=new Date(e.w);return`<li class="${meg&&e.n===meg?'meg':''}"><i>${i+1}</i><b>${esc(e.n.slice(0,16))}</b><span>${klokke(e.t)}</span><small>${t.getDate()}. ${MND[t.getMonth()]} ${t.getFullYear()}</small></li>`}).join('')+'</ol>':'<p>Ingen har skaffa seg gjetord her enno. Lista er ledig.</p>')+(delt?'':'<p>Førebels ser du berre tider frå denne eininga.</p>')};
  const tegn=()=>{if(vises)vises.el.innerHTML=(vises.topp||'')+rader(vises.o,vises.meg)};
  async function hent(o){
    if(!teller)return;
    try{const r=await(await fetch(teller+'?'+new URLSearchParams({spill,o}))).json();if(Array.isArray(r.topp)){andre[o]=r.topp;delt=true;tegn()}}catch{}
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
      [db,uid]=await Promise.all([window.claude?.use?.('db'),window.claude?.use?.('user').then(u=>u?.id())]);if(!db)return{};
      db.collection('tid').onSnapshot(q=>{andre={};for(const x of q.docs){const v=x.data(),l=v.l&&typeof v.l==='object'?v.l:{},eg=x.id===uid;
        if(eg&&!navn&&typeof v.navn==='string')navn=v.navn;
        for(const o in l)if(Array.isArray(l[o])){if(eg)mine[o]=topp([...(mine[o]||[]),...l[o]]);else(andre[o]??=[]).push(...l[o])}}
        skriv(KEY,mine);delt=true;tegn()},()=>{});
    }catch{}
    return{db,uid};
  })();
  return{klokke,liste,plass,hent,klar,get navn(){return navn},
    // Viser lista for en oppgave i et eget vindu
    vis(o,tittel){d.querySelector('p').textContent=tittel;vises={el:d.querySelector('.gj'),o,meg:navn};tegn();hent(o);d.showModal()},
    // Etter en løst oppgave: spør om kallenavn hvis tiden holder, ellers vises bare lista. t=0 betyr at tiden ikke teller.
    resultat(el,o,t,hva){
      el.classList.add('gj');vises={el,o,meg:'',topp:'<h3>Gjetordslista</h3>'};const p=t?plass(o,t):0;tegn();if(!p)return;
      vises=null;el.innerHTML=`<form><label for="gjN">Du er nummer ${p} på Gjetordslista for ${hva}! Kva skal det stå?</label><div><input id="gjN" maxlength="16" autocomplete="nickname" enterkeyhint="done" placeholder="Kallenamn"><button class="main">OK</button></div><small>Alle som spelar, kan sjå namnet du skriv.</small></form>`;
      const i=el.querySelector('input');i.value=navn;if(navn)setTimeout(()=>el.querySelector('form button')?.focus({preventScroll:true}));
      el.querySelector('form').onsubmit=e=>{e.preventDefault();const n=i.value.replace(/\s+/g,' ').trim().slice(0,16);if(!n){i.focus();return}
        vises={el,o,meg:n,topp:'<h3>Gjetordslista</h3>'};lagre(o,n,t);tegn();if(!liste(o).some(x=>x.n===n&&x.t===t))vises.topp+='<p>Du har alt ei betre tid her. Ho får stå.</p>',tegn()};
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
