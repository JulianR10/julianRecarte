# Páginas y secciones

> Decisiones de layout que no se deducen del código. Las reglas generales están en [AGENTS.md](../AGENTS.md).

## Soluciones (home)

- Lista editorial sin cards, a propósito: no repetir `ProjectCard` ni `Testimonials`.
- `grid-cols-[300px_1fr]` + separadores `[data-solu-line]` en `max-w-7xl`. Cierra con un hint en itálica y un único `Button` primario.
- **4 niveles con precio "Desde"** (USD, iguales en es/en/it): Landing 200 · Sitio web 400 · Web a medida 800 · Plataforma 1.300. El monto va a la derecha de la descripción (debajo en mobile) y una nota chica (`currencyNote`, `t-meta`) aclara que otra moneda usa el cambio del momento. Al cambiar un precio hay que tocar los 3 JSON **y** `public/llms.txt`; el JSON-LD no lleva precios.
- El `id="soluciones"` está en el `IntersectionObserver` de `nav.ts`.

## /sobre-mi (eliminada)

Se eliminó el 2026-12-15, a pedido: todo el "Sobre mí" vive en la sección `#sobre` del inicio (`v2/Statement.astro`). `vercel.json` redirige `/:lang/sobre-mi/*` a `/:lang/#sobre` (permanente). Con ella se fueron `about-intro.ts` (contadores), los esquemas `AboutPage` y `FAQPage`, y las claves de `about` que solo usaba (intro, stack, FAQ…). Quedan `about.facts` (cierre) y `about.principles` ("Qué podés esperar").

## SectionFade

Fundido de 128px (`--section-fade-h`) entre el hero sticky y Soluciones: `Hero` lleva el borde inferior y `Soluciones` el superior. Existe solo para el hero sticky; no extenderlo a otras secciones.

## Case studies

- `[lang]/proyectos/[slug].astro`. Triba, Object First, Multiservizi y Fernando Del Pino están live (el logo linkea a `liveUrl`); SP es `comingSoon`. En las cards, los live van primero.
- **Grilla de cards** (`Projects.astro`): carrusel en mobile, 2 columnas desde `md` y 4 en una fila desde `xl` (con padding reducido en `ProjectCard`). Con otra cantidad de proyectos hay que revisar el corte: 5 o 7 dejan una card sola en la última fila.
- **La página (`CaseStudy.astro`) se rehízo con el lenguaje de la home v2** en la rama `experimento/scroll-redesign`: una nota de revista: título enorme, el sitio real a todo el ancho como portada, el texto en columnas cortas, el mockup con la cita del cliente destacada, el próximo proyecto y el cierre HABLEMOS. El detalle está en [v2.md](v2.md) › Case studies. Sus links (volver, nav, logo) van a `homePath(lang)` (`@data/home.ts`).
- **Página con scroll normal.** Antes estaba bloqueada a `100dvh` y en viewports bajos, con zoom o en en/it el contenido se recortaba sin aviso. No volver a bloquearla.
- **Object First:** sin cita (no hay testimonio). En las capturas se ocultan los oradores, a propósito: el caso no nombra personas, ni la agencia, ni cifras de inscritos. La portada del sitio redirige a la grabación desde el 26/11/2026, así que la captura de la landing sale de su repo (`JulianR10/objectFirst`) con el reloj fijado antes del evento.
- **Portfolio con total par:** las dos primeras obras van destacadas (`featured` en `v2/Portfolio.astro`), para no dejar una sola en la última fila.
