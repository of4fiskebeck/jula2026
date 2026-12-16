# Jula 2026 – sluttkontroll av spørsmålsbanken

16. desember 2026. Denne kontrollen følger den omfattende kilde- og spørsmålsrevisjonen og den separate vanskelighetskalibreringen. Den er en siste teknisk og redaksjonell gjennomgang, ikke en påstand om at hvert enkelt faktum er verifisert på nytt mot to uavhengige kilder.

## Resultat

| Kontrollpunkt | Resultat |
|---|---:|
| Spørsmål i den kildebelagte banken kontrollert | 2 105 |
| Aktive spørsmål før sluttkontroll | 2 078 |
| Duplikater, ledende eller kildespesifikke spørsmål tatt ut av nye trekk | 9 |
| Aktive spørsmål etter sluttkontroll | 2 069 |
| Reserver med bevart ID og historikk | 36 |
| Gamle historikk-ID-er, ikke tilgjengelige for nytrekk | 144 |
| Omformulerte spørsmål, med eventuelle presiserte fasiter | 17 |
| Hovedstadsspørsmål med forbedrede svaralternativer | 113 |
| Aktive spørsmål med APA 7-metadata, lenke og kildeplassering | 2 069 av 2 069 |
| Automatiserte tester | 115 av 115 |

Alle aktive spørsmål har fire individuelt forskjellige alternativer, også etter normalisering, nøyaktig én oppført fasit, tydelig spørsmålsform og gyldig kategorisering. Alle APA-oppføringer vises med kursiv tittel der det kreves, kildeplassering og klikkbar kilde. Kontrollene fant ingen eksakte duplikater, uløste referanser til alternativer eller komplette fasiter inne i de gjenværende spørsmålsformuleringene (normalisert teksttest for fasiter med minst fire tegn). Semantisk likhet ble kontrollert ved å sammenligne fasit, ord-overlapp og kilde. Like svar på forskjellige fakta er ikke i seg selv duplikater.

## Endringer

- Fem semantiske duplikater tatt ut: 153, 853, 1763, 1900 og 1902. De tydeligere variantene 1479, 2222, 687, 2056 og 2058 er beholdt.
- To spørsmål (267 og 278) der hele fasiten fremkommer som en del av landsnavnet, er satt i reserve.
- Spørsmål 1098 (kildespesifikt resultat fra en undersøkelse) og 1133 (kildeavhengig superlativ om et vannreservoar) er satt i reserve.
- 17 spørsmål er presisert. Blant annet skilles Benins formelle hovedstad fra faktisk regjeringssete, Perus høyeste fjell etterspørres direkte, astronomiske mål har angitt avrundingsnivå, og unødige henvisninger til kildeartikler er fjernet.
- 113 hovedstadsspørsmål har fått geografisk sammenlignbare alternativer, i stedet for generiske alternativer fra helt andre deler av verden. Fasit for hovedsteder er ikke endret.
- To direkte, kontrollerte APA 7-kildeoppføringer er lagt til. Andre fasitkilder og geografiske merkelapper er beholdt.
- Oppdatert spørsmålsbank har 349 brukte kilde-ID-er og 341 ulike kilde-URL-er. De samsvarende kildeoppføringene for samme URL ble kontrollert for konsistent bibliografisk informasjon.
- Ingen endringer i vanskelighetsgrad, trekkevekter, kategoriregler eller flyttelogikk. Den tidligere kalibreringsloggen er bevart som historisk øyeblikksbilde; sluttkontrollens endringer dokumenteres separat i question-final-changes-2026-12-16.json.

## Fordeling etter sluttkontroll

| Kategori | Enkel | Middels | Hard | Sinnsykt hard | Sum |
|---|---:|---:|---:|---:|---:|
| Jul | 67 | 61 | 97 | 104 | 329 |
| Geografi | 73 | 86 | 90 | 90 | 339 |
| Historie | 59 | 69 | 89 | 132 | 349 |
| Kultur og musikk | 53 | 81 | 92 | 116 | 342 |
| Sport | 88 | 75 | 77 | 111 | 351 |
| Natur og vitenskap | 76 | 91 | 61 | 131 | 359 |
| Totalt | 416 | 463 | 506 | 684 | 2 069 |

520 spørsmål er merket Norge, 73 Norden og 1 476 verden. Geografisk vekting 70/15/15 er uendret når alle grupper er tilgjengelige. 1 651 ordinære og 418 spesialistspørsmål; alle seks kategorier har ordinære spørsmål på alle fire nivåer.

## Kildesjekk i sluttkontrollen

Direkte oppfølging av de identifiserte problemspørsmålene mot relevante oppslag, herunder:

- https://snl.no/tjuendedagen
- https://snl.no/fattigmann
- https://snl.no/julekaker
- https://snl.no/Oversikt_over_Norges_historie
- https://snl.no/Rosa_Parks
- https://snl.no/Benin
- https://www.worlddata.info/capital-cities.php
- https://science.nasa.gov/solar-system/planets/planet-sizes-and-locations-in-our-solar-system/
- https://snl.no/nytt%C3%A5rsaften
- https://snl.no/kristtorn
- https://snl.no/f%C3%B8rste_juledag
- https://snl.no/curling
- https://snl.no/roing
- https://snl.no/krumkake
- https://snl.no/Middelhavet
- https://snl.no/maur
- https://finland.fi/christmas/a-time-of-tradition/
- https://snl.no/Huascar%C3%A1n
- https://snl.no/Andesfjellene
- https://snl.no/smultring
- https://snl.no/S%C3%B8r-Amerika

Kildehenvisningens struktur og gjengivelse er kontrollert for samtlige aktive spørsmål. Faktuelt kildegrunnlag bygger også på tidligere kildekontroll (question-revision-strict-2026-12-16.md); 344 sammenligningspunkter fra ekstern quizstatistikk er fra forrige vanskelighetsrevisjon, ikke nye målte treffprosenter i Jula 2026. Målgruppens faktiske vanskelighetsgrad må fortsatt valideres over tid med spilldata, og en automatisert test alene bekrefter ikke alle fakta.

## Test

npm test: 115 bestått; 0 feilet. Nye tester kontrollerer de konkrete utelukkelsene, normalisert alternativunikhet, at hele fasiten ikke avsløres i spørsmålet, kildevisning på alle aktive spørsmål, presisjonsnivå og tilgang på kjernespørsmål innen alle kategorier og nivåer.
