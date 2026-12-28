// QR-kode (ISO 18004): bytes, versjon 1 til 14. QR(tekst) gir en SVG med fire ruter luft rundt
window.QR=function(tekst){
  const d=[...new TextEncoder().encode(tekst)],EK=[[,10,16,26,18,24,16,18,22,22,26,30,22,22,24],[,7,10,15,20,26,18,20,24,30,18,20,24,26,30]],BL=[[,1,1,1,2,2,4,4,4,5,5,5,8,9,9],[,1,1,1,1,1,2,2,2,2,4,4,4,4,4]];
  // Nivå M når koden blir liten nok til det, ellers L
  const raa=v=>{let r=(16*v+128)*v+64;if(v>1){const a=Math.floor(v/7)+2;r-=(25*a-10)*a-55;if(v>6)r-=36}return r>>3},plass=(v,n)=>raa(v)-EK[n][v]*BL[n][v]-(v<10?2:3);
  let v=1,n=0;while(v<=9&&plass(v,0)<d.length)v++;if(v>9){n=1;v=7;while(v<15&&plass(v,1)<d.length)v++;if(v>14)return''}
  const bit=[],legg=(x,k)=>{while(k--)bit.push(x>>k&1)};legg(4,4);legg(d.length,v<10?8:16);d.forEach(x=>legg(x,8));
  const cap=(raa(v)-EK[n][v]*BL[n][v])*8;legg(0,Math.min(4,cap-bit.length));legg(0,(8-bit.length%8)%8);for(let p=236;bit.length<cap;p^=253)legg(p,8);
  const byte=[];for(let i=0;i<bit.length;i+=8)byte.push(parseInt(bit.slice(i,i+8).join(''),2));
  // Reed-Solomon over GF(256)
  const gang=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=z<<1^(z>>7)*285;z^=(y>>i&1)*x}return z},ek=EK[n][v],gen=Array(ek).fill(0);gen[ek-1]=1;for(let i=0,r=1;i<ek;i++,r=gang(r,2))for(let j=0;j<ek;j++)gen[j]=gang(gen[j],r)^(gen[j+1]||0);
  const rest=b=>{const r=Array(ek).fill(0);for(const x of b){const f=x^r.shift();r.push(0);gen.forEach((g,i)=>r[i]^=gang(g,f))}return r};
  const nb=BL[n][v],kort=nb-raa(v)%nb,lengd=Math.floor(raa(v)/nb)-ek,blokk=[];for(let i=0,k=0;i<nb;i++){const l=lengd+(i<kort?0:1),b=byte.slice(k,k+l);k+=l;blokk.push([b,rest(b)])}
  const alt=[];for(let i=0;i<=lengd;i++)for(const[b]of blokk)if(i<b.length)alt.push(b[i]);for(let i=0;i<ek;i++)for(const[,e]of blokk)alt.push(e[i]);
  // Mønsteret: hjørner, linjer, justering og plass til format og versjon. L: låste ruter
  const z=v*4+17,M=Array.from({length:z},()=>Array(z).fill(0)),L=Array.from({length:z},()=>Array(z).fill(0)),sett=(x,y,f)=>{if(x>=0&&y>=0&&x<z&&y<z){M[y][x]=f?1:0;L[y][x]=1}};
  for(let i=0;i<z;i++){sett(6,i,i%2===0);sett(i,6,i%2===0)}
  for(const[a,b]of[[3,3],[z-4,3],[3,z-4]])for(let y=-4;y<5;y++)for(let x=-4;x<5;x++){const r=Math.max(Math.abs(x),Math.abs(y));sett(a+x,b+y,r!==2&&r!==4)}
  if(v>1){const a=Math.floor(v/7)+2,s=Math.ceil((v*4+4)/(a*2-2))*2,p=[6];for(let i=0,q=z-7;i<a-1;i++,q-=s)p.splice(1,0,q);p.forEach((x,i)=>p.forEach((y,j)=>{if(i+j===0||i===0&&j===a-1||i===a-1&&j===0)return;for(let dy=-2;dy<3;dy++)for(let dx=-2;dx<3;dx++)sett(x+dx,y+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}))}
  const format=m=>{const w=(n?1:0)<<3|m;let r=w;for(let i=0;i<10;i++)r=r<<1^(r>>9)*1335;const b=(w<<10|r)^21522,g=i=>b>>i&1;for(let i=0;i<6;i++)sett(8,i,g(i));sett(8,7,g(6));sett(8,8,g(7));sett(7,8,g(8));for(let i=9;i<15;i++)sett(14-i,8,g(i));for(let i=0;i<8;i++)sett(z-1-i,8,g(i));for(let i=8;i<15;i++)sett(8,z-15+i,g(i));sett(8,z-8,1)};
  format(0);if(v>6){let r=v;for(let i=0;i<12;i++)r=r<<1^(r>>11)*7973;const b=v<<12|r;for(let i=0;i<18;i++){const a=z-11+i%3,c=Math.floor(i/3);sett(a,c,b>>i&1);sett(c,a,b>>i&1)}}
  let i=0;for(let h=z-1;h>0;h-=2){if(h===6)h=5;for(let q=0;q<z;q++)for(let j=0;j<2;j++){const x=h-j,y=(h+1&2)===0?z-1-q:q;if(!L[y][x]&&i<alt.length*8){M[y][x]=alt[i>>3]>>7-(i&7)&1;i++}}}
  // Den av de åtte maskene som gir jevnest mønster
  const F=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2],mask=m=>{for(let y=0;y<z;y++)for(let x=0;x<z;x++)if(!L[y][x]&&F[m](x,y)===0)M[y][x]^=1};
  const straff=()=>{let s=0,sv=0;for(const R of[M,M[0].map((_,x)=>M.map(r=>r[x]))])for(const r of R){let k=1;for(let x=1;x<=z;x++){if(x<z&&r[x]===r[x-1])k++;else{if(k>4)s+=k-2;k=1}}const t=r.join('');for(const m of['10111010000','00001011101'])for(let a=t.indexOf(m);a>=0;a=t.indexOf(m,a+1))s+=40}
    for(let y=0;y<z;y++)for(let x=0;x<z;x++){sv+=M[y][x];if(x&&y&&M[y][x]===M[y][x-1]&&M[y][x]===M[y-1][x]&&M[y][x]===M[y-1][x-1])s+=3}return s+Math.floor(Math.abs(sv*20-z*z*10)/(z*z))*10};
  let best=0,min=1e9;for(let m=0;m<8;m++){format(m);mask(m);const s=straff();if(s<min){min=s;best=m}mask(m)}format(best);mask(best);
  let p='';M.forEach((r,y)=>{for(let x=0;x<z;x++)if(r[x]){let k=1;while(r[x+k])k++;p+=`M${x+4} ${y+4}h${k}v1h-${k}z`;x+=k}});
  return`<svg viewBox="0 0 ${z+8} ${z+8}" shape-rendering="crispEdges" aria-hidden="true"><path d="${p}"/></svg>`;
};
