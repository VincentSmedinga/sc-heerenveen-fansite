# Spelers met evenveel doelpunten delen één rij in de korte tabel met doelpuntenmakers

- **Datum:** 4 november 2026
- **Besluit:** in de korte vormen van de tabel met doelpuntenmakers (de kaart op de pagina van een club en de top 5 op Statistieken) delen spelers met evenveel doelpunten één rij, bij elke gelijke stand, met de namen in één cel gescheiden door komma's (#710).
  De pagina Spelers houdt een rij per speler.
  - **Waar:** `scorersByPlace` in `src/matches.ts` groepeert de spelers van `topScorersOf` of `topFiveOf` per plaats, in de volgorde van de lijst.
    `TopScorers` in `src/MatchViews.tsx` geeft de tabel die plaatsen bij `topOnly` en een plaats met één speler per speler zonder `topOnly`, dus er is één tabel en één telling.
  - **De zin boven de tabel:** hij telt spelers en blijft zoals hij was ("De top 5 van 17 spelers die scoorden"): "top 5" gaat over plaatsen en er valt niemand weg.
- **Waarom:** de kaart op de pagina van een club werd lang: 241 rijen over 25 kaarten, en bij sommige clubs 21 tot 23 namen.
  Met één rij per plaats zijn het er 67, en een kaart heeft nooit meer dan vijf rijen.
  Elke gelijke stand samenvoegen is één regel zonder drempel, en laat de plaatsen in de kolom niet herhalen.
  Het besluit dat gelijke plekken er allemaal bij horen, blijft waar: er valt niemand weg.
  De pagina Spelers is de volledige lijst, waarin een bezoeker zijn speler zoekt, en daar zou één cel met twintig namen hem verstoppen.
- **Nadeel:** een rij met meer dan één naam is hoger dan een rij met één, en de doelpunten in de rij gelden per speler, wat de cel niet zegt.
  Een bezoeker kan "3" bij drie namen lezen als het totaal van de groep.
  Een schermlezer leest de namen als één rijkop.
- **Alternatieven:** alleen de laatste plaats samenvoegen (86 rijen, en een gelijke stand eerder in de tabel blijft vijf rijen met dezelfde plaats); groepen van drie of meer (77 rijen, met een drempel die niemand ziet); alleen de kaart op de pagina van een club (Statistieken houdt zijn lange gelijke stand op plaats 5); alle drie de tabellen, Spelers ook; "elk" in de cel of een regel onder de tabel die zegt dat de doelpunten per speler zijn (afgewezen: de plaats en de komma's zeggen genoeg); één naam per regel in de cel (even hoog als nu); namen die midden in een naam mogen breken.
- **Later:** bij _Statistieken toont de top 5 van de doelpuntenmakers, en de volledige lijst staat op Spelers_ (31 oktober 2026): de kaart op Statistieken heeft sinds dit besluit hoogstens vijf rijen, ook als meer dan vijf spelers erin staan.
- **Later:** zie _Een spelersnaam mag afbreken op een spatie, ook in een tabel_ in `designsysteem/` (5 november 2026): een naam mag toch afbreken op een spatie.
- **Later:** zie _De doelpuntenmakers op Spelers tonen D/W waar de wedstrijden van elke speler bekend zijn_ (7 november 2026): een kaart met de kolom D/W heeft een rij per speler, dus daar vervalt het samenvoegen van spelers met evenveel doelpunten.
  De korte vormen zonder die kolom delen nog altijd één rij.
- **Later:** zie _De kaart Doelpuntenmakers tegen een club houdt haar top 5 en linkt naar een pagina met alle spelers_ (17 december 2026, #727): de kaart op de pagina van een club blijft de korte vorm met één rij per plaats, en de pagina met alle spelers die tegen de club scoorden heeft een rij per speler.
- **Later:** zie _Een top 5 houdt een gelijke stand tot drie namen, en een grotere groep wordt een zin_ (25 december 2026, #2611): er vallen nu namen weg als een groep op de rand groter is dan drie.
