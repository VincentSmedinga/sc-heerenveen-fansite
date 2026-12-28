# Het liggende veld loopt in een kaart tot de randen en toont namen in vakken van 76 pixels

- **Datum:** 23 december 2026
- **Besluit:** `MatchPitch` past liggend in een kaart van 696 pixels (#2451).
  - In een `Card` loopt het liggende veld op het scherm tot de zijranden van de kaart, zonder zijlijnen en ronde hoeken.
    Op papier blijft het binnen de tekst.
  - Een naam heeft een vak van hoogstens 4,75 rem (76 pixels).
    Met vijf rijen is dat minder, omdat de rijen daar dichter op elkaar staan.
    De keeper staat op 0,056 van de lengte van zijn doellijn en de rijen beslaan 0,389 (rechtop blijft het 0,075 en 0,365).
  - De rondjes zijn liggend 2,5 rem, ook in een breed venster.
  - Staan twee spelers van een team op dezelfde hoogte in rijen die naast elkaar liggen, zoals de middelste aanvallende middenvelder en de spits in 4-2-3-1, en zijn beide namen lang, dan staat een van de twee 1 rem lager.
    Dat is zo tot een veld van 50 rem, waar de rijen te dicht op elkaar staan.
    Lang is: de breedste regels van beide namen tellen samen 19 letters of meer.
    Een naam breekt na een spatie of streepje, en alleen als hij niet in het vak past (ongeveer 11 letters).
  - Staat er één ploeg op het veld, dan staat het halve veld liggend links, met wat onder het veld hoort (de wissels) ernaast.
    Onder dat veld en ernaast staan de uitleg, en daaronder de zin en de lijst van de andere ploeg.
  - `MatchPitch` heeft `heading` voor de kop van de kaart, op de regel van de clubs en formaties.
- **Waarom:** naast de zijkolom van een wedstrijd is er 694 pixels.
  Met het oude naamvak van ongeveer 56 pixels braken namen midden in een woord.
  Het veld houdt zijn verhouding 16 bij 9 (3 bij 2 bij een volle formatie).
- **Alternatieven:** het veld over de volle breedte met de zijkolom eronder; een vaste hoogte van 400 pixels; rondjes van 48 pixels met een hoger veld; de tegenstander rechts op het halve veld; de rijen verder uit elkaar in plaats van een speler lager (de afstand is dan niet genoeg zonder het veld breder te maken); de namen afbreken.
- **Later:** zie _De pagina van een wedstrijd heeft meer lucht, een lichter grijs en kleinere uitslagen_ (23 december 2026, #2476): onder de kop van de kaart staat evenveel wit als erboven.
- **Later:** zie _Op het liggende veld breekt een achternaam niet_ (28 december 2026, #2794): de keeper, de rijen, de breedte van een naamvak en de grens bij vijf rijen zijn anders.
