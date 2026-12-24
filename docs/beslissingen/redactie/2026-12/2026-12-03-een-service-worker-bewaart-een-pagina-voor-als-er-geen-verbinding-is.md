# Een service worker bewaart één pagina voor als er geen verbinding is

- **Datum:** 3 december 2026
- **Besluit:** de site krijgt een service worker die één pagina bewaart en die alleen toont als het openen van een pagina geen antwoord krijgt (#1928).
  Hij registreert zich voor elke bezoeker.
  Pushmeldingen blijven uit.
  - **Wat hij doet:** `public/sw.js` bewaart bij het installeren alleen `/offline.html`, in een cache met een versie in de naam.
    Hij kijkt alleen naar het openen van een pagina en geeft elk antwoord van de server ongewijzigd door, ook een fout.
    Hij gebruikt _navigation preload_, zodat een pagina één verzoek is en één keer telt als bezoek.
  - **Twee teksten:** meldt de browser dat er geen netwerk is, dan staat er "Je bent offline", en de pagina laadt opnieuw zodra er weer een netwerk is.
    Anders weten we niet of het aan de verbinding of aan de host ligt, en noemt de tekst allebei.
    We vragen geen andere site of die wel werkt.
  - **De versie is een hash van de pagina:** `pnpm --filter site error-pages` zet hem in `sw.js`, en een test faalt als hij niet past.
    Een nieuwe versie neemt meteen over (`skipWaiting`), want de worker houdt niets bij behalve die ene pagina.
  - **Uitzetten:** `src/sw-off.js` is de versie die de caches leegmaakt en zichzelf afmeldt; de README van de site zegt hoe.
  - **De tests in de browser** laten de worker buiten, behalve `e2e/offline.spec.ts`, zodat elke andere test elk verzoek zelf ziet.
- **Waarom:** zonder verbinding ziet een bezoeker nu de foutmelding van de browser, en in de app op het beginscherm lijkt de site dan kapot.
  Eén vaste pagina kan niet verouderen, bevat niets over de bezoeker en vraagt niets van een ander domein.
  Een versie uit de inhoud vergeet niemand bij te werken.
- **Alternatieven:** geen service worker, zoals tot nu toe.
  Of een worker die ook de homepage of de laatste koppen bewaart; dat is offline lezen, met het risico op verouderde pagina's, en dat bleef buiten.
  Of de worker alleen voor de geïnstalleerde app; dat is extra code, en een bezoeker in een tabblad heeft er net zo veel aan.
  Of een versie die we met de hand ophogen; die vergeet je makkelijk.
