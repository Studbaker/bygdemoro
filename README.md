# Bygdemoro

Gratis nettspel frå bygda, på [bygdemoro.no](https://bygdemoro.no/). Rein HTML utan bygging: kvar mappe er eitt spel.

- `index.html`: samlesida
- `rakfisk-ut/`, `blandevatn/`, `hytteko/`, `vedskjulet/`, `jordskifte/`, `uvener/`, `sauesanking/`, `mokkakjellaren/`, `bygdesjakk/`: spela
- `strikketoyet/`: parkert, så det er ikkje lenkja til frå samlesida
- `gjetord.js`: Gjetordslista, «Er du sikker?» og påbyrja oppgåver. Same fil i alle spelmappene, så endringar må kopierast til alle. Øvst står adressa til den felles lista.
- `lag.js`: bygdelaga, som har kvar si liste i alle spela. Same fil i alle spelmappene og på samlesida. Øvst står adressa til skriptet med tidene til laga. Er ho tom, er bygdelaga gøymde.
- `bygdelag.js`, `qr.js` og `oppgaver.js`: bygdelaga på samlesida, QR-koden og namnet på kvar oppgåve. `oppgaver.js` blir laga på nytt frå spela ved kvar opplasting. Tidene i laga, spel for spel, er berre for den som driv sida: Knappen på statistikksida opnar `/?lister`, og skriptet sjekkar nøkkelen før det gjev frå seg noko.
- `app/`: Bygdemoro som app på telefonen. `app.js` er knappen «Få appen» på samlesida (berre på Android-telefonar) med hjelpa for Chrome og Facebook, `bygdemoro.webmanifest` er namnet, symbolet og bileta som telefonen viser. Spelsidene viser til den same appen gjennom `lag.js`.
- `felles.js` og `felles.css`: ramma rundt dei nyaste spela (faner, klokke, råd, lagring, bøker). Same filer i alle mappene som har dei.
- `rakfisk-ut/brett.js`: ferdige brett til Sterk, Livsfarleg, Galskap og dagens tønne. Nummeret i lista er nøkkelen på Gjetordslista, så nye brett må leggjast til sist.
- `personvern/`: kva som blir lagra, kven som ser det, og korleis ein får det sletta. Lenkja nedst på alle sidene kjem frå `lag.js`. Endrar du kva spela lagrar eller sender, må teksten her endrast òg.
- `404.html`, `robots.txt` og `sitemap.xml`: sida for lenkjer som ikkje finst, og hjelp til søkjemotorane. Nye spel må inn i `sitemap.xml`.
- `statistikk/`: statistikksida til Erik. Teljaren ligg nedst i `lag.js` og sender berre tal (besøk, starta og løyste spel, klikk på boklenkjene), ingen id. Adressa til skriptet står i `STAT_URL`. Er ho tom, blir ingenting talt. Sida krev ein nøkkel som ikkje ligg her.
