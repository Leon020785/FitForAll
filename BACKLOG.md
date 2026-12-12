# FitForAll – huskeliste (forbedringer senere)

## Grundregel (10. dec 2026)

Alt nyt skal passe til **alle sportsgrene**, ikke kun fitness/styrke. Hver ny funktion tjekkes mod hele sportslisten (løb, cykling, svømning, padel, tennis, fodbold, basketball, håndbold, badminton, volleyball, golf, dans, vandring, styrke m.fl.).

## Bygget 10. dec. aften (efter test-feedback)

- `test/samlet` (OTA-klar, Leons testkanal `test`): farvetema skifter med automatisk genstart og åbner Profil igen; sprog som rulleliste; "Din sport" pakket ind (liste med afkrydsning, maks. 3); tysk sprog (de) + tyske navne i færdige kostplaner; vitaminer med klokkeslæt, ret vitamin, coach kan "Tilføj alle"/"Opdatér"/"Fjern", træner kan opdatere; ur-emoji fjernet.
- **Vitamin-regler (verificeret):** Sundhedsstyrelsen anbefaler D-vitamin (okt.–apr., nogle hele året), B12 til veganere, folsyre ved graviditetsønske. Ingen officiel anbefaling af fiskeoliekapsler, heller ikke hvis man ikke spiser fisk (sundhed.dk, Lægehåndbogen). Coachen siger det ærligt, men hjælper hvis brugeren selv vil.
- **#103 `feature/reminders` (base test/samlet) – kræver ny build (1.1):** påmindelser for vitaminer, vand (med antal glas i dag), træningsdage, måltider og egne påmindelser (tekst + tid + ugedage). expo-notifications ~58.1.11, kun lokale notifikationer. Må ikke OTA'es før en build med pakken er installeret.
- **Sprog:** dansk, svensk, engelsk, arabisk og tysk. Leon (10. dec.): godt nok for nu – appen følger telefonens sprog. Tyrkisk, thai, norsk, finsk, polsk, spansk og fransk er sat på pause (rullelisten og systemet er klar, ét sprog = én oversat strings-fil + navne i ready-names.ts). Ved 1.1-build: tilføj de nye sprog i `supportedLocales` (expo-localization i app.json), så iPhone viser dem under appens sprogvalg. App Store-siden oversættes for sig.
- Senere: ægte skift af farvetema uden genstart (theme context, ~97 filer).

## Hybrid Training (Leon, 12. dec.) – EFTER Apples godkendelse
- Ny sportsgren "Hybrid" med 3 × 12-ugers programmer (begynder/øvet/avanceret), seks kategorier, øvelsesbibliotek med forudsætninger og lettere/sværere varianter, rekorder for kropsvægt og tid, AI-personalisering.
- Fuld analyse og plan: `planning/HYBRID_TRAINING_PLAN.md`.
- Originalt program – intet navn/indhold fra Lucas Da Silva i appen.

## VIGTIGT – Indendørs cardio og tydelig historik (Leon, 12. dec.) – EFTER Apples godkendelse
- **Start indendørs cardio:** vælg maskine (motionscykel, løbebånd, stepmaskine/StairMaster, crosstrainer, romaskine, spinning) og intensitet (let/moderat/hård) → ur med start/pause/stop → til sidst evt. distance/kcal fra displayet eller billede af displayet. Ellers kcal fra MET-tal (Compendium of Physical Activities – tjek tallene mod kilden før bygning).
- **Hent fra uret:** i dag kun via skærmbillede, som AI'en læser. Ønske: hent træninger direkte fra Apple Sundhed (fx "Indendørs cykling" fra Apple Watch). Kræver nyt build (HealthKit-læsning af workouts).
- **Mærkater i historikken:** hver træning viser slags og sted, fx "Styrke", "Boksning", "Cardio · inde · motionscykel", "Cardio · ude · cykel (GPS)" – både på "I dag" og i historikken.
- **Fordeling pr. uge:** fx "3 t styrke · 1 t 20 min cardio inde · 45 min ude · 1 t boksning".
- Note: GPS i baggrunden virker ikke i Expo Go (kun forgrund) – test rigtige ture i et rigtigt build. Falske km fra GPS-vandren er rettet 12. dec. (test/samlet).

## Idéer om træningsgrene (Leon, 12. dec.)
- **A) Idéer til appen pr. sport (lille, kan laves før markedspladsen):** "Hjælp og feedback" har allerede typen "Idé" (sendes som mail til support). Udvid med valg af sport (alle 18), så forslag som "interval-træning til svømning" kommer sorteret pr. sport. OTA, intet nyt build. Efter Apples godkendelse.
- **B) Fællesskab pr. sport (stort):** brugere deler tips og idéer om deres sport, andre kan læse og kommentere. Kræver samme server + konti som "Find en træner", plus moderering (anmeld/skjul/bloker – Apple-krav ved brugerindhold). Bygges sammen med eller efter "Find en træner".

## Find en træner (Leon, 12. dec.) – EFTER Apples godkendelse
- Idé: klienter kan finde en personlig træner i deres område eller online; trænere kan få klienter via appen (online eller fysisk, begge bruger appen).
- Kræver: server + brugerkonti (i dag er alt lokalt og deling sker med koder), lokation kun som by/område og kun hvis træneren vælger det (GDPR), anmeld/bloker-knapper og evt. tjek af trænere (Apple-krav ved bruger-til-bruger-kontakt). Apples betalingsregler skal undersøges før betaling i appen.
- Trin 1: trænerprofil (navn, billede, speciale, by, online/fysisk/begge, kontaktknap). Ingen betaling.
- Trin 2: søg "nær mig"/online → klienten sender forespørgsel → træneren godkender → kobles på eksisterende deling (planer, rapporter, beskeder).
- Trin 3 (senere): anmeldelser, bookingtider, evt. betaling.

## AI kender hele appen (Leon, 12. dec.) – EFTER Apples godkendelse
- **App-guide til AI'en:** kort beskrivelse af alle funktioner, hvor de ligger og hvordan de bruges (fx "Vitaminer: Profil → Vitaminer → + Tilføj"). Skrives ud fra koden, sendes med i coachens systemprompt, så den svarer rigtigt i stedet for at gætte.
- **"Åbn"-knapper:** ny kode fx `[[open:vitamins]]` → knap "Åbn Vitaminer", der navigerer til skærmen. Kun skærme fra en fast liste (whitelist).
- **Trin for trin:** AI'en forklarer i korte, nummererede trin, når brugeren spørger hvordan.
- Regel: guiden opdateres hver gang vi laver en ny funktion.
- Ingen nye pakker, intet nyt build (OTA).

## App Store-status
- 11. dec.: afvist under 2.3 (UIRequiredDeviceCapabilities = armv7 fra skabelonen → kunne ikke installeres på iPhone 17 Pro Max / iOS 27.2). Rettet til arm64 i app.json. Build 1.0.0 (7) indsendt – "Waiting for Review".

## Design-skills at prøve senere (Leon, 11. dec.)
- **emilkowalski/skills → kun `animate-expo`** (MIT): til animationer i Expo/React Native (robotten, levende logo). Læs filerne igennem før installation.
- **pbakaus/impeccable → kun `audit` og `critique`** (Apache 2.0): sæt `## Platform` til `adaptive` i PRODUCT.md. Sig nej til design-hooket, slå telemetri fra (`npx impeccable telemetry off`), brug ikke live mode (kan starte claude/codex uden godkendelser).
- **leonxlnx/taste-skill:** ikke til FitForAll (kun hjemmesider) – evt. til Klarkontor-siden.

## Swipe mellem faner (Leon, 11. dec.)
- Det skal være nemt at skifte side ved at swipe til højre/venstre på skærmen (mellem fanerne nederst).
- Ikke bygget endnu. Pas på konflikter med vandrette lister/karruseller og kortet på GPS-skærmen.

## Vand-robot (Leon, 10. dec. aften)
- **Bygget i `test/samlet` (OTA):** dråben er skiftet ud med appens robot i et glas. Vandet stiger med en bølge for hvert glas; robotten hænger mat og træt, når man mangler vand, retter sig op og hopper, når man drikker. Står stille ved "Reducer bevægelse".
- Senere: nye tegninger af robotten med tørstigt og glad ansigt, hvis vi vil have ansigtsudtryk.
- Ikke testet på telefon endnu.

## Træning efter mål (Leon, 10. dec. aften)
- **Bygget i `test/samlet` (OTA):** "Mit mål i dag" i træningspasset: Følger planen / Styrke (4–6) / Muskler (8–12) / Udholdenhed (15–20). Forslaget regnes om fra sidste gang (anslået max, Epley), og "Brug" fylder sættene ud. Sidste gang pr. sæt vises som før.
- Ikke testet på telefon endnu.

## Levende logo (Leon, 10. dec. aften)
- **Bygget i `test/samlet` (OTA):** robot-logoet med flydende farver (som Expos logo) øverst på Din dag, når AI'en tænker, og som kort intro ved start. Stiller sig stille ved "Reducer bevægelse". App-ikonet på hjemskærmen kan ikke animeres (Apple).
- Ikke testet på telefon endnu.

## Træner-oplevelsen (Leon, 10. dec. aften)
- **Bygget 10. dec. i `test/samlet` (OTA):** Coach/træner-delen viser nu "Til dine klienter" øverst: Lav en plan til en klient → Mine klienter → Indsæt en kode fra en klient. Klient-funktionerne ligger under "Hvis du selv har en træner".
- "Del en plan" spørger først "Hvordan vil du lave planen?": beskriv den til AI (tekst eller tale) eller skriv den selv. Begge har knapper til træning og kost.
- Skriv selv: måltider med egne navne (Måltid 1, 2, 3 … eller Morgenmad/Frokost), tid, mad pr. linje og valgfri kcal/protein. Kcal fordeles automatisk. Træning: dage med øvelser som "Squat 3x8". "Lad AI'en gøre den færdig" sender udkastet til AI'en.
- Tidligere planer: stjerne-favoritter (altid øverst, slettes aldrig automatisk) og "Ret" på hver plan.
- Ikke testet på telefon endnu.

## Kalender og påmindelser (Leon, 10. dec. aften – VIGTIGT)

- **Bygget 10. dec. i `test/samlet` (OTA):** egne aftaler i kalenderen (tilføj/se/slet, prik på dagen), coachen kan foreslå aftaler med knap ([[event:dato|tid|titel]], kender dagens dato), træneren kan sende træningstider med koden. Aftaler sendes ikke til AI'en (står ikke i samtykket).
- **Til 1.1-build:** "Tilføj til iPhone-kalender"-knap via expo-calendar `createEventInCalendarAsync` (iPhones egen dialog, kræver ingen kalender-tilladelse ifølge Expo-docs SDK 58). Læse hele iPhone-kalenderen: fravalgt (privatliv).

- Brugeren skriver selv aftaler i kalenderen, fx "15. dec: cykeltur med Ali". Tryk på dagen → se aftalen. AI'en (coach-chatten) kan også tilføje aftaler – altid med en knap, så brugeren godkender.
- Påmindelser på iPhone: brugeren vælger selv hvordan (fx dagen før, om morgenen, 1 time før) og for hvad: aftaler, træning, mad, vand, alt andet. Kræver expo-notifications (lokale notifikationer, ingen server) → **ny build (1.1)**, ikke OTA.
- Trænere: aftaler med klienter (dato og tid) og påmindelser om dem. Træneren kan sende træningstider til klienter (med koder, som planerne i dag – ingen server). Klienten kan også få påmindelse om træning med sin træner.
- Test-feedback 10. dec. rettet i `test/samlet`: Fortsæt-knap usynlig i mørkt tema, laks-foto ved havregrød (nu generelle madfotos), streg-figurer på GPS (nu fotos, kvinde/mand), Genstart-knap (nu reloadAppAsync), ▶-emoji fjernet. #89 færdige kostplaner er med i testen.

## Næste: visuel status og animerede øvelser

- Ringe på I dag (kalorier, protein, vand, aktivitet), uge-streak, sidst-vs-i-dag-søjler, makro-donut.
- Egne animerede streg-figurer (react-native-svg + reanimated) for alle øvelser og sportsaktiviteter, ved navnet i træningen og større i guiden. Ingen licensrisiko.
- Ret sætrækken: "kg" vises to gange, og "×" står forkert.
- **Bygget 10. dec. (draft PR'er, merges efter godkendelse):** #97 progression + opvarmning, #98 visuel status (animerede figurer for alle øvelser/sportsgrene, Din uge, Sidst/I dag-søjler, sætrække rettet), #99 madfoto-beskrivelse (tip + hurtigknapper, bedre AI-prompt).
- **Bygget 10. dec. (fortsat):** #100 billede pr. pas (push/pull/ben/overkrop/underkrop, mand og kvinde efter profil, rolig levende baggrund) og muskelgruppe-mærkater i farve ved øvelserne; #101 makro-ring (protein/kulh./fedt) på I dag og Kostplan, tal-chips, ugekurve med kcal og aktivitetskalender med valgte træningsdage og planlagte pas. Øvelses-animationerne (1–8 + udfald) ligger i #98 til "Se guide".
- **Farvetemaer (#102, base #92):** 6 paletter (Klar blå er standard) × farvestyrke Rolig/Standard/Energisk, i lyst og mørkt tema. "Efter alder": 60+ får rolig. Vælges i Profil, slår igennem efter genstart. Kontrast testet for alle 36 kombinationer. Efter merge med #101: MacroRing og ActivityRing skal bruge temaets farver i stedet for faste farver.
- Senere: farvevalg (5 farver) til ringen kræver mørkt tema (#92) først; flere sportsfotos med både kvinder og mænd.
- Senere: figurerne er første udkast – finpudses efter Leons feedback. Sidst/I dag for boldspil sammenligner kun tid; puls/intensitet kan komme med ur-data.

Ting, vi har besluttet at lave senere. Nyt kommer øverst i hver gruppe. Streg ud, når det er lavet.

## Design-regel (Leon, 7. dec.)
- **Ingen emojis i appen** – brug `Icon` (SF Symbols på iPhone, Material på Android) og ren tekst. Alle emojis er skiftet ud (7. dec.). Nye ikoner tilføjes i `src/components/ui/Icon.tsx`.

## Næste version 1.1 (Leon, 7. dec. aften) – efter lancering
- **Bygget 8. dec. aften, klar på branches (draft PR'er) – merges efter godkendelse af 1.0:**
  - #89 `feature/ready-meal-plans` – 5 færdige kostplaner uden AI (klassisk, vegetarisk m. veganske retter, høj protein, budget, hurtig hverdag), skaleret til brugerens kcal, kostform/fravalg respekteres. Kun JS, men er en ny funktion → med i 1.1.
  - #90 `feature/share-preview` – "Vis før deling": del GPS-tur som billede; brugeren vælger felter, ruten (kun formen) er slået fra som standard. **Ny native pakke** (react-native-view-shot 6.1.1) → kræver ny build.
  - #91 `feature/athlete-profile` – "Din atletprofil" i Profil: rekorder/km, tungeste løft, pas og minutter pr. sport. Kun JS.
  - #92 `feature/dark-theme` – Tema i Profil (Følg telefonen/Lyst/Mørkt), skifter ved genstart. Kun JS. Tjek alle under-skærme i TestFlight før merge (hovedskærmene er tjekket).
  - Plan for 1.1-build: merge #86, #87, #88, #89, #90, #91, #92 → hæv version til 1.1.0 → `eas build` → test i TestFlight → indsend sammen med engelsk + svensk App Store-side.
  - **Bygget 9. dec. (draft PR'er, intet sendt ud):** #93 vand-figur, GPS-animation, tydeligere rute · #94 9 nye sportsgrene (padel, tennis, basketball, håndbold, badminton, volleyball, golf, dans, vandring) med fotos og planer, billeder for alle valgte sportsgrene, træner/klient-foto + "Hvorfor en træner?" (bygger på #88) · #95 råd om vitaminer og kosttilskud (D-vitamin, kreatin, kaffe/pre-workout, kulhydrater før træning, EAA, jern) + coach-regler.
  - Merge-rækkefølge: #88 → #94; ved #91 + #94: tilføj de 9 nye sportsgrene i AthleteCard (ikoner/nøgleord). #95: tjek aldersvurdering.
  - **Bygget 10. dec.:** #96 streaming (AI-svar vises, mens de skrives: opskrifter, coach-chat, kost- og træningsplaner). Test med rigtig nøgle (ChatGPT og Claude) i TestFlight før merge.
  - **Atletsiden (idé, senere):** fremgang, mere detaljerede kostplaner og løbende opdateringer. Leons idé om vand-trin før konkurrence ("peak week", fx 5 → 4 → 1 liter): kun voksne, kun med træner, tydelig advarsel (væskemangel, kramper, svimmelhed; farligt ved hjerte-/nyresygdom), og appen sætter aldrig selv vand under et sikkert niveau.
  - Familie og venner (1.2) mangler stadig: Leon opretter iCloud-container i developer-portalen først.
- **"Hold skærmen tændt" på GPS-skærmen (Leon, 8. dec. – VIGTIGT)** – bygget på branch `feature/keep-screen-on` (draft PR). Merges og sendes som OTA efter godkendelse.
- **Kort/rute på låseskærmen (Leon, 8. dec.)** – Apple tillader ikke et levende kort i Live Activities. Undersøg en forenklet rute-tegning (kræver egen Swift-kode i widget'en; expo-ui har ingen linje-/sti-figur endnu). Indtil da: "Hold skærmen tændt" + km/tempo på låseskærmen.
- **Billeder (8. dec.):** bygget på branch `feature/sport-food-photos` (draft PR #88, CI grøn) – 10 nye Unsplash-fotos efter sport, alder (60+) og mad på forsiden og Kostplan. Merges og sendes som OTA efter godkendelse. Unsplash er nu tilladt i sandkassen.
- **Låseskærm under styrkepas (Leon, 8. dec.)** – bygget på branch `feature/workout-live-activity` (draft PR #86, CI grøn): samlet tid, sæt, næste øvelse og pause-nedtælling på låseskærm og Dynamic Island. **Merges først efter 1.0 er godkendt**, og kommer med i build til version 1.1 (ny Live Activity = ny build).
- **HUSK når Apple har godkendt 1.0 (Leon, 7. dec.):** send alt det nye til den rigtige app med `npx eas-cli update --branch production --message "..."` (vælg environment production), og test i TestFlight/App Store-versionen. Det gælder alt, der er merget til main efter build 5 (commit 967a36b): coach-regler om sygdom/skader, madvideoer og alt, der bygges herefter som OTA.
- **Udgivelse (besluttet 7. dec.):** nr. 1 (guide), 2 (madvideoer) og 3 (billeder) kan sendes som OTA, når 1.0 er godkendt og live – aldrig mens Apple gennemgår appen. Nr. 5 (skader/sygdom) er nu kun coach-regler → også OTA. Nr. 4 (kostplaner uden AI) kommer i version 1.1 gennem Apple sammen med engelsk + svensk App Store-side.
- **Billedplan (Leon godkendte før/efter 7. dec.):** fotos efter brugerens sport og alder på I dag ("Næste pas"), Træning (hver plan) og Kost (sund mad). 60+: rolige fotos (gåtur, let styrke, yoga). Børn/unge: udstyr og steder uden genkendelige børn. Kun "Free to use under the Unsplash License" – aldrig Unsplash+. Komprimér til ca. 200 KB, skriv fotograf i CREDITS.md.
  - Kost: Davey Gravy https://unsplash.com/photos/4WPcz_5RVMk · Eiliv Aceron https://unsplash.com/photos/w0JzqJZYX_E · Toa Heftiba https://unsplash.com/photos/vegetable-salad-with-grilled-salmon-inDRPMBfX8M
  - Svømning: chrissie kremer https://unsplash.com/photos/woman-swimming-on-pool-p9OaUtQTTP0 · Yoga: Alina Rubo https://unsplash.com/photos/person-stretching-on-yoga-mat-TaxQjdfhGQM · Boksning: engin akyurt https://unsplash.com/photos/a-person-wearing-a-red-and-black-boxing-glove-P2aYOmAs5eM · CrossFit: Ryan De Hamer https://unsplash.com/photos/WIPIAJW2-P8 · 60+: micheile henderson https://unsplash.com/photos/man-and-woman-walking-on-road-during-daytime-PpZasS086os
  - Cykling og fodbold: Leon vælger selv et gratis foto. Løb og styrke findes allerede i appen.
  - Status: venter på, at Leon downloader fotoene og sender dem i chatten (shellen kan ikke hente fra Unsplash).
- ✅ (bygget 7. dec., venter på OTA efter godkendelse) **Bedre personlig guide:** en start-guide, der passer til personen og målet (fx vægttab, styrke, løb, komme i gang), med de næste 3 skridt i appen.
- ✅ (bygget 7. dec., venter på OTA efter godkendelse) **Madvideoer:** "Sådan laver du den" ved hver opskrift, ligesom videoerne ved træning (licensfri/indlejrede links, ingen kopieret indhold).
- **Flere billeder:** billeder, der passer til brugerens valgte motion/sport og alder (licensfri, fx Unsplash). Ingen billeder af kendte personer.
- **Uden AI-abonnement:** tallene (kalorier, protein, kulhydrat, fedt) regnes allerede uden AI. Tilføj 4–5 færdige kostplaner (fx klassisk, vegetarisk, høj protein, budget, hurtig hverdag), skaleret til brugerens tal. Tydelig anbefaling: med AI eller en rigtig coach får man en mere personlig kost og træning.
- ✅ (coach-regler + privatlivsside bygget 7. dec., venter på OTA efter godkendelse) **Nemt for ældre og folk med skader eller sygdom (Leon præciserede 7. dec.):** ingen store guides eller videoer – coachen hjælper bare som normalt:
  - Coachen spørger om fx allergi, diabetes eller skader og anbefaler altid at tale med lægen. Den kan vurdere, om et valg er sundt (fx en sund kostplan), men ikke mere.
  - Skader: kun forsigtige, generelle forslag (fx "roligt cykling kan være skånsomt for knæet") + "tal med din læge eller fysioterapeut".
  - Brugeren kan selv indsætte lægens beskrivelse i chatten, og coachen hjælper med at følge den. Coachen ændrer aldrig lægens råd og giver ingen medicin- eller insulinråd.
  - Kan laves som ændring i coachens regler (coach-prompt) → OTA. AI er stadig spærret under 15 år.
  - Privatlivssiden skal nævne: skriver brugeren helbredsoplysninger eller lægens tekst i chatten, sendes den tekst til brugerens egen AI.
  - *Aldersgrænse:* tjek ved version 1.1, om "Medical or Treatment Information" skal være Infrequent (13+) i stedet for None.

## Idéer (Leon, 7. dec.) – ikke besluttet rækkefølge
- **Billeder der viser, hvor man er (Leon, 9. dec.)** – hver del af appen skal have sit eget tydelige billede øverst, så man straks kan se, hvilken del man er i: Coach/træner = en træner der hjælper nogen; Klient = en person der får hjælp af en træner; Mad/kostplan = mad; Træningsprogrammer = træning. Gratis Unsplash-fotos (ikke Unsplash+, ingen kendte personer), kreditering i CREDITS.md, samme stil som #88. Kun billeder + JS → OTA.
- **Kosttilskud og vitaminer – anbefalinger (Leon, 9. dec.)** – vitamin-siden mangler råd om, hvad man kan tage og hvornår på dagen. Leon: "helt op til en selv", men giv gode råd. Eksempler fra Leon: EAA (essentielle aminosyrer – mod muskeltab ved hård træning/slankekur), pre-workout ELLER bare en kop kaffe, riskiks med honning før træning ("vær ikke bange for kulhydrater før træning – du træner bedre").
  - Regler, når vi bygger: kun råd med kilde (Sundhedsstyrelsen/Livsmedelsverket, EFSA, ISSN-positionspapirer). Ingen doser af medicin. Fødevarer først, tilskud som valgfrit; skriv ærligt hvor evidensen er svag (fx EAA er unødvendigt, hvis man får nok protein). Koffein/pre-workout: ikke for under 18, gravide, ved hjertesygdom; ikke sent på dagen (søvn). Vitamin D: følg de officielle danske/svenske råd. Tidspunkt: fx jern ikke sammen med kaffe/te/mælk, D-vitamin med et måltid. Tjek alder (under 18 andre råd).
- **Billeder for alle valgte sportsgrene (Leon, 9. dec.)** – vælger man fx styrke og løb, skal man se billeder fra begge (i dag bruger I dag-kortet kun `sports[0]` i #88). Skift/rotér mellem de valgte.
- **Flere sportsgrene (Leon, 9. dec.)** – i dag 9 (styrke, løb, cykling, svømning, boksning, fodbold, yoga, gang, CrossFit). Tilføj populære: basketball, padel, tennis, håndbold, volleyball, badminton, golf, dans, klatring, ski/langrend, kampsport, pilates, spinning, roning, vandring. Hver skal have navn på 4 sprog, MET-tal (kalorier) fra Compendium of Physical Activities, ikon, billede (Unsplash, gratis) og atletprofil-tal.
- **Del til stories (Leon, 9. dec.)** – Instagram, Facebook, TikTok, Snapchat. #90 deler allerede billedet via telefonens del-menu (alle installerede apps). Mangler: billede i story-format 9:16 og evt. direkte "Del til Instagram Stories"-knap (kræver Meta-app-ID og ændring i app.json → ny build).
- **Professionelle animationer (9. dec.)** – vand-figuren og GPS-figuren i #93 er et første udkast. Leon vil have "en app der fanger øjnene". Overvej Lottie-animationer (fx LottieFiles med licens) eller en designer → lottie-react-native kræver ny build.
- **Tydeligere rute på kortet (Leon testede, 9. dec.)** – ruten er ikke tydelig nok. I dag (RouteMap.tsx): violet linje, 5 px, ingen kant, ingen start/mål. Forslag: tykkere linje med hvid kant under, start- og mål-prik, evt. farve efter tempo. Kun JS → OTA.
- **Løbestier og cykelstier på kortet (Leon, 9. dec.)** – man skal kunne se, hvor man kan løbe/cykle væk fra bilerne. Apple Maps i react-native-maps har ikke et cykelsti-lag. Skal undersøges: kort-fliser fra OpenStreetMap-baserede tjenester (fx CyclOSM eller Thunderforest – tjek vilkår, pris og kreditering) lagt over kortet. Kræver sandsynligvis ny build og evt. betalt nøgle.
- **Find en makker / opslag (Leon, 9. dec.)** – fx fodbold, basketball, padel, tennis, cykeltur eller styrketræning sammen. Man kan se hinanden, sende anmodninger eller oprette et opslag/holdtræning, som andre kan tilmelde sig. Privat aftale mellem brugerne. Bygges efter godkendelse.
  - OBS før vi bygger: kræver en server (appen har ingen i dag) og login eller anden identitet. Apple 1.2 (brugerindhold) kræver filter, anmeld, bloker og kontaktinfo → aldersgrænse og privatlivspolitik skal opdateres. Lokation kun groft (by/område), aldrig præcis adresse. Under 18: tænkes særskilt (evt. slået fra).
- **Sjov vand-figur (kollega, 9. dec.)** – når man har drukket for lidt vand, viser Vand-kortet en udtørret/"drænet" figur, der bliver frisk igen, når man drikker. Tegnet figur eller animation, ikke emoji (design-reglen). Kun JS → OTA efter godkendelse.
- **Animation ved valg af aktivitet i GPS (kollega, 9. dec.)** – når man vælger fx cykling, hopper en figur op på cyklen (løb = figur der løber, gang = går). Kort animation, kan slås fra via "Reducer bevægelse". Kun JS.
- ~~**Fejl og feedback i Profil:** "Rapportér en fejl" og "Giv feedback". AI hjælper med at skrive beskeden, som sendes til fitforallapp.support@gmail.com via brugerens egen mail (ingen server). Ved nedbrud: fejlskærmen tilbyder at sende en fejlrapport. Trænere kan skrive ønsker samme vej.~~ ✅
- **Skift design i Profil:** et ekstra tema (fx mørkt med store tal, som Leon's eksempler), valgt under Profil. Kræver at farver flyttes fra faste konstanter til et tema.
  - *Leons inspiration (7. dec., beskrevet – billederne er andres og ligger ikke i projektet):* mørk baggrund med glas-kort (let gennemsigtige, afrundede), meget store tal med små enheder ("45 mins", "480 kcal"), en farvet ring om skridt-ikonet (gul→orange), søjlediagram for ugen med dagens søjle fremhævet i blå, tur-skærm med stort foto i toppen, mørkt kort med neongrøn rute og to store nøgletal nederst (tempo, distance). Også lyse varianter med pastel-gradient og fotos af personer på træningskort ("Best fit for you", "Weight Loss · 40 min · 250 cal").
- **Atletprofil pr. sportsgren:** brugeren vælger sin sport (fx løb, cykling, fodbold, bodybuilding, crossfit, svømning) i Profil. Profilen viser så de tal, der betyder noget for den sport (fx tempo og distance for løb, styrke-rekorder for bodybuilding), og coachen, planerne og "Opdag appen" tilpasser sig. Hænger sammen med "Professionelle planer pr. sport" nedenfor.
- **Deling:** del et billede af træning/tur/rekord med FitForAll-logo og app-navn til Instagram, TikTok, Facebook (brugerens eget valg via telefonens del-menu). Senere: optag dig selv med tal og logo i videoen.
- ~~**"Nyt i FitForAll"-pop-up** (Leon, 7. dec.): når appen får noget nyt, vises en pop-up én gang med det nye og en "Prøv det"-knap. Nye brugere får den ikke ved første start. Kan ses igen under Profil → Nyheder.~~ ✅
  - Sådan tilføjes en nyhed: én linje i `src/lib/whats-new.ts` + titel og tekst i `tr.whatsNew.items` (4 sprog). "Familie og venner" ligger klar, men er slået fra, til funktionen er bygget.
- ~~**Kostplan ↔ "Spist i dag"** (Leon, 7. dec.): registreret mad kobles til et måltid i planen ("Hvilket måltid var det?"). Planen viser "Spist i stedet" og streger plan-retten ud; tilbyder "Tilpas resten af dagen". Afkrydsninger huskes nu også efter genstart (samme dag).~~ ✅
- ~~**Navn og profilbillede** (Leon, 7. dec.): frivilligt navn, eget foto (beskåret, renset for GPS, kun på telefonen) eller en af 10 avatarer. Profil → tryk på billedet. Navnet bruges i hilsenen på I dag.~~ ✅
- ~~**Velkomsthilsen og dagens motivation** (Leon, 7. dec.): "God aften, Leon" + et kort med en venlig besked, der passer til dagen (trænet i dag, dage i træk, morgen) og ellers skifter hver dag. Aldrig skam eller vægt-snak.~~ ✅
- ~~**Opskrifter og ærligt råd pr. måltid** (Leon, 7. dec.): tryk på et måltid → 2 nemme opskrifter, ærlig vurdering, bedste tidspunkt og hvorfor; ny opskrift efter ønske. Gemmes, så samme ret ikke koster nyt AI-kald.~~ ✅
- **Vis før deling:** før noget deles (billede, tur, træning), ser brugeren en forhåndsvisning og vælger selv, hvad der kommer med (fx kort/rute, tid, puls, kalorier, vægt), og bekræfter med et tryk. Intet deles automatisk.
- **Familie og venner (fælles aktivitetsoversigt):** en lille gruppe (fx mor og datter, far og søn, hele familien, venner) kan følge hinandens aktiviteter, heppe, give udfordringer og invitere: "Lad os cykle den her tur sammen lørdag". Hver person vælger selv, hvad de andre må se, og kan slå det fra når som helst.
  - *Besluttet (Leon, 7. dec.):* vi bruger Apples iCloud-deling (CloudKit) – kun iPhone for nu. Kræver iCloud-capability + container i developer-portalen (oprettes manuelt, fordi EAS bruger API-nøgle), et native modul og ny build → går gennem Apple-gennemgang (ikke OTA). Holdtræning for fitnesscentre bygges på samme løsning.
  - *Sikkerhed:* børn under 18 kun i en familiegruppe, som en forælder har oprettet; aldrig offentlig profil, ingen fremmede, ingen position i realtid. Ingen sundhedsdata fra Apple Sundhed deles.
- **Holdtræning for fitnesscentre (senere forbedring):** et center opretter hold (fx spinning tirsdag kl. 17, 12 pladser), deler dem med sine medlemmer, og medlemmerne tilmelder sig i appen. Kræver server og center-konti, så det hænger sammen med beslutningen om deling ovenfor.
- **Billeder i appen:** flere billeder på træningskort (licensfri, fx Unsplash som i velkomstskærmen). Øvelsesbilleder kun med klar licens.
- **Professionelle planer pr. sport:** færdige trænings- og kostplaner til mange sportsgrene, skrevet ud fra forskning, og AI tilpasser dem.
- **Konkurrence-forberedelse (bodybuilding m.fl.):** evidensbaseret peak week (fx kulhydrat-loading), ALDRIG diuretika, insulin eller farlig væskeudtørring; kun voksne; anbefal at arbejde med træner/læge.

## AI-coachen kan handle i appen (Leon, 7. dec.)
- ~~**AI kan ændre og tilføje i appen**, ikke kun svare: fx tilføje en øvelse, ændre en plan eller et måltid. Altid med en knap, så brugeren selv godkender ændringen.~~ ✅
- ~~**Tilføj øvelse via coachen:** "Jeg vil træne på den her maskine" → coachen tilføjer den til den igangværende træning eller til et pas i planen.~~ ✅
- ~~**Tilpas resten af dagen:** efter fx 2 måltider siger man "lav de sidste måltider om, så de passer til mine makroer" → AI laver de resterende måltider om, så dagen rammer protein, kulhydrat og fedt.~~ ✅
- ~~**AI retter og tilføjer alle steder fra den almindelige chat** (Leon, 7. dec.): mad til "Spist i dag", træning, slet dobbelt-registreret træning, vand, søvn og ønske om at ændre kostplanen – altid med en knap.~~ ✅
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

## Lancering – tjekliste (opdateret 7. dec.)
- **8. dec.: Apple afviste 1.0 (build 5)** – 4 (Sign in with Apple), 5.1.2(i) (cookies), 3.1.1 (køb af tokens) skyldtes OpenAI/Anthropic-sider åbnet i appen → links og købetekster fjernet (PR #85). 2.5.1: "Apple Sundhed"-kort i Profil. 2.5.4: skærmoptagelse af GPS med låst skærm sendes til Apple. Regel fremover: ingen links til udbydernes konsol/betaling og ingen opfordring til at købe/indbetale (Apple 3.1.3(f)).
- **8. dec. kl. 21.54: build 6 genindsendt** – status "Waiting for Review". Svar til App Review sendt med video (FitForAll-baggrunds-GPS.mp4), Notes udvidet med "UPDATE FOR BUILD 6".
- **7. dec. kl. 22:48: version 1.0 (build 5) sendt til Apple – "Waiting for Review".** Kun dansk App Store-side. Udgivelse: manuel (Leon trykker Release efter godkendelse). Kina fjernet (kræver sikkerhedsvurdering + AI-registrering). DSA: non-trader. Ikke medicinsk udstyr. Aldersgrænse 9+.
- **Version 1.1:** tilføj English (U.S.) + Swedish i App Store Connect (tekster i Claude Doc "FitForAll – App Store-tekster og svar" + billeder fra zip), og sæt engelsk som primært sprog. Content Rights = Yes (Unsplash-fotos + YouTube-søgelinks). User-Generated Content = No.
- **Efter godkendelse:** slet test-nøglen "Apple review" hos OpenAI.

**Apple-opsætning**
- ~~Apple Developer Program godkendt (7. dec.)~~ ✅
- ~~App Store Connect API-nøgle (team-nøgle, Admin). `.p8`-filen ligger KUN i `C:\Dev\keys` – aldrig i repoet (det er offentligt).~~ ✅
  - EAS bruger nøglen via fem miljøvariabler (`EXPO_ASC_API_KEY_PATH`, `EXPO_ASC_KEY_ID`, `EXPO_ASC_ISSUER_ID`, `EXPO_APPLE_TEAM_ID`, `EXPO_APPLE_TEAM_TYPE=INDIVIDUAL`). De skal sættes i hvert nyt Terminal-vindue.
  - Grund: Apple-login med sms-kode i EAS giver "Invalid code" (kendt fejl).
- ~~App Group `group.dk.leonlorenzen.fitforall` oprettet manuelt og sat på begge App ID'er (app + widget).~~ ✅
  - VIGTIGT: Med API-nøgle synkroniserer EAS ikke capability-ID'er. Nye ting (fx push, flere App Groups) skal oprettes manuelt på developer.apple.com, ellers fejler bygningen.
- ~~Første iOS-build (production) 7. dec., sendt til TestFlight.~~ ✅
- ~~Apple afviste build 2 automatisk (ITMS-90683: manglende NSHealthUpdateUsageDescription). Rettet 7. dec. + alle tilladelsestekster gennemgået og oversat (en/da/sv/ar), Face ID-tilladelse fjernet.~~ ✅
- **Tjek før hver ny native build:** kør `npx expo prebuild --platform ios --no-install` i en kopi og læs Info.plist – ingen standardtekster ("Allow $(PRODUCT_NAME)…") må stå tilbage.
- **Build 4 før indsendelse:** så Apples kontrollant ser den nyeste version med det samme (en OTA-opdatering slår først igennem ved anden åbning).
- **Ny build før indsendelse:** build nr. 2 blev lavet uden "channel", så den kan ikke få opdateringer over nettet (`eas update`). `channel: production` er nu sat i eas.json – næste build har den.
- **Sådan opdaterer vi efter lancering:**
  - Kun kode/tekst/design (JavaScript): `npx eas-cli update --branch production --message "..."` – brugerne får det næste gang appen åbnes, ingen Apple-godkendelse. Kun til rettelser og små forbedringer (Apple tillader det, så længe appens formål ikke ændres).
  - Nyt native (nye tilladelser, nye pakker med native kode, app.json-plugins): ny build + `eas submit` + Apple-godkendelse (typisk 1–2 dage). Hæv `version` i app.json (fx 1.0.1).

**Navn i App Store:** der findes allerede en app ved navn "FitForAll" (Sibo Avance SAS, Colombia). Apple godkendte vores navn, men gør os tydelige med undertitel/ikon, fx "FitForAll – AI-træner og kost".

**TestFlight (test på egen iPhone)**
- Opret appen i App Store Connect: navn, primært sprog, bundle ID `dk.leonlorenzen.fitforall`, SKU.
- Tilføj appens `ascAppId` + API-nøgle i `eas.json` under `submit.production.ios` (sti til nøglen, ikke selve nøglen).
- `eas submit` → TestFlight → installér via TestFlight-appen.
- ~~Build 3 i TestFlight (7. dec.).~~ ✅ Testet og virker: låseskærm (Live Activity), tale med ét tryk, skridt, feedback/fejlrapport-mail, profilbillede med kamera.
- Mangler at teste: søvn fra Apple Sundhed (tilladelse virker – tjek at nattens søvn vises, kræver søvndata i Sundhed fra ur eller søvnplan), GPS-rute med låst skærm på en rigtig tur.

**App Store Connect – udfyld før indsendelse**
- Tekster, nøgleord, beskrivelse (klar i App Store-dokumentet, rev 23).
- ~~Skærmbilleder 1206×2622 og 1320×2868 på dansk, svensk og engelsk (7. dec., ny UI med ikoner).~~ ✅
- GitHub Pages: skift kilde til `main` / `docs`, så privatlivspolitik-URL virker. Support-URL/mail: fitforallapp.support@gmail.com.
- Privatlivs-etiket (App Privacy) – svar står i dokumentet.
- Aldersgrænse-spørgeskema; kategori Sundhed og fitness; pris gratis; vælg lande.
- **EU: DSA-handlende-status** (Business → Compliance). Uden den bliver appen ikke vist i EU. Gratis app uden køb → typisk "ikke handlende".
- Kryptering: ~~`ITSAppUsesNonExemptEncryption: false` i app.json~~ ✅
- Noter til Apples kontrollant (klar i dokumentet) + test-nøgle (OpenAI, grænse 5 USD) – kun i App Store Connect.
- Indsend til review.

**Kvalitet før indsendelse**
- ~~Skift resterende emojis i appen ud med ikoner (design-reglen øverst).~~ ✅ 7. dec.: alle skærme og alle 4 sprog; knapper kan nu få et `icon`.

**Efter iOS-lancering**
- Android/Google Play: baggrunds-GPS kræver Googles godkendelse, Health Connect, Maps-nøgle.
- Idéerne øverst (atletprofil, tema, deling, sportsplaner, peak week).
