import { langToLocale } from './lang-to-locale';

describe('langToLocale', () => {
    it('should return cs-CZ for cs', () => {
        expect(langToLocale('cs')).toBe('cs-CZ');
    });

    it('should return en-GB for en', () => {
        expect(langToLocale('en')).toBe('en-GB');
    });

    it('should return de-DE for de', () => {
        expect(langToLocale('de')).toBe('de-DE');
    });

    it('should fall back to lt-LT for unknown languages', () => {
        expect(langToLocale('xx')).toBe('lt-LT');
    });
});
