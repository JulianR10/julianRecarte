# Páginas y secciones

> Decisiones de layout que no se deducen del código. Las reglas generales están en [AGENTS.md](../AGENTS.md).

## Soluciones (home)

- Lista editorial sin cards, a propósito: no repetir `ProjectCard` ni `Testimonials`.
- `grid-cols-[300px_1fr]` + separadores `[data-solu-line]` en `max-w-7xl`. Cierra con un hint en itálica y un único `Button` primario.
- **4 niveles con precio "Desde"** (USD, iguales en es/en/it): Landing 200 · Sitio web 400 · Web a medida 800 · Plataforma 1.300. El monto va a la derecha de la descripción (debajo en mobile) y una nota chica (`currencyNote`, `t-meta`) aclara que otra moneda usa el cambio del momento. Al cambiar un precio hay que tocar los 3 JSON **y** `public/llms.txt`; el JSON-LD no lleva precios.
- El `id="soluciones"` está en el `IntersectionObserver` de `nav.ts`.

## /sobre-mi

> **En la rama `experimento2` está rehecha con las hojas de la v2.** Orden: portada (eyebrow, H1 "Sobre **mí**", textos, botones, stack como lista quieta y la foto que aparece por cuadros con `pixelSteps`) → "En resumen" sobre la hoja naranja con dither (tarjetas en panel más oscuro, texto beige; es una `<ul>`: el `<dl>` fallaba en Lighthouse) → "Lo que me importa" en pasos numerados (papel) → preguntas (hoja clara) → HABLEMOS (`v2/Closing.astro`). Nav con `home` (todo lleva a la v2). Se fueron la banda de stack en movimiento, el wash, `about-parallax` y la banda invertida. Lo de abajo describe la versión de `main`.

Solo su propio contenido; para el resto se vuelve a la home.

- **No tiene** Servicios, Proceso ni `<Contact />`: duplicaban la home. Cierra con una banda CTA **sin `id="contacto"`**, para que el nav no le robe el `active` a "Sobre mí" (`nav.ts` lo marca por ruta).
- **Orden:** Hero → banda de stack → En resumen (bento) → Cómo trabajo → FAQ → Cierre.
- **Hero:** solo texto, centrado (`max-w-3xl`), sobre el wash `about-wash`. De fondo, `fondoSobreMi.webp` como pixel art (`<Image width={56}>` estirada con `image-rendering: pixelated`, ~1 KB), monocroma cálida (`grayscale` + `sepia`) y al 22 % (14 % en oscuro). Centrada al 75 % del contenedor, con los lados y la base desvanecidos (el izquierdo corto, para que se vea la laptop); `data-about-portrait` va en su capa, no en la `<img>`, porque GSAP pisaría el `-translate-x-1/2`. Sin eyebrow: el rol va en un `<p class="sr-only">`. H1 "Sobre **mí**" sin el nombre: el `<title>` ya lo trae.
- **Consistencia con el resto del sitio:** las tarjetas del bento usan lo mismo que `ProjectCard` (`bg-white/50 dark:bg-dark-card/50`, `line-hair`, `shadow-card` → `hover:shadow-card-hover`), sin tintes por tarjeta; "Lo que me importa" repite el patrón de Soluciones (`t-h3 font-bold text-accent-deep`, `grid-cols-[300px_1fr]`); `SectionHeader` va alineado a la izquierda y sin eyebrow; solo se centra en los cierres (Contact, cierre de /sobre-mi, AboutTeaser, Testimonios). El cierre de /sobre-mi conserva un glow sutil que `Contact` ya no tiene. Sin numeritos en Soluciones ni orbes en el hero.
- **Banda de stack:** ticker CSS con dos grupos idénticos y `translateX(-50%)`. El espaciado va como `px-3` en cada `<li>` y **no** como `gap`, porque si no el −50% no coincide y el loop salta. `about-intro.ts` acelera la animación con la velocidad del scroll.
- **Bento:** las tarjetas 1 y 4 son `md:col-span-2`. Todas comparten anatomía (cabecera arriba, `dd` con `mt-auto`), así que en cada fila arrancan y cierran a la misma altura. Los tintes alternan para que dos vecinas no repitan tono.
- **Banderas de Idiomas:** solo CSS (`:has()`). Una sola tela por idioma, decorativa: entra desde la derecha, queda pegada al borde (40% del ancho, todo el alto, ~50% de opacidad, difuminada a la izquierda con `mask-image`) y flamea con un balanceo más bandas de luz que viajan. El globo se corre a la izquierda (`cqw` sobre `.about-head`) y rueda una vuelta. Desktop: solo `:hover`, chips sin selección ni parada de Tab (`tabindex="-1"`). Táctil (`hover: none`): el toque enfoca y activa la bandera. Las imágenes se estiran (`preserveAspectRatio='none'`). Los chips se asocian a es/en/it por índice, así que el orden tiene que ser el mismo en los 3 JSON. Español = Argentina.
- **Cómo trabajo:** banda invertida `.about-band surface-ink`, con los hijos en colores fijos del tema oscuro.
- **FAQ:** `<details>` con altura animada por `::details-content` + `interpolate-size`. Es mejora progresiva: sin soporte, abre en seco.

## SectionFade

Fundido de 128px (`--section-fade-h`) entre el hero sticky y Soluciones: `Hero` lleva el borde inferior y `Soluciones` el superior. Existe solo para el hero sticky; no extenderlo a otras secciones.

## Case studies

- `[lang]/proyectos/[slug].astro`. Triba, Multiservizi y Fernando Del Pino están live (el logo linkea a `liveUrl`); SP es `comingSoon`. En las cards, los live van primero.
- **Grilla de cards** (`Projects.astro`): carrusel en mobile, 2 columnas desde `md` y 4 en una fila desde `xl` (con padding reducido en `ProjectCard`). Con otra cantidad de proyectos hay que revisar el corte: 5 o 7 dejan una card sola en la última fila.
- **La página (`CaseStudy.astro`) se rehízo con el lenguaje de la home v2** en la rama `experimento/scroll-redesign`: portada, mockup sobre la hoja naranja, pasos numerados, cita del cliente, próximo proyecto y cierre HABLEMOS. El detalle está en [v2.md](v2.md) › Case studies. Sus links (volver, nav, logo) van a `homePath(lang)` (`@data/home.ts`).
- **Fernando Del Pino** es el caso de estudio mínimo: solo desafío y solución, sin `adminPanel` ni `plus` (la página muestra dos pasos en vez de tres).
- **Página con scroll normal.** Antes estaba bloqueada a `100dvh` y en viewports bajos, con zoom o en en/it el contenido se recortaba sin aviso. No volver a bloquearla.
