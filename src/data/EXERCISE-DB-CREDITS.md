# Øvelsesdata

`exercise-db.json` er lavet ud fra [free-exercise-db](https://github.com/yuhonas/free-exercise-db)
af yuhonas (Unlicense / public domain), som bygger på OllieJennings' datasæt.

Kun øvelser med to billeder er taget med. Felter: id, n (navn), p/s (primære/sekundære
muskler), q (udstyr), c (kategori), x (instruktioner på engelsk).

## Billeder: slået fra

Billederne bliver ikke vist (`EXERCISE_IMAGES_ENABLED = false` i `src/lib/exercises/library.ts`).
Vedligeholderen skriver i issue #2, at han ikke ved, hvor billederne kommer fra, eller om de
er royalty free, og at brug sker på egen risiko. Unlicense dækker projektet, ikke billederne.
Kilder: https://github.com/yuhonas/free-exercise-db/issues/2 og /issues/12 (tjekket december 2026).

Slå dem kun til igen, hvis de får en klar licens eller erstattes af billeder med kendt licens.
