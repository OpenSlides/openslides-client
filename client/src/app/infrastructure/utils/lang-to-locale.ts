import { Locale } from 'date-fns';

export async function langToTimeLocale(lang: string): Promise<Locale> {
    switch (lang) {
        case `es`:
            return (await import(`date-fns/locale/es`)).es;
        case `de`:
            return (await import(`date-fns/locale/de`)).de;
        case `cs`:
            return (await import(`date-fns/locale/cs`)).cs;
        case `it`:
            return (await import(`date-fns/locale/it`)).it;
        case `ru`:
            return (await import(`date-fns/locale/ru`)).ru;
        default:
            return (await import(`date-fns/locale/en-US`)).enUS;
    }
}
