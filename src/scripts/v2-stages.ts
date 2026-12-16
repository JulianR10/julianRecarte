import { onScroll } from "@scripts/scroll-source";
import { planPicker } from "@scripts/plan-picker";
import { screens } from "@scripts/screens";
import { workShapes } from "@scripts/work-shape";
import { charify, decode, DIGITS, type Run } from "@scripts/decode";

// Escenas de /v2. Cada sección alta lleva un hijo `sticky`, lee su propio progreso
// (0–1) y escribe estilos directo. Sin GSAP: el scroll lo mueve Lenis (o el scroll
// nativo con movimiento reducido) y nos llega por onScroll(). Movimiento reducido
// conserva el mapeo (lo maneja la barra de scroll), pero sin blur ni derivas.

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
/** Dónde cae v entre a y b, recortado a 0–1. La unidad de cada "beat". */
const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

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
// Pin de 184svh (sección de 284svh). El primer cuadro ya está completo (promesa y botón).
// La palabra naranja no depende del scroll: rota sola cada ROT_MS con un chispazo.
// Todo lo que cambia de cuadro va por tiempo, con clases (el CSS en HeroStage.astro): así nunca
// queda a medias si el scroll frena, y al volver arriba se rearma por el mismo camino.
// 0.04       la promesa se descifra y se va, y la invitación se descifra en su lugar (decode.ts);
//            .first-out: el retrato se aleja desenfocándose, la firma y el botón se apagan;
//            .invite-on: "Tu turno" y el botón llegan enfocándose
// 0.457–1    la hoja siguiente sube (coverStart): la escena se aleja y se oscurece
const FIRST_OUT = 0.04;
// Tiempos del descifrado (ms). Ida: la promesa se va rápido y la invitación entra encima, sin
// pantalla vacía. Vuelta: más corta. Todo cabe en ~1s.
const PROMISE_OUT: Run = { spread: 320, hold: 140 };
const INVITE_IN: Run = { delay: 240, spread: 560, hold: 260 };
const INVITE_OUT: Run = { spread: 220, hold: 110 };
const PROMISE_IN: Run = { delay: 160, spread: 420, hold: 220 };
// Cada par (palabra + final) queda 5s: ahora cambia la frase entera y tiene que dar tiempo a leerla.
const ROT_MS = 5000;
// El final viejo se descifra y se va (~0.3s) y el nuevo entra junto con la palabra.
const TAIL_OUT: Run = { spread: 180, hold: 110 };
const TAIL_IN: Run = { spread: 380, hold: 200 };
const SWAP_MS = 300;

/**
 * Rota la palabra del hero y su final: la palabra vieja se apaga titilando (.is-off) y la nueva entra
 * con un chispazo (.is-zap); el final se descifra (decode.ts). Solo mientras el hero está en
 * pantalla, la pestaña visible y el cursor fuera de la frase (para poder leerla).
 */
function rotator(root: HTMLElement, tail: HTMLElement, paused: () => boolean, visible: () => boolean) {
  const words: string[] = JSON.parse(root.dataset.words ?? "[]");
  const tails: string[] = JSON.parse(root.dataset.tails ?? "[]");
  const text = q(root, "[data-rot-text]");
  const zaps = qa(root, "[data-rot-zap]");
  if (words.length < 2) return { stop: () => {}, settle: () => {} };
  let i = 0;
  let swap = 0;
  let stopTail = () => {};
  const tick = () => {
    if (paused() || document.hidden) return;
    root.classList.remove("is-zap");
    root.classList.add("is-off");
    stopTail();
    stopTail = decode(charify(tail), "out", TAIL_OUT);
    swap = window.setTimeout(() => {
      // Si la promesa empezó a irse en este rato, no reescribir: borraría sus letras partidas.
      // El final a medio irse lo recupera el descifrado de vuelta de la promesa.
      if (!visible()) return root.classList.remove("is-off");
      i = (i + 1) % words.length;
      [text, ...zaps].forEach((el) => (el.textContent = words[i]));
      tail.textContent = tails[i] ?? "";
      const chars = charify(tail);
      chars.forEach((c) => c.classList.add("dc-h"));
      stopTail = decode(chars, "in", TAIL_IN);
      root.classList.remove("is-off");
      void root.offsetWidth; // reinicia las animaciones del chispazo
      root.classList.add("is-zap");
    }, SWAP_MS);
  };
  const timer = window.setInterval(tick, ROT_MS);
  return {
    stop: () => {
      window.clearInterval(timer);
      window.clearTimeout(swap);
      stopTail();
    },
    /** Corta el descifrado del final en curso: si no, pelea con el de la promesa por las mismas letras. */
    settle: () => stopTail(),
  };
}

function hero(section: HTMLElement): () => void {
  const still = reduced();
  const scene = q(section, "[data-h-scene]");
  const dim = q(section, "[data-h-dim]");
  let lastP = 0;
  const promise = q(section, "#v2-promise");
  // La palabra y su final rotan mientras la promesa está a la vista (antes de que se vaya).
  const visible = () => lastP < FIRST_OUT;
  const rot = still
    ? { stop: () => {}, settle: () => {} }
    : rotator(q(section, "[data-h-rot]"), q(section, "[data-rot-tail]"), () => !visible() || promise.matches(":hover"), visible);

  // Descifrado: la invitación empieza oculta, letra por letra. La promesa se parte recién al irse
  // (la palabra y el final que rotan reescriben su texto; charify solo parte lo nuevo).
  const inviteChars = charify(q(section, "[data-h-inv-text]"));
  inviteChars.forEach((c) => c.classList.add("dc-h"));
  let isOut = false;
  let stopDecode: (() => void)[] = [];
  const flip = (out: boolean) => {
    isOut = out;
    stopDecode.forEach((stop) => stop());
    rot.settle();
    const promiseChars = charify(promise);
    const run = (r: Run) => ({ ...r, instant: still });
    stopDecode = out
      ? [decode(promiseChars, "out", run(PROMISE_OUT)), decode(inviteChars, "in", run(INVITE_IN))]
      : [decode(inviteChars, "out", run(INVITE_OUT)), decode(promiseChars, "in", run(PROMISE_IN))];
  };

  // El escenario sticky mide 100lvh (el alto con la barra de URL escondida): así no queda una franja
  // vacía abajo cuando la barra se va. Las dos medidas cambian solo con el resize.
  const stage = section.firstElementChild as HTMLElement;
  let stageH = stage.offsetHeight;
  let sectionH = section.offsetHeight;
  // El alejamiento lo hace el CSS con animación de scroll si el navegador la tiene (HeroStage.astro).
  const cssRecede = CSS.supports("animation-timeline: view()");
  const render = (p: number) => {
    lastP = p;

    const out = p >= FIRST_OUT;
    if (out !== isOut) flip(out);
    section.classList.toggle("first-out", out);
    section.classList.toggle("invite-on", out);

    if (cssRecede) return;
    const recede = range(p, coverStart(sectionH, stageH), 1);
    scene.style.transform = recede > 0 ? `translate3d(0, ${-recede * 12}svh, 0) scale(${1 - recede * 0.04})` : "";
    dim.style.opacity = String(recede * 0.55);
  };

  const follow = !still && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Halo en dither detrás del contenido (hero-dither.ts), solo con puntero fino: fuera del camino
  // crítico, en un momento ocioso.
  let stopDither = () => {};
  let alive = true;
  const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
  if (follow)
    idle(() =>
      import("@scripts/hero-dither").then((m) => {
        if (alive && m.canRun()) stopDither = m.heroDither(scene, q(section, "[data-h-glow]").nextElementSibling);
      }),
    );

  // En celular, la barra de URL dispara `resize` al entrar y salir: solo cambia el alto.
  const onResize = () => {
    stageH = stage.offsetHeight;
    sectionH = section.offsetHeight;
  };
  window.addEventListener("resize", onResize);
  const stop = drive(section, () => stageH, (p) => render(p));

  return () => {
    stop();
    rot.stop();
    stopDecode.forEach((s) => s());
    window.removeEventListener("resize", onResize);
    alive = false;
    stopDither();
  };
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

/* ---------------------------------------------------------------- reel */
// Entradas de marca en toda la página: cada pieza [data-reel] recibe .is-in al entrar en pantalla y
// el CSS la anima por tiempo (imágenes que se enfocan, el Portfolio), así siempre termina entera.
// Las que llevan [data-decode] (títulos, capítulos, cifras) además se descifran como la invitación
// del hero: la firma que une las secciones. Si salen por abajo se rearman y vuelven a entrar al
// bajar otra vez. Con movimiento reducido no corre: todo quieto y visible.
/** Cuánto tarda en descifrarse un texto según su largo: corto y rápido, largo sin eternizarse. */
const decodeRun = (el: HTMLElement, n: number): Run => ({
  spread: clamp(n * 16, 220, 650),
  hold: 220,
  glyphs: el.dataset.decode === "num" ? DIGITS : undefined,
});

function reel(section: HTMLElement): () => void {
  if (reduced()) return () => {};
  const items = qa(section, "[data-reel]");
  // Lo que ya está en pantalla al llegar (p. ej. al volver de un case study, con la tarjeta que se
  // transforma) queda quieto y visible: .seen apaga la entrada.
  const vh = window.innerHeight;
  items.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < vh * 0.88 && r.bottom > 0) el.classList.add("is-in", "seen");
  });
  const letters = new Map<Element, HTMLElement[]>();
  const stops = new Map<Element, () => void>();
  const hide = (el: Element) => {
    stops.get(el)?.();
    letters.get(el)!.forEach((c) => {
      c.classList.remove("dc-s");
      c.classList.add("dc-h");
    });
  };
  items
    .filter((el) => el.hasAttribute("data-decode"))
    .forEach((el) => {
      letters.set(el, charify(el));
      if (!el.classList.contains("seen")) hide(el);
    });
  section.classList.add("reel");
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        const chars = letters.get(e.target);
        if (e.isIntersecting) {
          if (chars && !e.target.classList.contains("is-in")) {
            stops.get(e.target)?.();
            stops.set(e.target, decode(chars, "in", decodeRun(e.target as HTMLElement, chars.length)));
          }
          e.target.classList.add("is-in");
        } else if (e.boundingClientRect.top > 0) {
          e.target.classList.remove("is-in", "seen");
          if (chars) hide(e.target);
        }
      }),
    { rootMargin: "0px 0px -12% 0px" },
  );
  items.forEach((el) => io.observe(el));
  return () => {
    io.disconnect();
    stops.forEach((stop) => stop());
    letters.forEach((chars) => chars.forEach((c) => c.classList.remove("dc-h", "dc-s")));
    section.classList.remove("reel");
    items.forEach((el) => el.classList.remove("is-in", "seen"));
  };
}

/* ------------------------------------------------------------- closing */
// La palabra final ocupa el ancho de la hoja (fitText); entra descifrándose como los títulos
// ([data-decode], escena reel): el cierre repite el gesto del hero.
function closing(section: HTMLElement): () => void {
  return fitText([q(section, "[data-c-word]")]);
}

const SCENES: [string, (el: HTMLElement) => () => void][] = [
  ["[data-v2-hero]", hero],
  ["[data-v2-stack]", stack],
  ["body", reel],
  ["[data-v2-closing]", closing],
  ["[data-v2-pick]", planPicker],
  ["[data-v2-screens]", screens],
  ["[data-v2-screens]", workShapes],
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
