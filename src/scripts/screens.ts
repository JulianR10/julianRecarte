// Portfolio v2 › "pantallas que se encienden" (v2/Portfolio.astro). Cada obra muestra el logo del
// cliente; al encenderse, el sitio real aparece por cuadros (de 8 a 64 pixeles de ancho, como el
// retrato del hero) y después baja solo de arriba abajo. Al apagarse vuelve por los mismos cuadros
// y el logo regresa con un glitch. Un evento por gesto: nada atado al scroll.
//
// Cuándo se enciende: cada obra, al pasar por el centro de la pantalla, en todos los dispositivos
// (antes, en escritorio, solo la destacada; las demás esperaban el mouse y pasaban desapercibidas).
// Con movimiento reducido: sin cuadros ni recorrido, el sitio aparece quieto.

const STEP_MS = 75;
const MS_PER_PX = 4;

/** Duración del recorrido según el largo: corto y rápido, largo sin eternizarse. */
export const scrollDuration = (dist: number) => (dist <= 0 ? 0 : Math.min(14000, Math.max(3000, dist * MS_PER_PX)));

type Screen = { on: () => void; off: () => void; stop: () => void };

function screen(el: HTMLElement, still: boolean): Screen {
  // Capas en orden: 0 = logo, 1..n-1 = cuadros (del más grueso al más fino), n = el sitio.
  const layers = [el.querySelector<HTMLElement>("[data-screen-logo]")!, ...el.querySelectorAll<HTMLElement>("[data-screen-px]"), el.querySelector<HTMLElement>("[data-screen-site]")!];
  const img = el.querySelector<HTMLImageElement>("[data-screen-img]")!;
  const last = layers.length - 1;
  let step = 0;
  let target = 0;
  let timer = 0;

  const show = (i: number) => {
    layers.forEach((l, j) => l.classList.toggle("is-shown", j === i));
    if (i === 0 && step > 0) {
      layers[0].classList.remove("is-glitch");
      void layers[0].offsetWidth; // reinicia la animación
      layers[0].classList.add("is-glitch");
    }
    step = i;
    if (i === last) startScroll();
    else el.classList.remove("is-scrolling");
  };

  const startScroll = () => {
    if (still) return;
    const dist = img.offsetHeight - el.clientHeight;
    el.style.setProperty("--dist", `${Math.max(0, dist)}px`);
    el.style.setProperty("--dur", `${scrollDuration(dist)}ms`);
    void el.offsetWidth; // que el recorrido arranque desde arriba
    el.classList.add("is-scrolling");
  };

  const tick = async () => {
    window.clearTimeout(timer);
    if (step === target) return;
    const next = still ? target : step + Math.sign(target - step);
    // El sitio necesita su imagen: si todavía baja, espera en el cuadro más fino.
    if (next === last && !img.complete) {
      await img.decode().catch(() => {});
      if (target !== last) return tick();
    }
    show(next);
    if (step !== target) timer = window.setTimeout(tick, STEP_MS);
  };

  const go = (t: number) => {
    target = t;
    void tick();
  };
  return {
    on: () => go(last),
    off: () => go(0),
    stop: () => {
      window.clearTimeout(timer);
      target = step;
      layers.forEach((l) => l.classList.remove("is-shown", "is-glitch"));
      layers[0].classList.add("is-shown");
      el.classList.remove("is-scrolling");
    },
  };
}

export function screens(root: HTMLElement): () => void {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const works = [...root.querySelectorAll<HTMLElement>("[data-screen-work]")];
  const all = works.map((work) => ({ work, s: screen(work.querySelector<HTMLElement>("[data-screen]")!, still) }));

  // Franja central de la pantalla: la obra que pasa por ahí se enciende.
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        const item = all.find((a) => a.work === e.target)!;
        if (e.isIntersecting) item.s.on();
        else item.s.off();
      }),
    { rootMargin: "-30% 0px -30% 0px" },
  );

  works.forEach((w) => io.observe(w));

  return () => {
    io.disconnect();
    all.forEach(({ s }) => s.stop());
  };
}
