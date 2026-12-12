# Hybrid Training – analyse og implementeringsplan

Status: **plan, intet bygget.** Bygges efter Apples godkendelse af v1.0 (Leon, 12. dec. 2026).

## 0. Ramme
- Eget, originalt FitForAll-program bygget på almindelige, dokumenterede træningsprincipper (progressiv overbelastning, periodisering, deload, færdigheds-progressioner). Inspiration fra hybrid-trænere generelt – **ingen navne, logoer eller indhold fra Lucas Da Silva / @coach.bluee i appen**, og intet kopieret fra betalte programmer.
- Rep-intervaller og volumen tjekkes mod kilder (ACSM 2009 + 2026-opdateringen) før de skrives ind.

## 1. Hvad findes i koden i dag (analyse)
| Område | I dag | Konsekvens for Hybrid |
|---|---|---|
| Sportsgrene | `src/lib/sports.ts`: 18 sportsgrene, max 3 pr. bruger | `hybrid` bliver sport nr. 19. Skal også i AthleteCard, sports-foto, coach-sportbeskrivelse, i18n (5 sprog) |
| Planer | `TrainingPlan` = én uge der gentages (max 7 dage, 15 øvelser/dag). Ingen uger/faser | 12-ugers programmer kræver nyt **valgfrit** felt på planen (program-id + startdato) – ingen ny tabel |
| Skabeloner | `TEMPLATES` i `plan.ts` (22 stk., niveau/mål/udstyr) | Hybrid-programmerne bygges som skabeloner pr. fase |
| Øvelser | `EXERCISE_IDS` (~90), bibliotek fra free-exercise-db (tekst public domain, billeder slået fra pga. uklar licens), 20 egne fotos (m+k) | Mangler bl.a. muscle-up, dips, HSPU, handstand, front lever, L-sit, pistol, farmer's walk, eksplosive armstrækninger. Push press, box jump, KB swing, dødløft, bænk, squat findes |
| Fremgang | `progression.ts` (dobbelt progression + mål), rekorder = tungeste sæt, "Mit mål i dag" | Mangler rekorder for kropsvægt (max gentagelser), tid (handstand-sek.) og færdigheds-trin |
| AI-coach | Laver/ændrer planer via tags, kender profil, sport, historik | Udvides med hybrid-regler (forudsætninger, alder, træthed) |
| Billeder | Regel: rigtige fotos, kvinder og mænd, ingen tændstikmænd; Unsplash "Free to use" + CREDITS | "Animationer" = fotos + trin-tekst. Video/animation kræver licenseret materiale – ikke planlagt |
| Betaling | Ingen køb i appen | "Premium" kræver Apples køb-i-app, nyt build og ny gennemgang |

## 2. Datamodel (ingen nye tabeller)
- `Sport` + `'hybrid'`.
- `TrainingPlan.program?: { id: 'hybrid-beginner'|'hybrid-intermediate'|'hybrid-advanced'; startedAt: string }` → aktuel uge (1–12) og fase regnes ud fra datoen.
- Program = 3 faser à 4 uger (uge 4, 8, 12 = lettere deload-uge). Hver fase er en skabelon-uge; progression inden for fasen via den eksisterende dobbelt progression.
- Nye `EXERCISE_IDS` med metadata: muskler, udstyr, sværhedsgrad (1–5), `easier`/`harder` (kæde af progressioner), `requires` (forudsætning, fx muscle-up kræver 8 strikte pull-ups + 10 dips).
- Rekorder: udvid med `maxReps` (kropsvægt) og `maxHoldSec` (handstand, L-sit, front lever-trin) – samme lager som i dag.

## 3. Programmer (udkast, detaljer verificeres)
- **Begynder:** 3 dage/uge helkrop (styrke + grundlæggende calisthenics + mobilitet), progressioner fra lettere varianter (fx negative pull-ups, boks-dips).
- **Øvet:** 4 dage (overkrop/underkrop + 1 hybrid + 1 mobilitet).
- **Avanceret:** 6 dage + 1 hvile – ugen fra opgaven (Push / Ben & eksplosiv / Pull & calisthenics / Mobilitet / Helkrop hybrid / Kondition & core / Hvile).
- Seks kategorier: Bodybuilding & Calisthenics, Styrke & muskelvækst, Funktionel styrke, Eksplosiv kraft, Mobilitet & smidighed, Atletisk kondition – vises som mærkater på dage og øvelser.

## 4. Sikkerhed og alder
- Avancerede øvelser låses op først når forudsætningen er logget (eller brugeren selv bekræfter).
- Under 18: ingen tunge maks.-forsøg eller vægtede calisthenics; fokus på teknik og kropsvægt. 65+: brug den eksisterende balance/senior-linje og lavere plyometri.
- Coachen sænker volumen ved dårlig søvn/høj træthed/mislykkede sæt (data appen allerede har).

## 5. UI
Hybrid-kort under Træning ved siden af de andre sportsgrene → programvalg med niveau-mærkat → ugeskema med fase/uge-indikator → øvelse med foto, trin, lettere/sværere → fremgang (rekorder, færdigheds-stige, gennemførte pas) → milepæle (fx "Første muscle-up"). Eksisterende komponenter: PlanView, ExerciseImages, Alternatives, CompareBars, Celebration.

## 6. Rækkefølge (hver del: tests, tsc, lint, skærmbillede, status til Leon)
1. Sport `hybrid` + kategorier + i18n + sportsfoto.
2. Nye øvelser med metadata, forudsætninger og alternativ-kæder (+ fotos m/k fra Unsplash "Free to use" + CREDITS).
3. Program-model (uger/faser/deload) + 3 programmer.
4. Rekorder for kropsvægt/tid + færdigheds-stige + milepæle.
5. Hybrid-skærm (programvalg, ugeskema, fremgang).
6. AI-coach-regler (personalisering, forudsætninger, alder, træthed).
7. (Senere, kræver nyt build) Premium via Apples køb-i-app.

## 7. Åbne spørgsmål til Leon
- Gratis først, premium senere? (Premium = køb-i-app, nyt build, ny gennemgang.)
- Fotos: må vi bruge billeder hvor modellen ikke er "kendt", fra Unsplash – også til svære øvelser som front lever, hvor udvalget er lille?
