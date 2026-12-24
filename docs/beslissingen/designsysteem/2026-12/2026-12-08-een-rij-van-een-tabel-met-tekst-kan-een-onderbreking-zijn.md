# Een rij van een tabel met tekst kan een onderbreking zijn

- **Datum:** 8 december 2026
- **Besluit:** een rij van een `DataTable` met `appearance="text"` kan `gap: true` hebben, zoals een rij van een tabel met getallen (#2016).
  De rij toont een verticaal beletselteken (⋮) en lege cellen, en een schermlezer hoort de woorden van `header`.
  Een lege cel van een kolom die opvouwt of achter de knop staat, gaat met die kolom mee.
  Een tabel met zo'n rij sorteert niet.
- **Waarom:** de tabel Per seizoen van Europa is een tabel met tekst, en moet laten zien waar seizoenen zijn overgeslagen.
- **Alternatieven:** de tabel van Europa omzetten naar een tabel met getallen (die kan geen tekst in een cel tonen); een onderbreking op de site zelf, buiten de tabel.
