# Teknisk revisjon 15.12.2026

## Utført
- 36 JS-testtilfeller besto i isolert kjøremiljø med testmoduler, herunder de tre nye regresjonstestene for nivå, pause, statistikk og angre. Node CLI og Firestore-emulator er ikke kjørt.
- Kontrollerte bankens 963 registrerte spørsmål og 87 referanseoppføringer for ID, fire ulike alternativer, fasit i alternativene, kildekobling, kildeplassering og nivåkvoter.
- 13 tidligere umarkerte kildeoppføringer kontrollert på metadata. Ny fasitkontroll gjelder nye spørsmål og særskilt korrigert spørsmål, ikke alle eldre spørsmål.

## Gjenstår før produksjonsgodkjenning
- Full individuell fakta-, distraktor- og APA 7-gjennomgang av alle eldre spørsmål; 248 nye spørsmål for målet 1 200.
- Kjør `npm test` i lokal Node-installasjon og test Firestore-regler i emulator, spesielt autorisasjon, samtidig registrering, pauser, historikk og resultatskriving.
- Test 2/3/4 enheter, QR-innmelding, gjenopptakelse, tap av nett, appinstallasjon og Google-innlogging på iOS og Android.
- Mesterskapet er kontobasert og bruker lagrede kamper, ikke en felles familiedatabase; navn kan kollidere og gamle kamper mangler svarstatistikk. Resultater er private, men eieren kan skrive egne resultatdokumenter; ikke egnet som manipulasjonssikker konkurransetavle.
- Én-mobil-spill bruker lokal lagring; flerspillerhistorikk på konto er ikke samlet med lokal historikk på tvers av spill.
- Full visuell nettlesertest og live-publisering ikke utført.

## Ny gjennomgang
- 1081 registrerte spørsmål kontrollert strukturelt. 130 aktive spørsmål mangler før mål. Kontroll av 18 kildeoppføringer og nye spørsmål, ikke alle gamle fasiter.
- Rettet mulig visning av gamle resultatdata ved kontobytte. Forespørsler kontrollerer UID og sesjonsgenerasjon.
- Full emulator-/mobiltest og uavhengig fagrevisjon gjenstår.

## Fullført bankkvote
- 1200 aktive, 11 reserve; strukturell kontroll av alle 1211 registrerte spørsmål, 125 kildeoppføringer.
- Innholds- og referansegjennomgang av nye spørsmål mot åpnet kildegrunnlag. Ikke uavhengig fullrevisjon av alle tidligere fasiter.

## Avsluttende kontroll 15.12.2026
- 40 av 40 synkrone JS-testtilfeller bestått i isolert JS-kjøremiljø. Dette er ikke kjøring av Node CLI eller Firestore-emulator. Nye tester dekker alle fire nivåer i begge moduser, pause i spørsmålsfase, samt sesonggrenser.
- 116 oppslagsverkreferanser standardisert med lesedato for uversjonerte lenker. Fire spørsmål presisert; 126 kildeoppføringer totalt. Full individuell kontroll av alle 1200 fasiter gjenstår.
- Profiloppslag og innmelding/opprettelse av rom avgrenses til autentiseringsgenerasjon og bruker-ID. Syntakskontroll bestått. Nettleser-/Firebase-integrasjon må testes.
- Tidligere punkter om manglende bankkvote er avløst: aktiv bank er komplett. Øvrige produksjonskontroller gjenstår.

## Feilsøking: avvist svarregistrering
Produksjonsfeilen kan skyldes ulike versjoner av hosting og Firestore-regler. Eldre scoreValid avviser categoryRight/categoryWrong. Aktiv regelversjon og romdata i produksjon er ikke tilgjengelig gjennom GitHub. Ingen sikkerhetsregler er svekket. Ny norsk feilmelding og separat emulatortest for svarregistrering, med og uten kategoristatistikk, 2–4 spillere, rett/galt, autorisasjon, angre og videreføring. Testfilen er syntakskontrollert, men emulatoren er ikke kjørt i utviklingsmiljøet. Kjør lokalt: npm install --no-save --package-lock=false firebase@10.14.1 @firebase/rules-unit-testing@3; npx firebase-tools@latest emulators:exec --only firestore --project demo-jula2026 "node scripts/firestore-check.mjs". Bruk demo-prosjektet, ikke produksjonsprosjektet, til testen.

## Vedvarende permission-denied ved svarregistrering
- Produksjonens aktive regler er ikke verifisert. Nyere klient sender kategoristatistikk og serverTimestamp ved registrering.
- Regelvurderingen er avgrenset til eksisterende spillfase før faseavhengige vilkår evalueres. Samme innlogging, medlemskap, leserrolle, stats, bonussteg og tidskrav beholdes. Ingen generell skrivetillatelse lagt til.
- Emulatorregresjoner utvidet med avvisning av duplikatregistrering og manipulert kategoristatistikk. CI kjører Node-tester og Firestore-emulator på et demo-prosjekt, uten produksjonsnøkler. Resultat må kontrolleres i Actions; lokal emulator ikke tilgjengelig.

## Confirmed emulator failure: expression budget
Actions run 49523394808: 40/40 Node tests passed, but legitimate answer registration exceeded Firestore's 1000-expression budget. The mark transition now skips structural validation of unchanged fields, retaining exact field allowlists, reader authorization, pause/round checks, score and category deltas, and server timestamp. Category counters use exact list comparisons. Additional emulator assertions deny changes to host, names, history, pause state and round during marking. Emulator rerun required before declaring fixed.
