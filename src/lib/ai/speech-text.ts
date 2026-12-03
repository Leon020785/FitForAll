/**
 * Gør et AI-svar klar til oplæsning: AI'er skriver ofte Markdown (**fed**, # overskrifter,
 * - punkter, [links](url)), som ellers ville blive læst højt som "stjerne stjerne".
 */
export function cleanForSpeech(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ') // kodeblokke
    .replace(/`([^`]*)`/g, '$1') // inline kode
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // billeder
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // links → kun teksten
    .replace(/^\s{0,3}#{1,6}\s*/gm, '') // overskrifter
    .replace(/^\s*[-*+]\s+/gm, '') // punkttegn
    .replace(/(\*\*|__|\*|_|~~)/g, '') // fed, kursiv, gennemstreget
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
}
