# Zes Europese uitslagen komen met hun doelpunten uit een lijst

- **Datum:** 27 december 2026
- **Besluit:** de uitslagen van zes wedstrijden in Europa die het archief van de Fansite niet kende, staan in een korte lijst met per wedstrijd de uitslag, de doelpunten en de bronnen (#2725).
  _Import old site_ past de lijst toe in de stap `uitslagenlijst`.
  - **Alleen een gat:** een uitslag of doelpunten die er al zijn, ook van de redactie, blijven staan.
    De stap `matches` maakt een uitslag van de lijst niet weer leeg.
  - **Waar de lijst staat:** in `packages/db/src/listed-results.ts`, niet in de importer, want de site leest hem ook voor de pagina en de bronnen.
  - **Doelpunten:** ze tellen mee in de cijfers van de spelers.
    Ze komen uit het seizoensartikel op de Nederlandse Wikipedia.
- **Waarom:** de lijst wordt gecontroleerd in de review, geeft op elke database hetzelfde en geen import vult wedstrijden in Europa.
  Zie ook _Twee uitslagen gaan door een correctielijst goed, niet met de hand_.
- **Alternatieven:** met de hand invullen in het beheer (moet per omgeving opnieuw en bewaart geen bron); een import van Wikipedia of RSSSF voor wedstrijden in Europa (te veel werk voor zes wedstrijden); alleen de uitslagen; de bronnen in een nieuwe tabel (een migratie voor zes wedstrijden).
