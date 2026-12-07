# FitForAll – huskeliste (forbedringer senere)

Ting, vi har besluttet at lave senere. Nyt kommer øverst i hver gruppe. Streg ud, når det er lavet.

## Design-regel (Leon, 7. dec.)
- **Ingen emojis i appen** – brug `Icon` (SF Symbols på iPhone, Material på Android) og ren tekst. Gamle emojis i resten af appen (fx kort på I dag, Profil, vand, søvn, vitaminer) skiftes ud trin for trin.

## Idéer (Leon, 7. dec.) – ikke besluttet rækkefølge
- ~~**Fejl og feedback i Profil:** "Rapportér en fejl" og "Giv feedback". AI hjælper med at skrive beskeden, som sendes til fitforallapp.support@gmail.com via brugerens egen mail (ingen server). Ved nedbrud: fejlskærmen tilbyder at sende en fejlrapport. Trænere kan skrive ønsker samme vej.~~ ✅
- **Skift design i Profil:** et ekstra tema (fx mørkt med store tal, som Leon's eksempler), valgt under Profil. Kræver at farver flyttes fra faste konstanter til et tema.
  - *Leons inspiration (7. dec., beskrevet – billederne er andres og ligger ikke i projektet):* mørk baggrund med glas-kort (let gennemsigtige, afrundede), meget store tal med små enheder ("45 mins", "480 kcal"), en farvet ring om skridt-ikonet (gul→orange), søjlediagram for ugen med dagens søjle fremhævet i blå, tur-skærm med stort foto i toppen, mørkt kort med neongrøn rute og to store nøgletal nederst (tempo, distance). Også lyse varianter med pastel-gradient og fotos af personer på træningskort ("Best fit for you", "Weight Loss · 40 min · 250 cal").
- **Atletprofil pr. sportsgren:** brugeren vælger sin sport (fx løb, cykling, fodbold, bodybuilding, crossfit, svømning) i Profil. Profilen viser så de tal, der betyder noget for den sport (fx tempo og distance for løb, styrke-rekorder for bodybuilding), og coachen, planerne og "Opdag appen" tilpasser sig. Hænger sammen med "Professionelle planer pr. sport" nedenfor.
- **Deling:** del et billede af træning/tur/rekord med FitForAll-logo og app-navn til Instagram, TikTok, Facebook (brugerens eget valg via telefonens del-menu). Senere: optag dig selv med tal og logo i videoen.
- **Billeder i appen:** flere billeder på træningskort (licensfri, fx Unsplash som i velkomstskærmen). Øvelsesbilleder kun med klar licens.
- **Professionelle planer pr. sport:** færdige trænings- og kostplaner til mange sportsgrene, skrevet ud fra forskning, og AI tilpasser dem.
- **Konkurrence-forberedelse (bodybuilding m.fl.):** evidensbaseret peak week (fx kulhydrat-loading), ALDRIG diuretika, insulin eller farlig væskeudtørring; kun voksne; anbefal at arbejde med træner/læge.

## AI-coachen kan handle i appen (Leon, 7. dec.)
- ~~**AI kan ændre og tilføje i appen**, ikke kun svare: fx tilføje en øvelse, ændre en plan eller et måltid. Altid med en knap, så brugeren selv godkender ændringen.~~ ✅
- ~~**Tilføj øvelse via coachen:** "Jeg vil træne på den her maskine" → coachen tilføjer den til den igangværende træning eller til et pas i planen.~~ ✅
- ~~**Tilpas resten af dagen:** efter fx 2 måltider siger man "lav de sidste måltider om, så de passer til mine makroer" → AI laver de resterende måltider om, så dagen rammer protein, kulhydrat og fedt.~~ ✅
- ~~**Tal med ét tryk:** en mikrofonknap i chatten, man trykker på én gang og taler (ingen tastatur-mikrofon). Kræver et talegenkendelses-modul og et nyt app-build.~~ ✅

## I dag
- ~~**Påmindelse om makroer:** besked, når man har spist for meget protein, kulhydrat eller fedt i forhold til dagens plan, med et forslag til resten af dagen.~~ ✅

## Træning
- ~~**Alternative øvelser:** under hver øvelse vises øvelser, der træner det samme, fx lat pulldown → en anden pulldown-maskine eller pull-ups. Tryk for at bytte (hvis maskinen er optaget eller ikke findes).~~ ✅

## Ture og kort
- **Rundture på bestilling** (fx "5 km løb herfra"): openrouteservice round-trip. Kræver samtykke (position sendes til tjenesten), opdateret privatlivsside og OSM-kreditering. Gratis plan: 2.000 ruter/dag delt af alle brugere → senere betalt plan eller egen server.
- Android: optag tur i baggrunden og vis den i notifikationen (kræver Google Plays godkendelse af baggrundsposition).
- Android: Google Maps API-nøgle før Google Play.

## Sundhed og ur
- Android Health Connect (skridt og søvn), svarende til Apple Sundhed.
- Apple Sundhed: flere datatyper (fx skridt og træninger fra uret) – kun læsning, aldrig til AI'en.
- Widget på hjemmeskærmen (dagens vand/kcal) med expo-widgets.

## Konto og sikkerhed
- Valgfrit login med e-mail-kode (kræver server, GDPR og "slet konto").
- Kryptering af databasen på telefonen (SQLCipher).

## Indhold
- Øvelsesbilleder med klar licens (de gamle er slået fra pga. uklar licens).
- App Store-skærmbilleder på engelsk og svensk.

## Teknik
- iOS: `expo-task-manager` tilføjer baggrundstilstanden "fetch", som vi ikke bruger. Overvej at fjerne den, hvis App Review spørger.

## Før App Store-lancering (kvalitet)
- ~~**Testdækning (coverage):** `npm run coverage` med HTML-rapport (som JaCoCo i Java). Dækning 7. dec.: linjer 81,7 %, sætninger 79,0 %, forgreninger 76,1 %, funktioner 77,2 % (`src/lib`).~~ ✅
- ~~**Minimumsgrænse i GitHub-tjekket**, fx 75 %, så tjekket bliver rødt, hvis dækningen falder.~~ ✅

## Lancering (Leon)
- GitHub Pages: skift kilde til `main` / `docs`.
- Test-nøgle til App Review (OpenAI, grænse 5 USD) – kun i App Store Connect.
