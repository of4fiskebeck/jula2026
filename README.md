# Espen Quiz 2027
Mobiltilpasset familiequiz for det fysiske brettet. To til fire spillere, valgt blant J, E, P og I; 24 ruter; seks kategorier; 144 spørsmål. Velg antall spillere og brikker i rekkefølge slik at neste spiller sitter til høyre. Ved to spillere leser de for hverandre. Eksisterende spill beholdes. Riktig svar gir to bonusruter (én ved svaralternativer) og kategorimerke. Velg ved spillopprettelse om turen går videre etter hvert svar eller først ved feil svar. Alle seks kategorier må være samlet før rute 24. Alternativer og fasit vises separat. Bruk ett nettbrett eller én mobil som sendes rundt bordet. Pågående spill lagres i nettleseren. Innlogget bruker registrerer navn én gang; ved avsluttet spill lagres hele spillresultatet (alle deltakernes ruter, kategorier og vinner) i Cloud Firestore under vertens UID. Ingen egen brikke må velges. Tidligere personlige resultater vises fortsatt. Mine resultater viser de siste 50. Gjestespill lagres bare lokalt. Spørsmålsbanken ligger i public/questions.js.

## Lokal test
Kjør `npm test` (Node.js 18+). Start en lokal webserver med `python3 -m http.server 8080 --directory public`. Åpne http://localhost:8080 og velg gjest. Google-innlogging krever Firebase Hosting.

## Firebase
Prosjekt: jula2026-1754b (beholdt prosjektnavn, nettadresse, lagrede spill og app-ID etter navneendringen til Espen Quiz 2027). Registrer en webapp hvis nødvendig, aktiver Authentication > Sign-in method > Google og velg prosjektets støtte-e-post. Kontroller autoriserte domener. Opprett standard Hosting-nettsted i konsollen hvis nødvendig. Installer Firebase CLI (`npm install -g firebase-tools`), kjør `firebase login` og `firebase deploy --only hosting --project jula2026-1754b` fra roten. Appen bruker den reserverte URL-en /__/firebase/init.json for prosjektkonfigurasjonen. Ingen servicekontonøkler skal legges i repoet. Google-innlogging i første versjon er bekreftet av eieren. Se https://firebase.google.com/docs/auth/web/google-signin og https://firebase.google.com/docs/hosting/quickstart.

## Personlige resultater (ny versjon)
Opprett Cloud Firestore Standard edition, database (default), i produksjonsmodus i Firebase Console dersom databasen ikke finnes. For et nytt, dedikert prosjekt: `firebase deploy --only firestore:rules,hosting --project jula2026-1754b`. Hvis databasen allerede har regler for andre data, gjennomgå og flett reglene før deploy. Reglene tillater bare tilgang til egen profil og egne resultater. Resultater lagres med stabil spill-ID for å unngå duplikater ved nytt forsøk. Ingen offentlig resultatliste; klienten registrerer resultatet, ikke en autoritativ konkurranseserver. Pågående spill synkroniseres ikke mellom enheter. Test med to forskjellige Google-kontoer før bruk.

Firestore-klienten bruker Firestore Lite (direkte REST-kall) for profil og historikk, med 30 sekunders tidsgrense og manuell oppdatering. Sikkerhetsreglene støtter både tidligere personlige resultater og nye spillresultater. Test profil, tom historikk og fullført spill på mobil etter Hosting-deploy.

Deltakernavn registreres for hver aktiv brikke ved spillstart, vises i turrekkefølgen og lagres sammen med resultatene. Vertens registrerte navn foreslås automatisk dersom forbokstaven matcher en brikke. Navn huskes lokalt per konto; andre deltakere behøver ikke Google-innlogging. Eldre pågående spill får en engangsregistrering av navn; eldre lagrede resultater uten navn vises som før.

## Spill på hver sin mobil
Åpne multi.html fra forsiden. Alle bruker egen Google-konto og navn. Verten oppretter et rom med 2–4 plasser og deler lenken/koden, ordner sitteplassene og starter. Brikker tildeles automatisk. Synkronisering via Firestore onSnapshot med long polling; endringer via transaksjoner (Firestore Lite). Leseren viser alternativer og fasit lokalt og registrerer riktig/feil; svareren ser bare spørsmålet, tilbakemelding og Fortsett. Ventende ser egen kategoristatus. Fullført resultat lagres på hver innlogget deltakers konto når skjermen mottar sluttstatus. Spørsmålsbanken er fortsatt offentlig klientkode, ikke en løsning mot teknisk juks. Rom kan åpnes med tilfeldig 16-tegnskode i lobby, og etter start bare av medlemmer. Ingen automatisk sletting av rom. Publiser både Hosting og Firestore-regler. Test med to separate Google-kontoer og flere mobiler før bruk.

## Ny turregel i flerspiller
Ved hver ny tur flytter spilleren én rute, bekrefter flyttingen og trekker en tilfeldig kategori. Kategorivelgeren animeres på leserens og svarerens mobil før spørsmålet vises. Riktig svar gir to bonusruter, eller én med svaralternativer (begrenset av målregelen). Med «Fortsett til feil svar» får spilleren nytt trekk på samme tur; med «Ett spørsmål per tur» overtar neste spiller etter hvert svar. Feil svar avslutter alltid turen. Gjennom hele spillet er annenhver trekning per spiller blant manglende kategorier, ellers blant alle seks. Rute 23 er sperre hvis kategorier mangler, og ved alle seks kategorier kan rute 24 nås. Eksisterende rom kan fortsette etter at alle enheter og Firestore-regler er oppdatert. Én-mobil-modus følger nå samme forflytningsregler. Publiser både firestore:rules og hosting.

## Juleeffekter og resultatseremoni
Flerspillermodus har originale syntetiserte klokkelyder, konfetti og vibrasjon der nettleseren støtter det. Lyd/vibrasjon kan slås av på hver mobil; redusert bevegelse respekteres. Nye rom teller riktige/feil svar, løpende og beste svarrekke; historiske rom uten statistikk viser –. Rangering: vinner, ruter, kategorier, riktige svar; lik score gir delt plass. Fullførte spill lagrer statistikken under hver deltakers konto. Publiser nye regler sammen med Hosting. Opprett nytt rom for komplett statistikk.

## Installerbar nettapp
Manifest, originale ikoner (180/192/512 px), iOS-hjemskjermmetadata og standalone-appvisning. Åpne multi.html i Safari eller Chrome og velg Legg til på hjemskjermen/Installer. Spillet krever nett og Google-innlogging; service worker cacher ikke autentisering, spørsmål eller live-data. Ved nettbrudd vises en enkel ny-tilkoblingsside. Test innlogging og lyd i installert modus på faktiske enheter.

## Kildekontroll og spørsmålsbank
Mål: 1800 spørsmål, 75 på hver av fire vanskelighetsgrader i hver kategori. Første gjennomgang: 526 kildekontrollerte spørsmål med kilde-ID, oppslag i kilden, kontroll-dato og vanskelighetsgrad. Kilderegister: public/question-sources.js. Status: docs/question-audit.json. De 144 eldre spørsmålene er bevart med stabile ID-er, men brukes ikke i nye trekk; et gammelt pågående spill kan fortsatt vise et eldre spørsmål og merker dette som ukontrollert. Fasitvisningen viser referanse i APA 7-stil, konkret kildeplassering og lenke, kun for leseren i flerspillermodus. Vanskelighetsgrader trekkes tilfeldig med lik vekt mellom de tilgjengelige nivåene i valgt kategori. Vanskelighet er skjønnsmessig, ikke kalibrert mot spillere. Første utvalg har for mange tabellspørsmål, og er ikke ferdig balansert. Ingen fiktive sidetall for upaginerte nettsider. Publiser Hosting og Firestore-reglene.

## Hovedmeny, historikk og angrefrist
Flerspiller har ny julemeny med opprett, bli med, fortsett sist brukte rom, spillerprofil, regler og lydinnstillinger. Nye spillrom kombinerer deltakernes private spørsmålshistorikk. Ved hvert trekk registreres spørsmåls-ID atomisk i alle deltakernes historikk, også ved avbrutte spill. Trekker kategori tilfeldig først. Innen valgt kategori prioriteres spørsmål ingen i gruppen tidligere har sett; ved gjenbruk prioriteres spørsmål som ikke er brukt i dette spillet. Samtidige rom med samme spiller er ikke støttet som garanti mot gjentakelse. Tidligere spill uten registrert historikk kan ikke rekonstrueres. Leseren kan angre innen 3 sekunder etter serverens registrering; samme spørsmål åpnes igjen, forrige posisjon, kategorier og statistikk gjenopprettes, og neste tur blokkeres til fristen er ute. Klientens nedtelling bruker enhetsklokken; Firebase avgjør den faktiske fristen. Vent med fysisk flytting til låsing. Opprett nytt rom etter publisering. Endringene gjelder flerspillermodus. Test Firestore-regler og samtidighet på faktiske mobiler.

## Felles design og navigasjon
Forsiden `/` og `/multi.html` viser samme flerspillermeny. Den tidligere én-mobil-versjonen ligger på `/single.html` og kan åpnes fra hovedmenyen, med eksisterende lokale data bevart. Begge bruker samme header, footer og felles tema i `theme.css`. Én-mobil-versjonen følger nå samme forflytningsregler som flerspillerversjonen. PWA-startadresse beholdes for eksisterende installasjoner.

## QR-invitasjon
Spillrommet viser en lokal QR-kode som peker til den offentlige Firebase-adressen med romkoden. Den har en hvit stille sone, og ingen tredjepart mottar invitasjonskoden. Mobilens kamera åpner lenken; eksisterende innlogging eller profilregistrering etterfølges av automatisk innmelding. Del-knappen bruker mobilens delingsmeny når tilgjengelig, ellers kopieres lenken. QR-matrisen er sammenlignet med en uavhengig referansematrise. Test skanning og innmelding på faktiske mobiler etter publisering.

## Spørsmålsbank – revisjon 2
117 nye spørsmål med direkte kilder, totalt 643 aktive. 14 generelle julereferanser er erstattet av konkrete artikler. Nye referanser viser full nettadresse og kursiv på oppslagsverket eller nettsidetittelen. Kildenes forfattere og oppdateringsdatoer er kontrollert for nye oppslag. Tidligere kildeoppføringer er ikke alle kontrollert på nytt; kildevisningen skiller disse. Spørsmåls-ID-er er bevart for historikken. Ingen fiktive sidetall. Se docs/question-audit.json for omfang.

## Spørsmålsbank – revisjon 3
Nytt mål: 1200 aktive spørsmål (200 per kategori, 50 per nivå). 126 nye spørsmål basert på åpnet kildetekst og forfatter-/datokontroll. 11 tidligere spørsmål utover nivåkvoten beholdes som reserve med samme ID, men trekkes ikke i nye spill. 758 aktive spørsmål nå. Tidligere kilder er ikke individuelt revidert på nytt. Se docs/question-audit.json.

## Spørsmålsbank – revisjon 4
109 nye spørsmål, 867 aktive av målet 1200. 16 nye kildeoppføringer med forfatter, dato, artikkeltittel, oppslagsverk og URL. Kildeplassering angis med avsnitt/tabell, ikke oppdiktede sidetall. Kontrollert mot åpnet kildetekst. Tidligere spørsmål ikke revidert individuelt. Vanskelighetsgrader er skjønnsmessige.

## Samme forflytningsregler på én mobil
Ny tur: +1 med bekreftelse. Tilfeldig kategoritrekk med animasjon. Riktig: +2 uten alternativer, +1 med alternativer (begrenset av målregelen). Leseren spør spilleren før alternativer åpnes; valget kan ikke trekkes tilbake for samme spørsmål. Med «Fortsett til feil svar» trekker samme spiller igjen uten nytt grunnsteg; med «Ett spørsmål per tur» overtar neste spiller. Feil: ingen bonus, neste spiller får ny tur. Angrefrist 3 sekunder lokalt; bonusflytting bekreftes etter fristen. Rute 23 sperrer uten seks kategorier, rute 24 avslutter spillet. Gamle lokale spill beholder posisjon, navn, historikk og pågående spørsmål; nye regler gjelder fra neste svar/tur. Ingen retroaktiv poengjustering. Én-mobil-modus lagrer fortsatt lokalt og lagrer fullført kamp ved Google-innlogging som før.

## Vanskelighetsgrad, pause og resultatoversikt
Begge spillmodusene lar verten velge blandet eller ett av fire nivåer ved oppstart. Valgt nivå beholdes under hele spillet; ved oppbrukt nivå gjenbrukes spørsmål fra samme nivå. Pause kan aktiveres under flytting, kategoritrekk eller spørsmål, men ikke i den aktive angreperioden/tilbakemeldingen. Verten styrer felles pause. Lokal pause bevares i lagret spill. Nye lokale spill lagrer antall riktige/gale og beste rekke; gamle kamper uten statistikk får ikke oppdiktede verdier. Julemesterskapet er en privat oversikt basert på kampene lagret under egen konto (1. desember 2026–6. januar 2027), ikke en global resultattavle. Samme normaliserte navn slås sammen; spill med identiske navn kan derfor ikke skilles. Personstatistikken bruker samme navnegrunnlag. Firebase-reglene må publiseres sammen med hosting. Test på faktiske mobiler og emulator gjenstår.

## Spørsmålsbank – revisjon 5
61 nye spørsmål med 10 kildeoppføringer, 928 aktive. Kildetekst og bibliografiske opplysninger kontrollert for nye spørsmål. Full individuell revisjon av eldre fasiter gjenstår.

Nye spill registrerer også riktige og gale svar per kategori; kategorioversikt på spillerprofilen oppgir hvor mange kamper som har slike data. Eldre data fylles ikke ut med antakelser. Tester for pause, nivåvalg, statistikk og angre er lagt til i test/features.test.js.

Se `docs/technical-review.md` for utførte kontroller og gjenværende produksjonstester. Alle 82 kildeoppføringer har nå metadata-kontrolldato; full individuell fasitrevisjon gjenstår.

## Spørsmålsbank – revisjon 7
118 nye spørsmål, 1070 aktive av 1200. 18 kildeoppføringer gjennomgått, inkludert eksisterende Sør-Amerika-kilde. Full individuell APA 7-, fakta- og distraktorrevisjon er ikke ferdig. Kontobytte nullstiller resultatoversikten og forsinkede resultatforespørsler forkastes.

## Spørsmålsbank – revisjon 8
1200 aktive spørsmål: 200 i hver kategori, 50 på hvert nivå. 11 reservespørsmål og 144 eldre spørsmål holdes utenfor aktive trekk. Full individuell fasit- og APA 7-revisjon er fortsatt ikke ferdig. Kildeplasseringer er angitt som avsnitt eller tabell, ikke konstruerte sidetall.

## Utvidelse mot 1680 spørsmål
Revisjon 9: 72 nye aktive spørsmål, 3 per kategori og nivå. 1272 aktive (53 per kategori/nivå), 408 gjenstår. 15 nye kildeoppføringer kontrollert mot artikkeltekst og metadata, med lesedato og spesifikk kildeplassering. Ikke uavhengig fagrevisjon av hele banken.

Revisjon 10: 48 nye aktive spørsmål, 2 per kategori/nivå. Totalt 1320 aktive, 55 per kategori/nivå; 360 gjenstår. 9 nye kildeoppføringer. Ingen endringer i spillmotor eller Firebase-regler.

Revisjon 11: 96 nye spørsmål fra 22 nye kildeoppføringer. Nytt mål etter bestilling: 1800 aktive, 75 per nivå og kategori. 1416 aktive nå; 384 gjenstår. Referansedata kontrollert mot artikkelsidene; versjonslenker ikke bekreftet. Ingen endring i spillmotoren.

Revisjon 12: 48 nye spørsmål, 1464 aktive, 61 per kategori/nivå. 336 gjenstår av ny bestilling. 18 nye kildeoppføringer, inkludert museums-/reiselivskilder og fagartikler. Elefantens støttenner korrigert til fortenner med Smithsonian som kilde.

Revisjon 13: 48 nye spørsmål. 1512 aktive, 63 per kategori/nivå, 288 gjenstår av ny bestilling. 13 nye kildeoppføringer. Referanser uten navngitt forfatter starter med artikkeltittel.

Revisjon 14: 48 nye spørsmål. 1560 aktive, 65 per kategori/nivå, 240 gjenstår av ny bestilling. 12 nye kildeoppføringer. Referansene til udaterte turistartikler bruker u.å.

## Mål: minimum 6000 aktive spørsmål
1000 per kategori og 250 på hvert nivå per kategori. Revisjon 15: 48 nye spørsmål, 1608 aktive, 67 per kategori/nivå; 4392 gjenstår. 12 nye kildeoppføringer. Kildeversjonenes historikk kunne ikke åpnes, så oppdateringsdato fra åpnet artikkel, levende URL og lesedato er dokumentert. Ingen endring i spillmotor eller sikkerhetsregler. Før banken når målet må grensene i spørsmålshistorikken og Firestore testes for 6000 ID-er.

Revisjon 16: 24 nye spørsmål. 1632 aktive, 68 per kategori/nivå, 4368 gjenstår til 6000. Seks nye kildeoppføringer. Firestore har i dag eksplisitt grense på 1944 ID-er i used/history/seen; dette må revideres og emulatortestes før banken passerer grensen. Ingen endring i spillmotor eller Firebase-regler.

## Midlertidig mål: 1940 aktive spørsmål
Langsiktig mål 6000 beholdes. Revisjon 17: 48 nye, 1680 aktive, 260 gjenstår til delmålet. Historikkgrensen gjelder også gamle ID-er; 1940 aktive er ikke i seg selv garanti for at ingen historikk kan overskride 1944. Ingen endring i sikkerhetsregler. Nye referanser kontrollert mot åpnet tekst; arkivlenker ikke bekreftet.

Revisjon 18: 48 nye spørsmål. 1728 aktive, 72 per kategori/nivå, 212 gjenstår til midlertidig mål 1940. Nye referanser og fasiter kontrollert mot åpne artikkelpassasjer; arkivversjoner ikke bekreftet. Ingen endringer i spillmotor eller sikkerhetsregler.

Revisjon 19: 48 nye spørsmål. 1776 aktive, 74 per kategori/nivå, 164 gjenstår til midlertidig mål 1940. Nye referanser kontrollert mot åpne artikkelpassasjer; arkivversjoner ikke bekreftet. Ny regresjonstest for delmålets maksimale antall. Ingen endringer i spillmotor eller sikkerhetsregler.

Revisjon 20: 48 nye spørsmål, 1824 aktive, 76 per kategori/nivå. 116 gjenstår til delmålet. 15 kildeoppføringer med kontrollert vist metadata. Eldre ID-er kan fortsatt fylle historikkgrensen. Ingen regelendring.

Revisjon 21: 48 nye spørsmål, 1872 aktive, 78 per kategori/nivå. 68 gjenstår. 13 nye kildeoppføringer. Ingen regelendring.

Revisjon 22: 68 nye spørsmål. Delmålet på 1940 aktive spørsmål er nådd. 485 på hvert nivå, 323–324 per kategori. 18 nye kildeoppføringer. Videre utvidelse krever vurdering av Firestore-historikkgrensen; ingen regelendring.

## Digital desemberfremdrift
Begge spillmoduser viser hver spillers lagrede posisjon som desemberdato. Start er før 1. desember. Turstart og bonus viser nøyaktig måldato, og bonusflytting avventes i angrefristen. Ved 23. desember vises de manglende kategoriene; siste kategori åpner 24. desember. Annenhver trekning blant manglende kategorier gjelder på hele brettet. Det eksisterende feltet gateDraws teller registrerte svar per spiller og bevares ved oppdatering.

## Privat juleoverraskelse
Et humoristisk bonusinnslag utenfor spørsmålsbanken kan vises ved første kategoritrekk for en matchende spiller. Ingen poeng, historie eller kategorier endres. Én-mobil-modus lagrer fremdrift i det lokale spillet; flerspillermodus bruker lokal lagring avgrenset til rom og konto, ikke Firestore. Ved enhetsbytte før første ordinære svar kan innslaget gjentas. Redusert bevegelse respekteres.

## Animert spillforklaring
Seks korte animerte kort ved første nye spill/rominnmelding i nettleseren. Google-kontoen deler lokal fullføringsmarkør mellom moduser; gjestespill har én felles markør per nettleser. Tilbake, neste, hopp over og frivillig gjentakelse via spilleregler. Ingen endringer i Firestore, poeng, spillmotor eller juleoverraskelse. Ved ny enhet/slettet nettleserlagring kan introduksjonen vises igjen. Ingen krav om at alle fullfører før verten starter.

### Valg av turskifte

Velg «Fortsett til feil svar» (standard, også for eksisterende spill) eller «Ett spørsmål per tur» ved opprettelse av et individuelt rom, lagspill eller spill på én felles mobil. Valget lagres for hele spillet og kan ikke endres underveis. Poeng, kategorier, angrefrist, grunnsteg og målregel er uendret. Firestore-reglene validerer det valgte turskiftet. Før publisering på Hosting må de oppdaterte reglene publiseres og verifiseres i Firebase, deretter oppdateres den eksisterende regel-fingeravtrykkssjekken i deploy-workflowen.
