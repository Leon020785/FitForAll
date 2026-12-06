import { normalizePhone, smsUrl, whatsappUrl } from './contact';

describe('kontakt til træneren', () => {
  it('kræver landekode og fjerner mellemrum, bindestreger og +', () => {
    expect(normalizePhone('+45 12 34 56 78')).toBe('4512345678');
    expect(normalizePhone('0046 70-123 45 67')).toBe('46701234567');
    expect(normalizePhone('12 34 56 78')).toBeNull();
    expect(normalizePhone('+45 12')).toBeNull();
  });

  it('laver WhatsApp- og SMS-links', () => {
    expect(whatsappUrl('4512345678')).toBe('https://wa.me/4512345678');
    expect(whatsappUrl('4512345678', 'Hej coach!')).toBe('https://wa.me/4512345678?text=Hej%20coach!');
    expect(smsUrl('4512345678')).toBe('sms:+4512345678');
  });
});
