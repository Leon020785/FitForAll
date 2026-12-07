import { cleanName, initials, parseIdentity } from './identity';

describe('identity', () => {
  it('parseIdentity tåler skrald og afviser fremmede filstier', () => {
    expect(parseIdentity(null).avatar.kind).toBe('none');
    expect(parseIdentity('{').name).toBe('');
    expect(parseIdentity('{"name":"Leon","avatar":{"kind":"icon","id":"bike"}}')).toEqual({ name: 'Leon', avatar: { kind: 'icon', id: 'bike' } });
    expect(parseIdentity('{"avatar":{"kind":"icon","id":"ukendt"}}').avatar.kind).toBe('none');
    expect(parseIdentity('{"avatar":{"kind":"photo","file":"../../etc/passwd"}}').avatar.kind).toBe('none');
    expect(parseIdentity('{"avatar":{"kind":"photo","file":"avatar-abc123.jpg"}}').avatar).toEqual({ kind: 'photo', file: 'avatar-abc123.jpg' });
  });
  it('cleanName og initials', () => {
    expect(cleanName('  Leon   Lorenzen')).toBe('Leon Lorenzen');
    expect(cleanName('x'.repeat(50)).length).toBe(30);
    expect(initials('Leon Lorenzen')).toBe('LL');
    expect(initials('leon')).toBe('L');
    expect(initials('  ')).toBe('');
  });
});
