# Ithaca · Fase 02 · Riepilogo del viaggio

La Fase 02 integra il Riepilogo approvato nell’applicazione. La homepage della Fase 01 e le altre viste conservano i loro componenti. Il prototipo resta il riferimento per il confronto visivo.

## Integrazione e dati

- La testata usa il colore e la fotografia del viaggio già salvati. Mostra partenza, ritorno, giorni della settimana, durata inclusiva e stato temporale. Usa il calendario locale del dispositivo e si aggiorna al ritorno in primo piano e al cambio del giorno. Il prossimo trasporto viene rivalutato al cambio del minuto.
- Le scorciatoie contano le checkbox incomplete e riepilogano le spese per valuta con i calcoli esistenti. A Parigi il collaudo ha distinto 799 € registrati, 332 € di residuo e spese con pagamento non indicato. Il residuo apre il filtro già disponibile nella sezione Spese.
- Trasporti e soggiorni mostrano il conteggio e l’ordine cronologico. Da cinque voci restano visibili le prime due e l’ultima. Se il prossimo trasporto sarebbe nascosto, rimane visibile anche quello e il numero sul comando di espansione si adegua. L’espansione agisce sul DOM e conserva bozza, controllo attivo e posizione del pulsante.
- Le tratte della stessa prenotazione aprono la voce originale e la spesa entra nel totale una sola volta. I soggiorni mostrano le notti e l’importo nella valuta originale. Le informazioni importanti derivano dalle voci fissate dall’utente, escludendo quelle già mostrate nelle liste logistiche.
- Gli Appunti riusano il salvataggio, i collegamenti sicuri, la vista completa e gli editor esistenti. Il Riepilogo mostra i due più recenti. Le modifiche conservano la data di creazione.

### Collegamenti effettivi

| Comando | Vista o funzione |
| --- | --- |
| I miei viaggi | `#/home` |
| Note e Da fare | `/notebook` e filtro `todo-shortcut` |
| Spese e residuo | `/expenses` e `/expenses/due` |
| Itinerario | `/itinerary` |
| + | `new-item` e menu globale esistente |
| Dettaglio | `read-item` con ID originale |
| Vedi tutti | `all-journals` |
| Date | `edit-trip` |
| Inviti del viaggio vuoto | `new-logistics` con il profilo dell’editor corrispondente |

## File e componenti

| File | Intervento |
| --- | --- |
| `js/views/tripOverview.js` | Struttura del Riepilogo, copertina, date, calcoli visualizzati, liste e appunti recenti. Riusa `tripCover`, `overviewStatus`, `transportLegs`, `boardLabel`, `completion`, `totals`, `formatMoney`, `recentNotes` e `noteMarkup`. |
| `js/app.js` | Collegamenti agli editor e alle viste esistenti, stato dell’espansione per viaggio e aggiornamento temporale. |
| `js/calendar.js` | `todayKey` accetta un istante esplicito, usando quello del dispositivo per impostazione predefinita. |
| `css/trip-overview.css`, `index.html` | Stili circoscritti al Riepilogo, con palette e font della Fase 01. |
| `js/components/icons.js` | Icone di spunta e modifica riusate nel Riepilogo. |
| `service-worker.js` | Cache `ithaca-shell-fase02-1` e inclusione del foglio di stile nell’app offline. |
| `tests/overviewPhase02.test.mjs`, `tests/ithaca31.test.mjs`, `tests/ithaca32.test.mjs` | Quattro nuovi test e adeguamento delle asserzioni di presentazione sul costo A/R. Le verifiche sui dati e sull’assenza di doppio conteggio restano attive. |
| `qa/ithaca-fase-02/` | Catture dell’applicazione reale con archivio di prova. |

## Collaudo

### Test automatici

`npm test` ha confermato 50 test nella baseline e 54 dopo l’integrazione. I nuovi casi verificano copertina, date incomplete, anno bisestile, cambio di anno e ora legale, ordine e visibilità delle liste, prossima partenza con fuso, appunti multilinea sicuri e valute separate.

### Browser e responsive

In Edge sono state verificate 66 combinazioni fra 11 viaggi e le larghezze 320, 375, 390, 430, 768 e 1280 px, senza scorrimento orizzontale. Il collaudo ha incluso le liste espanse, copertine colorate e con foto, intestazione e barra inferiore visibili durante lo scorrimento, nomi, orari, importi e testo multilinea. A 1280 px trasporti e soggiorni si affiancano.

Sono stati provati apertura e ritorno dalla homepage, filtro delle attività incomplete, collegamenti a Note, Itinerario e Spese, menu +, apertura ed editing della prenotazione condivisa, completamento delle date, aggiornamento al ritorno in primo piano, creazione, modifica ed eliminazione degli appunti e mantenimento della bozza durante l’espansione. Il viewport mobile in Edge verifica il layout e l’interazione emulata. La tastiera e la safe area fisica richiedono un passaggio su smartphone reale.

### Aggiornamento, offline e backup

Su un’origine locale separata, un service worker con la cache della Fase 01 controllava una pagina prima dell’aggiornamento. Il nuovo worker è passato in attesa, poi si è attivato alla chiusura del client precedente. L’archivio di prova è rimasto identico byte per byte e la nuova cache ha sostituito quella precedente. A rete disattivata sono stati verificati ricaricamento del Riepilogo, CSS, foto salvata, navigazione a Note e salvataggio con persistenza di un appunto multilinea. La chiave dell’archivio e lo schema v4 restano quelli esistenti.

Il browser ha scaricato il JSON, che è stato letto e poi importato dalla stessa interfaccia. Il ripristino ha ricostituito gli 11 viaggi, compresa la foto, e ha creato la copia locale precedente al ripristino. Le verifiche automatiche coprono anche le migrazioni pregresse e il rifiuto degli import non validi senza danni all’archivio.

### Differenze e limiti osservati

- Il Riepilogo mantiene il comando Impostazioni reale e la barra inferiore dell’app. Le etichette delle tratte usano il tipo e il ruolo quando disponibili. Il nome della voce identifica un trasporto senza tipo o ruolo specifico.
- Il fuso orario viene usato quando è registrato. Con data ma senza fuso o ora affidabile, il Riepilogo evidenzia soltanto partenze in giorni successivi. Per un’ora ripetuta nel ritorno all’ora solare usa il primo istante compatibile, così una tratta che potrebbe essere già partita perde l’indicazione al primo orario possibile.
- Nel confronto visivo è stata isolata una regola delle liste Note che alterava le colonne dei trasporti. Le catture finali mostrano le righe dopo la correzione.
- Il collaudo dell’aggiornamento e del backup è locale. Il tentativo aggiuntivo di avviare WebKit locale è rimasto bloccato all’avvio. Sono ancora da verificare Safari su un iPhone fisico, la tastiera virtuale, la safe area e l’aggiornamento di una PWA installata sullo smartphone.

## Schermate dell’applicazione

| Scenario | Cattura |
| --- | --- |
| Parigi · due voli, un soggiorno e spese per valuta | [Parigi](qa/ithaca-fase-02/01-parigi.jpg) |
| Giappone · quattro voli e tre soggiorni | [Giappone](qa/ithaca-fase-02/02-giappone.jpg) |
| Sud-est asiatico · liste compatte | [Compatto](qa/ithaca-fase-02/03-asia-compatto.jpg) |
| Sud-est asiatico · sette tratte e sei soggiorni espansi | [Trasporti](qa/ithaca-fase-02/04-asia-espanso.jpg) · [Soggiorni](qa/ithaca-fase-02/14-soggiorni-espansi.jpg) |
| Val d’Orcia · viaggio in corso e prossimo treno | [In corso](qa/ithaca-fase-02/05-in-corso.jpg) |
| Islanda · viaggio appena creato | [Stato vuoto](qa/ithaca-fase-02/06-islanda-vuoto.jpg) |
| Londra · viaggio concluso | [Concluso](qa/ithaca-fase-02/07-concluso.jpg) |
| Lisbona · foto salvata e partenza domani | [Copertina](qa/ithaca-fase-02/08-lisbona-foto.jpg) |
| Porto · una data | [Date incomplete](qa/ithaca-fase-02/09-date-incomplete.jpg) |
| Edimburgo · attraversamento dell’anno | [Cambio d’anno](qa/ithaca-fase-02/13-cambio-anno.jpg) |
| Appunti · tre righe salvate | [Appunti](qa/ithaca-fase-02/10-appunti-multilinea.jpg) |
| Parigi · dettaglio della prenotazione originale | [Prenotazione](qa/ithaca-fase-02/11-prenotazione-originale.jpg) |
| Parigi · 1280 px | [Desktop](qa/ithaca-fase-02/12-desktop.jpg) |
