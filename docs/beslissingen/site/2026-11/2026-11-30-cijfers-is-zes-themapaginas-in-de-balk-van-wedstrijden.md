# Cijfers is zes themapagina's in de balk van Wedstrijden

- **Datum:** 30 november 2026
- **Besluit:** Seizoen, Resultaten, Doelpunten, Rondom, Historie en Beker en Europa zijn elk een pagina onder Wedstrijden, met een link in de balk (#1812).
  Een pagina biedt alleen een keuze als elke kaart haar volgt.
- **Waarom:** één pagina deed alles.
  Ze mengde één seizoen met alle seizoenen, en 7 van haar 18 blokken volgden de keuze van competitie niet of maar half.
- **Alternatieven:** twee pagina's, een seizoen en alle seizoenen; de thema's als pagina's onder Cijfers, wat een derde niveau in het menu geeft; een pagina per cijfer, wat veel dunne pagina's geeft.
- **Keuzes bij het bouwen** (1 december 2026, Resultaten als eerste pagina, #1814):
  - **Eén opbouw:** `ThemePage` in de site zet de kop, de keuzes, de kerngetallen, de kaarten en de bronvermelding neer.
    Elke kolom is een sectie met een naam, en de bronvermelding staat onder beide kolommen.
  - **Kaartvlakken:** de kaart in de brede kolom is wit en de kaarten in de zijkolom zijn zacht.
    Uitslagen geteld is op Resultaten dus wit, en op Cijfers en de pagina van een club blijft ze zoals ze was.
  - **Records:** op Resultaten heet de kaart Uitersten van een seizoen nu Records, met het anker `#records`.
    Wat erin staat, blijft, en op Cijfers blijft ze Uitersten.
  - **De ring naast de tabellen:** zie _`DonutChart.WithTables` zet de ring naast de tabellen waar daar plaats voor is_ in `designsysteem/`.
  - **Kerngetallen:** onder elk getal staat wat het telt.
    De punten per wedstrijd zijn 3 voor winst en 1 voor gelijk in elke wedstrijd van de keuze, ook in de beker.
    **Later:** zie _Een kaart over één seizoen telt de punten zoals dat seizoen ze telde_ (1 december 2026): op de pagina van een seizoen tot en met 1994/95 is het 2 voor winst.
  - **Niets te tonen:** zonder gespeelde wedstrijd staat er één zin in plaats van de kerngetallen en de kaarten.
    Het lopende seizoen zegt "Van 2026/27 is nog geen wedstrijd gespeeld.", met een link naar het vorige seizoen en naar alle seizoenen.
    Een seizoen dat voorbij is, zegt "Van 2010/11 hebben we geen uitslagen.", met een link naar alle seizoenen.
  - **De balk:** tot #1817 heeft de balk van Wedstrijden geen link naar Resultaten.
    De link Cijfers houdt het seizoen van de pagina vast.
- **Keuzes bij het bouwen** (1 december 2026, Doelpunten en Rondom, #1815):
  - **Drie kerngetallen:** Doelpunten heeft de doelpunten voor en tegen, onze doelpunten per wedstrijd en hoe vaak we de nul hielden.
    Strafschoppen blijft een kaart en is geen vierde kerngetal.
  - **Kaartvlakken:** op Doelpunten is Doelpunten per kwartier wit, en zijn De nul gehouden en Strafschoppen zacht.
    Op Rondom, met twee even brede kolommen, zijn Toeschouwers en Scheidsrechters wit en is Formaties zacht.
    Op Cijfers blijven de kaarten zoals ze waren.
  - **De ringen naast de tabel:** zie _`DonutChart.WithTables` zet ook twee ringen naast hun tabel_ in `designsysteem/`.
  - **Een lege kolom:** zonder scheidsrechter en zonder formatie heeft Rondom geen tweede kolom, en blijft haar plaats leeg.
    Een lege sectie met een naam zegt een schermlezer niets.
  - **De balk:** tot #1817 heeft de balk van Wedstrijden geen link naar Doelpunten en Rondom.
- **Keuzes bij het bouwen** (1 december 2026, Seizoen en Historie, #1816):
  - **Kaartvlakken:** op Seizoen zijn de drie kaarten in de brede kolom wit en is Reeksen zacht.
    Op Historie zijn alle drie de kaarten wit.
    Verloop op de ranglijst is daarmee wit; op Wedstrijden was ze zacht.
    Op Cijfers blijven de kaarten zoals ze waren.
  - **Reeksen** heeft op Seizoen de laatste regel "Alle wedstrijden van het seizoen".
  - **Twee tabellen naast elkaar:** zie _`DataTable.More` zet twee tabellen naast elkaar waar daar plaats voor is_ in `designsysteem/`.
  - **Wij en Zij:** op Seizoen heten de rijen van de tabel Eerste doelpunt "Wij" en "Zij", want de kop van de tabel zegt de rest.
    Voor en Tegen was het alternatief, maar de tabel ernaast gebruikt Voor al voor de stand bij de rust.
    Op Cijfers blijven de rijen "Wij scoren eerst" en "De tegenstander scoort eerst".
  - **Onder de grafiek van Historie** staan wat ze toont, dat de cijfers in De seizoenen staan, de afgetrokken punten en de seizoenen in de Eerste divisie.
    **Onder De seizoenen** staan "Een seizoen linkt naar zijn pagina Seizoen.", wat de cijfers tellen en welke competitiewedstrijden ontbreken.
  - **Seizoen zonder uitslagen:** een seizoen dat voorbij is en geen gespeelde wedstrijd heeft, zegt "Van 2010/11 hebben we geen uitslagen.", zonder link, want Seizoen heeft geen alle seizoenen.
  - **De balk:** tot #1817 heeft de balk van Wedstrijden geen link naar Seizoen en Historie, en de links op Wedstrijden naar Cijfers blijven.
- **Keuzes bij het bouwen** (1 december 2026, Beker en Europa en de balk, #1817):
  - **Kaartvlakken:** Per competitie en Europa per land staan in twee even brede kolommen en zijn wit.
    Op Cijfers waren ze zacht.
  - **Kerngetallen:** de wedstrijden in de beker zijn die in de KNVB Beker, zonder de Johan Cruijff Schaal, zoals de regel KNVB Beker in de kaart.
    Gewonnen telt elke gewonnen wedstrijd met de ronde "Finale"; van oude wedstrijden zonder naam van de ronde weten we dat niet, en het label zegt dat.
    Zonder wedstrijd in de beker of in Europa ontbreken de getallen van dat deel, en "Land onbekend" telt niet als land.
  - **Onze plek in de competitie:** de link onder de stand op Wedstrijden gaat naar de bovenkant van Seizoen, waar onze plek bij de kerngetallen staat.
  - **Een pagina zonder keuze:** de balk van Seizoen en van Beker en Europa leest `?competitie=` niet en geeft niets door.
  - **Wat met Cijfers verdwijnt:** de lange namen van de rijen onder Eerste doelpunt; ze heten overal "Wij" en "Zij".
    Ook de naam Uitersten verdwijnt: de kaart heet Records.
  - **Tekst op 200%:** de pagina Toegankelijkheid noemt in plaats van Cijfers de themapagina's die dan nog zijwaarts schuiven: Rondom, Historie en Beker en Europa.
    Gemeten op 360 pixels breed met letters van 32 pixels, op de kopie van acceptatie van 25 november 2026.
    Het onderdeel `CardGroup` blijft in het designsysteem, ook al gebruikt geen pagina het nu.
- **Keuzes bij het bouwen** (1 december 2026, de regel en de kaarten met een link, #1818):
  - **De regel volgt wat de pagina telt:** heeft het seizoen geen wedstrijd van de gekozen competitie, dan tellen de regel en zijn link alles, zoals de pagina zelf.
  - **Liever geen regel dan een halve:** als de wedstrijden van alle seizoenen niet te lezen zijn, of geen aantal toeschouwers hebben op Rondom, blijft de regel weg.
  - **Kaartvlakken:** de kaarten met een link zijn zacht, zoals de zijkolom waar ze staan.
    Op Historie is "Records" wit, zoals de kolom daar.
  - **Meer van …:** een beschrijvingslijst met de link als term en het feit eronder, met een lijn ertussen.
    De namen van de links zijn de namen in de balk, en ze gaan naar dezelfde pagina als de balk.
    Zonder zege noemt het feit van Resultaten geen grootste zege.
    Onder de lijst staat "Alle wedstrijden van het seizoen", zoals bij Reeksen, omdat de kaarten in de brede kolom alleen de competitie tellen.
  - **Zonder anker:** de kop heeft een `id` om de kaart te noemen, maar geen anker en geen plek in `anchors.ts`.
- **Later:** zie _Beker en Europa zijn twee themapagina's onder Wedstrijden_ (4 december 2026, #1938): de pagina Beker en Europa is nu de twee pagina's Beker en Europa, en de balk heeft zeven themapagina's.
  De keuzes bij het bouwen van #1817 gelden nu voor die twee pagina's, behalve dat Per competitie op Historie staat.
- **Later:** zie _De tabel met alle seizoenen sorteert op haar eigen pagina, de kaart niet_ (13 december 2026, #2057): onder de grafiek van Historie linkt "De seizoenen" nu naar de pagina met alle seizoenen, en de zin zegt dat de cijfers van alle seizoenen daar staan.
- **Later:** zie _Europese scheidsrechters hebben op Rondom een eigen kaart en pagina_ (20 december 2026, #2243): op Rondom van alle seizoenen staat de kaart Scheidsrechters in de eerste kolom, en Scheidsrechters in Europa boven Toeschouwers in de tweede.
- **Later:** zie _Elke uitslag van een wedstrijd noemt de thuisclub eerst_ in `designsysteem/` (22 december 2026): "Grootste zege" op de kaart "Meer van …" noemt de thuisclub eerst, met "uit" ervoor bij een uitwedstrijd (#2374).
- **Later:** zie _Doelpunten van een seizoen heeft geen regel "Sinds …" onder de kerngetallen_ (23 december 2026, #2485): op Doelpunten van Spelers vervalt de regel.
  De themapagina's van Wedstrijden houden hem.
- **Later:** zie _De kaarten die de regel voor warm en sterk duidelijk breken, krijgen nu hun vlak_ in `designsysteem/` (25 december 2026, #2597): Doelpunten per kwartier is nu sterk, niet wit, en Uitslagen geteld op de pagina van een club is zacht.
- **Later:** zie _Een link naar een kaart komt op die kaart uit en zegt wat je daar vindt_ (25 december 2026, #2588): de link onder de stand heet "Naar het verloop op de ranglijst" en gaat naar die kaart op Seizoen.
- **Later:** zie _Records en Toeschouwers zijn voor elke keuze dezelfde kaart_ (26 december 2026): Rondom heeft een brede en een smalle kolom, en niet meer twee even brede.
- **Later:** zie _Spelers en de pagina van een seizoen hebben geen kaart Meer van meer_.
- **Later:** zie _Formaties staat bij Speeltijd en niet meer op Rondom_.
- **Later:** zie _Een kaart die de keuze van de pagina niet volgt, zegt dat onderaan_ (27 december 2026, #2705): een pagina biedt een keuze ook als een kaart haar niet volgt, zolang de kaart dat zegt.
