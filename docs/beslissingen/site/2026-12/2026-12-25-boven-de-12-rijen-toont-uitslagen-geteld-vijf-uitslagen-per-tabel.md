# Boven de 12 rijen toont Uitslagen geteld vijf uitslagen per tabel

- **Datum:** 25 december 2026
- **Besluit:** heeft een van de drie tabellen meer dan 12 rijen, dan toont elke tabel haar 5 vaakste uitslagen (#2615).
  - Uitslagen die even vaak voorkomen als de vijfde, blijven staan als het er samen hoogstens drie zijn.
  - Zijn het er meer, dan staat daar één regel, zoals "en 8 andere uitslagen, elk 1×".
    Staat er niets boven, dan vervalt "en … andere".
  - De regel is een laatste rij van de tabel (`others` van `DataTable`), zodat een schermlezer haar bij die tabel hoort.
- **Waarom:** de regel van Gegevens tonen voor een gedeelde plaats.
- **Alternatieven:** de regel als losse tekst onder de tabel: dan hoort ze bij geen tabel.
