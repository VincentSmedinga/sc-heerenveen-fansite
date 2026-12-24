# De forumdiscussies komen via de Flarum-API, niet uit de database van het forum

- **Datum:** 23 oktober 2026
- **Besluit:** de importer leest de nieuwste discussies bij de openbare API van het forum, als gast, en bewaart ze in onze eigen database.
  De site leest alleen onze database.
- **Waarom:** Flarum bepaalt zelf wat een gast mag zien, dus een besloten tag of een verborgen discussie komt er niet in.
  We hoeven de regels van het forum niet na te bouwen, en een fout daarin kan niets lekken.
  We hebben geen toegang tot de forumdatabase nodig.
  Die bevat e-mailadressen en wachtwoordhashes van leden, en een gebruiker op de gedeelde hosting kan mogelijk meer lezen dan we nodig hebben.
  De importer en de site hangen niet af van het schema van Flarum, dat bij een update kan veranderen.
  De importer heeft de lock, het logboek en de gezondheid van de bronnen al.
- **Alternatieven:** de database van het forum lezen met een gebruiker met leesrechten; die staat naast de onze bij mijn.host.
  Dat geeft geen vertraging van een kwartier, maar vraagt een tweede verbinding, een kopie van het schema voor tests en onze eigen regels voor wat zichtbaar is.
  Of de database van het forum bij elk bezoek lezen; dan werkt het blok niet meer als die database even wegvalt.
  We komen erop terug als de API voor gasten wegvalt of ons begrenst.
