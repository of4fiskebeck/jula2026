# Jula 2026
Mobiltilpasset familiequiz for det fysiske brettet. Fire spillere J, E, P og I; 24 ruter; seks kategorier; 144 spørsmål. Velg rekkefølgen slik at neste spiller sitter til høyre. Riktig svar gir én rute og kategorimerke. Turen går videre uansett svar. Alle seks kategorier må være samlet før rute 24. Alternativer og fasit vises separat. Bruk ett nettbrett eller én mobil som sendes rundt bordet. Pågående spill lagres i nettleseren. Innlogget bruker registrerer navn og egen brikke; ved avsluttet spill lagres brukerens personlige resultat i Cloud Firestore under egen UID. Mine resultater viser de siste 50. Gjestespill lagres bare lokalt. Spørsmålsbanken ligger i public/questions.js.

## Lokal test
Kjør `npm test` (Node.js 18+). Start en lokal webserver med `python3 -m http.server 8080 --directory public`. Åpne http://localhost:8080 og velg gjest. Google-innlogging krever Firebase Hosting.

## Firebase
Prosjekt: jula2026-1754b. Registrer en webapp hvis nødvendig, aktiver Authentication > Sign-in method > Google og velg prosjektets støtte-e-post. Kontroller autoriserte domener. Opprett standard Hosting-nettsted i konsollen hvis nødvendig. Installer Firebase CLI (`npm install -g firebase-tools`), kjør `firebase login` og `firebase deploy --only hosting --project jula2026-1754b` fra roten. Appen bruker den reserverte URL-en /__/firebase/init.json for prosjektkonfigurasjonen. Ingen servicekontonøkler skal legges i repoet. Google-innlogging i første versjon er bekreftet av eieren. Se https://firebase.google.com/docs/auth/web/google-signin og https://firebase.google.com/docs/hosting/quickstart.

## Personlige resultater (ny versjon)
Opprett Cloud Firestore Standard edition, database (default), i produksjonsmodus i Firebase Console dersom databasen ikke finnes. For et nytt, dedikert prosjekt: `firebase deploy --only firestore:rules,hosting --project jula2026-1754b`. Hvis databasen allerede har regler for andre data, gjennomgå og flett reglene før deploy. Reglene tillater bare tilgang til egen profil og egne resultater. Resultater lagres med stabil spill-ID for å unngå duplikater ved nytt forsøk. Ingen offentlig resultatliste; klienten registrerer resultatet, ikke en autoritativ konkurranseserver. Pågående spill synkroniseres ikke mellom enheter. Test med to forskjellige Google-kontoer før bruk.

Firestore-klienten bruker Firestore Lite (direkte REST-kall) for profil og historikk, med 30 sekunders tidsgrense og manuell oppdatering. Sikkerhetsreglene og datamodellen er uendret. Test profil, tom historikk og fullført spill på mobil etter Hosting-deploy.
