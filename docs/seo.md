# SEO, GEO y analytics

> Volver a [AGENTS.md](../AGENTS.md).

## Archivos

- **`public/llms.txt`:** resumen citable para LLMs (quién, servicios, contacto, URLs). Enlazado desde `robots.txt`.
- **`public/robots.txt`:** `Allow` explícito para los crawlers de IA (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, etc.) + sitemap.
- **Imágenes OG** (1200×630): `og-cover-v2`, `og-triba`, `og-object-first`, `og-multiservizi`, `og-fer-del-pino`. Los casos de estudio se generan con `npm run og` (local, no corre en el build); la portada se diseña aparte en `scripts/og-cover.html` (foto + webfonts) y se versiona en el nombre (`-v2`) para invalidar el caché de X/WhatsApp.
- **Sitemap:** excluye `/`, que es solo un redirect (308 en `vercel.json`, `noindex`), para evitar el conflicto de hreflang. `x-default` apunta al idioma por defecto.

## JSON-LD (`src/data/schema.ts`)

- `Layout` siempre emite `Person` (`@id` = `/#person`, con `sameAs` sin `wa.me`). Cada página suma nodos con la prop `schema`.
- Case studies: `Article` con `datePublished` desde `projects.ts` y `dateModified` = fecha de build.

## Texto crudo (GEO)

Los buscadores con IA suelen leer el HTML sin CSS ni JS. Por eso (2026-12-23) el `h1` de la home tiene la frase una sola vez (antes, con las copias del efecto, se leía "sitios websitios websitios web…"): el lector de pantalla usa su `aria-label`. En los case studies, "El desafío", "La solución" y el tercer título son `h2` en línea.

## Meta description

`layout.description` (home; `/sobre-mi` y su `about.metaDescription` ya no existen). **Empiezan con "Julián Recarte"** y tienen ~140–160 caracteres con rol, servicios y stack. Si no contiene lo que se buscó, Google la reemplaza: con la anterior mostraba un testimonio al buscar el nombre. Después de cambiarla, pedir reindexación en Search Console.

## Headers y CSP (`vercel.json`)

HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` y CSP:

- `script-src 'self'` + hashes + googletagmanager. `style-src` necesita `'unsafe-inline'` por el CSS inline. `font-src 'self'`. `connect-src` hacia GA y Vercel Insights. `frame-ancestors 'none'`.
- El **hash** cubre el único script inline: el bootstrap de dark mode. Si se toca, el script se bloquea en silencio (dark mode parpadea). Recalcular así:
  ```bash
  npm run build && node -e "
  const fs=require('fs'),crypto=require('crypto');
  const h=fs.readFileSync('dist/es/index.html','utf8');
  for(const m of h.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g))
    console.log('sha256-'+crypto.createHash('sha256').update(m[1],'utf8').digest('base64'));
  "
  ```
- No necesitan hash: el snippet de gtag, Speed Insights y el redirect de `/` (Astro los saca como archivos gracias a `assetsInlineLimit: 0`) ni los `ld+json` (son datos).

## Analytics y consentimiento

- **Speed Insights:** `<SpeedInsights />` en `Layout`; sin cookies, no requiere consentimiento.
- **GA4 (`G-R1ZPHT8LX2`):** solo se carga si la persona acepta el aviso (`ConsentBanner.astro` + `@scripts/consent`). Antes de aceptar no se baja `gtag.js` ni se crea ninguna cookie de Google. La elección queda en `localStorage` (`consent-analytics`: `granted` | `denied`); el botón «Cookies» del pie la reabre. El aviso tiene un solo botón (Aceptar) y una X que equivale a rechazar: la X no se puede quitar (sin ella el consentimiento no es válido en la UE). Al rechazar o revocar se borran las cookies `_ga*`.
- **Pageviews:** `consent.ts` emite `page_view` en cada `astro:page-load` posterior a la carga inicial (la inicial ya la cuenta `gtag('config')`).
- **Privacidad:** `/[lang]/privacidad/` (texto en i18n, clave `privacy`). Si cambia qué datos se recogen, actualizar el texto y la fecha.
- **Mensajes de contacto:** el texto de WhatsApp (`layout.whatsappMessage`) y el asunto del email (`contact.emailSubject`) viven una sola vez en i18n. Los íconos del footer usan `wa.me` sin mensaje.
