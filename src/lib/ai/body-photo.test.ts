import { BODY_PHOTO_RULES } from './body-photo';

describe('regler for billeder af brugeren selv', () => {
  it('forbyder gæt på vægt, fedtprocent og BMI og nedsættende ord', () => {
    expect(BODY_PHOTO_RULES).toContain('Gæt ALDRIG vægt, fedtprocent, BMI eller alder');
    expect(BODY_PHOTO_RULES).toContain('Brug aldrig ord som tyk');
  });

  it('beskytter børn, andre personer og upassende billeder', () => {
    expect(BODY_PHOTO_RULES).toContain('under 18 år');
    expect(BODY_PHOTO_RULES).toContain('en anden person end brugeren');
  });

  it('er motiverende og konkret, og tager højde for spiseforstyrrelser', () => {
    expect(BODY_PHOTO_RULES).toContain('noget konkret positivt');
    expect(BODY_PHOTO_RULES).toContain('spiseforstyrrelse');
  });
});
