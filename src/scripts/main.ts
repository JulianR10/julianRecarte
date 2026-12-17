import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initLenis, destroyLenis } from "@scripts/lenis-adapter";
import { cardTilt } from "@scripts/card-tilt";
import { progressAnimations } from "@scripts/animations";
import { cineText } from "@scripts/cine-text";
import { magnetic } from "@scripts/magnetic";
import { revealObserver } from "@scripts/reveal-observer";
import { backToTop } from "@scripts/back-to-top";
import { solucionesLines } from "@scripts/soluciones-lines";

gsap.registerPlugin(ScrollTrigger);

const animations = [
  cardTilt,
  magnetic,
  progressAnimations,
  cineText,
  solucionesLines,
];

// Cede el hilo principal entre paso y paso: así ninguna tarea del init pasa
// los 50 ms y no suma Total Blocking Time (el init corre después del primer
// pintado, dentro de la ventana que mide el TBT, sobre todo en desktop).
const yieldToMain = (): Promise<void> => {
  const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  return s?.yield ? s.yield() : new Promise((r) => setTimeout(r, 0));
};

// Cada init y cada destroy incrementan `run`: un init a medio camino se corta
// si hubo un swap de ViewTransitions en el medio.
let run = 0;

export async function initAll(): Promise<void> {
  const id = ++run;
  const steps: (() => void)[] = [
    initLenis,
    ...animations.map((a) => () => a.init(gsap)),
    () => revealObserver.init(),
    () => backToTop.init(),
  ];
  for (const step of steps) {
    if (id !== run) return;
    step();
    await yieldToMain();
  }
  if (id === run) ScrollTrigger.refresh();
}

export function destroyAll(): void {
  run++;
  destroyLenis();
  animations.forEach((a) => a.destroy());
  revealObserver.destroy();
  backToTop.destroy();
}
