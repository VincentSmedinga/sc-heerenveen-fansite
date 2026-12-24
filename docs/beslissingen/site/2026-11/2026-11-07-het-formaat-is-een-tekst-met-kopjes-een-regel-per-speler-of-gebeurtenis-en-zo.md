# Het formaat is een tekst met kopjes, een regel per speler of gebeurtenis, en zo weinig tekens als kan

- **Datum:** 7 november 2026
- **Besluit:** de tekst heeft kopjes, elk op een eigen regel, voor onze kant (`Opstelling`, `Bank`, `Wissels`, `Doelpunten`, `Kaarten`, `Strafschoppen`) en daarna `Tegenstander` met dezelfde kopjes (#830).
  Een kopje dat ontbreekt, is leeg, en hoofdletters en de volgorde van de kopjes doen er niet toe.
  Elke regel is een speler of een gebeurtenis:
  - `Opstelling` en `Bank`: `<rugnummer> <naam>`, en `(a)` achter de naam van de aanvoerder, zoals `4 Van Aken (a)`.
    Voor onze kant volstaat een rugnummer van de selectie van het seizoen.
  - `Wissels`: `<minuut> <in> voor <uit>`, zoals `61 12 voor 8` of `90+2 Smit voor Jansen`.
  - `Doelpunten`: `<minuut> <scorer>` met `assist <naam>`, `strafschop` of `eigen doelpunt` erachter (`penalty` blijft ook gelezen worden).
    Onder het kopje van een kant staan de doelpunten die die kant kreeg.
    Bij een eigen doelpunt is de naam een speler van de andere kant: `70 Jansen eigen doelpunt` onder onze kant is een eigen doelpunt van de tegenstander.
  - `Kaarten`: `<minuut> geel|geel-rood|rood <naam>`, zoals `34 geel Jansen`.
  - `Strafschoppen`: `<minuut> gemist|gestopt <naam>`.
  - Een naam mag een rugnummer zijn, en een regel die met `#` begint, is commentaar.
- **Waarom:** de beheerder typt dit uit een bron die hij naast zich heeft, en elk teken dat niet hoeft, kost een fout.
- **Keuzes bij het bouwen** (7 november 2026):
  - **De regels van de lezer:** `readPastedReport` neemt de tekst, de selectie en wat het verslag al als bron had, en geeft de waarden van het formulier, wat elke regel werd, de keuzes en de regels die niet te lezen waren.
    Het leest eerst alle spelers, want een wissel, kaart of doelpunt kan boven of onder hen staan.
  - **Een kopje boven de eerste regel ontbreekt:** een regel zonder kopje is "niet gelezen", want niets zegt waar hij bij hoort.
  - **Een speler van de bank is geen aanvoerder:** het formulier kent die keuze niet (de rol is basis, basis en aanvoerder, of bank), dus `(a)` bij de bank is "niet gelezen".
  - **Een doelpunt van de tegenstander zonder opstelling:** staat de opstelling van de tegenstander niet of niet af in de tekst (minder dan elf spelers), dan is de naam van zijn scorer genoeg en komt hij in het veld "Andere naam".
    Is zijn kant af, dan moet de scorer in zijn opstelling staan.
  - **Een eigen doelpunt:** de scorer wordt gezocht aan de andere kant dan het kopje waaronder de regel staat, en het formulier krijgt `eigen`.
  - **Grenzen:** de tekst is hoogstens 20.000 tekens en er worden hoogstens 500 regels gelezen; een naam heeft hoogstens 100 tekens.
    Een regel in de lijst "Niet gelezen" toont hoogstens 120 tekens.
    Alles wat de lezer terugschrijft is tekst; React schrijft het uit en er is geen opmaak.
- **Later:** zie _De formatie staat in een keuzelijst met Anders, en de regel "Formatie: 4-3-3" leest het plakscherm met dezelfde regel_ (7 november 2026): het formaat heeft een regel voor de formatie erbij.
- **Later:** zie _Een rugnummer mag ontbreken_ in `hosting-en-data/` (8 november 2026): een regel onder `Opstelling` of `Bank` die niet met een getal begint, is een speler zonder rugnummer, zoals `Van Aken (a)`.
- **Later:** het woord achter een strafschop is `strafschop`; `penalty` blijft ook gelezen worden (zie _Een strafschop heet strafschop of str., nooit pen. of penalty_ in `redactie/`, 8 november 2026).
