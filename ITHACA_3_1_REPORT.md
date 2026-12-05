# Ithaca 3.1.0

Ithaca si apre sul Riepilogo del viaggio. Quaderno, Itinerario e Spese mostrano le stesse voci in base alla loro funzione. Una correzione alla prenotazione, a una data o a un pagamento si riflette nelle viste interessate.

## Esperienza prima e dopo

| Flusso | Ithaca 3.0 | Ithaca 3.1 |
| --- | --- | --- |
| Aprire un viaggio | Quaderno con gruppi e righe | Riepilogo con durata, stato del viaggio, scorciatoie, logistica, voci in evidenza e appunti recenti |
| Organizzare le informazioni | Gruppi creati per ogni viaggio | Indice delle categorie e pagine dedicate. Il catalogo permette di riutilizzare i nomi |
| Aggiungere una voce | Editor universale e riga inline | Menu + contestuale, categoria facoltativa e profili facoltativi. La riga inline conserva il focus |
| Annotare informazioni | Note delle singole voci | Note delle voci, note per categoria e appunti cronologici del viaggio |
| Consultare una prenotazione | Data, importo e testo nella voce | Riepilogo logistico, eventi automatici in Itinerario e accesso alla voce originale |
| Consultare le spese | Totali per valuta e lista | Totali per valuta, subtotali e filtro per categoria |
| Ritrovare informazioni | Ricerca nelle voci e nei dati migrati | La stessa ricerca include trasporti, soggiorni, categorie, note e appunti del viaggio |

Il selettore dei viaggi e il tasto + restano raggiungibili dalle quattro schede. Il dettaglio apre l’editor esistente e, quando disponibile, espone la nota completa, il pagamento e i dati storici. Ogni appunto cronologico conserva la propria data di creazione. Il Riepilogo ne mostra fino a tre, con accesso alla lista completa e alle azioni di modifica ed eliminazione.

## Modello effettivo

| Record | Responsabilità |
| --- | --- |
| `Trip` | Identità, nome, date e valuta di riferimento del viaggio |
| `Category` | ID stabile, nome riutilizzabile e stato di archivio nel catalogo locale |
| `Group` | Associazione tra categoria e viaggio, con ID, posizione e note locali |
| `Item` | Titolo, note, categoria facoltativa, checkbox, date, importi in centesimi, profilo facoltativo e stato in evidenza |
| `Day` | Identità, posizione e luogo della giornata. Le voci possono riferirsi all’ID della giornata |
| `Journal` | ID, riferimento al viaggio, testo, data di creazione e ultima modifica |

La normalizzazione dei nomi ignora maiuscole e spazi ripetuti. Il nome visualizzato conserva la forma scelta dall’utente. Una categoria si associa a un viaggio con il primo salvataggio di una voce o con `+ Categoria`. La rinomina aggiorna il nome condiviso. Rimuovere una categoria dal catalogo la archivia e conserva i riferimenti. Rimuovere la categoria dal viaggio sposta le voci in Generale e conserva le note come voce. Generale è una vista delle voci prive di categoria.

Un trasporto contiene la tratta principale e può contenere ritorno e scali. Ogni estremo datato alimenta l’Itinerario. Un soggiorno proietta check-in e check-out e calcola le notti tramite le date. Entrambi usano il costo e il pagamento della voce originale. Le checkbox delle voci, delle note e degli appunti sono indipendenti dai pagamenti.

## Compatibilità e persistenza

- La versione applicativa è `3.1.0`. La chiave dello schema corrente è `ithaca:data:v4` e la cache è `ithaca-shell-v31-3`.
- L’apertura di un archivio 3.0 conserva la chiave v3, gli ID delle voci, dei gruppi e delle giornate, gli importi e le date. Le categorie omonime condividono un ID di catalogo. Le associazioni storiche e le eventuali grafie differenti restano consultabili.
- La migrazione riconosce le prenotazioni storiche tramite il tipo di origine esplicito. Campi storici e sezioni sconosciute restano nel backup, inclusi eventuali campi v3 che occupavano i nomi delle nuove collezioni.
- L’importazione supporta backup v1, v2, v3 e v4. L’export usa v4. La validazione precede il ripristino. Una copia locale dell’archivio corrente viene salvata prima di sostituirlo. Un errore di quota lascia intatto l’ultimo archivio valido.
- Le preferenze di interfaccia restano separate. La shell PWA include tutti i moduli e usa percorsi relativi compatibili con una sottocartella.

## Test automatici

`npm test` è passato da 37 test di baseline a **42 test superati**. Le prove includono importazioni v1–v4, invarianti della spesa, validazioni temporali, eventi originali e proiettati, catalogo, isolamento, ordinamento, ricerca, escape HTML, link consentiti, quota esaurita, focus e cronologia delle modali, precache e navigazione offline.

## Test browser

Collaudo nel browser integrato, su localhost, con viaggi sintetici.

| Area | Esito osservato |
| --- | --- |
| Inserimento inline | 20 inserimenti consecutivi nella categoria Musei. Il campo ha mantenuto il focus e la lista è cresciuta da 1 a 21 voci |
| Trasporto | Il volo Roma–Tokyo ha mostrato andata, ritorno e arrivo il giorno successivo. Quattro eventi in Itinerario e una spesa unica di 800 € |
| Soggiorno | Hotel Shinjuku dal 13 al 18 ottobre con 5 notti, colazione inclusa, costo 480 €, acconto 100 €, check-in e check-out nel dettaglio |
| Quaderno e ricerca | Nota di categoria trovata per parola, prenotazione trovata per codice e ricerca conservata dopo il salvataggio dall’editor |
| Spesa e checklist | Ristoranti a 50 € con due voci filtrate, a fronte di 530 € complessivi. Spunta e voce in evidenza visibili nelle rispettive viste |
| Appunti | Creazione di due appunti e apertura della lista estesa. Modifica, cronologia ed eliminazione verificate anche nei test automatici |
| Isolamento | La categoria Ristoranti del viaggio Parigi mostrava il bistrot di Parigi. La nota e le spese del Giappone erano assenti |
| Console | Nessun warning o errore rilevato al controllo sui flussi consultati |

## Test responsive

Riepilogo, Quaderno, Itinerario e Spese collaudati a **320, 375, 390, 430, 768 e 1280 px** di viewport. Ogni schermata rientrava nella larghezza del documento. Il pulsante + misurava 44 px a tutte le larghezze. Le catture sono state acquisite con viewport a 390 px. Le viste con scrollbar sono ritagliate dal browser alla superficie visibile.

| Schermata | Cattura |
| --- | --- |
| Riepilogo | [riepilogo.jpg](qa/ithaca-3.1/riepilogo.jpg) |
| Quaderno | [quaderno.jpg](qa/ithaca-3.1/quaderno.jpg) |
| Categoria | [categoria.jpg](qa/ithaca-3.1/categoria.jpg) |
| Menu + | [menu.jpg](qa/ithaca-3.1/menu.jpg) |
| Editor universale | [editor.jpg](qa/ithaca-3.1/editor.jpg) |
| Appunti espansi | [appunti.jpg](qa/ithaca-3.1/appunti.jpg) |
| Itinerario | [itinerario.jpg](qa/ithaca-3.1/itinerario.jpg) |
| Spese | [spese.jpg](qa/ithaca-3.1/spese.jpg) |

## Test offline

Dopo aver caricato l’app, è stato fermato il server HTTP locale. Il browser ha ricaricato l’app dalla cache. Sono stati salvati la categoria Trasporti urbani, la voce Carta Suica da 20 € e un appunto. Un secondo ricaricamento ha mostrato l’appunto, la spesa e il totale aggiornato a 550 €.

## Test backup

L’interfaccia ha segnalato l’esportazione. Il download del browser integrato non ha restituito un percorso locale verificabile. Il ripristino in browser ha accettato un archivio v3 sintetico, mostrando il museo, l’importo di 18 € e la checklist completata. Era disponibile l’azione per esportare l’archivio precedente. Il ripristino successivo da un file prodotto da `backupPayload()` v4 ha recuperato due viaggi, categoria condivisa, note locali, appunti, soggiorno, volo e pagamenti. Il viaggio Giappone mostrava il totale atteso di 1420 €. Il confronto integrale di export e reimportazione JSON è coperto dai test automatici.

## Correzioni emerse al collaudo

- Una tratta con partenza e arrivo nello stesso giorno produce entrambi gli eventi anche con orari assenti. La proiezione riconosce gli arrivi storici già presenti.
- Il dettaglio del soggiorno mostra gli orari originali di check-in e check-out. La sintesi resta compatta.
- Un filtro spese senza voci torna alla lista completa. Nel menu + la categoria corrente e le categorie usate di recente hanno priorità. Una corrispondenza esatta riusa il nome già presente.
- Aprire un risultato trovato nelle note di categoria porta alla nota. L’archivio v4 preserva i campi v3 con nomi che coincidono con le nuove collezioni.

## File interessati

- Navigazione e UI in `js/app.js`, `js/components/addMenu.js`, `js/components/notebookEditor.js`, `js/views/notebookViews.js`, `js/views/tripOverview.js` e `css/notebook.css`.
- Dati e proiezioni in `js/migration.js`, `js/notebookModel.js`, `js/notebookStore.js` e `js/tripDetails.js`.
- Versione e PWA in `package.json` e `service-worker.js`.
- Test in `tests/ithaca31.test.mjs` e `tests/notebook.test.mjs`. Documentazione in `DEPLOY.md`, `PRIVACY.md`, `QA_CHECKLIST.md` e `RELEASE_NOTES.md`.

## Limiti del collaudo

La verifica è stata eseguita nel browser integrato su desktop. Installazione standalone, tastiere native e resa su dispositivi iOS e Android reali restano da collaudare. Gli archivi di prova erano sintetici e isolati dai dati personali.
