/**
 * Sproget, AI-coachen skal svare på. Sættes af i18n ved opstart og når brugeren skifter sprog.
 * Ligger her (uden afhængigheder), så prompt-funktionerne kan testes uden telefonen.
 */
let replyLanguage = 'dansk';

export function setReplyLanguage(name: string): void {
  replyLanguage = name;
}

export function getReplyLanguage(): string {
  return replyLanguage;
}
