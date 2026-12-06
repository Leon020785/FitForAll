/**
 * "Skriv til din træner": åbner WhatsApp eller SMS direkte – ingen chat-server i appen.
 * WhatsApp-link: https://wa.me/<nummer i internationalt format uden + og mellemrum>.
 */

/** Telefonnummer i internationalt format som kun cifre, fx "+45 12 34 56 78" → "4512345678". null = ugyldigt. */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  let digits = trimmed.replace(/[^\d]/g, '');
  if (trimmed.startsWith('+')) {
    // ok – landekode er med
  } else if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else {
    // Uden landekode ved vi ikke, hvilket land nummeret hører til.
    return null;
  }
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

export function whatsappUrl(phoneDigits: string, text = ''): string {
  return `https://wa.me/${phoneDigits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/** sms: med + foran, så det virker på både iPhone og Android. */
export function smsUrl(phoneDigits: string): string {
  return `sms:+${phoneDigits}`;
}
