/* Felles ramme for de nye spillene på Bygdemoro: faner, styrker, klokke, beskjeder, råd, Gjetordslista, lyd, bøker og lagring.
   Kopier fila til hver spillmappe ved endring. lag.js og gjetord.js må være lastet først. All tekst til spillerne er på nynorsk.
   Spel(o) får et objekt med tekster, brett og funksjoner fra spillet, og gir tilbake verktøyene (F) spillet trenger:
     lag(def,s,st)  setter opp brettet. st er lagret tilstand, eller null
     tilstand()     det som må lagres for å fortsette senere
     ferdig()       er oppgaven løst?
     plan(bredde)   regner ut mål for lerretene, og teikn() tegner
     rad()          råd fra bestemor: {t:tekst, gratis:true hvis rådet ikke skal koste noe}. Uten denne har spillet ingen Bestemor-knapp
     knappar        egne knapper: {id,t:innhold,fn,av():slått av?,tekst()}. Med oppe:true og namn står knappen ved klokka i stedet for under brettet
     opning()       det som står i beskjeden når oppgaven begynner, i stedet for start[styrke]. Kan utelates
     flytta         {nummer:nøkkel} for brett som er flyttet til en annen styrke, men har med seg nøkkelen med tidene på Gjetordslista. Kan utelates
     vunne()        {t:overskrift, p:tekst, del:linje i delt resultat, bok:nummer, bilde:lerret} */
window.Spel=function(o){
  const SHARE_URL='https://bygdemoro.no/'+o.mappe+'/';
  const BOOKS=[
   {id:'stemmen-sa-snu',t:'Stemmen sa snu',s:'Fem tonar bak øyret, og verda har fått ein kant.',
    ark:'https://www.ark.no/produkt/stemmen-sa-snu-9788284516745',norli:'https://www.norli.no/boker/skjonnlitteratur/romaner/stemmen-sa-snu-9788284516745'},
   {id:'hytteforeningen',t:'Hytteforeningen som erklærte seg selvstendig',s:'Fjorten hytter. Éin veg. Null brøyting.',
    ark:'https://www.ark.no/produkt/hytteforeningen-som-erklaerte-seg-selvstendig-9788284517155',norli:'https://www.norli.no/boker/skjonnlitteratur/romaner/hytteforeningen-som-erklaerte-seg-selvstendig-9788284517155'},
   {id:'en-sekk-rug',t:'Én sekk rug',s:'Usamde sidan 1740. No med felles rådhus.',
    ark:'https://www.ark.no/produkt/en-sekk-rug-9788284517940',norli:'https://www.norli.no/boker/skjonnlitteratur/romaner/en-sekk-rug-9788284517940'}];
  const MND=['januar','februar','mars','april','mai','juni','juli','august','september','oktober','november','desember'];
  const $=i=>document.getElementById(i),KEY=o.id+'-1',STR=o.styrkar;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
  const bookHTML=(b,h)=>`<div class="book"><img src="img/${b.id}.jpg" alt="Omslaget til ${esc(b.t)}"><div><h3>${esc(h||b.t)}</h3><p>${h?`<b>${esc(b.t)}.</b> `:''}${esc(b.s)}</p><div class="links"><a href="https://valdresbok.no/" target="_blank" rel="noopener">Valdresbok.no</a><a href="${b.ark}" target="_blank" rel="noopener">Ark</a><a href="${b.norli}" target="_blank" rel="noopener">Norli</a></div></div></div>`;
  const knappar=oppe=>(o.knappar||[]).filter(k=>!!k.oppe===oppe).map(k=>`<button id="${k.id}"${k.namn?` aria-label="${k.namn}" title="${k.namn}"`:''}>${k.t}</button>`).join('');
  document.body.innerHTML=`<main id="game">
  <a id="hjem" href="../">Bygdemoro, alle spela</a>
  <header><h1>${o.namn}</h1><nav><button id="hsBtn">Gjetordslista</button><button id="snd"></button></nav></header>
  <div id="tabs"><button id="tDay">${o.dagNamn}</button><button id="tLev"></button></div>
  <div id="str" role="group" aria-label="Vel styrke"></div>
  <div id="stat"><b id="tid">0:00</b><span id="n"></span><span id="h"></span>${knappar(true)}</div>
  <div id="say"><p id="line" aria-live="polite"></p></div>
  <div id="brett"></div>
  <div id="tools">${o.rad?'<button id="hint"></button>':''}${knappar(false)}<button id="again">Start på nytt</button></div>
  <p id="reglar"><b>Slik gjer du:</b> ${o.reglar}</p>
</main>
<section id="books"><div><h2>Bøker frå same bygda</h2><p style="margin-top:8px;max-width:60ch">Spelet er gratis. Det blir betalt av folk som kjøper bygdehumor-romanane til Erik Eggum. ${o.bokTekst}</p><div class="shelf">${BOOKS.map(b=>bookHTML(b)).join('')}</div></div></section>
<footer>Laga i Valdres av Erik Eggum. ${o.fot} <a href="https://valdresbok.no/" target="_blank" rel="noopener">valdresbok.no</a></footer>
<dialog id="dlg" aria-labelledby="dT"><div id="dBilde"></div><h2 id="dT"></h2><p id="dP"></p><div id="gj"></div>
  <div class="acts"><button id="dMain" class="main"></button><button id="dShare"></button><button id="dClose">${o.attendeKnapp}</button></div><div id="dBook"></div></dialog>`;
  const st=document.createElement('style');st.textContent='#reglar{margin:14px 16px 0;font-size:15px;line-height:1.45}';document.head.append(st);

  // ---------- Tilstand ----------
  let A={s:0,at:[0,0,0,0],sound:true,done:{},streak:0,last:0,cur:null,paa:{}},G,fast=false,ac;
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(A))}catch{}};
  const day=()=>{const d=new Date;return d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()};
  const dayTxt=k=>k%100+'. '+MND[Math.floor(k/100)%100-1];
  const dagNr=k=>Math.round(Date.UTC(Math.floor(k/1e4),Math.floor(k/100)%100-1,k%100)/864e5);
  // Dagens oppgave er sterk eller livsfarleg annenhver dag. o.par flytter takten, så ikke alle spill er like harde samme dag
  const dagStr=k=>(dagNr(k)+(o.par||0))%2?2:3;
  const brettet=g=>{if(g.mode==='day'){const s=dagStr(g.key),l=o.dag[s-2];return[s,l[Math.floor(dagNr(g.key)/2)%l.length]]}const l=o.liste[g.s];return[g.s,l[g.i%l.length]]};
  const oppg=(g=G)=>{if(g.mode==='day')return'd'+g.key;const[s,d]=brettet(g),n=Array.isArray(d)?d[0]:d;return o.flytta?.[n]||'k'+s+'-'+n};
  const oppgNavn=()=>G.mode==='day'?o.dagNamn+', '+dayTxt(G.key):STR[G.s]+' '+(G.i+1);
  const stopp=()=>G.over||G.slutt;
  let bag={};const pick=(k,l)=>{if(!bag[k]?.length)bag[k]=l.map((_,i)=>i).sort(()=>Math.random()-.5);return l[bag[k].pop()]};
  // En beskjed står til neste trykk. Er den fast (oppskrift eller råd), står den til et trekk er gjort.
  const say=(t,f=false)=>{$('line').textContent=t;fast=f},tier=trekk=>{if(trekk||!fast)say('')};
  const gjet=Gjetord({spill:o.id}),clock=gjet.klokke;
  function tone(f,g,t,type='sine',v=.13,at=0){if(!A.sound)return;try{ac??=new(window.AudioContext||window.webkitAudioContext);ac.resume();const q=ac.createOscillator(),a=ac.createGain(),w=ac.currentTime+at;q.type=type;q.frequency.setValueAtTime(f,w);q.frequency.exponentialRampToValueAtTime(g,w+t);a.gain.setValueAtTime(v,w);a.gain.exponentialRampToValueAtTime(.001,w+t);q.connect(a).connect(ac.destination);q.start(w);q.stop(w+t)}catch{}}

  // Påbegynte oppgaver (A.paa) ligger klare når spilleren kommer tilbake. Er oppgaven tapt, begynner den på nytt, men klokka går videre.
  const forfra=g=>({...g,st:null,n:0,sec:g.vunne?0:g.sec,hints:g.vunne?0:g.hints,tips:'',over:false,vunne:false,slutt:false});
  const fortsett=ny=>{const g=A.paa[oppg(ny)];return!g||g.v!==ny.v?ny:{...(g.over?forfra(g):g),i:ny.i}}; // brettet kan ha fått et annet nummer i lista
  const igjen=()=>start(G.mode,forfra(G),true);
  // Startkortet med Gjetordslista. Her blar spilleren mellom øvingsoppgavene, tar dem på nytt eller går videre der han slapp
  const kort=()=>gjet.start($('brett'),oppg(),G.mode==='day'?o.dagNamn:oppgNavn(),{ny:!G.sec&&!G.n,sek:G.sec,tel:!(G.mode==='day'&&A.done[G.key]),...(G.mode==='lev'&&{i:G.i,n:o.liste[G.s].length,nk:i=>oppg({mode:'lev',s:G.s,i}),til(i){A.at[G.s]=i;start('lev')}})});
  // rett: et nytt forsøk mens klokka går, så startkortet hoppes over
  function start(mode,keep,rett){
    const key=day();G=keep||fortsett({v:o.v,mode,s:A.s,i:A.at[A.s],key,st:null,n:0,sec:0,hints:0,over:false});A.cur=G;if(G.mode==='lev'){A.s=G.s;A.at[G.s]=G.i}huskOppgave(A.paa,oppg(),G,key);
    const[s,def]=brettet(G);F.s=s;F.G=G;o.lag(def,s,G.st);o.plan($('brett').clientWidth||360);
    if(G.st&&(G.sec||G.n))say(o.attende);else if(G.mode==='day')say(`${o.dagNamn}, ${dayTxt(G.key)}. ${o.opning?o.opning():`Alle får ${o.same}.`}`);else if(s===0&&G.i===0)say(o.oppskrift,true);else say(o.opning?o.opning():o.start[s]);
    ui();save();if(o.ferdig()){gjet.lukk();seier()}else if(rett&&G.sec)gjet.lukk();else kort();
  }
  function ui(){
    const[s]=brettet(G);
    $('tDay').setAttribute('aria-pressed',G.mode==='day');$('tLev').setAttribute('aria-pressed',G.mode!=='day');$('tLev').innerHTML='<span>Øving: </span>'+STR[A.s]+' '+(A.at[A.s]+1);
    $('str').hidden=G.mode==='day';$('str').innerHTML=STR.map((t,i)=>`<button data-i="${i}" aria-pressed="${i===G.s}">${t}</button>`).join('');
    $('tid').textContent=clock(G.sec);const[a,b]=o.stat();$('n').textContent=a;$('h').textContent=(G.mode==='day'&&b?STR[s]+'. ':G.mode==='day'?STR[s]:'')+b;
    if(o.rad){$('hint').textContent=s>1?`Bestemor (${Math.max(0,3-G.hints)})`:'Bestemor';$('hint').disabled=stopp()||s>1&&G.hints>=3}
    for(const k of o.knappar||[]){if(k.av)$(k.id).disabled=k.av();if(k.tekst)$(k.id).textContent=k.tekst()}
    $('snd').textContent=A.sound?'Lyd på':'Lyd av';$('snd').setAttribute('aria-pressed',A.sound);o.teikn();
  }
  // ---------- Slutten på en oppgave ----------
  let act,shareTxt='';
  const visD=(h,p,knapp,fn,del,bok)=>{$('dT').textContent=h;$('dP').textContent=p;$('dMain').textContent=knapp;act=fn;$('dShare').hidden=!del;$('dShare').textContent='Kopier resultatet';shareTxt=del||'';$('dBook').innerHTML=bok;$('gj').innerHTML='';$('dBilde').innerHTML='';if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0};
  function seier(){
    delete A.paa[oppg()];G.over=G.vunne=true;const dag=G.mode==='day',tid=dag&&(A.done[G.key]||G.key!==day())?0:Math.max(1,G.sec);
    if(dag&&!A.done[G.key]){A.done={[G.key]:G.sec};A.streak=dagNr(G.key)-dagNr(A.last||20000101)===1?A.streak+1:1;A.last=G.key}
    if(!dag&&A.s===G.s&&A.at[G.s]===G.i)A.at[G.s]=(G.i+1)%o.liste[G.s].length;
    save();ui();[523,659,784,1047].forEach((f,i)=>tone(f,f*1.01,.3,'sine',.13,i*.13));
    const v=o.vunne(),bi=v.bok??(dag?G.key:G.i)%3;
    visD(v.t,`${v.p}${o.rad&&G.hints?` Bestemor hjelpte deg ${G.hints===1?'éin gong':G.hints+' gonger'}.`:''}${dag&&A.streak>1?` ${A.streak} dagar på rad.`:''}${dag?' '+o.iMorgon:''}`,dag?o.ovKnapp:o.nesteKnapp,()=>start('lev'),
      `${o.namn}, ${dag?o.dagNamn.toLowerCase()+' '+dayTxt(G.key)+', '+STR[F.s].toLowerCase():oppgNavn()}\n${v.del} på ${clock(G.sec)}${o.rad&&G.hints?'\n👵 × '+G.hints:''}\n${SHARE_URL}`,bookHTML(BOOKS[bi],o.bokwin[bi]));
    if(v.bilde)$('dBilde').append(v.bilde);
    gjet.resultat($('gj'),oppg(),tid,dag?o.dagNamn.toLowerCase():oppgNavn());gjet.hent(oppg({mode:'lev',s:A.s,i:A.at[A.s]})); // lista til neste oppgave er klar når spilleren går videre
  }
  const F={calm,tone,say,tier,pick,clock,$,get fast(){return fast},stopp,ui,pause(){if(!stopp()&&!$('brett').querySelector('.gjStart')){this.lagre();kort()}}, // startkortet dekker brettet, og klokka står
   
    // Et trekk er gjort: beskjeden forsvinner, tilstanden lagres, og spillet avsluttes når oppgaven er løst
    trekk(n=1,vent=600){G.n+=n;G.st=o.tilstand();if(o.ferdig()&&!stopp()){G.slutt=true;const g=G;setTimeout(()=>{if(G===g)seier()},calm?0:vent)}ui();save()},
    lagre(){if(!stopp()){G.st=o.tilstand();save()}},
    tapt(t,p,knapp,bok){G.over=true;ui();save();tone(300,70,.6,'sawtooth',.07);visD(t,p+' Klokka går vidare når du prøver att.',knapp,igjen,'',bookHTML(BOOKS[G.i%3],bok))}};

  // ---------- Knapper ----------
  if(o.rad)$('hint').onclick=()=>{if(stopp()||F.s>1&&G.hints>=3)return;const r=o.rad();if(!r)return;say(r.t,true);if(!r.gratis&&G.tips!==G.n+'|'+r.t){G.hints++;G.sec+=30;G.tips=G.n+'|'+r.t}ui();save()}; // samme råd to ganger koster bare én gang
  $('again').onclick=()=>{if(G.slutt&&!G.over)return;if(G.over)igjen();else if(G.st&&G.n)Sikker(o.sikker,igjen);else say(o.urort)}; // etter siste trekk må seieren få komme først
  $('snd').onclick=()=>{A.sound=!A.sound;save();ui()};
  $('tDay').onclick=()=>{if(G.mode!=='day'||G.key!==day())start('day')};$('tLev').onclick=()=>{if(G.mode!=='lev'||G.over)start('lev');else if(!stopp())kort()};
  $('str').onclick=e=>{const q=e.target.closest('button');if(q){A.s=+q.dataset.i;start('lev');$('str').children[A.s].focus({preventScroll:true})}};
  $('hsBtn').onclick=()=>gjet.vis(oppg(),oppgNavn()+(o.rad?'. Kvart råd frå bestemor kostar 30 sekund.':''));
  for(const k of o.knappar||[])$(k.id).onclick=()=>{if(!stopp()||k.alltid){k.fn();ui()}};
  $('dMain').onclick=()=>{$('dlg').close();act()};$('dClose').onclick=()=>$('dlg').close();
  $('dlg').addEventListener('close',()=>{if(G.over&&!G.vunne)igjen()});
  $('dShare').onclick=async()=>{try{await navigator.clipboard.writeText(shareTxt);$('dShare').textContent='Kopiert'}catch{$('dShare').textContent='Fekk ikkje kopiert'}};
  if(window.claude||/claude/.test(location.hostname)){$('hjem').href='https://claude.ai/artifact/TqDAsRLuXTzwmsVrieYexL';$('hjem').target='_blank'}
  setInterval(()=>{if(!stopp()&&!document.hidden&&!document.querySelector('dialog[open]')){G.sec++;$('tid').textContent=clock(G.sec);if(G.sec%5===0)save()}},1000);
  addEventListener('pagehide',()=>F.lagre());
  // Kalles når spillet er klart (o kan da bruke F)
  F.byrja=()=>{
    try{const s=JSON.parse(localStorage.getItem(KEY));if(s)A={...A,...s}}catch{}
    // Listene på samlesiden lenker rett til en oppgave
    const dit=u=>u==='d'+day()?(start('day'),true):o.liste.some((l,s)=>l.some((_,i)=>oppg({mode:'lev',s,i})===u&&(A.s=s,A.at[s]=i,start('lev'),true)));
    const c=A.cur;if(!gjet.inn||!dit(gjet.inn))c&&c.v===o.v&&!c.over&&A.paa[oppg(c)]&&(c.mode!=='day'||c.key===day())?start(c.mode,c):start('lev');
    let W=$('brett').clientWidth;new ResizeObserver(()=>{const w=$('brett').clientWidth;if(w&&w!==W){W=w;o.plan(w);o.teikn()}}).observe($('brett'));
  };
  // Lerret med riktig oppløsning. set(w,h) gir størrelsen i punkter
  F.lerret=(merke)=>{const c=document.createElement('canvas'),x=c.getContext('2d');if(merke){c.tabIndex=0;c.setAttribute('role','application');c.setAttribute('aria-label',merke)}else c.setAttribute('aria-hidden','true');$('brett').append(c);
    return{c,x,set(w,h){const p=Math.min(2.5,devicePixelRatio||1);c.width=Math.round(w*p);c.height=Math.round(h*p);c.style.height=h+'px';x.setTransform(p,0,0,p,0,0)},pos(e){const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}}};
  F.rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  return F;
};
