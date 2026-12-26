# Een nieuw onderdeel `MatchBars` voor rijen van balkjes met een plaats per wedstrijd

- **Datum:** 7 december 2026
- **Besluit:** een nieuw onderdeel voor rijen van balkjes met een label, één plaats per wedstrijd, met een eigen legenda (#2007).
  Het gebruikt de vier tonen van de `SplitBar` en voegt een gearceerde plaats en een grondlijn toe.
  - **De rijen:** `MatchBars` krijgt het aantal plaatsen (`places`) en de rijen, elk met een label en de plaatsen of een tekst, zoals "geen opstellingen".
    Alle rijen hebben even brede plaatsen en staan onder elkaar; een kortere rij laat de rest leeg.
    Een plaats is gespeeld (een hoogte van 0 tot 1 en een toon), `not-played` of `no-line-up`.
  - **Gespeeld:** een balkje dat op de grond staat, in de volle kleur van zijn toon, met de klassen van `split-bar.css`.
    Een vol balkje is 28 pixels hoog, zo hoog als de `SplitBar` met getallen bij gewone tekst, en blijft zo hoog als de tekst groter wordt.
    Een balkje is altijd minstens 2 pixels hoog, zodat een invaller in de laatste minuten te zien is.
  - **Niet gespeeld:** alleen een grondlijn in de nieuwe rol `--hf-colour-chart-baseline` (blauw 100 in licht, blauw 700 in donker).
    Die lijn is versiering.
  - **Geen opstelling:** de volle hoogte, met schuine lijnen in de nieuwe rol `--hf-colour-chart-hatch` en het vlak van de kaart ertussen.
    Dat is grijs 600 in licht (5,92:1 op het zachte vlak) en staal 500 in donker (3,76:1).
    Er ligt geen tint onder de lijnen: op de tint van de grondlijn haalde staal 500 in donker maar 2,2:1.
  - **Het label boven de rij:** is de rij smaller dan 13 keer de kleine tekst, dan staat het label boven zijn rij.
    Dat gebeurt op een telefoon bij 200% tekst, en niet in de smalste zijkolom bij gewone tekst.
  - **Legenda:** `MatchBars.Legend` toont een vlakje en een woord voor elk deel dat de pagina geeft.
    Het vlakje van Niet gespeeld heeft de kleur van de grondlijn, dat van Geen opstelling de arcering.
  - **Toegankelijkheid:** de rijen en de legenda zijn versiering en verborgen voor een schermlezer; de pagina zegt de aantallen in een zin en een tabel.
    Er is geen tooltip, link, hover, focus of beweging.
  - **Geforceerde kleuren:** de balkjes worden `CanvasText`, de grondlijn en de arcering `GrayText`.
    Een browser laat een verloop in geforceerde kleuren weg.
    Daarom zet de arcering het forceren uit (`forced-color-adjust: none`, in `@supports`) en tekent ze haar lijnen zelf in `GrayText`.
- **Waarom:** de rijen moeten onder elkaar uitlijnen, met even brede plaatsen en zonder as.
  De kaart Hoe hij speelde is de eerste die het gebruikt (#2008).
  Staal 500 ligt het dichtst bij het gedempte blauw van het ontwerp en haalt 3:1 op het zachte vlak; staal 400 haalt meer, maar is lichter dan het ontwerp.
- **Alternatieven:** `BarChart` eenmaal per rij (een as per rij, andere tonen, en de arcering in de kleur van de balk); de tonen en de arcering aan `BarChart` toevoegen (maakt een al groot onderdeel nog groter, voor een ander patroon); een hoogte in rem, die met de tekst meegroeit; de tint van de grondlijn onder de arcering, met een lichter blauw (staal 400) voor de lijnen in donker.
- **Later:** zie _Een wedstrijd zonder opstelling is in `MatchBars` een grijze lijn met een vraagteken_ (8 december 2026).
  De arcering van Geen opstelling is weg, en ook de `forced-color-adjust: none` die erbij hoorde.
  De rol `--hf-colour-chart-hatch` heet nu `--hf-colour-chart-unknown`, met dezelfde kleuren.
  De rijen, de balkjes, Niet gespeeld en het label boven de rij blijven zoals hierboven.
- **Later:** zie _De balkjes van `MatchBars` zijn 22 pixels hoog, met 11 pixels tussen de rijen_ (23 december 2026).
  De pagina zegt de aantallen niet meer in een tabel maar in een verborgen zin per rij.
- **Later:** het seizoen voor een rij kan een link zijn; dan bereik je die met het toetsenbord en een schermlezer, en blijft de rest verborgen.
  Zie _Een seizoen linkt naar het onderwerp van de kaart_ (26 december 2026).
- **Later:** de legenda kan ook voor een `SplitBar` boven de rijen dienen, met de soort `bench` voor "Op de bank"; de aantallen staan dan in de balk en in verborgen tekst (_De bank is een grijs deel in de balk van Basis of bank_, 26 december 2026).
