# In het dagrapport is de back-up van vannacht een dump van vandaag

- **Datum:** 1 januari 2027
- **Besluit:** het dagrapport leest de nieuwste dump uit `BACKUP_FOLDER`.
  Is die na middernacht Nederlandse tijd gemaakt, dan is hij van vannacht, en vanaf 07:00 heet hij "vandaag" (#3031).
  Anders noemt de regel de dag en de grootte van de nieuwste dump.
- **Waarom:** cron maakt de dump in de nacht, en het rapport gaat vanaf 07:00.
  De map zegt wat er echt staat, ook als de back-up niet draaide en dus niets meldde.
- **Nadeel:** een dump van een deploy na middernacht telt ook, al mislukte de cronjob.
  Dat de back-up faalt, meldt de mail over een import die blijft falen.
- **Alternatieven:** de uitkomst van de cronjob in de database bewaren: dat vraagt een migratie, en een cronjob die niet draait, bewaart niets.
- **Later:** zie _De nachtelijke run wijst zijn eigen dump aan, en alleen die telt_.
  Wat blijft: de nachtelijke dump van vandaag heet die van vannacht, en vanaf 07:00 "vandaag".
