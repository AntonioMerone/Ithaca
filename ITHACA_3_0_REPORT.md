# Ithaca 3.0

Ithaca ora ruota attorno a una voce universale. Il Quaderno la ordina per gruppo, l’Itinerario la colloca nel tempo e Spese ne legge il costo. Modificare una voce aggiorna le tre viste. Il selettore in alto permette di cambiare viaggio, modificare le informazioni essenziali, creare un viaggio o accedere ai backup.

## Esperienza

| Vista | Operazioni principali |
| --- | --- |
| Quaderno | Gruppi liberi, riga di inserimento con Invio, checkbox, filtri Tutti/Da fare/Fatti, ricerca di titoli, note, gruppi e dati storici |
| Itinerario | Date di calendario, giornate numerate con luogo facoltativo, idee da pianificare, inserimento per giornata, inizio e fine delle voci con durata |
| Spese | Totali per valuta, pagato, da pagare e pagamento non indicato. Apertura della voce originale e registrazione del pagamento |

Il nome basta per creare un viaggio. L’app riapre il viaggio usato più di recente. Se manca, propone un viaggio in corso oppure l’ultimo creato. Il pulsante “+” apre il titolo e le azioni per aggiungere dettagli. Le note accettano testo su più righe, elenchi scritti a mano, link HTTP/HTTPS e caselle locali con la sintassi `- [ ]` e `- [x]`. Le caselle locali restano indipendenti dai contatori.

Dashboard configurabile, Archivio, Checklist e Note separate sono confluiti nel Quaderno. I form specifici sono stati sostituiti dall’editor condiviso. I vecchi collegamenti Timeline e Budget portano rispettivamente a Itinerario e Spese. Le altre sottorotte storiche portano al Quaderno. Eliminare un gruppo sposta le sue voci in Generale.

## Modello e persistenza

- **Trip** conserva nome, date, valuta, ID e date tecniche.
- **Group** contiene nome, ordine e riferimento al viaggio.
- **Item** contiene titolo, gruppo e giornata facoltativi, checkbox, riferimenti temporali, note, costo e importo pagato. Una proiezione temporale può mostrare più momenti della stessa voce senza creare altri record.
- **Day** conserva ID stabile, posizione e luogo. La data si ricava dalla partenza e dalla posizione. Le giornate oltre la fine del viaggio rimangono visibili con un avviso.

Lo storage rimane locale. Il salvataggio avviene sulla chiave `ithaca:data:v3` con schema 3. I modelli conservano ID e riferimenti per singolo record. Le preferenze di apertura dei gruppi e del viaggio recente hanno chiavi separate e non entrano nei backup. Questa separazione consente di introdurre in futuro operazioni per record o per viaggio.

I calcoli usano centesimi interi e separano gli importi per valuta. `paid: null` significa non indicato e `paid: 0` indica da pagare. Aggiornare un costo già saldato conserva l’importo effettivamente pagato finché non viene scelto un altro pagamento. Cambiare la valuta del viaggio conserva quella delle spese registrate. Le date usano giorni di calendario e la validazione opera sia nei moduli sia al salvataggio.

## Migrazione e backup

Al primo avvio, Ithaca legge lo schema precedente da `ithaca:data` o `odysseus:data` e scrive lo schema 3 in una chiave separata. Il dato precedente resta recuperabile anche se la scrittura fallisce. La migrazione si esegue una volta per archivio. Il nuovo backup esporta gruppi, giorni, voci, note e metadati insieme.

Voli, soggiorni, attività, spese, checklist, note ed eventi manuali diventano gruppi e voci. I dettagli leggibili confluiscono nelle note e ogni voce migrata conserva il record sorgente in “Dati originali”. Le date di arrivo, scalo, inizio e fine sono proiezioni della voce. Destinazioni, appunti generali e budget storico restano consultabili come informazioni. Le scadenze delle vecchie checklist rimangono nelle note. I record orfani restano nel backup e non vengono assegnati a un altro viaggio. I costi storici esclusi dal Budget e le copie con un riferimento esplicito mantengono l’importo nei dati originali.

L’import accetta backup v1, v2 e v3. La validazione precede la sostituzione. Dopo un ripristino l’archivio precedente è scaricabile dalla schermata Backup. I dati incoerenti che impediscono l’apertura possono essere scaricati dalla schermata di recupero.

## File principali

| File | Responsabilità |
| --- | --- |
| `js/notebookStore.js`, `js/migration.js` | Salvataggio, integrità, backup e migrazione |
| `js/notebookModel.js`, `js/calendar.js` | Selector, contatori, ricerca, calcoli economici, calendario e validazione |
| `js/views/notebookViews.js`, `js/components/notebookEditor.js` | Tre viste, editor condiviso e lettura delle note |
| `js/app.js`, `js/components/modal.js` | Eventi, focus, navigazione, modali e inserimento in linea |
| `css/notebook.css`, `index.html`, `manifest.json`, `service-worker.js` | Layout, installabilità e cache della shell |
| `tests/notebook.test.mjs`, `tests/core.test.mjs`, `tests/workflows.test.mjs` | Regressioni v3, baseline v2 e controlli condivisi |

HTML, CSS e JavaScript restano nativi. Nessuna dipendenza aggiunta o rimossa. Le implementazioni v2 necessarie alla baseline sono congelate sotto `tests/legacy` e non fanno parte della cache applicativa.

## Verifiche eseguite

- **Automatiche.** 23 test passati prima dello sviluppo, 32 dopo. La suite finale conserva la baseline e aggiunge verifiche del modello v3, inclusi migrazione v1/v2, ripristino v3, errore di quota, riferimenti, filtri, casi monetari, date bisestili, giorni fuori intervallo, ricerca, cancellazione e sicurezza del rendering delle note. Controlli sintattici e controllo del diff eseguiti.
- **Browser locale.** Viaggio con solo nome, quattro inserimenti di fila, entrambi i filtri di completamento, lettura e spunta della nota, ricerca per prenotazione, mantenimento della ricerca dopo modifica, date incoerenti, due estremi del soggiorno e download del backup. Tre giornate senza date sono diventate cinque giornate di calendario con il viaggio dal 12 al 16 febbraio. La voce assegnata al terzo giorno ha mantenuto la posizione e il luogo. I totali del caso di riferimento sono risultati 799 € registrati, 440 € pagati, 324 € da pagare e 35 € con pagamento non indicato.
- **Mobile.** Le tre viste sono state controllate nel browser a 320, 375, 390, 430, 768 e 1280 px senza overflow orizzontale nei casi provati. Ispezione visiva del Quaderno a 390 px. L’inserimento in linea è stato riprovato sulla build finale e ha lasciato il campo vuoto e con il focus.
- **Offline e aggiornamento.** In un’origine locale di prova, con server arrestato, la PWA è stata ricaricata, una voce è stata creata e spuntata, il costo è stato modificato a 1,25 € e i dati sono rimasti disponibili dopo una nuova ricarica. In una seconda origine, il client v2 è stato sostituito da v3. Una nota salvata in v2 è risultata ricercabile in v3 anche dopo aver spento il server. Nessun errore console osservato durante i flussi verificati. Le prove offline e di aggiornamento sono state condotte prima dell’ultima rifinitura del focus inline, testata poi separatamente.
- **Da verificare su dispositivi reali.** Installazione da menu, tastiere virtuali e comportamento standalone su Safari iOS e Chrome Android. L’import tramite selettore file non è stato ripetuto a mano nel browser. Decodifica, migrazione e ripristino sono coperti dalla suite.

Per viaggi molto lunghi, l’Itinerario materializza le prime 366 giornate vuote e mostra anche le date successive che hanno voci. La migrazione mantiene gli importi storici non rappresentabili come metadati. Per evitare un conteggio presunto, non accorpa record simili privi di un riferimento esplicito.

## Avvio locale

Eseguire `python -m http.server 4180 --bind 127.0.0.1` dalla radice e aprire `http://127.0.0.1:4180/`. Eseguire `npm test` con Node 22.8 o successivo. Per provare l’offline, aprire l’app online, attendere l’installazione della cache, quindi arrestare il server e ricaricare. Per provare la migrazione, usare un’origine locale di test o importare un backup fittizio.
