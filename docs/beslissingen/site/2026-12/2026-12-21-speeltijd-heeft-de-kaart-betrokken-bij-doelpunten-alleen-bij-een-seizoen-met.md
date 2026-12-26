# Speeltijd heeft de kaart Betrokken bij doelpunten, alleen bij een seizoen met bijna alle assists

- **Datum:** 21 december 2026
- **Besluit:** Speeltijd krijgt de kaart Betrokken bij doelpunten (`#betrokken`, #2289): de vijf spelers met de meeste doelpunten en assists samen, direct na Assists in de zijkolom.
  - **Per seizoen:** de kaart telt één seizoen, niet alle seizoenen, want het besluit over lijsten aller tijden voor assists blijft gelden en de assists zijn in de meeste seizoenen te onvolledig voor zo'n lijst.
  - **Wanneer de kaart er is:** als de verslagen het seizoen dekken (`reportsCoverSeason`), minstens 10 doelpunten van onze spelers hebben (`involvementMinGoals`) en minstens 70% daarvan een assist heeft (`involvementMinAssistPercent`).
    Dat is bepaald op het hele seizoen, ook als de lezer één competitie kiest (`hasGoalInvolvement` in `report-figures.ts`).
    De keuze van competitie verandert de cijfers op de kaart, niet of ze er is, zodat de pagina niet springt.
    Heeft de gekozen competitie geen doelpunt of assist, dan zegt de kaart dat in een zin.
  - **Hoe het telt:** een doelpunt telt voor wie scoorde, een assist voor wie hem gaf, ieder één keer.
    Een strafschop telt als doelpunt, een eigen doelpunt nooit.
    De cijfers zijn die van `readPlayerReportStats`, dus gelijk aan die van Topscorers en Assists.
  - **De volgorde:** het totaal, dan de doelpunten, dan de achternaam.
    Alleen wie evenveel doelpunten en assists heeft, deelt de plek, en de volgende plek wordt overgeslagen.
  - **Titel en kolommen:** "Betrokken bij doelpunten", met Doelpunten, Assists en een vet Totaal, zonder het aandeel van de doelpunten van het team.
  - **Gegevens:** geen migratie.
    De kaart heeft de knop voor een afbeelding en onder de lijst dezelfde regel over de gegevens als Assists.
- **Waarom:** Assists mag een seizoen met de helft van de gegevens tonen, want daar zegt een getal alleen hoeveel assists we kennen.
  Een totaal zet spelers in een volgorde, en die is niet eerlijk als de assists ontbreken.
  Een strafschop heeft nooit een assist, dus veel meer dan ongeveer 80% is ook met alle gegevens niet te halen.
  Een grens van 80% sluit 2026/27 uit, dat nu op 76% staat.
  De titel zegt wat de kaart telt: "MVP" of "speler van het seizoen" belooft een oordeel dat we niet geven.
  De kaart staat op Speeltijd omdat de gegevens uit de verslagen komen, zoals bij de kaarten daar.
- **Alternatieven:** de kaart ook bij onvolledige seizoenen tonen met de regel over de gegevens; 80% als grens (te streng); de grens per gekozen competitie bepalen (de kaart verdwijnt dan als je de schakelaar omzet); "Doelpunten en assists" als titel; de kaart op Doelpunten of Spelers.
- **Later:** zie _Het aandeel assists dat de kaart Betrokken bij doelpunten nodig heeft telt geen strafschoppen_ (21 december 2026): het aandeel van 70% telt alleen de doelpunten die een assist kunnen hebben, dus zonder strafschoppen.
- **Later:** zie _De kaarten Assists, Betrokken bij doelpunten, Invallers die scoorden en Minuten per doelpunt staan op Doelpunten, in twee gelijke kolommen_ (21 december 2026): de kaart staat op Doelpunten, onder dezelfde regels.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): de derde kolom heet "doelpunten en assists" in plaats van "totaal".
- **Later:** zie _Een ranglijst van assists komt pas vanaf 70%_ (25 december 2026): de grens geldt nu ook voor de kaart Assists, die een seizoen met de helft van de gegevens niet meer altijd toont.
