import { onScroll } from "@scripts/scroll-source";
import { planPicker } from "@scripts/plan-picker";

// Escenas de /v2. Cada sección alta lleva un hijo `sticky`, lee su propio progreso
// (0–1) y escribe estilos directo. Sin GSAP: el scroll lo mueve Lenis (o el scroll
// nativo con movimiento reducido) y nos llega por onScroll(). Movimiento reducido
// conserva el mapeo (lo maneja la barra de scroll), pero sin blur ni derivas.

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Dónde cae v entre a y b, recortado a 0–1. La unidad de cada "beat". */
const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** 0 cuando el tope de la sección toca el del viewport, 1 cuando el hijo sticky se suelta. */
function pinProgress(rect: { top: number; height: number }, vh: number): number {
  return clamp(-rect.top / Math.max(1, rect.height - vh));
}

/**
 * Progreso en el que la hoja siguiente (montada con margen de -100lvh) empieza a
 * tapar la escena: su borde entra por abajo un viewport antes de que el pin se suelte.
 */
function coverStart(height: number, vh: number): number {
  return clamp((height - 2 * vh) / Math.max(1, height - vh));
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const q = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => root.querySelector<T>(sel)!;
const qa = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => [...root.querySelectorAll<T>(sel)];

/**
 * Llama a fn en cada scroll y resize mientras la sección esté en pantalla (y una vez al arrancar).
 * Fuera de pantalla ni siquiera mide: un IntersectionObserver avisa al entrar y al salir (y en esos
 * dos momentos dibuja una vez más, así la escena queda en su estado de borde).
 */
function watch(section: HTMLElement, fn: (rect: DOMRect, vh: number) => void): () => void {
  let near = false;
  const run = () => fn(section.getBoundingClientRect(), window.innerHeight);
  const io = new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    run();
  });
  io.observe(section);
  const onResize = () => run();
  const off = onScroll(() => near && run());
  window.addEventListener("resize", onResize);
  run();
  return () => {
    off();
    io.disconnect();
    window.removeEventListener("resize", onResize);
  };
}

/**
 * Como watch, pero entrega el progreso del pin y solo redibuja si cambió. `stageH` es el alto del
 * hijo sticky: en celular no es `innerHeight`, que cambia cuando la barra de URL entra y sale.
 */
function drive(section: HTMLElement, stageH: () => number, render: (p: number, rect: DOMRect, vh: number) => void): () => void {
  let last = -1;
  let lastVh = 0;
  return watch(section, (rect) => {
    const vh = stageH();
    const p = pinProgress(rect, vh);
    if (Math.abs(p - last) < 0.00005 && vh === lastVh) return;
    last = p;
    lastVh = vh;
    render(p, rect, vh);
  });
}

/**
 * Escala las líneas para que ocupen exacto el ancho de su contenedor (no se adivina con vw).
 * `max` opcional limita el tamaño (p. ej. por alto en pantallas apaisadas); `onFit` recibe
 * el tamaño final cada vez que se recalcula.
 */
function fitText(els: HTMLElement[], max?: () => number, onFit?: (size: number) => void): () => void {
  const fit = () => {
    // Primero todas las escrituras y después todas las lecturas: un solo layout, no uno por línea.
    els.forEach((el) => (el.style.fontSize = "100px"));
    const sizes = els.map((el) => {
      const natural = el.getBoundingClientRect().width;
      return natural > 0 ? (100 * el.parentElement!.clientWidth) / natural : Infinity;
    });
    // Todas las líneas al mismo tamaño: la más larga manda.
    let size = Math.min(...sizes);
    if (max) size = Math.min(size, max());
    if (!Number.isFinite(size)) return;
    els.forEach((el) => (el.style.fontSize = `${size}px`));
    onFit?.(size);
  };
  fit();
  document.fonts?.ready.then(fit);
  const ro = new ResizeObserver(fit);
  els.forEach((el) => ro.observe(el.parentElement!));
  return () => ro.disconnect();
}

/* ---------------------------------------------------------------- hero */
// Pin de 220svh (sección de 320svh). La intro ocupa la primera pantalla de scroll con una
// curva suave (arranca y termina despacio): con easeOut en 45svh, dos ruedazos la vaciaban.
// La promesa entra mientras el nombre todavía se abre: antes había un tramo con la pantalla vacía.
// 0.00–0.14  el eyebrow se va
// 0.00–0.32  el nombre se abre hacia los costados; el retrato baja (0.02–0.36)
// 0.05–0.35  el brillo sube y la grilla aparece detrás
// 0.10–0.75  las tarjetas suben, cada una a su profundidad (visibles 0.14–0.72)
// 0.16–0.39  la promesa entra palabra por palabra; el botón aparece en 0.30–0.40
// 0.38–0.54  la pastilla recorre lo que vendo y vuelve a la primera (por tramos: cada palabra rueda sola)
// 0.545–1    la hoja siguiente sube (coverStart): la escena se aleja y se oscurece
const smooth = (t: number) => t * t * (3 - 2 * t);

function hero(section: HTMLElement): () => void {
  const lefts = qa(section, "[data-h-left]");
  const rights = qa(section, "[data-h-right]");
  const portrait = q(section, "[data-h-portrait]");
  const glow = q(section, "[data-h-glow]");
  const grid = q(section, "[data-h-grid]");
  const tiles = qa(section, "[data-h-tile]").map((el, i) => ({ el, i, depth: Number(el.dataset.depth) || 1, dir: i % 2 ? 1 : -1 }));
  const still = reduced();
  const chunks = qa(section, "[data-h-chunk]");
  const chipWords = q(section, "[data-h-words]");
  const wordEls = qa(chipWords, ".chip-word");
  const ui = qa(section, "[data-h-ui]");
  const cta = q(section, "[data-h-cta]");
  const scene = q(section, "[data-h-scene]");
  const dim = q(section, "[data-h-dim]");
  let lastP = 0;
  let shown = -1; // palabra de la pastilla que está a la vista

  // Las dos líneas no pasan de ~55% del alto: en apaisado (celular acostado) no tapan todo.
  // El eyebrow arranca donde arranca el trazo de la R: el lado izquierdo de la letra
  // (side bearing) se mide con canvas, que da la caja real del glifo.
  const role = q(section, ".role");
  const ctx = document.createElement("canvas").getContext("2d");
  const alignRole = (size: number) => {
    if (!ctx) return;
    const cs = getComputedStyle(rights[0]);
    ctx.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    const letter = (rights[0].textContent ?? "").trim().charAt(0).toUpperCase() || "R";
    role.style.setProperty("--r-lsb", `${Math.max(0, -ctx.measureText(letter).actualBoundingBoxLeft)}px`);
  };
  const stopFit = fitText([...lefts, ...rights], () => (window.innerHeight * 0.55) / (2 * 0.86), alignRole);

  // Ancho de cada palabra de la pastilla: la pastilla se estira de una a otra.
  let widths: number[] = [];
  const measure = () => {
    chipWords.style.width = "";
    widths = wordEls.map((w) => w.getBoundingClientRect().width);
  };

  // El escenario sticky mide 100lvh (el alto con la barra de URL escondida): así no queda una franja
  // vacía abajo cuando la barra se va. Las dos medidas cambian solo con el resize.
  const stage = section.firstElementChild as HTMLElement;
  let stageH = stage.offsetHeight;
  let sectionH = section.offsetHeight;
  const render = (p: number) => {
    lastP = p;

    const spread = smooth(range(p, 0, 0.32));
    lefts.forEach((el) => (el.style.transform = `translate3d(${-spread * 105}vw, 0, 0)`));
    rights.forEach((el) => (el.style.transform = `translate3d(${spread * 105}vw, 0, 0)`));

    const sink = smooth(range(p, 0.02, 0.36));
    portrait.style.transform = `translate3d(0, ${sink * 80}svh, 0) scale(${lerp(1, 0.86, sink)})`; // sale entero: no se cruza con las tarjetas

    const g = easeOut(range(p, 0.05, 0.35));
    glow.style.transform = `translate3d(-50%, ${lerp(-15, -50, g)}%, 0) scale(${lerp(0.8, 1.1, g)})`;
    glow.style.opacity = String(lerp(0.35, 1, g));
    const gr = easeOut(range(p, 0.08, 0.35));
    grid.style.opacity = String(gr);
    grid.style.transform = `scale(${lerp(1.15, 1, gr)})`;

    // Tarjetas: entran de a una girando desde el fondo, suben cada una a su profundidad
    // y se van antes de llegar arriba (en celular el nav es transparente).
    const drift = range(p, 0.1, 0.75);
    const tileOut = 1 - range(p, 0.6, 0.72);
    const from = window.innerWidth < 768 ? 30 : 48;
    tiles.forEach(({ el, i, depth, dir }) => {
      const k = easeOut(range(p, 0.14 + i * 0.025, 0.3 + i * 0.025));
      const turn = still ? 0 : 1 - k;
      el.style.transform =
        `translate3d(0, ${lerp(from, -22, drift) * depth}svh, 0) perspective(900px) ` +
        `rotateX(${turn * 40}deg) rotateY(${dir * turn * -32}deg) rotate(${dir * lerp(-3, 3, drift)}deg) scale(${lerp(0.72, 1, k)})`;
      el.style.opacity = String(Math.min(k, tileOut));
    });

    chunks.forEach((el, i) => {
      const k = easeOut(range(p, 0.16 + i * 0.012, 0.28 + i * 0.012));
      el.style.opacity = String(k);
      el.style.transform = k < 1 ? `translate3d(0, ${(1 - k) * 0.35}em, 0)` : "none";
    });

    // Por tramos, no atada al scroll: el tramo elige la palabra y la transición CSS la hace
    // rodar. Si la pastilla siguiera al scroll, al frenar quedaba a mitad de camino.
    if (widths.length > 1) {
      const i = Math.round(range(p, 0.38, 0.54) * (widths.length - 1));
      if (i !== shown) {
        shown = i;
        chipWords.style.transform = `translate3d(0, calc(${-i} * var(--h)), 0)`;
        chipWords.style.width = `${widths[i]}px`;
      }
    }

    const c = easeOut(range(p, 0.3, 0.4));
    cta.style.opacity = String(c);
    cta.style.transform = `translate3d(0, ${(1 - c) * 16}px, 0)`;
    cta.style.visibility = c === 0 ? "hidden" : "visible";

    const uiOut = 1 - range(p, 0, 0.14);
    ui.forEach((el) => {
      el.style.opacity = String(uiOut);
      el.style.visibility = uiOut === 0 ? "hidden" : "";
    });

    const recede = range(p, coverStart(sectionH, stageH), 1);
    scene.style.transform = recede > 0 ? `translate3d(0, ${-recede * 12}svh, 0) scale(${1 - recede * 0.04})` : "";
    dim.style.opacity = String(recede * 0.55);
  };

  // Las tarjetas siguen al mouse (solo puntero fino; la suavidad la pone la transición CSS).
  const onPointer = (e: PointerEvent) => {
    if (lastP > 0.8) return;
    const mx = ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3);
    const my = ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3);
    tiles.forEach(({ el }) => {
      el.style.setProperty("--mx", mx);
      el.style.setProperty("--my", my);
    });
  };
  const follow = !still && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (follow) window.addEventListener("pointermove", onPointer, { passive: true });

  // Halo en dither detrás de la grilla (hero-dither.ts): fuera del camino crítico, en un momento ocioso.
  let stopDither = () => {};
  let alive = true;
  const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
  if (follow)
    idle(() =>
      import("@scripts/hero-dither").then((m) => {
        if (alive && m.canRun()) stopDither = m.heroDither(scene, grid);
      }),
    );

  measure();
  const remeasure = () => {
    measure();
    shown = -1; // measure() borró el ancho: hay que volver a escribirlo
    render(lastP);
  };
  // En celular, la barra de URL dispara `resize` al entrar y salir: solo cambia el alto, así que las
  // palabras de la pastilla se vuelven a medir únicamente si cambió el ancho.
  let lastW = window.innerWidth;
  const onResize = () => {
    stageH = stage.offsetHeight;
    sectionH = section.offsetHeight;
    if (window.innerWidth !== lastW) {
      lastW = window.innerWidth;
      remeasure();
    }
  };
  document.fonts?.ready.then(remeasure);
  window.addEventListener("resize", onResize);
  const stop = drive(section, () => stageH, (p) => render(p));

  return () => {
    stop();
    stopFit();
    window.removeEventListener("resize", onResize);
    window.removeEventListener("pointermove", onPointer);
    alive = false;
    stopDither();
  };
}

/* ----------------------------------------------------------- statement */
// Sobre mí, sin pin: todo se mide contra la posición de cada pieza en la pantalla.
// · frase: las palabras se encienden de a una (de su borde de arriba al 85% del alto
//   hasta el de abajo al 50%)
// · foto: se descubre de abajo hacia arriba al entrar y la imagen se desplaza adentro del marco
// Con movimiento reducido, la foto se muestra entera desde el principio.
function statement(section: HTMLElement): () => void {
  const heading = q(section, "h2");
  const words = qa(section, "[data-w]");
  const photo = section.querySelector<HTMLElement>("[data-a-photo]");
  const img = section.querySelector<HTMLElement>("[data-a-img]");
  const last = words.map(() => -1);
  const N = words.length;
  const still = reduced();

  return watch(section, (_rect, vh) => {
    // Primero leer, después escribir.
    const r = heading.getBoundingClientRect();
    const pr = photo?.getBoundingClientRect();

    if (!still && photo && img && pr) {
      const through = clamp((vh - pr.top) / (vh + pr.height)); // 0 entra por abajo → 1 sale por arriba
      const open = easeOut(range(vh - pr.top, 0, pr.height * 0.85));
      photo.style.clipPath = open < 1 ? `inset(${(1 - open) * 100}% 0 0 0 round 0.75rem)` : "";
      img.style.transform = `translate3d(0, ${lerp(-6, 6, through)}%, 0) scale(${lerp(1.12, 1, open)})`;
    }

    const t = range(vh * 0.85 - r.top, 0, r.height + vh * 0.35);
    words.forEach((w, i) => {
      const k = clamp((t * (N + 2) - i) / 2); // borde suave de dos palabras
      const o = Math.round((0.2 + 0.8 * k) * 100) / 100;
      if (o !== last[i]) {
        last[i] = o;
        w.style.opacity = String(o);
      }
    });
  });
}

/* --------------------------------------------------------------- stack */
// Cada tarjeta de Soluciones queda fija arriba; cuando la siguiente se le monta,
// se achica un poco y se oscurece, como un mazo.
function stack(section: HTMLElement): () => void {
  const items = qa(section, "[data-s-card]");
  const cards = items.map((li) => q(li, ".card"));
  const dims = items.map((li) => q(li, "[data-s-dim]"));

  return watch(section, () => {
    const rects = items.map((li) => li.getBoundingClientRect());
    rects.forEach((r, i) => {
      const next = rects[i + 1];
      const cover = next ? clamp((r.bottom - next.top) / r.height) : 0;
      cards[i].style.transform = cover > 0 ? `scale(${1 - cover * 0.05})` : "";
      dims[i].style.opacity = String(cover * 0.12);
    });
  });
}

/* ---------------------------------------------------------------- deck */
// Portfolio en celular: las obras en abanico (el CSS está en Portfolio.astro). Tocar una de las
// de atrás la trae al frente; el foco pasa a su título, así el lector de pantalla la anuncia.
// Mismo cálculo que sideOf en Portfolio.astro, que dibuja el estado inicial.
const fanSide = (i: number, front: number, n: number) => {
  const k = (i - front + n) % n;
  return k === 0 ? "0" : k === 1 ? "1" : k === n - 1 ? "-1" : "back";
};

function deck(shelf: HTMLElement): () => void {
  const works = qa(shelf, ":scope > .work");
  const onClick = (e: Event) => {
    const work = (e.target as Element).closest(".pick")?.closest<HTMLElement>(".work");
    if (!work) return;
    const front = works.indexOf(work);
    works.forEach((w, i) => (w.dataset.side = fanSide(i, front, works.length)));
    q(work, "h3").focus({ preventScroll: true });
  };
  shelf.addEventListener("click", onClick);
  return () => shelf.removeEventListener("click", onClick);
}

/* ------------------------------------------------------------- closing */
// La palabra final sube desde abajo de su línea mientras la hoja entra en pantalla.
function closing(section: HTMLElement): () => void {
  const word = q(section, "[data-c-word]");
  const stopFit = fitText([word]);
  const stop = watch(section, (rect, vh) => {
    const k = easeOut(range(vh - rect.top, vh * 0.1, vh * 0.95));
    word.style.transform = `translate3d(0, ${(1 - k) * 70}%, 0)`;
  });
  return () => {
    stop();
    stopFit();
  };
}

const SCENES: [string, (el: HTMLElement) => () => void][] = [
  ["[data-v2-hero]", hero],
  ["[data-v2-statement]", statement],
  ["[data-v2-stack]", stack],
  ["[data-v2-deck]", deck],
  ["[data-v2-closing]", closing],
  ["[data-v2-pick]", planPicker],
];

let stops: (() => void)[] = [];

export function initStages(): void {
  destroyStages();
  for (const [sel, scene] of SCENES) {
    const el = document.querySelector<HTMLElement>(sel);
    if (el) stops.push(scene(el));
  }
}

export function destroyStages(): void {
  stops.forEach((s) => s());
  stops = [];
}
