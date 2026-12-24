# Een toelichting is korte tekst bij een naam

- **Datum:** 4 november 2026
- **Besluit:** een regel van de eigen lijst kan een toelichting hebben van hoogstens 200 tekens, als gewone tekst onder de naam op de kaart (#694), zoals "AZ speelde tijdelijk in Den Haag".
  - **De weergave:** `ShortStaff` heeft een prop `note` (met een verhaal en een test), die de tekst op een regel van zichzelf onder de naam zet, in de stijl van een metatekst.
    Zonder die prop stond de toelichting als losse tekst onder de regel zonder ruimte erboven, op de rand van de volgende regel.
  - **De controle:** de toelichting en de naam zijn gewone tekst: een regeleinde wordt een spatie, een stuurteken of onzichtbaar opmaakteken wordt geweigerd, en opmaak of een link blijft de tekst die het is.
    De pagina geeft hem weer als tekst, nooit als markup.
  - **De hulptekst:** "Schrijf in eigen woorden. Komt het niet van Wikipedia, noem dan de bron in de zin." staat als tekst boven de tabel met de regels, niet bij elk veld, want `InputTable` heeft geen hulptekst per veld en dezelfde zin bij elke regel is veel herhaling.
- **Waarom:** de projecteigenaar wil dat een lezer begrijpt waarom AZ tijdelijk in Den Haag speelde, zonder dat het een fout lijkt.
  De toelichting is een feit in eigen woorden, geen tekst van een journalist, en past dus in het bronbeleid (hoofdstuk Redactie).
- **Alternatieven:** een vaste lijst toelichtingen in de code (nieuw bij elke club een wijziging van de code); opmaak of links in de toelichting (de bron staat dan in de tekst); een hulptekst bij elk veld (een nieuwe prop van `InputTable` voor een herhaalde zin).
