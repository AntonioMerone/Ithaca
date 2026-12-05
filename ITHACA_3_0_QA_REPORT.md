# Ithaca 3.0 · Collaudo e stabilizzazione

**Esito al 5 dicembre 2026: pronta per il collaudo utente.** I flussi centrali sono stati provati con un viaggio sintetico e la PWA ha superato la ricarica e la scrittura offline. Prima di considerare concluso il collaudo di pubblicazione restano le prove su smartphone reali. Lo schema 3, la chiave `ithaca:data:v3` e i riferimenti stabili tra viaggi, gruppi, giorni e voci sono quelli della baseline.

## Baseline e interventi

Il workspace conteneva già modifiche di Ithaca 3.0. Sono state preservate. La suite iniziale superava 32 test. L’avvio della baseline nel browser locale e il primo viaggio di prova non hanno generato errori console. Il falso avviso di modifiche non salvate è stato riprodotto nella baseline.

| Processo | Prima | Dopo | Miglioramento ottenuto |
| --- | --- | --- | --- |
| Aggiunta in serie | Invio aggiungeva già una riga e manteneva il campo. La stessa azione poteva intervenire durante la composizione | Invio aggiunge una riga a testo confermato. La composizione in corso viene ignorata | Un Invio per voce. La tastiera rimane nel campo e gli altri gruppi mantengono lo stato |
| Ritrovare una prenotazione | Il filtro Da fare o Fatti poteva nascondere la nota | Una query cerca in tutto il viaggio. Svuotandola si torna al filtro precedente | Il risultato si trova senza cambiare filtro |
| Assegnare una giornata | Il menu mostrava soltanto le giornate già salvate esplicitamente | Il menu propone anche le date di calendario senza luogo | La voce si colloca nella giornata direttamente dall’editor |
| Inserire una casella nella nota | Occorreva conoscere la sintassi testuale | Un pulsante inserisce il marcatore nel testo e riporta il focus alla nota | Una sola azione con un’area cliccabile di almeno 44 px in lettura |
| Chiudere l’editor | Aprire e richiudere un pannello poteva far scattare la conferma | Il confronto avviene sui valori del modulo. Tornare ai valori iniziali rende di nuovo possibile chiudere | La conferma compare quando il modulo contiene modifiche |
| Aggiornare un pagamento | Riselezionare Pagato poteva lasciare il vecchio importo | Il tocco sullo stato già attivo vale come scelta esplicita | Pagato è aggiornabile senza passare per uno stato intermedio |
| Raggiungere l’aggiunta rapida | Il “+” flottante poteva coprire Invio di una riga | Il “+” occupa uno spazio nella barra inferiore | I tre collegamenti e l’aggiunta hanno aree distinte |
| Ritentare un ripristino | Il selettore poteva ignorare lo stesso file e mantenere una ricerca obsoleta dopo l’import | Il file può essere riselezionato e il ripristino azzera query e filtri della sessione | Le voci importate appaiono senza una ricerca precedente |

L’editor rende esplicita la rimozione dell’importo pagato quando si sceglie “Da pagare” o “Non indicato”. Le note verificano la riga originale prima di aggiornare una casella. Questo evita di modificare un’altra riga se la nota è cambiata in una seconda scheda. L’Itinerario mostra gli orari di fine nella stessa giornata e rifiuta una fine che precede l’inizio. Il precache risolve i percorsi rispetto all’ambito PWA e richiede asset freschi.

## Risultati

**Suite e controlli tecnici.** 37 test passati. Le cinque regressioni aggiunte coprono ricerca con filtro precedente, selezione di date a cavallo d’anno, orari nello stesso giorno, quota insufficiente per la copia di ripristino e percorsi del precache. Sintassi JavaScript, import dei moduli e `git diff --check` verificati. La suite precedente è integra.

**Browser e viaggio sintetico.** Giappone, 12–24 ottobre, con sei gruppi, volo, hotel di più giorni, attività con e senza orario, idee, luoghi, costi e note. I totali iniziali quadravano a 1.409 € registrati, 1.050 € pagati, 324 € da pagare e 35 € non indicati. Con il volo corretto e riselezionato come pagato, totale e pagato sono aumentati entrambi di 10 €. Prove riuscite per ricerca senza accenti, persistenza della query mentre si sposta una voce, link HTTP/HTTPS, checkbox locale e lettura delle note. L’inserimento in serie ha superato le venti voci con titoli lunghi, caratteri speciali, emoji, giapponese e Incolla. In una seconda sequenza di 20 inserimenti ho verificato esattamente 20 nuove righe, focus conservato e campo vuoto anche dopo un Invio extra. La console non ha segnalato errori nei flussi conclusi.

**Layout e accessibilità.** Quaderno, Itinerario e Spese controllati con contenuti a 320, 375, 390, 430, 768 e 1280 px. Nessun overflow orizzontale nelle 18 combinazioni della build conclusiva. Ho ispezionato visivamente le tre viste e l’editor a 390 px durante il collaudo. Una seconda acquisizione del Quaderno ha confermato la nuova posizione del “+”. Sono stati controllati i nomi accessibili dei campi, l’uso di Invio e il focus conservato. Il controllo non equivale a una certificazione di accessibilità o a una prova con screen reader mobile.

**Importazione ed esportazione.** Attraverso il selettore file dell’app ho importato fixture v1, v2 e v3. La v1 includeva una nota storica incompleta, la v2 una checklist completata. Ho aperto “Dati originali” per verificare il riferimento di una prenotazione migrata. Un JSON malformato ha prodotto un errore e lasciato intatto l’archivio. Ho scaricato e reimportato il backup esportato dall’app e la copia precedente al ripristino. Sulla build conclusiva ho ripetuto l’importazione v2. Ripetibilità della migrazione e rifiuto di riferimenti fra viaggi sono coperti dalla suite.

**Offline.** Dopo il caricamento della shell e degli asset ho arrestato il server localhost. Nel browser ho ricaricato, aperto il viaggio, creato e spuntato voci, modificato una nota, registrato un costo e segnato un pagamento. La ricarica successiva conservava i dati. Ho ripetuto il ciclo di scrittura e ricarica sulla cache finale `ithaca-shell-v30-6`. L’attivazione della cache è confermata dal funzionamento con server spento. L’aggiornamento da un service worker precedente è coperto dai test dei percorsi e dell’attivazione. Il passaggio completo con una scheda v2 ancora aperta non è stato ripetuto in questa sessione.

**Stress dello storage.** 25 viaggi, 250 gruppi e 1.500 voci con note lunghe e dati originali. Archivio sintetico di 1.761.740 byte UTF-8, circa 3,52 MB se contato a due byte per unità UTF-16. Su 100 iterazioni Node, il 95º percentile era 0,39 ms per ricerca in un viaggio da 60 voci, 1,03 ms per generazione HTML e 0,26 ms per i selector economico e temporale insieme. Sono misure locali senza layout DOM. A quota simulata esaurita, la scrittura ha mostrato un errore, l’ultimo archivio è rimasto identico e un salvataggio successivo è riuscito dopo aver liberato quota. La soglia reale dipende dal browser. Un ripristino richiede spazio per la copia precedente.

## File interessati

- `js/app.js`, `js/components/modal.js` e `js/components/notebookEditor.js` per inserimento, note, pagamenti, ricerca, editor e ripristino.
- `js/notebookModel.js`, `js/views/notebookViews.js` e `js/notebookStore.js` per filtri, giornate, viste e protezione dalla quota.
- `css/notebook.css`, `service-worker.js` e `DEPLOY.md` per barra inferiore, focus, scroll e cache.
- `tests/core.test.mjs` e `tests/notebook.test.mjs` per le regressioni.

## Valutazione e limiti

Per scrivere e spuntare voci, ritrovare prenotazioni e calcolare gli importi, Ithaca richiede meno passaggi manuali di un foglio di viaggio equivalente. Il vantaggio è più evidente quando le stesse informazioni servono nel quaderno, nel calendario e nelle spese. Questa è una valutazione del flusso provato, non una misurazione con utenti reali.

Restano da provare su iPhone con Safari e su Android con Chrome la tastiera virtuale, la composizione IME reale, la rotazione, le safe area, l’installazione e l’avvio standalone. Resta opportuno verificare l’aggiornamento reale con una scheda della release precedente aperta su un’origine HTTPS di prova. Il tool browser ha interrotto un tentativo di verifica dopo l’ultima modifica grafica. La sessione successiva ha completato le 18 misure responsive e la prova offline, mentre la ripetizione del round trip finale è limitata all’import v2. Le prove sono state condotte su origini localhost dedicate con archivi sintetici.

Sono rimasti invariati i tre flussi principali e il modo in cui sono identificati e conservati i record. Non sono state introdotte dipendenze o modifiche allo schema. Nessuna pubblicazione o push eseguiti.
