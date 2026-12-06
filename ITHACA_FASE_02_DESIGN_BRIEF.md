# Ithaca · Fase 02 · Revisione finale del Riepilogo

[Apri il prototipo](prototypes/fase-02/index.html) in un browser e usa **Scenario di prova** per cambiare viaggio. I viaggi sono dimostrativi e la data di riferimento è il 5 dicembre 2026. Le modifiche di prova durano fino alla ricarica della pagina.

## Scelte di design

| Area | Soluzione proposta |
| --- | --- |
| Header | Il ritorno «← I miei viaggi» rimane visibile durante lo scorrimento. Il marchio è quello della Fase 01. Il selettore degli scenari sta fuori dall’interfaccia dell’app. |
| Testata | Colore personalizzato e foto facoltativa con velatura. Partenza e ritorno condividono mese e anno quando coincidono. Ai passaggi di mese o anno, ciascuna data è completa. «Modifica date» o «Completa date» apre l’editor direttamente dalla testata. |
| Stato del viaggio | Giorni alla partenza e durata complessiva, inclusiva di partenza e ritorno, hanno numeri in evidenza quando i dati sono disponibili. Restano «Partenza domani», «Si parte oggi», giorno e progresso durante il viaggio, «Viaggio concluso» e «Date da definire». |
| Da fare e Spese | Due scorciatoie affiancate. Spese mostra totale registrato, residuo noto e, se presente, la dicitura «Pagamenti non indicati». Nel dettaglio il pagato, il residuo e i pagamenti sconosciuti mantengono importi distinti. |
| Voli e trasporti | Il titolo mostra il totale delle tratte. Fino a quattro sono tutte visibili. Da cinque compaiono le prime due, l’ultima e «Mostra altri X trasporti» nel punto delle righe nascoste. L’espansione ripristina la sequenza cronologica e può essere richiusa. Ogni riga conserva tipo, orari, luoghi e data di arrivo se cambia il giorno. Nel viaggio in corso l’anteprima evidenzia il primo trasporto con data successiva al giorno di prova. Andata e ritorno possono aprire la stessa prenotazione. |
| Dove dormi | Superficie beige, intervallo e notti con accento terracotta. Nome, località e trattamento occupano una colonna distinta. Il prezzo appare in piccolo dove esiste una spesa collegata alla struttura. Titolo con totale ed espansione secondo la stessa regola dei trasporti. |
| Informazioni importanti | Righe brevi per le informazioni segnate esplicitamente, con accesso al dettaglio. |
| Appunti | Campo multilinea e due appunti recenti in ordine cronologico inverso, con righe a capo e scorrimento della pagina. «Vedi tutti» apre la lista completa. Il dettaglio permette modifica ed eliminazione. |
| Viaggio appena creato | L’aggiunta delle date è nella testata. Volo, soggiorno e informazione sono azioni di avvio compatte. Scrivere un appunto è già possibile. Gli inviti scompaiono quando il contenuto corrispondente è presente. |
| Navigazione | Riepilogo, Note, +, Itinerario e Spese nella barra inferiore. Le azioni aprono anteprime con dati dimostrativi. |

Crema **#F8F5EE**, petrolio **#244B50**, terracotta **#B56B50**, blu notte **#293D61** e oliva **#667A58** riprendono la Fase 01. Le superfici scure adottano tonalità adatte a testo chiaro. I titoli usano un serif di sistema e i controlli un sans serif locale. Sul desktop le liste di trasporti e soggiorni si affiancano.

## Collegamenti per la successiva integrazione

Le finestre del prototipo simulano le interazioni. Nell’app, il Riepilogo dovrà riusare i collegamenti e i dati seguenti.

| Comando | Destinazione nell’app |
| --- | --- |
| I miei viaggi | Homepage della Fase 01 (`#/home`). |
| Note | Sezione Note e relative categorie (`/notebook`). |
| Da fare | Sezione Note con il filtro delle informazioni incomplete già in uso (`todo-shortcut`). |
| Spese | Sezione Spese del viaggio (`/expenses`), con i calcoli e gli importi registrati esistenti. |
| Itinerario | Itinerario del viaggio (`/itinerary`). |
| + | Menu esistente di aggiunta (`new-item`), che apre l’editor originale della voce scelta. |
| Voli, soggiorni e informazioni importanti | Dettaglio della voce originale (`read-item`) tramite il suo identificativo. Tratte di una stessa prenotazione condividono la voce e la relativa spesa. |
| Vedi tutti | Vista completa degli Appunti cronologici (`all-journals`). Nel prototipo anche la scheda Note riusa la finestra dimostrativa degli Appunti. |
| Modifica o completa date | Editor del viaggio esistente. |

Il Riepilogo dovrà leggere date, copertina, tratte, soggiorni, spese e appunti dal viaggio e dalle voci già registrate. Nell’app il conto alla rovescia dovrà usare il giorno reale e la selezione del prossimo trasporto dovrà usare anche l’ora reale quando la partenza è completa di orario. Scenari e test mantengono un riferimento temporale controllato.

## Catture

| Scenario | Schermata |
| --- | --- |
| Futuro semplice | [Parigi](prototypes/fase-02/screenshot/01-parigi.jpg) |
| Multidestinazione | [Giappone](prototypes/fase-02/screenshot/02-giappone.jpg) · [Quattro voli e tre soggiorni](prototypes/fase-02/screenshot/10-giappone-soggiorni.jpg) |
| In corso | [Val d’Orcia](prototypes/fase-02/screenshot/03-in-corso.jpg) |
| Appena creato | [Islanda](prototypes/fase-02/screenshot/04-islanda-vuoto.jpg) |
| Concluso | [Londra](prototypes/fase-02/screenshot/05-londra-concluso.jpg) |
| Copertina e partenza imminente | [Lisbona](prototypes/fase-02/screenshot/06-lisbona-foto.jpg) |
| Sette tratte e sei soggiorni | [Sud-est asiatico compatto](prototypes/fase-02/screenshot/07-sud-est-asiatico.jpg) · [Trasporti espansi](prototypes/fase-02/screenshot/15-sud-est-espanso.jpg) |
| Partenza oggi | [Atene](prototypes/fase-02/screenshot/08-partenza-oggi.jpg) |
| Una data | [Porto](prototypes/fase-02/screenshot/09-una-data.jpg) |
| Cambio d’anno | [Edimburgo](prototypes/fase-02/screenshot/13-edimburgo.jpg) |
| Cambio di mese | [Copenaghen](prototypes/fase-02/screenshot/14-copenaghen.jpg) |
| Prenotazione condivisa | [Dettaglio andata e ritorno](prototypes/fase-02/screenshot/11-dettaglio-volo.jpg) |
| Appunti multilinea | [Due appunti recenti e campo di scrittura](prototypes/fase-02/screenshot/16-appunti-multilinea.jpg) |
| Desktop | [Parigi a 1280 px](prototypes/fase-02/screenshot/12-desktop.jpg) |

La copertina dimostrativa è stata creata con ImageGen integrato e salvata in [lisbona.jpg](prototypes/fase-02/lisbona.jpg). Prompt di riferimento: fotografia editoriale realistica da un miradouro di Lisbona, tetti terracotta e luce tardo pomeridiana sul Tago, toni caldi e petrolio, inquadratura orizzontale, senza scritte.

## Verifica

Gli 11 scenari sono rientrati nella larghezza del documento a 320, 390, 430 e 1280 px, per 44 combinazioni. A Parigi e in Giappone tutte le tratte sono subito visibili. Nel Sud-est asiatico le liste compatte mostrano tre righe ciascuna e si espandono rispettivamente a sette tratte e sei soggiorni, conservando la bozza dell’appunto. Sono stati verificati il prossimo treno del viaggio in corso, il completamento delle date, i passaggi di mese e anno e la copertina fotografica.

A Parigi il riepilogo distingue 799 € registrati, 439 € pagati, 332 € da pagare e 28 € con pagamento da indicare. Sono stati verificati creazione, elenco completo, modifica ed eliminazione di un appunto multilinea. I 50 test dell’app sono passati.

Il collaudo usa dati dimostrativi in memoria. I collegamenti all’app descritti sopra sono il riferimento per la fase di integrazione.
