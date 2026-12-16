// Texto que se "descifra": cada letra pasa unos instantes por signos que titilan antes de aparecer
// (o de irse). La letra real nunca cambia (lector de pantalla, selección y traducción leen el
// texto de verdad): el signo es un ::after encima (data-g, con texto alternativo vacío en CSS).
// Estados por letra: .dc-s (titila) y .dc-h (oculta); sin clase, la letra se ve.
// Es la firma de la marca: lo usan el hero de la v2 (v2-stages.ts › hero) y, al entrar, cada
// título, capítulo y cifra con [data-decode] (v2-stages.ts › reel). Estilos en globals.css.

/** Minúsculas, signos y bloques de pixel: el "ruido" de la marca. Angostos: una mayúscula ancha
    (M, W) pisa a las letras finas de al lado. */
const GLYPHS = "abcdeghknopqrsuvxyz#%&*+=<>/?░▒";
/** Texto que no se parte: el que solo lee el lector de pantalla, las copias del chispazo y los finales
    invisibles que reservan el alto de la promesa. */
const SKIP = ".sr-only, [data-rot-zap], [data-rot-ghost]";
/** Cada cuánto cambia el signo de una letra que titila (ms). */
const FLICKER = 55;

export type Run = {
  /** ms antes de la primera letra. */
  delay?: number;
  /** ms entre la primera letra y la última en empezar. */
  spread: number;
  /** ms que titila cada letra. */
  hold: number;
  /** Sin animación (movimiento reducido): cada letra pasa directo a su estado final. */
  instant?: boolean;
  /** Signos propios (p. ej. solo cifras para un precio). */
  glyphs?: string;
};

/**
 * Parte en letras (span.dc) el texto de `root` y devuelve todas sus letras. Se puede llamar más de
 * una vez: solo parte el texto nuevo (p. ej. la palabra que rota, que reescribe su texto).
 */
export function charify(root: HTMLElement): HTMLElement[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const parent = n.parentElement;
    if (!parent || parent.classList.contains("dc") || parent.closest(SKIP) || !n.textContent?.trim()) continue;
    nodes.push(n as Text);
  }
  for (const n of nodes) {
    const frag = document.createDocumentFragment();
    for (const ch of n.data) {
      if (/\s/.test(ch)) {
        frag.append(ch);
        continue;
      }
      const span = document.createElement("span");
      span.className = "dc";
      span.textContent = ch;
      frag.append(span);
    }
    n.replaceWith(frag);
  }
  return [...root.querySelectorAll<HTMLElement>(".dc")].filter((el) => !el.closest(SKIP));
}

/**
 * Cuándo empieza cada letra (ms): de izquierda a derecha, con un 30% de azar para que no se lea
 * como una ola prolija.
 */
export function starts(n: number, { delay = 0, spread }: Run, rand: () => number = Math.random): number[] {
  return Array.from({ length: n }, (_, i) => delay + (n > 1 ? i / (n - 1) : 0) * spread * 0.7 + rand() * spread * 0.3);
}

/** Signos para las cifras (precios): que un número titile en números. */
export const DIGITS = "0123456789$#";
const pick = (set: string) => set[Math.floor(Math.random() * set.length)];

/**
 * Hace aparecer (`in`) o irse (`out`) las letras. Si se corta a mitad de camino (devuelve la
 * función para cortarla), la corrida siguiente parte del estado en que quedó cada letra.
 */
export function decode(chars: HTMLElement[], dir: "in" | "out", run: Run): () => void {
  const pending = chars.filter((c) =>
    dir === "in" ? c.classList.contains("dc-h") || c.classList.contains("dc-s") : !c.classList.contains("dc-h"),
  );
  const finish = (c: HTMLElement) => {
    c.classList.remove("dc-s");
    c.classList.toggle("dc-h", dir === "out");
  };
  if (run.instant || !pending.length) {
    pending.forEach(finish);
    return () => {};
  }

  const at = starts(pending.length, run);
  const glyph = () => pick(run.glyphs ?? GLYPHS);
  const done = new Array<boolean>(pending.length).fill(false);
  let t0 = -1;
  let lastFlicker = -Infinity;
  let raf = 0;
  const tick = (now: number) => {
    if (t0 < 0) t0 = now;
    const t = now - t0;
    const flicker = now - lastFlicker >= FLICKER;
    if (flicker) lastFlicker = now;
    let left = 0;
    pending.forEach((c, i) => {
      if (done[i]) return;
      if (t >= at[i] + run.hold) {
        finish(c);
        done[i] = true;
        return;
      }
      left++;
      if (t < at[i]) return;
      if (!c.classList.contains("dc-s")) {
        c.classList.remove("dc-h");
        c.classList.add("dc-s");
        c.dataset.g = glyph();
      } else if (flicker) c.dataset.g = glyph();
    });
    if (left) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
