# Ithaca 3.2.0

Ithaca apre **I miei viaggi**. Ogni scheda porta al Riepilogo del viaggio. Il ritorno alla homepage è sempre disponibile dalla testata. Dentro il viaggio, la barra inferiore contiene Riepilogo, Note, +, Itinerario e Spese.

## Homepage e Riepilogo

| Area | Esperienza 3.2 |
| --- | --- |
| I miei viaggi | Schede interamente cliccabili, raggruppate tra In corso, Prossimi viaggi, Da organizzare e Viaggi passati. Le partenze più vicine vengono prima. Tra i viaggi conclusi compare prima quello finito più di recente. |
| Creazione | Il nome basta. Dopo il salvataggio si apre il Riepilogo, e il nuovo viaggio compare nella homepage. Backup e versione si trovano in Impostazioni. Le impostazioni del singolo viaggio restano raggiungibili dalla testata. |
| Testata | Nome, date, durata inclusiva e stato calcolato sul calendario locale. Formato italiano con mese esteso, anno condiviso quando opportuno e anni distinti per intervalli a cavallo d’anno. |
| Indicatori | Totale registrato, debito e attività aprono le viste pertinenti. La lista Da pagare include saldi parziali e importi esplicitamente da pagare. I pagamenti non indicati sono mostrati separatamente. |
| Voli e trasporti | Orari e luoghi in due colonne. La sequenza ordina le tratte di tutte le prenotazioni per data e ora. Un arrivo in un giorno diverso riporta la propria data. L’editor permette di indicare un volo intermedio. Il costo compare una volta per prenotazione e ogni tratta apre la stessa informazione originale. |
| Dove dormi | Soggiorni cronologici con date, notti, trattamento, località facoltativa e prezzo. Il dettaglio conserva check-in, check-out, pagamenti, note e collegamenti. |
| Informazioni importanti e appunti | Le informazioni segnate come importanti appaiono in una lista compatta. Appunti recenti mostra fino a tre appunti, un campo di scrittura e l’accesso alla lista completa. |
| Note | Nuovo nome del Quaderno. Rimangono disponibili categorie riutilizzabili, ricerca, filtri, note di categoria, checkbox e inserimento inline. |

La presentazione usa superfici avorio, verde profondo per la testata, salvia per il trasporto, sabbia per i soggiorni e azzurro per le note. Le variabili CSS centralizzano i colori. Titoli serif, orari allineati e icone vettoriali coerenti aiutano la lettura. Su desktop trasporti e soggiorni si affiancano. Su mobile la barra ha una colonna dedicata al + e usa le safe area del dispositivo. L’app usa il proprio logo e asset locali.

## Compatibilità e decisioni tecniche

- Lo schema 4, la chiave `ithaca:data:v4` e i backup v1–v4 sono quelli della 3.1. Trasporti, soggiorni, pagamenti e voci in evidenza continuano a usare i record originali. La località facoltativa del soggiorno e il valore Volo intermedio usano proprietà del record già aperto alle estensioni.
- La scheda Note mantiene le rotte `/notebook` e `/notebook/category/…`. Le vecchie sottorotte Timeline e Budget continuano a raggiungere Itinerario e Spese. La posizione di scroll si conserva per rotta nella sessione. Le modali mantengono il proprio passaggio nella cronologia del browser.
- La cache `ithaca-shell-v32-2` include icone UI e vista della homepage. Il manifest mantiene ID, percorso di avvio e ambito. L’aggiornamento passa alla nuova cache alla chiusura dell’ultima pagina della versione precedente.

## Test automatici

**46 superati**, da una baseline di 42. I quattro nuovi test coprono date e conto alla rovescia, ordinamento e link delle schede, tratte cronologiche e costo unico, filtro del debito e separazione delle valute. Restano coperti precache, importazioni storiche, rifiuto di archivi non validi, gestione della quota e modali.

## Test browser e responsive

- Avvio su I miei viaggi con cinque viaggi sintetici. Parigi e Giappone in Prossimi viaggi, Val d’Orcia in corso, Islanda senza date e Lisbona tra i passati. Creazione con solo nome e ritorno alla homepage verificati.
- Parigi mostra 5 giorni e 799 € registrati. Giappone mostra andata con arrivo il giorno successivo, volo intermedio, ritorno e tre soggiorni. Dopo la modifica del volo e dell’hotel, il Riepilogo mostra i nuovi titoli. Il volo A/R rimane una spesa da 890 €.
- Il collegamento Da pagare mostra le spese a saldo parziale o dovute. Il conto del Giappone conserva 1885 € e 20 JPY in riepiloghi distinti. Da fare apre Note con il filtro attivo. Ricerca e pagina di categoria sopravvivono al Back che chiude il dettaglio.
- Venti inserimenti inline in Ristoranti, da 2 a 22 righe, con focus mantenuto. A Parigi è disponibile la stessa categoria con le sue informazioni. Le rotte storiche sono state aperte anche offline.
- Homepage, Riepilogo, Note, Itinerario, Spese e menu + provati a **320, 375, 390, 430, 768 e 1280 px**. Assenza di overflow orizzontale nelle 36 misure finali. A 320 × 480 verificate anche una struttura e un viaggio con nome lungo, date su due anni e un importo vicino al miliardo, con il dettaglio aperto. Durante il collaudo è stato corretto l’overflow causato dall’etichetta del pulsante Impostazioni.
- Console del browser controllata dopo i flussi di modifica e ripristino. Nessun errore o avviso rilevato in quel controllo.

## Aggiornamento, offline e backup

Una build 3.1.0 è stata servita in una sottocartella locale con cinque viaggi in schema 4. Durante il passaggio il browser ha installato la cache nuova in attesa. Dopo la chiusura e riapertura ha attivato la nuova shell con la homepage. Il confronto dell’archivio in localStorage ha confermato che era identico, byte per byte, dopo l’aggiornamento e prima delle modifiche di collaudo.

Con il server arrestato, la build finale ha ricaricato la homepage, aperto un viaggio, salvato un appunto e lo ha mostrato ancora dopo un nuovo caricamento. Offline è riuscita anche la creazione di un viaggio con il solo nome.

Dal menu Backup JSON è stato scaricato un file reale, verificato come JSON v4 con cinque viaggi, sette appunti, sette categorie e le due prenotazioni modificate. Lo stesso file è stato reimportato dal selettore dell’app e la homepage ha mostrato nuovamente tutti e cinque i viaggi. I dati impiegati appartenevano a un’origine locale di prova.

## Screenshot della versione finale

| Schermata | Cattura |
| --- | --- |
| I miei viaggi | [Homepage](qa/ithaca-3.2/01-i-miei-viaggi.jpg) |
| Riepilogo di Parigi | [Parigi](qa/ithaca-3.2/02-parigi.jpg) |
| Riepilogo del Giappone | [Tratte](qa/ithaca-3.2/03-giappone.jpg) · [Dove dormi](qa/ithaca-3.2/03b-giappone-soggiorni.jpg) |
| Riepilogo senza voli | [Weekend in auto](qa/ithaca-3.2/04-weekend-in-auto.jpg) |
| Note | [Indice](qa/ithaca-3.2/05-note.jpg) · [Categoria](qa/ithaca-3.2/06-categoria.jpg) |
| Menu + | [Inserimento](qa/ithaca-3.2/07-menu.jpg) |
| Itinerario | [Giornate](qa/ithaca-3.2/08-itinerario.jpg) |
| Spese | [Riepiloghi per valuta](qa/ithaca-3.2/09-spese.jpg) |
| Dettagli | [Volo](qa/ithaca-3.2/10-dettaglio-volo.jpg) · [Soggiorno](qa/ithaca-3.2/11-dettaglio-soggiorno.jpg) |
| Desktop | [Riepilogo](qa/ithaca-3.2/12-desktop.jpg) |

Le catture sono state ispezionate nel browser e usano dati sintetici. Le panoramiche mobili hanno larghezza di circa 390 px, al netto delle scrollbar dove presenti.

## File interessati

- `js/app.js`, `index.html`, `js/views/tripsHome.js` e `js/components/icons.js` per homepage, navigazione e controlli globali.
- `js/calendar.js`, `js/tripDetails.js`, `js/notebookModel.js` e `js/views/tripOverview.js` per date, logistica e indicatori.
- `js/views/notebookViews.js`, `js/components/addMenu.js`, `js/components/notebookEditor.js` e `css/notebook.css` per Note, Spese, editor e design.
- `manifest.json`, `service-worker.js`, `package.json`, `DEPLOY.md`, `QA_CHECKLIST.md` e `RELEASE_NOTES.md` per la versione, la PWA e la documentazione.
- `tests/ithaca32.test.mjs`, `tests/ithaca31.test.mjs` e `qa/ithaca-3.2/` per collaudo e catture.

## Verifiche su dispositivi reali

Installazione da Safari e Chrome, avvio standalone, tastiere native, rotazione e safe area su iPhone e Android richiedono un dispositivo reale. Il passaggio tra versioni è stato provato nel browser con la stessa origine locale. La 3.2 rimane nel workspace per il collaudo.
