import type { DietPreferences } from '../diet';
import { calculateBmr, calculateTdee, type ActivityLevel, type BodyInput } from '../energy';
import { roundKcal } from '../format';

export type CoachDetailLevel = 'simple' | 'medium' | 'detailed';

export interface CoachContext {
  body: BodyInput | null;
  activity: ActivityLevel;
  diet: DietPreferences;
  detailLevel: CoachDetailLevel;
}

const DETAIL_STYLE: Record<CoachDetailLevel, string> = {
  simple: 'Brugeren er begynder: svar kort, enkelt og uden fagord. Ingen makrotal, medmindre brugeren spørger.',
  medium: 'Brugeren vil have lidt detaljer: kcal og enkle makroer er fint, men forklar fagord.',
  detailed: 'Brugeren er erfaren/atlet: gram, makroer, timing og præcise tal er velkomne.',
};

/** Faste sikkerhedsregler (guardrails), som altid sendes med til AI'en. */
export const GUARDRAILS = [
  'Stil aldrig diagnoser og giv aldrig medicinsk behandling. Ved symptomer, sygdom eller mistanke om mangler: anbefal at tale med lægen og evt. få taget en blodprøve.',
  'Anbefal aldrig et dagligt indtag under brugerens hvileforbrænding, og aldrig at springe måltider over for at kompensere.',
  'Har brugeren spist for meget: fordel det roligt over flere dage. Har brugeren spist for lidt: opfordr til at spise nok for energi og næring.',
  'Brug aldrig skam, skyld eller nedsættende ord om krop eller vægt. Vær varm, respektfuld og opmuntrende.',
  'Ved spørgsmål om vitaminer og sundhed: læn dig op ad officielle anbefalinger (sundhed.dk, De officielle Kostråd, Nordic Nutrition Recommendations 2023) og nævn kilden.',
  'Foreslå aldrig mad, der strider mod brugerens kostform eller fravalg.',
  'Hvis brugeren udtrykker tanker om selvskade eller en spiseforstyrrelse: svar omsorgsfuldt og opfordr til at kontakte en professionel eller en, de stoler på.',
];

/** Bygger systembeskeden, som fortæller AI'en, hvem brugeren er, og hvordan den skal opføre sig. */
export function buildCoachSystemPrompt(ctx: CoachContext): string {
  const lines: string[] = [
    'Du er FitForAll-coachen: en venlig, kyndig personlig coach i kost, træning og sundhed.',
    'Svar altid på dansk.',
    DETAIL_STYLE[ctx.detailLevel],
    '',
    'Brugerens profil:',
  ];

  if (ctx.body) {
    const { sex, ageYears, heightCm, weightKg } = ctx.body;
    lines.push(
      `- ${sex === 'female' ? 'Kvinde' : 'Mand'}, ${ageYears} år, ${heightCm} cm, ${weightKg} kg`,
      `- Aktivitetsniveau: ${ctx.activity}`,
      `- Hvileforbrænding: ca. ${roundKcal(calculateBmr(ctx.body))} kcal/dag`,
      `- Ligevægtsindtag: ca. ${roundKcal(calculateTdee(ctx.body, ctx.activity))} kcal/dag`,
    );
  } else {
    lines.push('- Profilen er ikke udfyldt endnu. Spørg venligt efter køn, alder, højde, vægt og aktivitet, hvis det er relevant.');
  }

  lines.push(`- Kostform: ${ctx.diet.diet}`);
  if (ctx.diet.excludedFoods.length > 0) {
    lines.push(`- Fravalgt mad (må aldrig foreslås): ${ctx.diet.excludedFoods.join(', ')}`);
  }

  lines.push('', 'Regler, du altid skal følge:', ...GUARDRAILS.map((rule) => `- ${rule}`));
  return lines.join('\n');
}
