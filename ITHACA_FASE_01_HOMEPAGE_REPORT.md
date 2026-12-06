# Ithaca · Fase 01

## Homepage e navigazione

L’app apre **I miei viaggi** anche se nello storage esiste la preferenza di un viaggio recente. L’intestazione mostra il marchio `ithaca.` e l’accesso a Impostazioni e Backup JSON. Nella raccolta con viaggi il pulsante **Nuovo viaggio** rimane in basso, con spazio dedicato dopo l’ultima card. Lo stato vuoto propone la prima creazione e il ripristino da backup.

- **In corso** ha precedenza. Se ci sono più viaggi in corso, il primo per data di partenza riceve la card principale e gli altri rimangono subito accessibili.
- **Prossima partenza** presenta il primo viaggio futuro, in evidenza quando manca un viaggio in corso. **Altri viaggi** raccoglie le partenze successive e i viaggi da completare con le date.
- **Viaggi passati** è ordinata per data di ritorno decrescente. Mostra tre card, con **Vedi tutti** per espandere la lista. I viaggi si aprono e si modificano come gli altri.
- Le card sono link che aprono il Riepilogo. Il menu con tre puntini è un controllo separato. Dentro il viaggio, **← I miei viaggi** torna all’elenco. I collegamenti diretti e la barra delle quattro schede continuano a funzionare.

La card principale mostra date, durata e attività incomplete, quando disponibili. Il calcolo usa giorni di calendario inclusivi. Il raggruppamento usa la data del dispositivo e si aggiorna a mezzanotte e al ritorno in primo piano. Una data singola è presentata come partenza o ritorno. Per classificare un viaggio come in corso o concluso serve un intervallo completo.

## Creazione e personalizzazione

La rotta `#/new-trip` apre una schermata con nome, partenza e ritorno. Basta il nome. Gli input restringono gli intervalli selezionabili e il pulsante viene disabilitato durante il salvataggio, con nuova validazione nel livello dati. Si possono registrare viaggi passati, date singole o partenza e ritorno nello stesso giorno. La valuta iniziale è EUR. Il salvataggio apre il Riepilogo del viaggio appena creato.

La homepage usa crema **#F8F5EE**, petrolio **#244B50** per le azioni, titoli serif e controlli sans-serif di sistema. Le palette delle card derivano dai sei colori approvati, con tonalità adatte al contrasto. Il colore iniziale dipende dall’ID stabile. Le card già archiviate ottengono un colore al momento della visualizzazione e il colore scelto resta nel record. La personalizzazione offre sei opzioni, anteprima e foto facoltativa.

## Foto, dati e backup

La conversione avviene localmente. JPEG, PNG e WebP vengono decodificati e ridimensionati in proporzione, con lato massimo di 800 px. La qualità viene ridotta a tentativi e il peso viene verificato sul risultato. Il limite è **61.440 byte** per il JPEG e **81.943 caratteri** per l’intero URL Base64 con prefisso. I file oltre 30 MiB o 50 megapixel vengono rifiutati. Un errore di formato o di quota conserva la copertina precedente e l’ultimo archivio valido.

| Prova | File di origine | Esito |
| --- | ---: | --- |
| JPEG di prova | 41.549 byte | 537 × 800 px, 32,5 KiB, 44.411 caratteri salvati |
| PNG di prova | 482.898 byte | 512 × 512 px, 38,1 KiB, 52.011 caratteri salvati |

Schema 4, chiave `ithaca:data:v4` e importazioni precedenti restano compatibili. Il record Trip accetta ora il campo facoltativo `cover`. Colore e foto compressa viaggiano con il backup JSON. Nessun dato dimostrativo è stato aggiunto alla build.

## Test automatici

**50 test superati**, con una baseline di 46. Le nuove prove coprono precedenza e ordinamento, più viaggi in corso, archivio vuoto e tutti i viaggi passati, date incomplete e bisestili, nome vuoto, intervalli invertiti, blocco del doppio salvataggio, scelta stabile del colore, integrità del backup e quota insufficiente. I casi a calendario sono stati ripetuti con `TZ=Europe/Rome`.

## Test browser e responsive

- Archivio sintetico con 11 viaggi all’avvio, tra cui Parigi, Sud America, Giappone, Weekend in Toscana e Londra. Aggiunti Grecia e Atene per la precedenza dei viaggi in corso. Controllati anche nome lungo, data singola e apertura dell’elenco storico fino all’ultima card.
- Dalla schermata di creazione, nome vuoto o composto da spazi e ritorno precedente alla partenza lasciavano il pulsante disabilitato. Un intervallo su due anni mostrava sette giorni. Il salvataggio con il solo nome apriva il Riepilogo e Back riportava alla homepage.
- Terracotta conservato dopo la ricarica. Provati caricamento, rifiuto di un file non valido, sostituzione e rimozione della foto. Un menu di card può essere azionato senza aprire il viaggio.
- Homepage, schermata di creazione e personalizzazione misurate a **320, 375, 390, 430, 768 e 1280 px**, con zero overflow orizzontale nelle 18 misure. L’ultima card storica era raggiungibile sopra il pulsante fisso. Ispezionati i focus da tastiera e i nomi accessibili dei controlli.

## Aggiornamento PWA, offline e ripristino

Su una sottocartella locale il browser è passato dalla build 3.1 pubblicata, con cache `ithaca-shell-v31-3`, alla Fase 01. La nuova cache è entrata in attesa con la vecchia sessione aperta e si è attivata dopo la chiusura. Prima delle modifiche di collaudo, l’archivio originale era identico byte per byte. La cache finale è `ithaca-shell-fase01-2`. Identità e ambito PWA restano quelli esistenti.

Con il server arrestato, il browser ha ricaricato la homepage e la foto, aperto Note, Itinerario e Spese, creato un viaggio e lo ha ritrovato dopo il ricaricamento. È riuscita anche la compressione e il salvataggio di una nuova foto offline. Nel controllo console su questi flussi non sono emersi errori.

Il backup v4 reale è stato scaricato dall’interfaccia. Conteneva 14 viaggi e la copertina scelta. Il file è stato reimportato dalla homepage vuota su una seconda origine di prova. Il colore e l’URL della foto compressa coincidevano con quelli del file esportato.

## Screenshot

| Schermata | Cattura |
| --- | --- |
| Prossima partenza e altri viaggi | [01](qa/ithaca-fase-01/01-prossima-partenza.jpg) |
| Viaggio in corso | [02](qa/ithaca-fase-01/02-viaggio-in-corso.jpg) |
| Archivio vuoto | [03](qa/ithaca-fase-01/03-archivio-vuoto.jpg) |
| Foto sulla card | [04](qa/ithaca-fase-01/04-card-con-foto.jpg) |
| Creazione | [05](qa/ithaca-fase-01/05-creazione.jpg) |
| Nome, date e durata | [06](qa/ithaca-fase-01/06-creazione-compilata.jpg) |
| Personalizzazione | [07](qa/ithaca-fase-01/07-personalizzazione.jpg) |
| Viaggi passati espansi | [08](qa/ithaca-fase-01/08-viaggi-passati.jpg) |
| Homepage desktop | [09](qa/ithaca-fase-01/09-homepage-desktop.jpg) |

## File interessati e limiti del collaudo

- Homepage, creazione, personalizzazione e navigazione in `js/views/tripsHome.js`, `js/app.js`, `js/components/icons.js`, `index.html` e `css/trips-home.css`.
- Copertine in `js/tripCover.js` e `js/notebookStore.js`. Cache in `service-worker.js`, documentazione in `DEPLOY.md` e verifiche in `tests/homePhase01.test.mjs` e `tests/ithaca32.test.mjs`.
- Installazione, tastiera, date picker, safe area e aggiornamento dal launcher restano da verificare su iPhone e Android reali. Il cambio di giorno effettivo in una PWA rimasta aperta tutta la notte non è stato osservato. Sono stati verificati i calcoli e implementato l’aggiornamento alla ripresa.
- Riepilogo, Note, Itinerario, Spese e editor delle informazioni sono quelli della base 3.2. L’intervento resta nel workspace, senza commit o pubblicazione.
