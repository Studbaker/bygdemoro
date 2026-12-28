# Bygdemoro

Gratis nettspel frå bygda, på [bygdemoro.no](https://bygdemoro.no/). Rein HTML utan bygging: kvar mappe er eitt spel.

- `index.html`: samlesida, med lenkje til dagens sudoku på sudokurs.no
- `rakfisk-ut/`, `blandevatn/`, `vedskjulet/`, `jordskifte/`, `uvener/`, `hytteko/`, `sauesanking/`: spela
- `strikketoyet/`: parkert, så det er ikkje lenkja til frå samlesida
- `gjetord.js`: Gjetordslista, «Er du sikker?» og påbyrja oppgåver. Same fil i alle spelmappene, så endringar må kopierast til alle. Øvst står adressa til den felles lista.
- `felles.js` og `felles.css`: ramma rundt dei nyaste spela (faner, klokke, råd, lagring, bøker). Same filer i alle mappene som har dei.
- `rakfisk-ut/brett.js`: ferdige brett til Sterk, Livsfarleg, Galskap og dagens tønne. Nummeret i lista er nøkkelen på Gjetordslista, så nye brett må leggjast til sist.
