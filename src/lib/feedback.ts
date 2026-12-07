/**
 * Fejl og feedback: brugeren skriver (evt. med hjælp fra sin AI), og beskeden sendes
 * fra brugerens egen mail til support. Ingen server – brugeren ser alt, før det sendes.
 */
import { getReplyLanguage } from './ai/language';

export const SUPPORT_EMAIL = 'fitforallapp.support@gmail.com';
export const FEEDBACK_KINDS = ['bug', 'idea', 'trainer'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export interface DeviceInfo {
  appVersion: string;
  platform: string;
  osVersion: string;
  language: string;
}

/** Lille, synlig blok nederst i mailen – kun det, der hjælper med at finde fejlen. */
export function deviceBlock(info: DeviceInfo): string {
  return ['---', `FitForAll ${info.appVersion}`, `${info.platform} ${info.osVersion}`, `Sprog: ${info.language}`].join('\n');
}

const MAX_BODY = 1800;

/** mailto-link. Teksten forkortes, så linket virker i alle mail-apps. */
export function mailtoUrl(subject: string, body: string, to: string = SUPPORT_EMAIL): string {
  const short = body.length > MAX_BODY ? `${body.slice(0, MAX_BODY)}…` : body;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(short)}`;
}

/** Fejlrapport fra fejlskærmen: besked og de første linjer af stakken (ingen persondata). */
export function crashBody(message: string, stack: string | undefined, info: DeviceInfo, intro: string): string {
  const lines = (stack ?? '').split('\n').slice(0, 8).join('\n');
  return [intro, '', `Fejl: ${message}`, lines ? `\n${lines}` : '', '', deviceBlock(info)].join('\n');
}

/** Instruktion til AI'en, der hjælper med at skrive en klar besked til support. */
export function buildFeedbackPrompt(kind: FeedbackKind): string {
  const shape =
    kind === 'bug'
      ? 'en fejlrapport med overskrifterne: Hvad skete der, Hvad forventede jeg, Sådan sker det (trin), Hvor i appen'
      : kind === 'trainer'
        ? 'et ønske fra en personlig træner: hvad de vil kunne, hvorfor det hjælper deres klienter, og et konkret eksempel'
        : 'en idé eller feedback: hvad, hvorfor det ville hjælpe, og et konkret eksempel';
  return [
    `Du hjælper en bruger af fitness-appen FitForAll med at skrive ${shape}.`,
    'Brug kun det, brugeren har skrevet – find ikke på detaljer. Mangler noget vigtigt, så skriv "(ukendt)".',
    'Skriv kort og klart i almindelig tekst uden markdown og uden hilsen. Højst 150 ord.',
    'Medtag aldrig persondata som navn, e-mail, helbredsoplysninger eller API-nøgler, selv hvis brugeren skrev dem.',
    `Skriv på ${getReplyLanguage()}.`,
  ].join('\n');
}
