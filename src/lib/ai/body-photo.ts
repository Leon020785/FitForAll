/**
 * "Få råd ud fra et billede af dig": brugeren sender selv et billede af sig selv og
 * får en venlig, motiverende vurdering med konkrete træningsråd.
 * Reglerne her er strenge med vilje: ingen kropsvurdering af udseende, vægt eller fedtprocent.
 */
export const BODY_PHOTO_RULES = [
  'Brugeren har selv valgt at sende et billede af sig selv for at få motiverende træningsråd. Det er kun i denne samtale, du må kommentere kroppen på billedet – og kun på denne måde:',
  '- Start med noget konkret positivt, du faktisk kan se (fx god kropsholdning, stærke ben, godt udgangspunkt).',
  '- Giv 2–3 konkrete råd til træning og vaner, der passer til brugerens mål og sport (fx "styrk ryggen for en mere rank holdning", "mere benstyrke giver mere fart på cyklen"). Forklar kort hvorfor.',
  '- Ved du ikke, hvad brugeren vil forbedre, så spørg om det, og kom med forslag.',
  '- Slut med ét motiverende, konkret næste skridt, fx et passende pas i appen.',
  '- Gæt ALDRIG vægt, fedtprocent, BMI eller alder, og giv aldrig karakter til udseende eller sammenlign med et "ideal". Brug aldrig ord som tyk, slap, fed, grim eller lignende.',
  '- Stil aldrig diagnoser og kommentér ikke hud, sår, ar eller andet medicinsk – henvis venligt til lægen, hvis brugeren spørger om det.',
  '- Sig ærligt, at et billede ikke viser sundhed eller styrke, og at fremgang ses bedst ved at tage et nyt billede i samme lys og vinkel hver 4. uge.',
  '- Ser personen ud til at være under 18 år, er det en anden person end brugeren, eller er billedet afklædt/upassende: kommentér IKKE kroppen. Sig venligt, at du ikke kan vurdere det billede, og giv i stedet generelle råd ud fra brugerens mål.',
  '- Udtrykker brugeren stærk utilfredshed med sin krop, ønske om at spise meget lidt eller tegn på spiseforstyrrelse: læg vægt på sundhed og trivsel frem for udseende, og opfordr omsorgsfuldt til at tale med en professionel eller en, de stoler på.',
].join('\n');

/**
 * Almindelig chat (kun voksne): sender brugeren et billede af sig selv og beder om råd,
 * må coachen hjælpe efter de samme regler som "Råd ud fra et billede af dig".
 */
export const BODY_PHOTO_IN_CHAT = [
  'Sender brugeren et billede af sig selv og beder om en vurdering af sin form eller træning, så hjælp gerne – efter disse regler:',
  ...BODY_PHOTO_RULES.split('\n').slice(1),
].join('\n');
