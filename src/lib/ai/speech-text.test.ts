import { cleanForSpeech } from './speech-text';

describe('cleanForSpeech', () => {
  it('fjerner fed, kursiv og overskrifter', () => {
    expect(cleanForSpeech('## Morgenmad\n**Havregrød** med *bær*')).toBe('Morgenmad\nHavregrød med bær');
  });
  it('fjerner punkttegn men beholder teksten', () => {
    expect(cleanForSpeech('- Æg\n- Skyr')).toBe('Æg\nSkyr');
  });
  it('læser kun linkteksten, ikke adressen', () => {
    expect(cleanForSpeech('Se [sundhed.dk](https://www.sundhed.dk)')).toBe('Se sundhed.dk');
  });
});
