# Jula 2026
Mobiltilpasset familiequiz for det fysiske brettet. Fire spillere J, E, P og I; 24 ruter; seks kategorier; 144 spørsmål. Velg rekkefølgen slik at neste spiller sitter til høyre. Riktig svar gir én rute og kategorimerke. Turen går videre uansett svar. Alle seks kategorier må være samlet før rute 24. Alternativer og fasit vises separat. Bruk ett nettbrett eller én mobil som sendes rundt bordet. Spill lagres i nettleseren, separat per Google-bruker/gjest; ikke i skyen. Ingen database nødvendig. Spørsmålsbanken ligger i public/questions.js.

## Lokal test
Kjør `npm test` (Node.js 18+). Start en lokal webserver med `python3 -m http.server 8080 --directory public`. Åpne http://localhost:8080 og velg gjest. Google-innlogging krever Firebase Hosting.

## Firebase
Prosjekt: jula2026-1754b. Registrer en webapp hvis nødvendig, aktiver Authentication > Sign-in method > Google og velg prosjektets støtte-e-post. Kontroller autoriserte domener. Opprett standard Hosting-nettsted i konsollen hvis nødvendig. Installer Firebase CLI (`npm install -g firebase-tools`), kjør `firebase login` og `firebase deploy --only hosting --project jula2026-1754b` fra roten. Appen bruker den reserverte URL-en /__/firebase/init.json for prosjektkonfigurasjonen. Ingen servicekontonøkler skal legges i repoet. Google-innlogging er ikke verifisert mot det levende prosjektet ennå. Se https://firebase.google.com/docs/auth/web/google-signin og https://firebase.google.com/docs/hosting/quickstart.
