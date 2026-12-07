// "Esta página cargó en X": siempre un dato medido en el navegador de quien visita, nunca uno fijo.
// Carga completa: el `loadEventEnd` de Navigation Timing (desde que se pidió la página).
// Navegación interna (ClientRouter): desde que se toca el link hasta que la página nueva está en
// el DOM, sin contar la animación de la transición.
let softStart = 0;
let softMs = 0;
document.addEventListener("astro:before-preparation", () => (softStart = performance.now()));
document.addEventListener("astro:after-swap", () => {
  if (softStart) softMs = performance.now() - softStart;
  softStart = 0;
});

export const formatLoad = (ms: number, lang: string) =>
  ms < 1000
    ? `${Math.max(1, Math.round(ms))} ms`
    : `${new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(ms / 1000)} s`;

function show(ms: number) {
  const el = document.querySelector<HTMLElement>("[data-load-time]");
  if (!el || !(ms > 0)) return;
  el.textContent = (el.dataset.template ?? "").replace("{t}", formatLoad(ms, document.documentElement.lang || "es"));
  el.hidden = false;
}

export function initLoadTime(): void {
  if (softMs) return show(softMs);
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (!nav) return;
  // loadEventEnd vale 0 hasta que terminan los listeners de `load`, y este init puede correr justo
  // durante ese evento (si ya pasó, esperar el `load` no sirve): se consulta hasta que tenga valor.
  let tries = 0;
  const wait = () => (nav.loadEventEnd > 0 ? show(nav.loadEventEnd) : ++tries < 100 && setTimeout(wait, 100));
  wait();
}
