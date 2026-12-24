# Het designsysteem levert de componenten als TypeScript-bronbestanden

- **Datum:** 22 oktober 2026
- **Besluit:** het package geeft de componenten als TypeScript-bronbestanden, zonder eigen bouwstap, zoals `@fansite/shared` dat al doet.
  De site compileert ze mee.
- **Waarom:** één manier van werken in de hele werkruimte, en geen aparte bouwstap die kan achterlopen op de bron.
- **Alternatieven:** het package naar JavaScript en typebestanden bouwen.
  Dat vraagt een bouwstap en een publicatiepijplijn die we niet nodig hebben, zolang alleen onze eigen site het gebruikt.
