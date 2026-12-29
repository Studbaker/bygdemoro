// Knappen «Last ned som Excel» på statistikksiden: lager filen i nettleseren, uten bibliotek, med fanene Lag, Spillere og Besøk.
// Navn på lag og spillere kan skrives av hvem som helst. De lagres som ren tekst (inlineStr), så de aldri blir til formler.
window.Regneark=(()=>{
  const LISTE='https://script.google.com/macros/s/AKfycby8jQ-JPkkdS6SVs9u9Sc3oqA_QkUEGFcj1JP5TK0E_GiHATAft9MnRe0jhnXMAHI5Q/exec'; // samme adresse som TELLER_URL i gjetord.js
  const START=46023; // et regneark lagrer en dato som et tall, og 1. januar 2026 er 46023. Skriptene for lag og liste teller dager derfra
  // ---------- Innholdet ----------
  const hent=async(url,nokkel)=>{try{return await(await fetch(url+'?h=alle&nokkel='+encodeURIComponent(nokkel),{signal:AbortSignal.timeout(40000)})).json()}catch{return{}}};
  const dato=n=>n?START+n:'',serie=k=>Date.UTC(+k.slice(1,5),k.slice(5,7)-1,+k.slice(7))/864e5+25569;
  // Hvert kallenavn står én gang, uansett store og små bokstaver. En tid som bare er ført i bygdelaget, mangler på Gjetordslista, så det høyeste tallet gjelder
  function spillere(navn,lag){
    const folk=new Map,legg=(n,antall,dag,l)=>{const k=n.toLowerCase(),p=folk.get(k)||{n,antall:0,dag:0,lag:new Set};folk.set(k,p);p.antall=Math.max(p.antall,antall);p.dag=Math.max(p.dag,dag);if(l)p.lag.add(l)};
    for(const[n,a,d]of navn)legg(n,a,d);for(const l of lag)for(const[n,a,d]of l.m)legg(n,a,d,l.navn);
    return[...folk.values()].sort((a,b)=>b.antall-a.antall||a.n.localeCompare(b.n,'nb')).map(p=>[p.n,p.antall,dato(p.dag),[...p.lag].join(', ')]);
  }
  // Én rad per dag, nyeste øverst. Dager som er slått sammen til måneder i statistikken, får én rad per måned
  function besok({dager,idag}){
    const tall=d=>[/^b$/,/^sd?\./,/^ld?\./,/^k\.(ark|norli|valdresbok)/,/^k\.facebook$/].map(m=>Object.keys(d||{}).reduce((s,k)=>s+(m.test(k)?d[k]:0),0)),ut=[];
    const n=new Map(Object.keys(dager).filter(k=>k[0]==='d').map(k=>[serie(k),k]));if(n.size)for(let i=serie(idag);i>=Math.min(...n.keys());i--)ut.push([i,...tall(dager[n.get(i)])]);
    for(const k of Object.keys(dager).filter(k=>k[0]==='m').sort().reverse())ut.push([new Date(Date.UTC(+k.slice(1,5),k.slice(5)-1)).toLocaleDateString('nb-NO',{month:'long',year:'numeric',timeZone:'UTC'}),...tall(dager[k])]);
    return ut;
  }
  // ---------- Filen: et zip-arkiv med XML ----------
  const X=s=>String(s).replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'').replace(/[&<>"]/g,c=>`&#${c.charCodeAt()};`); // tegn som ikke er lov i XML, ville ødelagt hele filen
  const NS='http://schemas.openxmlformats.org/',HODE='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  function fane({hode,rader,dato,bredde,merknad}){
    const tall=hode.map((_,i)=>i!==dato&&typeof rader[0]?.[i]==='number'),stil=(i,r)=>r>1?i===dato?2:0:i>=hode.length?0:i===dato?4:tall[i]?3:1;
    const celle=(v,i,r)=>v===''?'':`<c r="${String.fromCharCode(65+i)}${r}" s="${stil(i,r)}"`+(typeof v==='number'?`><v>${v}</v>`:` t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is>`)+'</c>';
    return`${HODE}<worksheet xmlns="${NS}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${hode.map((_,i)=>`<col min="${i+1}" max="${i+1}" width="${bredde[i]}" customWidth="1"/>`).join('')}</cols><sheetData>${[[...hode,'',merknad],...rader].map((l,r)=>`<row r="${r+1}">${l.map((v,i)=>celle(v,i,r+1)).join('')}</row>`).join('')}</sheetData></worksheet>`;
  }
  function bok(faner){
    const rel=(id,type,maal)=>`<Relationship Id="rId${id}" Type="${NS}officeDocument/2006/relationships/${type}" Target="${maal}"/>`,skriv='application/vnd.openxmlformats-officedocument.spreadsheetml.',relasjoner=x=>`${HODE}<Relationships xmlns="${NS}package/2006/relationships">${x}</Relationships>`;
    return zip([
      ['[Content_Types].xml',`${HODE}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${skriv}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${skriv}styles+xml"/>${faner.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${skriv}worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels',relasjoner(rel(1,'officeDocument','xl/workbook.xml'))],
      ['xl/workbook.xml',`${HODE}<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${faner.map((f,i)=>`<sheet name="${X(f.navn)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels',relasjoner(faner.map((_,i)=>rel(i+1,'worksheet',`worksheets/sheet${i+1}.xml`)).join('')+rel(faner.length+1,'styles','styles.xml'))],
      // Stiler: 0 vanlig, 1 overskrift, 2 dato, 3 overskrift over tall, 4 overskrift over dato
      ['xl/styles.xml',`${HODE}<styleSheet xmlns="${NS}spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\.mm\\.yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" indent="1"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" indent="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...faner.map((f,i)=>[`xl/worksheets/sheet${i+1}.xml`,fane(f)])]);
  }
  const CRC=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?n>>>1^0xEDB88320:n>>>1;return n});
  function zip(filer){ // uten komprimering
    const kode=new TextEncoder,ut=[],katalog=[];let pos=0;
    const hode=(n,...felt)=>{const d=new DataView(new ArrayBuffer(n));for(const[p,b,v]of felt)b===4?d.setUint32(p,v,true):d.setUint16(p,v,true);return d};
    for(const[navn,tekst]of filer){
      const n=kode.encode(navn),d=kode.encode(tekst);let c=-1;for(const x of d)c=CRC[(c^x)&255]^c>>>8;c=~c>>>0;
      const felles=p=>[[p,2,20],[p+8,2,0x21],[p+10,4,c],[p+14,4,d.length],[p+18,4,d.length],[p+22,2,n.length]]; // versjon, dato (1980), kontrollsum, størrelser
      ut.push(hode(30,[0,4,0x04034b50],...felles(4)),n,d);katalog.push(hode(46,[0,4,0x02014b50],[4,2,20],...felles(6),[42,4,pos]),n);pos+=30+n.length+d.length;
    }
    return new Blob([...ut,...katalog,hode(22,[0,4,0x06054b50],[8,2,filer.length],[10,2,filer.length],[12,4,katalog.reduce((s,x)=>s+x.byteLength,0)],[16,4,pos])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  // ---------- Knappen ----------
  return async function lastNed(statistikk,nokkel){
    const[a,b]=await Promise.all([hent(window.LAG_URL,nokkel),hent(LISTE,nokkel)]),lag=a.lag,navn=b.navn,naa=new Date,mangler=[];
    if(!lag)mangler.push('Bygdelagene svarte ikke, så fanen Lag er tom.');
    if(!navn)mangler.push(b.feil==='spill'?'Spillere viser bare dem som er med i et lag, til Gjetordslista får det nye skriptet.':'Gjetordslista svarte ikke, så noen spillere mangler.');
    const tid='Hentet '+naa.toLocaleDateString('nb-NO',{day:'2-digit',month:'2-digit',year:'numeric'})+' kl. '+naa.toLocaleTimeString('nb-NO',{hour:'2-digit',minute:'2-digit'}).replace(':','.');
    const fil=bok([
      {navn:'Lag',hode:['Lag','Navn','Spill utført','Sist spilt','Lagkode'],dato:3,bredde:[28,20,13,13,12],merknad:[tid,...mangler.filter(m=>/^Bygdelagene/.test(m))].join('. '),rader:(lag||[]).flatMap(l=>l.m.map(m=>[l.navn,m[0],m[1],dato(m[2]),l.kode]))},
      {navn:'Spillere',hode:['Navn','Spill utført','Sist spilt','Lag'],dato:2,bredde:[20,13,13,40],merknad:[tid,...mangler.map(m=>m.replace('så fanen Lag er tom','så noen spillere mangler'))].join('. '),rader:spillere(navn||[],lag||[])},
      {navn:'Besøk',hode:['Dato','Besøk','Spill startet','Spill løst','Klikk på boklenker','Klikk til Facebook'],dato:0,bredde:[16,10,13,11,18,17],merknad:tid,rader:besok(statistikk)}]);
    const l=document.createElement('a');l.href=URL.createObjectURL(fil);l.download=`Bygdemoro ${naa.toLocaleDateString('sv')}.xlsx`;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(l.href),60000);
    return[`Lastet ned «${l.download}».`,...mangler].join(' ');
  };
})();
