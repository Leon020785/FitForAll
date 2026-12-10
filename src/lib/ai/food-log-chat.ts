import { parseFoodItems, sumEntries, type FoodItem } from '../food-log/food-log';
import { extractJson } from '../meal-plan/parse';
import { getReplyLanguage } from './language';

/** Kort opsummering af dagens madlog til coachen. */
export function describeFoodLog(items: FoodItem[]): string {
  if (items.length === 0) return 'Brugeren har ikke logget noget spist i dag endnu.';
  const total = sumEntries(items);
  const list = items.map((i) => `${i.name}${i.amount ? ` (${i.amount})` : ''} ca. ${i.kcal} kcal`).join('; ');
  return (
    `Brugeren har i dag logget: ${list}. ` +
    `I alt ca. ${total.kcal} kcal, protein ${total.proteinG} g, kulhydrat ${total.carbsG} g, fedt ${total.fatG} g.`
  );
}

/**
 * Madlog-chat: brugeren fortæller, hvad de har spist (alt på én gang eller løbende),
 * og coachen laver det om til en liste med skøn, som brugeren gemmer med ét tryk.
 */
export function buildFoodLogInstruction(loggedToday: FoodItem[], targetKcal: number | null): string {
  return [
    '',
    'DU ER I MADLOG-TILSTAND.',
    'Brugeren fortæller, hvad de har spist i dag – alt på én gang eller lidt ad gangen.',
    'Lav det om til en liste med et realistisk skøn for hver ting. Mangler mængden, så antag en almindelig portion og skriv den, fx "1 skive rugbrød (ca. 50 g)". Spørg kun, hvis noget er helt uklart.',
    'Returnér KUN det nye fra brugerens seneste besked – ikke det, der allerede er logget.',
    'Sender brugeren et billede af mad: vurdér hver ret og portionens størrelse ud fra billedet (fx tallerken, bestik og hånd som målestok). Skriv din antagelse i amount, og sig kort, at det er et skøn ud fra billedet, som brugeren kan rette. Er billedet ikke af mad eller for utydeligt, så sig det venligt og returnér foods: null.',
    'Har brugeren skrevet en beskrivelse sammen med billedet (fx "2 spsk ris, 1 spsk mayo"), så har beskrivelsen forrang: brug brugerens mængder og brug billedet til resten.',
    'Uden beskrivelse: husk skjult fedt (olie, smør, dressing, mayo, sovs), som ofte ikke kan ses. Påvirker det kalorierne meget, så giv stadig dit bedste skøn, men slut reply med ét kort spørgsmål om det vigtigste (fx "Var der olie eller dressing på salaten?").',
    'Retter brugeren i din seneste liste, så returnér hele den rettede liste igen.',
    describeFoodLog(loggedToday),
    targetKcal !== null
      ? `Brugerens dagsbehov er ca. ${targetKcal} kcal. Fortæl kort og venligt, hvor de står i forhold til det.`
      : 'Brugerens profil mangler, så dagsbehovet kendes ikke. Nævn kort, at de kan udfylde profilen for at se det.',
    'Spiser brugeren tydeligt for lidt i forhold til at tage på eller have energi, så sig det venligt og giv et konkret forslag.',
    'Ingen skam eller dømmende ord om mad.',
    '',
    'Svar ALTID med JSON (ingen anden tekst) i dette format:',
    `{"reply":"din korte besked til brugeren på ${getReplyLanguage()}","foods":null}`,
    '"foods" er enten null eller:',
    '[{"name":"Havregryn med mælk","amount":"60 g havregryn + 200 ml mælk","kcal":330,"proteinG":14,"carbsG":46,"fatG":9}]',
    'amount skal altid have en mængde i gram, ml eller stk.',
  ].join('\n');
}

export interface FoodLogReply {
  reply: string;
  foods: FoodItem[] | null;
}

/** Læser kuverten. Svarer AI'en med almindelig tekst, bruges teksten som den er. */
export function parseFoodLogReply(text: string): FoodLogReply {
  let envelope: { reply?: unknown; foods?: unknown };
  try {
    envelope = extractJson(text) as { reply?: unknown; foods?: unknown };
  } catch {
    return { reply: text.trim(), foods: null };
  }
  return {
    reply: typeof envelope.reply === 'string' ? envelope.reply.trim() : '',
    foods: parseFoodItems(envelope.foods),
  };
}
