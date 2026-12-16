# Nivårevisjon – runde 30 (16. desember 2026)

## Metode

Målgruppe: en bred norsk voksen familiequiz. Vurdert etter gjenkalling uten alternativer, ikke gjenkjennelse i flervalg. Enkel: svært kjent allmennkunnskap; middels: kjent emne med aktiv gjenkalling; hard: presise navn, begreper eller hendelser for erfarne quizspillere; sinnsykt hard: avgrenset spesialist- og detaljkunnskap. Ingen nivåer justeres automatisk ut fra ordlengde eller kvotetall. Dette er redaksjonell kalibrering, ikke empirisk måling av treffprosent. Eksterne quizer viser relative nivåer, ikke norske deltakeres målte prestasjon. Den opprinnelige auditloggen beholdes som historikk; nye overstyringer og enkelt-ID-er ligger i egen modul og CSV.

## Resultat

252 nivåendringer: 53 opp, 199 ned. Sju presiseringer av spørsmålsformulering. 2 100 aktive spørsmål, fortsatt 350 per kategori. Fasiter, alternativrekkefølge, IDs, kildehenvisning, geografi og tidligere batcher beholdes.

| Kategori | Enkel før → etter | Middels før → etter | Hard før → etter | Sinnsykt hard før → etter |
|---|---:|---:|---:|---:|
| Jul og tradisjoner | 94 → 98 | 89 → 93 | 88 → 84 | 79 → 75 |
| Geografi | 130 → 132 | 110 → 115 | 73 → 69 | 37 → 34 |
| Historie og kultur | 85 → 98 | 98 → 97 | 79 → 81 | 88 → 74 |
| Musikk og film | 103 → 117 | 115 → 116 | 85 → 75 | 47 → 42 |
| Sport og spill | 132 → 133 | 110 → 127 | 74 → 58 | 34 → 32 |
| Natur og allmennkunnskap | 123 → 126 | 104 → 118 | 68 → 55 | 55 → 51 |
| Totalt | 667 → 704 | 626 → 666 | 467 → 422 | 340 → 308 |

Trekkvektene 50/35/12/3 og geografisk 70/15/15 er uendret. Opplevd lav utfordring i blandet modus skyldes delvis vektene, ikke bare nivåmerking. En egen endring av spillbalansen kan vurderes (40/30/20/10). Ingen endring i énspiller- eller flerspillerregler. Svaralternativene er bevart fordi pågående spill lagrer alternativrekkefølge.

## Eksternt sammenligningsgrunnlag

- Quizkveld, nivådelte norske familie- og allmennkunnskapsquizer: https://quizkveld.no/allmennkunnskapsquiz og https://quizkveld.no/quizer
- Quizspørsmål, familie og pubmiks: https://quizsporsmal.no/quiz/
- The Trivia API, dokumentert nivåinndeling: https://the-trivia-api.com/docs/guides/filter-questions/
- Open Trivia DB, klassifiserte eksempler: https://opentdb.com/browse.php

Presiseringer sjekket bl.a. mot SNL-artiklene om Amazonas, sportsklatring og kino. Ikke alle fasitkilder i hele banken ble gjennomlest på nytt; runden prioriterte nivå og formulering. Ingen spørsmål kopiert fra sammenligningsspill.

## Tester

59 av 59 lokalt tilgjengelige relevante Node-tester bestått, inkludert nivåkalibrering, APA 7-kildestruktur, historikk og énspillermodus. Hele repoets testsett kjører før publisering via Firebase Hosting-workflow.
