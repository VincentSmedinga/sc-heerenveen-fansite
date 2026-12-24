# Elke link naar een andere site toont het pictogram voor een externe link

- **Datum:** 25 oktober 2026
- **Besluit:** elke link naar een andere site toont het pictogram voor een externe link, ook in een zin of een lijst.
  Een `mailto:`-link en een link binnen de site niet.
  Op de site zijn dat "Naar het forum" op de homepage, de bronnen op `/bronnen`, de links naar de platforms op `/podcasts`, "ons forum" op `/over-ons`, de Autoriteit Persoonsgegevens op `/privacy` en "het forum" op de foutpagina.
  "Alle podcasts" op de homepage is een link naar meer van de eigen site en krijgt een pijl naar rechts.
- **Waarom:** het nieuws en het menu doen het al.
  Een bezoeker moet overal kunnen zien dat een link de site verlaat.
- **Alternatieven:** alleen in het nieuws en het menu (zoals daarvoor, maar een link naar een bron of een platform verlaat de site dan zonder waarschuwing).
  Het afleiden uit het adres (`https://`); dat is minder expliciet dan een optie, en `Link` kiest zijn pictogram dus met de prop `icon`, net als `Navigation` met `external`.
- **Later:** zie _De link onderaan een kaart is `CardLink`, en een controle laat een kale kaartlink niet terugkomen_ in `designsysteem/`; een link op een regel onderaan een kaart is `CardLink`, die zijn pictogram wel afleidt uit het adres, en zegt met een verborgen " (externe site)" ook in tekst dat hij de site verlaat.
- **Later:** zie _Een link naar ons e-mailadres krijgt een envelop vóór de tekst_; een `mailto:`-link krijgt wel een pictogram, de envelop, en dat is niet het pictogram voor een externe link.
