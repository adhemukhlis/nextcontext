export const locales = ['en', 'id'] as const
export const isLocale = (value = ''): value is (typeof locales)[number] => locales.some((locale) => locale === value)
export const languages = (path: string) => Object.fromEntries(locales.map((locale) => [locale, `/${locale}${path}`]))
