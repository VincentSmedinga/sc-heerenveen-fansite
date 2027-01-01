# Prestaties

Dit bestand legt de nulmeting van de snelheid van de site vast (#798).
#799, #800, #802 en #803 vergelijken hun resultaat hiermee.
De nulmeting is van de acceptatieomgeving, <https://acc.sc.heerenveen.org>, gedaan voordat de site openbaar werd.
Sinds de lancering op 31 december 2026 meet de dagelijkse controle productie, <https://sc.heerenveen.org>.
Er is nog geen meting van productie zoals de nulmeting.

## Kort

- Vanuit Nederland scoort elke pagina 99 of 100 op prestaties, en 100 op toegankelijkheid en best practices.
- De eerste byte komt na 38 tot 69 milliseconden.
  Het rapport van 6 november 2026 vanuit de VS had 800 milliseconden voor de homepage.
  Dat verschil is afstand, en geen traagheid van de server.
- De SEO-score is 66 op elke pagina en telt niet mee: de omgeving stuurt bewust `noindex`.
- Elke pagina is 410 tot 434 KiB.
  Daarvan zijn 218 tot 237 KiB lettertypes en ongeveer 152 KiB JavaScript.
- De enige score onder 100 is prestaties op Spelers op mobiel (99), door een layoutverschuiving.

## De meting

- **Datum:** 6 november 2026, tussen 23:51 en 23:58 (Nederlandse tijd).
- **Plaats:** de computer van de projecteigenaar, in Nederland, op een thuisverbinding.
- **Omgeving:** <https://acc.sc.heerenveen.org>, zonder inlog.
  De omgeving stuurt `X-Robots-Tag: noindex, nofollow`.
- **Versie:** Lighthouse 13.6.0 (CLI), Google Chrome 157.0.8103.38 in headless-stand, Node 24.16.0.
- **Instellingen:** de standaard van Lighthouse.
  Mobiel is een Moto G Power (2022) op trage 4G, met een processor die 4 keer trager is.
  Bureaublad is `--preset=desktop`: 1350 pixels breed, 10 Mbit/s en geen vertraging van de processor.
  Beide gebruiken `simulate` voor de vertraging.
- **Runs:** drie per pagina en apparaat, na elkaar, met een koude browser.
  De tabel toont de middelste run: die met de middelste prestatiescore, en bij gelijke score die met de middelste LCP.
  Alle cijfers komen uit die ene run, zodat ze bij elkaar horen.
- **Pagina's:** de homepage, `/nieuws`, het artikel [`/redactie/we-zijn-terug`](https://acc.sc.heerenveen.org/redactie/we-zijn-terug), `/spelers`, het archief en `/bronnen`.
  Het archief is `/nieuws` zelf, want het nieuwsarchief staat op `/nieuws` (zie _Het nieuwsarchief staat op `/nieuws`, met 50 koppen per pagina en een filter per bron_ in `docs/beslissingen/site/`).
  Daarom staat het archief er twee keer in: pagina 1 en pagina 2 (`/nieuws?pagina=2`), een pagina verder terug.

### De opdracht

Draai dit buiten de repository, zodat er geen dependency bij komt.
`npm` zet Lighthouse in de map waar je het draait.
Chrome moet op de computer staan.

```sh
mkdir lighthouse && cd lighthouse
npm init -y && npm install lighthouse@13.6.0
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
mkdir -p uit
for apparaat in mobiel bureaublad; do
  for run in 1 2 3; do
    i=0
    for pad in "/" "/nieuws" "/redactie/we-zijn-terug" "/spelers" "/nieuws?pagina=2" "/bronnen"; do
      i=$((i+1))
      voorinstelling=""
      [ "$apparaat" = bureaublad ] && voorinstelling="--preset=desktop"
      npx lighthouse "https://acc.sc.heerenveen.org$pad" $voorinstelling \
        --output=json --output-path="uit/p$i-$apparaat-$run.json" \
        --chrome-flags="--headless=new" --quiet
    done
  done
done
```

Dit zijn 36 runs, ongeveer een minuut per rij van zes.
Draai ze na elkaar: tegelijk draaien maakt de cijfers slechter.
Uit elk bestand komen de scores (`categories`) en deze metingen (`audits`):

- LCP, CLS en TBT: `largest-contentful-paint`, `cumulative-layout-shift` en `total-blocking-time`;
- TTFB: `server-response-time`;
- gewicht: `total-byte-weight`;
- JavaScript en lettertypes: de overdrachtsgrootte van `script` en `font` in `resource-summary`.

## Nulmeting

Scores: prestaties / toegankelijkheid / best practices / SEO.
LCP in seconden, TBT en TTFB in milliseconden.
Gewicht, JavaScript en lettertypes in KiB, zoals ze over het netwerk gaan (gecomprimeerd).
Het gewicht is alles wat de pagina laadt, ook de JavaScript en de lettertypes.

| Pagina                                              | Apparaat   | Scores               | LCP  | CLS   | TBT | TTFB | Gewicht | JavaScript | Lettertypes |
| --------------------------------------------------- | ---------- | -------------------- | ---- | ----- | --- | ---- | ------- | ---------- | ----------- |
| Homepage (`/`)                                      | mobiel     | 100 / 100 / 100 / 66 | 0,82 | 0,023 | 1   | 47   | 415,0   | 151,8      | 218,5       |
| Homepage (`/`)                                      | bureaublad | 100 / 100 / 100 / 66 | 0,24 | 0,000 | 0   | 44   | 414,9   | 151,8      | 218,4       |
| Archief, pagina 1 (`/nieuws`)                       | mobiel     | 100 / 100 / 100 / 66 | 0,97 | 0,001 | 3   | 64   | 421,5   | 151,8      | 218,7       |
| Archief, pagina 1 (`/nieuws`)                       | bureaublad | 100 / 100 / 100 / 66 | 0,28 | 0,008 | 0   | 59   | 421,4   | 151,7      | 218,7       |
| Artikel van de redactie (`/redactie/we-zijn-terug`) | mobiel     | 100 / 100 / 100 / 66 | 0,81 | 0,002 | 6   | 40   | 410,5   | 151,8      | 218,7       |
| Artikel van de redactie (`/redactie/we-zijn-terug`) | bureaublad | 100 / 100 / 100 / 66 | 0,22 | 0,002 | 0   | 50   | 410,2   | 151,7      | 218,5       |
| Spelers (`/spelers`)                                | mobiel     | 99 / 100 / 100 / 66  | 0,94 | 0,068 | 1   | 44   | 434,4   | 152,6      | 237,1       |
| Spelers (`/spelers`)                                | bureaublad | 100 / 100 / 100 / 66 | 0,28 | 0,033 | 0   | 57   | 434,5   | 152,6      | 237,1       |
| Archief, pagina 2 (`/nieuws?pagina=2`)              | mobiel     | 100 / 100 / 100 / 66 | 0,97 | 0,001 | 4   | 53   | 420,7   | 151,9      | 218,4       |
| Archief, pagina 2 (`/nieuws?pagina=2`)              | bureaublad | 100 / 100 / 100 / 66 | 0,28 | 0,000 | 0   | 69   | 420,6   | 151,9      | 218,4       |
| Bronnen (`/bronnen`)                                | mobiel     | 100 / 100 / 100 / 66 | 0,93 | 0,001 | 5   | 38   | 412,2   | 151,8      | 218,7       |
| Bronnen (`/bronnen`)                                | bureaublad | 100 / 100 / 100 / 66 | 0,28 | 0,001 | 0   | 39   | 412,0   | 151,9      | 218,4       |

De drie runs liggen dicht bij elkaar.
Op Spelers op mobiel is de CLS 0,062, 0,066 en 0,068, en de prestatiescore elke keer 99.
Op de homepage op mobiel is de LCP 0,82 seconden in alle drie.

## Wat opvalt, en waarom

### SEO 66 op elke pagina

De audit `is-crawlable` faalt, omdat acceptatie `noindex, nofollow` stuurt.
Dat is bewust: alleen productie hoort in zoekmachines.
De score telt niet mee, en er is geen issue voor.

### Spelers op mobiel: prestaties 99, CLS 0,068

Dit is de enige score onder 100.
De CLS komt van twee verschuivingen van `div.hf-page-cells`, de kolommen met de kaarten, op het moment dat de lettertypes binnen zijn ("Web font loaded").
De pagina laadt ook een extra lettertype: Atkinson Hyperlegible Next `latin-ext` (18,7 KiB), dus 237 KiB lettertypes in plaats van 218.
Op bureaublad is de CLS 0,033, en de score 100.
De oplossing staat in #800 (lettertypes kleiner maken en laden zonder verspringen).

### Layoutverschuiving op de homepage

De CLS van de homepage op mobiel is 0,023, bijna geheel (0,020) op de eerste kaart, door hetzelfde wisselen van het lettertype.
Dat is binnen de grens van 0,1, maar het is de hoogste waarde na Spelers.
Ook dit is #800.

### Lettertypes zijn ruim de helft van het gewicht

Lettertypes zijn 218,4 tot 237,1 KiB van 410 tot 434 KiB.
Truculenta `latin` is alleen al 185 KiB, omdat het bestand drie assen bevat (gewicht, breedte en optische maat).
Dat is #800.

### JavaScript: 152 KiB op elke pagina

Elke pagina stuurt 151,7 tot 152,6 KiB JavaScript.
Lighthouse schat dat 48 tot 49 KiB daarvan ongebruikt is (`unused-javascript`, score 0,5), vooral in één bestand van 72 KiB.
Daarnaast is 14 KiB aan code voor oude browsers (`legacy-javascript`, onder andere `Array.prototype.at`).
Op mobiel is er één lange taak van 52 tot 54 ms, en de TBT is 1 tot 6 ms.
Het artikel van de redactie heeft op mobiel een maximale vertraging bij de eerste invoer (`max-potential-fid`) van 70 ms, met score 0,99.
Dit is #802.
Wat #802 deed en waarom het weinig is, staat in _Waarom de JavaScript niet veel kleiner wordt_ hieronder.
#802 noemt voor de homepage 106 KiB JavaScript en een TBT van 110 ms.
Deze meting telt 151,8 KiB (alle scripts, overdrachtsgrootte) en een TBT van 1 ms.
De oorzaak van het verschil is niet bekend.
#802 meet opnieuw met deze opdracht.

### Eerste byte: 38 tot 69 ms

Vanuit Nederland is de server snel.
Het rapport van 6 november 2026 vanuit de VS had 800 ms voor de homepage, dus daar was afstand het grootste deel.
De pagina's zijn dynamisch: de antwoorden hebben `cache-control: private, no-cache, no-store, max-age=0, must-revalidate`.
#799 beslist of publieke pagina's gecached moeten worden.
Deze waarde is de ondergrens voor wat #799 nog kan winnen.

### Het CSS-bestand blokkeert de eerste verf

Het stylesheet (15,8 tot 15,9 KiB) en `theme.js` blokkeren het tekenen.
Lighthouse schat 130 tot 150 ms winst op mobiel (`render-blocking-insight`, score 0).
De LCP is toch 0,8 tot 1,0 seconde op mobiel, en 0,2 tot 0,3 op bureaublad, dus dit kost de score niets.
Er is geen issue voor.

### De lettertypes komen laat in de keten

`network-dependency-tree-insight` heeft score 0 op elke pagina: eerst de pagina, dan het stylesheet, dan de lettertypes.
Elk lettertype wordt pas gevonden als het stylesheet binnen is.
Een preload van de belangrijkste lettertypes verkort de keten.
Dat hoort bij #800.

### Wat in orde is

- Toegankelijkheid is 100 op elke pagina.
- Best practices is 100 op elke pagina.
  De beveiligingsaudits waar #801 over gaat (`csp-xss`, `origin-isolation` en `clickjacking-mitigation`) zijn alleen informatief en tellen niet mee in de score.
- De CLS is op vijf van de zes pagina's op bureaublad en op vier van de zes op mobiel onder 0,01.
- De LCP is nergens boven 1,0 seconde, en de TBT nergens boven 6 ms.
- Er is nergens een afbeelding (0 KiB), dus geen LCP-afbeelding om te verbeteren.
- Elke pagina doet 17 verzoeken, en Spelers 19.

## Waarom de JavaScript niet veel kleiner wordt

Dit is de uitkomst van #802, gemeten op 7 november 2026 met dezelfde opdracht, op een lokale build vóór en na (mediaan van drie runs).
De homepage stuurt 153,9 KiB JavaScript, gecomprimeerd, en was 159,2 KiB.
De TBT is 2 ms, voor en na.

- **134,2 KiB is React en Next.js:** `react-dom` 71,1 KiB, de client van Next.js 37,2 KiB, hulpcode van Next.js 8,8 KiB, server-aanroepen 9,3 KiB, de uitvoeromgeving 5,0 KiB en de foutpagina 2,8 KiB.
  Daar kunnen we niets aan veranderen zonder het framework te vervangen.
- **18,5 KiB is onze eigen code:** de navigatie en de themaknop 10,6 KiB, de kaart met het deelplaatje en de aanwijzer van de staafjes 5,2 KiB, de rest 2,7 KiB.
  Ook zonder al die code is de bodem 134,2 KiB, 16% minder dan 159,2 KiB.
- **De `browserslist` helpt bijna niet:** Next.js zet zijn polyfills (1,4 KiB) altijd in het hoofdbestand.
  De 13 KiB aan "verouderde JavaScript" in het rapport van Lighthouse is zijn schatting voor het bestand van `react-dom` waarin die regels staan.
- **`sideEffects` helpt wel:** `package.json` van het ontwerpsysteem zegt dat alleen CSS bijwerkingen heeft, en daardoor laadt een pagina de client-code van onderdelen die ze niet gebruikt niet meer.
  Dat is 5,3 KiB minder op de homepage, 3,3%.

De beslissing staat in _De bouw weet welke browsers we ondersteunen: een `browserslist` gelijk aan Baseline 'widely available'_ in `docs/beslissingen/site/`.

## Zo meet je opnieuw

Draai de opdracht hierboven met dezelfde versie van Lighthouse, vanaf dezelfde computer of een in Nederland, en neem de middelste run per pagina.
Een andere versie van Lighthouse of van Chrome geeft andere scores, dus noem die bij elke nieuwe meting.
Zet de nieuwe meting onder de nulmeting, met datum en reden, en laat de nulmeting staan.
Op productie telt de SEO-score wel mee.

## De dagelijkse controle

De workflow [`lighthouse.yml`](../.github/workflows/lighthouse.yml) herhaalt deze meting elke dag en op verzoek, met de pagina's, het adres en de budgetten uit [`.github/lighthouse.json`](../.github/lighthouse.json).
Het adres is sinds de lancering op 31 december 2026 dat van productie, en de basiswaarden komen ook van daar.
De samenvatting van elke run staat bij de run in GitHub, met de laatste zeven runs ernaast.
De run zet zijn uitkomst ook in een notice met de titel `Lighthouse-uitkomst`: het aantal pagina's, of de vaste controles slaagden, de mediaan van de LCP en de laagste prestatiescore op de telefoon.
De importer leest die voor de kaart Snelheid op Site › Stand in het beheer.
De JSON-rapporten blijven 30 dagen als artifact, behalve na de wachtpagina van de host (zie hieronder).
Vaste controles laten de run falen, en GitHub mailt de eigenaar: geen verzoek naar derden, toegankelijkheid en best practices 100, en gewicht, JavaScript en lettertypes niet meer dan de basiswaarden in het bestand plus 5% (zie _De basiswaarden_ hieronder).
De tijdcontroles melden alleen, tot de eigenaar de budgetten vaststelt (`decideOn` in het bestand).
De beslissing en de redenen staan in `docs/beslissingen/werkwijze/`, onder _We meten zelf, elke dag, met een vast budget voor wat kan en een melding voor tijd_.
Een runner van GitHub meet niet vanuit Nederland en niet op dezelfde machine, dus de tijden wijken af van de nulmeting.
Vergelijk de tijden van de runs met elkaar, en de nulmeting met de runs alleen voor gewicht en aantallen.

### Hoe we de grenzen bijhouden

Is de controle rood om een grootte, dan lossen we dat binnen een week op.
We maken de pagina kleiner, of we verhogen de basiswaarde in `.github/lighthouse.json`.
In de pull request die verhoogt, staat wat groter werd.
Zet daarbij ook de nieuwe waarden en de datum van de run onder _De basiswaarden_.

### De basiswaarden

De waarden in `fixed.baselineKiB` komen uit de eerste run op productie, van 31 december 2026: [run 53044413333](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/53044413333).
Van mobiel en bureaublad telt per pagina de hoogste waarde.
In de tabel staat alles in KiB.

| Pagina                                 | Gewicht | JavaScript | Lettertypes |
| -------------------------------------- | ------- | ---------- | ----------- |
| Homepage (`/`)                         | 365,8   | 170,0      | 118,7       |
| Archief, pagina 1 (`/nieuws`)          | 363,1   | 159,9      | 118,7       |
| Artikel (`/redactie/we-zijn-terug`)    | 349,4   | 155,9      | 118,7       |
| Spelers (`/spelers`)                   | 374,6   | 171,9      | 118,7       |
| Archief, pagina 2 (`/nieuws?pagina=2`) | 363,1   | 159,9      | 118,7       |
| Bronnen (`/bronnen`)                   | 353,3   | 158,6      | 118,7       |

De grens is elke waarde plus 5%.
De lettertypes blijven op 118,7 KiB: alle pagina's rekenen met het lettertype `latin-ext` erbij (zie _De basiswaarden zijn ververst_).
Alleen Spelers haalde het in deze run; bij de andere vijf pagina's is er 18,7 KiB bij het gewicht opgeteld.

De vorige waarden kwamen uit de run van 16 december op acceptatie.
Sindsdien werd elke pagina 6,6 tot 11,3 KiB JavaScript en 17,1 tot 22,4 KiB gewicht zwaarder.
De homepage ging van 159,3 naar 170,0 KiB JavaScript en Spelers van 160,6 naar 171,9 KiB.
De runs tussendoor, met hun datum hieronder, laten zien wanneer de JavaScript groeide.
We hebben niet per bestand gemeten waar dat vandaan komt.

- **22 december:** ongeveer 2 KiB erbij op de homepage en Spelers.
- **23 december:** ongeveer 1,2 KiB erbij op elke pagina.
- **Tussen 24 en 26 december:** 2,5 tot 3,8 KiB erbij op elke pagina.
- **Tussen 26 en 31 december:** nog 1 tot 2 KiB erbij.
- **Productie:** op 31 december stuurde ze op elke pagina ongeveer 1,5 KiB meer JavaScript dan acceptatie, kort daarvoor gemeten.

De homepage en Spelers sturen 14 tot 16 KiB meer JavaScript dan het artikel van de redactie.
Ze laden onder meer de code van de deelknop, de inklapbare tabellen, de grafieken en de keuzeknoppen.
Elke pagina laadt ook een bestand van 16 KiB met onder meer de accountknop, de themaknop en trek-om-te-verversen.
Of die code pas bij gebruik kan laden, is niet uitgezocht.

### Als de host zijn wachtpagina stuurt

mijn.host stuurt een runner van GitHub soms de wachtpagina "One moment, please..." in plaats van onze site, en kan die niet uitzetten (#1733).
Lighthouse meet dan de wachtpagina, en die cijfers zeggen niets over de site.
Daarom herkent de run haar (#1737) aan de HTML die Lighthouse zelf kreeg, met dezelfde regel als de controles van de deploys (`apps/design-system-mcp/scripts/wait-page.js`).

Zo ziet zo'n run eruit:

- Hij slaagt, met een waarschuwing dat de site niet gemeten is.
- Kregen drie runs na elkaar de wachtpagina, dan is de derde rood en zegt hij dat de site 3 runs na elkaar niet gemeten is.
  Elke volgende run met de wachtpagina is ook rood, tot er weer een geslaagde meting is.
- De samenvatting en het log noemen de pagina's en apparaten die de wachtpagina kregen, met de tijd in UTC.
- Hij toetst geen budgetten en geen vaste controles.
- Hij bewaart geen rapporten en geen `lighthouse-metrics`.
  De volgende runs tonen hem dus niet in de geschiedenis.
  Wel bewaart hij het bestandje `lighthouse-wait-page`, met de datum en de hoeveelste run op rij het is.
  Daarmee tellen de volgende runs.
- Een run die om een andere reden mislukt voor de wachtpagina, bewaart dat bestandje niet.
  Hij telt niet mee en begint de telling niet opnieuw.
- Een pagina die de wachtpagina kreeg, meet de run op dat apparaat niet nog een keer.
  De andere metingen gaan door.
  Mislukt er daarvan een om een andere reden, dan is de run rood.
- De stap _Measure the response time of the host_ noemt de paden die de wachtpagina kregen, en toont daarvoor geen tijden.
  Die stap maakt de run niet rood.

Wat je dan doet:

- Bij een geslaagde run met de waarschuwing: niets.
  Hij heeft de site niet gemeten, dus hij zegt ook niets over een storing.
- Bij een rode run: meet vanaf je eigen computer (zie _Zo meet je opnieuw_).
- Wil je eerder cijfers, start de workflow dan later met de hand: `gh workflow run lighthouse.yml`.
  Ook zo'n run telt mee in de rij.

De run doet niets om langs de beveiliging te komen.
Hij verbergt niet dat hij een bestuurde browser is, verandert de User-Agent niet, wacht de controle niet uit en meet niet opnieuw om er voorbij te komen.

Stuurt de host de wachtpagina met een foutstatus (400 of hoger), zoals `503`, dan bewaart Lighthouse de HTML niet.
De run is dan rood en meldt alleen dat de meting faalde, na twee nieuwe pogingen, en bewaart ook geen `lighthouse-metrics`.

## Waar de antwoordtijd zit (#799)

Het rapport van 6 november 2026 vanuit de VS had 800 ms tot de eerste byte van de homepage.
Vanuit Nederland is dat 36 tot 107 ms.
Dit is gemeten op 7 november 2026, met dezelfde opdracht, op acceptatie, vóór de wijziging van #799.

TTFB in milliseconden, de middelste van drie runs met Lighthouse 13.6.0:

| Pagina                        | Apparaat   | Nulmeting (6 november) | 7 november |
| ----------------------------- | ---------- | ---------------------- | ---------- |
| Homepage                      | mobiel     | 47                     | 47         |
| Homepage                      | bureaublad | 44                     | 41         |
| Archief, pagina 1 (`/nieuws`) | mobiel     | 64                     | 45         |
| Archief, pagina 1 (`/nieuws`) | bureaublad | 59                     | 54         |
| Artikel van de redactie       | mobiel     | 40                     | 36         |
| Artikel van de redactie       | bureaublad | 50                     | 36         |

De wijziging van #799 raakt geen pagina, dus de TTFB erna is dezelfde.
De dagelijkse controle (zie hierboven) laat hem verder zien.
De cijfers veranderen binnen de ruis van een run: een enkele run kan 60 of 100 ms zijn.

Met `curl` is te zien waar de tijd zit.
Elke waarde is de middelste van 15 verzoeken, in milliseconden na het aankomen van het verzoek (zonder verbinding en TLS), met `DNT: 1`:

| Verzoek                                                                         | Eerste byte |
| ------------------------------------------------------------------------------- | ----------- |
| Homepage                                                                        | 41          |
| `/nieuws`                                                                       | 43          |
| Artikel van de redactie                                                         | 39          |
| `/bronnen`                                                                      | 40          |
| Een bestand dat de host zelf geeft (`/icon.svg`, `/robots.txt`, een lettertype) | 28 tot 32   |

- **Afstand:** de verbinding opzetten kost 20 ms (en 20 ms voor TLS) vanuit Nederland.
  Vanuit de VS zijn dat drie of vier keer zoveel rondjes van ongeveer 150 ms, dus afstand verklaart de 800 ms bijna helemaal.
- **De applicatie:** een pagina komt ongeveer 10 tot 15 ms later dan een bestand van dezelfde host.
  Dat is het maken van de pagina, met de koppen uit het geheugen van de server (vijf minuten, zie _De koppen staan vijf minuten in het geheugen van de server_ in `docs/beslissingen/site/`).
- **Het tellen van bezoeken:** een verzoek met `DNT: 1` telt niet, en een zonder wel.
  De eerste byte is bij beide gelijk (41 en 42 ms voor de homepage, 43 en 44 ms voor `/nieuws`), want het tellen gebeurt na het antwoord.
- **De proxy:** het zetten van de headers is niet te meten naast de rest.
- **De database:** de koppen komen uit het geheugen, dus bijna elk verzoek raakt hem niet.
  Het enige verzoek dat opviel was het eerste op `/spelers`, met 122 ms, wat past bij het vullen van dat geheugen.
- **Koude start:** niet gezien in deze metingen.
  De applicatie draaide steeds al.

De conclusie is dat weinig van de tijd van ons is.
Er is daarom niets weggehaald aan de pagina's.

### De cache van bestanden

Wat Next.js en de host al sturen, vóór de wijziging:

| Wat                                                  | Cache-Control                                             |
| ---------------------------------------------------- | --------------------------------------------------------- |
| Een pagina                                           | `private, no-cache, no-store, max-age=0, must-revalidate` |
| `/beheer`                                            | `no-store`                                                |
| `/_next/static` (scripts, stijlen en lettertypes)    | `public, max-age=31536000, immutable`                     |
| De bestanden in `public/` (pictogrammen, `theme.js`) | `public, max-age=0`                                       |

De bestanden in `public/` hebben geen hash in hun naam.
Met `max-age=0` vraagt een browser bij elke pagina of ze veranderd zijn, ook `theme.js`, dat het eerste tekenen blokkeert.
Nu: de pictogrammen en het plaatje voor gedeelde links een dag, en `theme.js` een uur (`apps/site/src/cache-headers.ts`).
De rest blijft zoals hij was.
Een pagina krijgt geen `s-maxage`, en de rooktest controleert dat, en dat het beheer `no-store` houdt.

## Waar de LCP op mobiel vandaan komt (#1579)

De dagelijkse controle meldt op mobiel een LCP van 1031 tot 1234 ms tegen een budget van 1100 ms.
De nulmeting hierboven had 0,81 tot 0,97 seconde, vanuit Nederland op een thuisverbinding.
Dit is gemeten op 22 en 23 november 2026.
De budgetten gaan niet omhoog en `enforce` blijft uit, tot de beslissing van 7 december 2026 (`decideOn`).

### De basiswaarden zijn ververst

Deze waarden golden tot 16 december 2026.
De waarden van nu staan onder _De basiswaarden_ in _De dagelijkse controle_.

De gewichten in `fixed.baselineKiB` kwamen uit de mediaan van de laatste zeven geldige dagelijkse runs van de workflow Lighthouse, uit de bestanden `lighthouse-metrics`: 15, 16, 17, 18, 20, 21 en 22 november 2026.
De run van 19 november is overgeslagen: hij faalde en mat foutpagina's van 12,8 KiB.
Per pagina is het de mediaan van 14 waarden: zeven runs, mobiel en bureaublad.
De vorige waarden waren de nulmeting van 6 november, voordat #800 de lettertypes van 218 naar 100 KiB bracht.

Een pagina met een teken uit het latin-ext-bereik (zoals een naam met een accent erboven) haalt een derde lettertype van 18,7 KiB.
Spelers doet dat elke dag, en op 22 november deed de homepage het ook, met een gewicht van 330,5 KiB.
De mediaan zelf had een grens van 318,7 KiB gegeven, en dus een rode run zonder dat de site zwaarder was geworden.
Daarom rekenen alle pagina's met het lettertype erbij: de lettertypes staan op 118,7 KiB en het gewicht is de mediaan plus 18,7 KiB.
Bij Spelers hoefde dat niet, want de mediaan had het al.

| Pagina                                 | Gewicht | JavaScript | Lettertypes |
| -------------------------------------- | ------- | ---------- | ----------- |
| Homepage (`/`)                         | 322,2   | 150,6      | 118,7       |
| Archief, pagina 1 (`/nieuws`)          | 323,2   | 145,9      | 118,7       |
| Artikel (`/redactie/we-zijn-terug`)    | 309,6   | 143,3      | 118,7       |
| Spelers (`/spelers`)                   | 324,4   | 151,4      | 118,7       |
| Archief, pagina 2 (`/nieuws?pagina=2`) | 323,3   | 145,9      | 118,7       |
| Bronnen (`/bronnen`)                   | 315,1   | 145,9      | 118,7       |

De grens was elke waarde plus 5%.

### Wat de LCP is

Op elke pagina is de LCP hetzelfde moment als de eerste verf (FCP): de eerste tekst die verschijnt.
Er is geen afbeelding op de pagina's, en de LCP is dus altijd een stuk tekst.
Uit de rapporten van de run van 22 november, mobiel, de middelste run:

| Pagina                 | LCP-element                                        | LCP             |
| ---------------------- | -------------------------------------------------- | --------------- |
| Homepage               | de inleiding in de eerste kaart (`p`)              | 1218 ms         |
| Archief, pagina 1 en 2 | de woordmerk-tekst in de kop (`.hf-logo-wordmark`) | 1197 en 1176 ms |
| Artikel                | de inleiding van het artikel (`p.hf-intro`)        | 987 ms          |
| Spelers                | de eerste alinea (`p`)                             | 1218 ms         |
| Bronnen                | de woordmerk-tekst in de kop                       | 1019 ms         |

### Waar de tijd naartoe gaat

Lighthouse meet de LCP niet, maar rekent hem uit: het neemt de echte run op de machine van de runner en speelt hem na met een trage 4G-verbinding (150 ms rondgang, 1,6 Mbit/s) en een processor die 4 keer trager is.
De echte run heeft een LCP van 0,66 seconde.
De nagespeelde heeft 1,2 seconde.
Het verschil is de verbinding die Lighthouse erbij rekent.

Voor de homepage op mobiel, 22 november:

- **De server:** 118 ms eerste byte, zoals de runner hem ziet.
  De nagespeelde run telt dat een op een mee, en 4 rondgangen (DNS, TCP, TLS en het verzoek) erbij: 733 ms tot de eerste byte.
  Dat is 60% van de LCP, en het is geen wijziging aan de pagina die dit verschuift.
- **Wat de pagina blokkeert:** het HTML-bestand (16,5 KiB), twee stylesheets (17,4 en 8,9 KiB) en `theme.js` (0,5 KiB), die tegelijk binnenkomen.
  Daarna ligt er nog ongeveer 490 ms tot de eerste verf.
- **De lettertypes:** twee (Truculenta 66,7 KiB en Atkinson 33,4 KiB), vooraf aangevraagd in de head.
  Ze zijn binnen voor de eerste verf en blokkeren niets: de tekst gebruikt eerst een vervangend lettertype met dezelfde maten (`font-display: swap`).
- **JavaScript:** 150 KiB, met lage prioriteit en `async`.
  Het blokkeert de eerste verf niet.
- **Afbeeldingen:** er zijn er geen.

De mediaan van de eerste byte op mobiel, over de zeven runs, is 156 tot 266 ms per pagina, en op `/nieuws` was hij op 22 november 432 ms.
Op een lokale computer is hij 15 tot 45 ms.

### Wat we probeerden, en wat het opleverde

Gemeten op een lokale build met dezelfde opdracht als hierboven: Lighthouse 13.6.0, mobiel, de middelste van drie runs per pagina, achter een kleine HTTP/2-proxy met TLS, zodat de protocolkeuze lijkt op die van acceptatie.
Zonder wijziging is de LCP 783 tot 928 ms; de server is lokaal 15 tot 45 ms.
De LCP springt in stappen van ongeveer 120 tot 150 ms (een rondgang), en wisselt op dezelfde pagina tussen twee waarden.
Alles hieronder valt binnen die ruis.
De rijen over de stylesheets en de CSS in het HTML-bestand zijn zonder proxy gemeten (gewoon HTTP, waar de build zonder wijziging gemiddeld 841 ms had), de andere met:

| Wat is veranderd (alleen om te meten)                            | Gemiddelde LCP van de zes pagina's                           |
| ---------------------------------------------------------------- | ------------------------------------------------------------ |
| Niets (de huidige build)                                         | 852 ms                                                       |
| Alle JavaScript (150 KiB) leeggemaakt                            | 850 ms                                                       |
| Alle lettertypes (100 KiB) leeggemaakt                           | 850 ms                                                       |
| Het tweede stylesheet (9,6 KiB) leeggemaakt                      | geen verschil (zes pagina's, zelfde waarden)                 |
| Het eerste stylesheet teruggebracht tot 7,5 KiB, het tweede leeg | geen verschil                                                |
| De twee lettertypes niet meer vooraf aanvragen                   | 831 ms                                                       |
| De CSS in het HTML-bestand zetten (`inlineCss` van Next.js)      | 1212 ms, dus slechter (+50 KiB, de CSS stond er ook nog los) |

Wat hieruit volgt:

- Minder bytes van JavaScript, lettertypes of CSS maakt de LCP niet korter, want ze zitten niet op het pad naar de eerste verf.
  Een andere lettertypesubset, minder JavaScript of minder CSS komt daarom niet in aanmerking voor dit issue.
- De LCP bestaat uit de verbinding en de eerste byte (ongeveer 60%) en één ronde stylesheets.
  Daar kan de pagina zelf niets aan veranderen.
- De enige post die van ons is, is de antwoordtijd van de server op de host: 100 tot 430 ms op acceptatie tegen 15 tot 45 ms op een lokale computer.

### Wat er nog is

De LCP is niet onder 1100 ms gekomen, en deze pull request verandert geen code die de LCP raakt, omdat geen goedkope verandering hem verschoof.
Wat overblijft, voor een nieuw issue:

- **De antwoordtijd van de server op de host** meten en verlagen: waar gaan de 100 tot 430 ms heen (de pagina maken, de database, de proxy, de host zelf), en hoeveel wint een kortere weg?
  De nagespeelde LCP telt elke milliseconde ervan mee.
  Dit is in #1594 gedaan: zie het hoofdstuk hieronder.

## Waar de antwoordtijd van de host naartoe gaat (#1594)

De antwoordtijd is te splitsen met `node scripts/response-time.js <adres> [runs] [pad ...]`.
Het doet gewone GET-verzoeken van buiten, zonder dependency, en vraagt met `DNT: 1` om niet geteld te worden.
Per pad meet het de DNS, de TCP-verbinding, de TLS-handshake en het wachten op de eerste byte, op een nieuwe verbinding (koud) en op een verbinding die net is gebruikt (warm).
Het vergelijkt de pagina's met een klein bestand dat de server ook uitdeelt, `/theme.js`: dat bestand loopt langs dezelfde host en dezelfde proxy, maar er hoeft geen pagina gemaakt te worden en er is geen database.
Het verschil in wachttijd, warm, is de tijd die de site aan het maken van de pagina besteedt.
Dat is een schatting: hij is niet te splitsen in de pagina zelf en de database, want dat kan van buiten niet.

Gemeten op 23 november 2026 op <https://acc.sc.heerenveen.org>, 30 runs per pad, de mediaan, vanuit Nederland op een thuisverbinding.
De pagina's draaiden warm: de server had net verzoeken gehad, en elke run deed eerst een koud en dan een warm verzoek.
De tijden zijn in milliseconden:

| Pad                         | Status | DNS | TCP | TLS | Wachten (koud) | Eerste byte (koud) | Hoogste | Wachten (warm) | Pagina maken |
| --------------------------- | ------ | --- | --- | --- | -------------- | ------------------ | ------- | -------------- | ------------ |
| `/theme.js` (klein bestand) | 200    | 3   | 20  | 29  | 25             | 79                 | 96      | 28             |              |
| `/`                         | 200    | 3   | 20  | 30  | 40             | 95                 | 114     | 45             | 16           |
| `/nieuws`                   | 200    | 3   | 22  | 30  | 39             | 93                 | 118     | 42             | 14           |
| `/redactie/we-zijn-terug`   | 200    | 3   | 22  | 30  | 31             | 87                 | 105     | 37             | 9            |
| `/spelers`                  | 200    | 3   | 22  | 30  | 37             | 93                 | 122     | 39             | 11           |
| `/bronnen` (10 runs)        | 200    | 3   | 23  | 30  | 34             | 87                 | 87      | 38             | 10           |

De rij van `/bronnen` komt uit een eerdere meting van dezelfde dag met 10 runs: bij de meting met 30 runs duurde de TCP-verbinding 273 ms omdat het adres van de meter was geblokkeerd (zie hieronder), en dat zegt niets over die pagina.

### Wat dit zegt

- **De pagina maken en de database samen: 7 tot 16 ms.**
  Dat is wat de site zelf kost, en het is de enige post die wij kunnen veranderen.
  Het komt overeen met de 15 tot 45 ms eerste byte op een lokale computer.
  De pagina's halen hun gegevens uit een cache in het geheugen van de server (`cacheFor`), dus een kortere weg met een cache wint hier niets meer.
- **De host en de weg erheen: 25 tot 28 ms wachten voor een bestand van een halve kilobyte, en ongeveer 55 ms voor DNS, TCP en TLS.**
  Dat is de verbinding van deze computer met de host, en de weg van LiteSpeed naar Node.
  Wij kunnen die niet veranderen zonder een andere host of een CDN, en dat valt buiten dit issue.
- **Van deze computer is de eerste byte 79 tot 95 ms, koud.**
  De dagelijkse controle meldt 156 tot 266 ms per pagina op mobiel, gemeten op een runner van GitHub, en 432 ms op `/nieuws` op 22 november.
  Dat verschil van 70 tot 340 ms zit dus niet in de site: ze maakt de pagina's in 7 tot 16 ms.
  Het zit in de weg tussen de runner en de host, of in de runner zelf.
  Van buiten is dat niet verder te splitsen.
- **Eén uitschieter per run:** de hoogste eerste byte is 96 tot 122 ms, niet meer dan 30 ms boven de mediaan, dus de server vertraagt niet af en toe.

### Een meting kan het adres van de meter laten blokkeren

Op 23 november 2026 antwoordde het IPv6-adres van acceptatie (`2a11:4881:1:9523::1`) niet meer vanaf de computer van de projecteigenaar.
`ping6` meldde 100% pakketverlies, `curl -6` kwam niet aan, en Node viel na 250 ms terug op IPv4, wat in één meting een TCP-tijd van 273 ms gaf.
IPv4 bleef gewoon werken, en IPv6 op de computer zelf ook (`https://ipv6.google.com`).
In de eerste meting stond dat het adres van de host misschien niet antwoordde.
Dat klopte niet: mijn.host meldde dat de beveiliging van de server rond 08:29 150 verbindingen binnen 30 seconden zag vanaf de thuisverbinding, tijdens deze meting, en de IPv6-reeks blokkeerde.
De blokkade is opgeheven en die reeks staat nu op de uitzonderingslijst.
Het IPv6-adres hoort bij het pakket, dus de AAAA-record blijft staan.

Wat we hieruit houden:

- Het script wacht een seconde tussen twee runs (`defaultPauseMs`), zodat het hooguit één nieuwe verbinding per seconde opent.
  Een meting van 10 runs voor zes paden duurt daardoor ongeveer een minuut.
- Een TCP-tijd van ongeveer 250 ms of meer is geen eigenschap van de host: het is een IPv6-verbinding die niet doorkomt en een terugval op IPv4.
  Een meting waarin dat gebeurt, telt niet mee.
- De metingen in de tabel hierboven zijn van vóór de blokkade (20 ms TCP).

### Wat er niet is gedaan

Er is geen verandering aan de site gedaan.
Geen enkele post die van ons is, is meer dan 16 ms.
Een `Server-Timing`-header of een logregel met de tijd van het maken van de pagina is bewust niet toegevoegd: de proxy van Next.js draait voor de pagina en kan de tijd van de pagina niet meten, en 7 tot 16 ms is te klein om de moeite van een meting per verzoek te lonen.
De LCP komt hierdoor niet onder de 1100 ms; wat er nog is, staat in het nieuwe issue (zie de pull request).

## De antwoordtijd gemeten vanaf de runner (#1596)

De dagelijkse Lighthouse-controle draait na de samenvatting ook `node scripts/lighthouse.js response-time`.
Dat splitst de antwoordtijd in DNS, TCP, TLS en wachten, koud en warm, met het script van het hoofdstuk hierboven.
Het doet dat op dezelfde runner als Lighthouse, voor het kleine bestand en de pagina's van de meting, en zet de tabel in de samenvatting van de run, onder "Antwoordtijd van de host, gezien vanaf deze runner".
Het adres komt uit `.github/lighthouse.json`, 10 runs per pad, met een pauze van een seconde tussen twee runs.
Een mislukte meting laat de run niet mislukken: de samenvatting zegt dan wat er misging.
Krijgt een pad de wachtpagina van de host, dan noemt de samenvatting dat pad en staan er geen tijden voor (zie _Als de host zijn wachtpagina stuurt_).

Een runner van GitHub is geen bezoeker in Nederland.
Een deel van het verschil met de meting van een thuisverbinding is afstand, en GitHub laat niet kiezen waar een gratis runner staat.
De LCP uit de dagelijkse controle is daardoor een bovengrens voor wat een Nederlandse fan ziet.

Gemeten in drie runs van de workflow, elk met 10 runs per pad en een pauze van een seconde tussen twee runs, de mediaan, in milliseconden, op <https://acc.sc.heerenveen.org>:

- de geplande run van 23 november 2026 (start 16:03 UTC);
- een handmatige run van 24 november 2026 (start 08:27 UTC);
- een handmatige run van 24 november 2026 (start 08:38 UTC), na afloop van de vorige.

Per run wijken de pagina's weinig van elkaar af in DNS, TCP en TLS, want die horen bij de verbinding en niet bij de pagina.
Daarom staat hieronder per post de laagste en hoogste mediaan over de zeven paden en de drie runs, naast de meting van thuis uit het hoofdstuk hierboven:

| Post                          | Runner van GitHub, 3 runs | Thuisverbinding, 23 november |
| ----------------------------- | ------------------------- | ---------------------------- |
| DNS                           | 1 tot 2                   | 3                            |
| TCP                           | 84 tot 97                 | 20 tot 23                    |
| TLS                           | 88 tot 99                 | 29 tot 30                    |
| Wachten, koud, kleine bestand | 90 tot 102                | 25                           |
| Wachten, koud, pagina's       | 100 tot 125               | 31 tot 40                    |
| Eerste byte, koud, pagina's   | 278 tot 321               | 87 tot 95                    |
| Pagina maken (warm verschil)  | 9 tot 29                  | 9 tot 16                     |
| Hoogste eerste byte, pagina's | 292 tot 479               | 87 tot 122                   |

De runner stond bij de geplande run volgens het logboek van GitHub in `us-east-1` bij AWS.
Bij de twee handmatige runs laat het logboek de regio leeg, en de samenvatting van de runs noemt nergens een plek.
De plek van de runner is dus voor één van de drie runs bekend en niet te kiezen: een gratis runner laat dat niet toe.

### Wat de runner zegt

- **Bijna alles van het verschil is een verbinding over een grotere afstand.**
  Eén rondreis kost op de runner 84 tot 97 ms (de TCP-verbinding), thuis 20 tot 23 ms.
  De TLS-handshake kost op de runner opnieuw ongeveer een rondreis.
  Het wachten op de eerste byte van het kleine bestand is 90 tot 102 ms, dus ook ongeveer één rondreis, en thuis 25 ms.
  De host en de weg van LiteSpeed naar Node kosten op de runner dus niet meer dan thuis: het verschil in wachttijd, 65 tot 77 ms, is het verschil in rondreis.
- **De pagina maken kost op de runner 9 tot 29 ms**, tegen 9 tot 16 ms thuis.
  De site is ook vanaf de runner niet de post die groot is.
- **De eerste byte, koud, is op de runner 278 tot 321 ms.**
  Dat telt een nieuwe verbinding mee (DNS, TCP en TLS): ongeveer 190 ms van de 278 tot 321.
  Het wachten zelf, de post die Lighthouse als TTFB meet, is 100 tot 125 ms op de mediaan, en Lighthouse meldt in dezelfde runs 100 tot 398 ms.
  De mediaan van deze meting zit dus aan de onderkant van wat Lighthouse ziet.
- **Waar de 70 tot 340 ms naartoe gaan:** de ondergrens, ongeveer 70 ms, is afstand (een extra rondreis).
  Wat daarboven zit, tot 398 ms in een enkele Lighthouse-meting, zit niet in de mediaan van dit script.
  Het is één verzoek dat langer duurt, en deze meting kan niet zeggen of dat de runner, de weg of de host is.
  Het hoogste antwoord in dit script is 292 tot 479 ms voor de pagina's, en 593 en 681 ms voor het kleine bestand in twee runs.
- **Een runner van GitHub is geen bezoeker in Nederland.**
  Een deel van het verschil met de thuisverbinding is afstand, en de LCP uit de dagelijkse controle is daardoor een bovengrens voor wat een Nederlandse fan ziet.
  Hoeveel lager de LCP voor een fan is, zegt deze meting niet: de afstand verklaart ongeveer 70 ms van de wachttijd.
- **Geen van de TCP-tijden is ongeveer 250 ms of meer**, dus de beveiliging van de host heeft het adres van de runner in deze drie runs niet geblokkeerd, en alle drie tellen mee.

### Wat de runner niet kan zeggen

- Waar de runner stond bij de twee handmatige runs, en of de plek bij elke run dezelfde is.
- Waarom één verzoek soms 300 tot 600 ms duurt: drie runs met elk 10 metingen per pad zijn te weinig om uitschieters te verklaren.
- Wat een bezoeker in Nederland ziet: daarvoor is de thuisverbinding, en een verwachting op grond van de afstand, het beste wat we hebben.

Deze metingen veranderden niets aan het budget en de beslissing van 7 december 2026: `lcpMs` bleef 1100, `enforce` bleef `false` en `fixed.baselineKiB` bleef gelijk.
Deze cijfers horen bij die beslissing.
