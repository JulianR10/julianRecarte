import { charify, decode } from "@scripts/decode";
import { onScroll } from "@scripts/scroll-source";

// PRUEBA (/[lang]/v2/lab/): "Hay gente buscando [lo que hacés]. Que te encuentre a vos."
// La parte naranja rota sola con búsquedas de ejemplo, que se descifran como el resto del sitio.

const ROT_MS = 3200;

export function heroSearch(root: HTMLElement): () => void {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const d = root.dataset;
  const line = root.querySelector<HTMLElement>("[data-hs-line]")!;
  const slot = root.querySelector<HTMLElement>("[data-hs-slot]")!;
  const scene = root.querySelector<HTMLElement>("[data-hs-scene]")!;
  const dim = root.querySelector<HTMLElement>("[data-hs-dim]")!;
  const stage = root.firstElementChild as HTMLElement;
  const words: string[] = [d.default!, ...JSON.parse(d.examples ?? "[]")];

  let i = 0;
  let covered = 0;
  let swap = 0;
  let stopRun = () => {};

  // Rotación: solo con la frase a la vista y la pestaña visible. Los ejemplos van entre comillas.
  const tick = () => {
    if (still || document.hidden || covered > 0.05) return;
    stopRun();
    stopRun = decode(charify(slot), "out", { spread: 160, hold: 90 });
    swap = window.setTimeout(() => {
      i = (i + 1) % words.length;
      slot.textContent = words[i];
      line.classList.toggle("has-term", i > 0);
      const chars = charify(slot);
      chars.forEach((c) => c.classList.add("dc-h"));
      stopRun = decode(chars, "in", { spread: 260, hold: 170 });
    }, 300);
  };
  const timer = window.setInterval(tick, ROT_MS);

  // Profundidad al salir: la hoja del Portfolio sube por encima y la escena se aleja y se oscurece.
  const frame = () => {
    const h = stage.offsetHeight;
    covered = Math.min(1, Math.max(0, -root.getBoundingClientRect().top / Math.max(1, root.offsetHeight - h)));
    scene.style.transform = covered > 0 && !still ? `translate3d(0, ${-covered * 12}svh, 0) scale(${1 - covered * 0.04})` : "";
    dim.style.opacity = String(covered * 0.55);
  };
  const offScroll = onScroll(frame);
  window.addEventListener("resize", frame);
  frame();

  // Halo en dither que sigue al mouse (el del hero actual), solo con puntero fino y en un momento ocioso.
  let alive = true;
  let stopDither = () => {};
  if (!still && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
    idle(() =>
      import("@scripts/hero-dither").then((m) => {
        if (alive && m.canRun()) stopDither = m.heroDither(scene, scene.firstElementChild);
      }),
    );
  }

  return () => {
    alive = false;
    stopDither();
    window.clearInterval(timer);
    window.clearTimeout(swap);
    stopRun();
    offScroll();
    window.removeEventListener("resize", frame);
  };
}
