# De kaart Eredivisie sinds 1990/91 op Historie toont drie clubs met ons in het midden

- **Datum:** 13 december 2026
- **Besluit:** de kaart "Eredivisie sinds 1990/91" op `/wedstrijden/historie` toont drie clubs uit de opgetelde stand, met sc Heerenveen in het midden (#2062).
  - De kaart kiest de drie clubs met `standingsAround`, zoals de kaart Stand: staan we eerste of laatste, dan zijn het de eerste of de laatste drie.
    Telt de stand minder dan drie clubs, dan staan ze er allemaal.
  - De plaatsen zijn die uit de hele ranglijst.
    Onze rij is gemarkeerd, en een schermlezer hoort "onze club".
  - De cijfers zijn seizoenen en punten, met punten als kerncijfer en een legenda onder de tabel.
  - Onder de kop staat "Onze eindstanden opgeteld, tot en met 2025/26.", met het laatste seizoen uit de gegevens.
  - De kaart krijgt geen anker en geen afbeelding om te delen.
  - De kaart blijft wit.
    Daarmee wijken we hier af van de vlakregel die een ranglijst het zachte vlak geeft (_De vier vlakken van een kaart hebben een betekenis, en elke kaart volgt de eerste regel die past_ in `designsysteem/`).
- **Waarom:** bezoekers zien onze plek en de clubs om ons heen zonder door te klikken.
  Seizoenen en punten passen op een smalle telefoon, en je ziet over hoeveel seizoenen de punten zijn verdiend.
  Plaats en punten staan in de tabel, en zonder zin lijkt het een stand van de competitie, met het lopende seizoen erbij.
  De kaart is een voorproefje, en de pagina heeft een eigen adres om te delen.
  De kaarten eromheen in de rechterkolom zijn wit.
- **Alternatieven:** alleen een zin en een link; gespeeld en punten, zoals de kaart Stand (met getallen van vier cijfers schuift de tabel op 320 pixels dan opzij); de oude zin of geen zin onder de kop; een anker en een afbeelding om te delen, zoals de kaart Mijlpalen; het zachte vlak, zoals de kaart Stand op de homepage.
- **Keuzes bij het bouwen** (13 december 2026):
  - De tabel krijgt `stickyColumns`, zoals de tabel op de pagina.
    Een clubnaam zonder link breekt dan alleen bij een spatie of streepje, en met grote tekst blijven plek en club in beeld.
    - **Later:** zie _De tabel van de kaart Eredivisie sinds 1990/91 heeft geen vaste kolommen_ (13 december 2026, #2062): met de echte getallen paste de tabel zo niet op 320 pixels.
  - Telt de stand minder dan drie clubs, dan zegt het verborgen bijschrift "de clubs rond sc Heerenveen" in plaats van "drie clubs rond sc Heerenveen".
- **Later:** sinds 27 december 2026 staat de kaart in de linkerkolom; zie _De kaart Eredivisie sinds 1990/91 staat op Historie altijd links_.
