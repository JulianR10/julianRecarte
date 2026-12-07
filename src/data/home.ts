// shortcut: la home nueva vive en /v2 mientras se prueba; al pasarla a [lang]/index.astro, devolver `/${lang}/`.
export const homePath = (lang: string) => `/${lang}/v2/`;
