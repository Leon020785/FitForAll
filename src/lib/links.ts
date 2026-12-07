/**
 * Deler en tekst op i almindelig tekst og links, så links kan vises som noget man kan trykke på.
 * Forstår både rå adresser (https://…) og Markdown-links ([tekst](https://…)).
 * Kun http- og https-adresser bliver til links.
 */
export type TextPart = { kind: 'text'; text: string } | { kind: 'link'; text: string; url: string };

const PATTERN = /\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>()]+)/g;

/** Tegn, der typisk står lige efter et link i en sætning, men ikke hører til det. */
const TRAILING = /[.,;:!?'"»”]+$/;

export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(PATTERN)) {
    const start = match.index ?? 0;
    let raw = match[0];
    let url = match[2] ?? match[3];
    let label = match[1] ?? url;
    if (match[3]) {
      // Fjern tegnsætning efter en rå adresse, fx punktummet i "Se https://x.dk."
      const trailing = url.match(TRAILING)?.[0] ?? '';
      if (trailing) {
        url = url.slice(0, -trailing.length);
        raw = raw.slice(0, -trailing.length);
        label = url;
      }
    }
    if (start > last) parts.push({ kind: 'text', text: text.slice(last, start) });
    parts.push({ kind: 'link', text: label, url });
    last = start + raw.length;
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) });
  return parts;
}

/**
 * **fed** tekst fra AI'en (markdown) → stykker med bold-markering.
 * Enlige stjerner, der ikke danner et par, fjernes, så de ikke ses i chatten.
 */
export function splitBold(text: string): { text: string; bold: boolean }[] {
  const out: { text: string; bold: boolean }[] = [];
  const re = /\*\*([^*]+?)\*\*/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), bold: false });
    out.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), bold: false });
  return out.map((p) => (p.bold ? p : { ...p, text: p.text.replace(/\*\*/g, '') })).filter((p) => p.text !== '');
}
