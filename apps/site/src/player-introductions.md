# Inleidingen van spelers

Een oud-speler met een verhaal krijgt boven zijn cijfers een korte inleiding (#2434).
Een sessie schrijft haar uit het feitenblad van de speler en zet haar in `player-introductions.json`.
De projecteigenaar leest elke tekst op acceptatie en keurt haar daar goed, vóór ze ergens anders online staat.

## Het bestand

`player-introductions.json` is een object met per adres van een speler (`/spelers/<slug>`) drie velden, en niets anders:

```json
{
  "<slug>": {
    "factsHash": "<de factsHash van het feitenblad>",
    "summary": "<één zin van hooguit 155 tekens>",
    "text": "<één alinea van 35 tot en met 110 woorden>"
  }
}
```

Een speler die een nieuw adres krijgt, houdt zijn tekst: de site zoekt ook onder zijn oude adressen.

## De opdrachten

Ze lezen de database alleen.
Zet `DATABASE_URL` op de kopie van acceptatie, `fansite_acc`:

```sh
DATABASE_URL=mysql://root@127.0.0.1:3306/fansite_acc pnpm --silent --filter site introductions facts <slug>
```

```sh
DATABASE_URL=mysql://root@127.0.0.1:3306/fansite_acc pnpm --silent --filter site introductions check <slug>
```

- `facts` toont het feitenblad en zijn `factsHash`.
- `check` toetst de teksten in het bestand tegen de database, zonder slug allemaal.
  Ze meldt elk getal, elke datum, elke uitslag en elke naam die niet op het feitenblad staat of daar niet uit volgt.
  Ze noemt ook de spelers van wie het feitenblad is veranderd sinds de tekst is geschreven.
  Bij een bevinding of een verandering eindigt ze met een foutcode.

## Zo maak je een tekst

1. Draai `facts` en schrijf alleen uit wat op het blad staat.
2. Zet de tekst, de zin en de `factsHash` in het bestand.
3. Draai `check` voor die speler en herschrijf tot er niets meer staat.
4. Lees de tekst zelf nog eens naast het blad.
   De controle weet niet of een getal bij het goede woord staat.

## Regels voor de tekst

- Ongeveer 50 woorden, en tot ongeveer 100 als het verhaal dat draagt.
- Eén alinea, zonder regeleinde.
- Alleen feiten van het blad, zonder oordeel en zonder reden.
- Een uitslag met de thuisclub eerst, met een streepje: 3–1.
- "eerst", "eerste", "enige" en "nooit" alleen als we van al zijn seizoenen elk verslag hebben (`allReports`).
- De schrijfwijzer van het hoofdstuk Redactie in Storybook.
- De zin voor zoekmachines noemt "sc Heerenveen" en niet "we".

Staat er een woord bij de bevindingen dat geen naam is, herschrijf de zin dan.
Of voeg het woord toe aan de lijst in `introduction-check.ts`.
