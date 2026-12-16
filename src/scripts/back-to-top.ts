import gsap from "gsap";
import { defineComponent } from "@scripts/component";
import { onScroll } from "@scripts/scroll-source";
import { scrollToY } from "@scripts/lenis-adapter";

const THRESHOLD = 400;
const SHOW_CLASSES = ["translate-y-0", "opacity-100"];
const HIDE_CLASSES = ["translate-y-20", "opacity-0", "pointer-events-none"];

// "Volver arriba" como un viaje: la página toma impulso (baja un poco), sale disparada hacia
// arriba y frena al llegar. A toda velocidad, como en un juego de carreras: desenfoque que crece
// hacia los bordes, rayos que titilan hacia el centro y estelas (.warp*, globals.css).
const WINDUP_PX = 70;
const WINDUP_S = 0.28;
const FLIGHT_S = 1.45;
const STREAKS = 44;

const easeOutQuad = (t: number) => 1 - (1 - t) * (1 - t);
// Arranca fuerte y frena al final: casi todo el recorrido pasa en el medio, cuando el efecto está a full.
const easeInOutQuart = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

const make = (className: string, parent: HTMLElement = document.body) => {
  const el = document.createElement("div");
  el.className = className;
  return parent.appendChild(el);
};

/**
 * Capas del efecto, todas hermanas en el body: un backdrop-filter dentro de un padre con opacidad
 * solo desenfocaría lo de adentro del padre (backdrop root), así que cada capa anima su propia opacidad.
 */
function warpLayers(): HTMLElement[] {
  const fx = make("warp");
  fx.setAttribute("aria-hidden", "true");
  make("warp-rays", fx);
  for (let i = 0; i < STREAKS; i++) {
    const s = make(i % 3 === 0 ? "warp-streak is-accent" : "warp-streak", fx);
    // Más estelas hacia los bordes: el centro queda limpio, como mirando hacia adelante.
    const x = 50 + Math.sign(Math.random() - 0.5) * (12 + Math.random() ** 0.6 * 40);
    s.style.cssText = `--x:${x}%;--h:${25 + Math.random() * 45}vh;--w:${1 + Math.random() * 2.5}px;--d:${0.16 + Math.random() * 0.22}s;--delay:${-Math.random()}s`;
  }
  return [make("warp-blur is-soft"), make("warp-blur"), fx];
}

export const backToTop = defineComponent("back-to-top", () => {
  const btn = document.getElementById("btn-top");
  const arrow = document.getElementById("arrow-top");
  const wa = document.getElementById("btn-whatsapp");
  if (!btn || !arrow) return;

  const setVisible = (visible: boolean): void => {
    [btn, wa].forEach((el) => {
      if (!el) return;
      el.classList.remove(...(visible ? HIDE_CLASSES : SHOW_CLASSES));
      el.classList.add(...(visible ? SHOW_CLASSES : HIDE_CLASSES));
    });
  };

  let currentY = 0;
  const scrollCleanup = onScroll((y: number) => {
    currentY = y;
    setVisible(y > THRESHOLD);
  });

  const onEnter = (): void => {
    arrow.style.transition = "transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)";
    arrow.style.transform = "scaleY(0.6)";
  };
  const onLeave = (): void => {
    arrow.style.transform = "scaleY(1)";
  };

  let flying = false;
  let tl: gsap.core.Timeline | null = null;
  let layers: HTMLElement[] = [];

  const land = (): void => {
    tl?.kill();
    layers.forEach((el) => el.remove());
    layers = [];
    tl = null;
    gsap.set(btn, { clearProps: "transform,opacity" });
    arrow.style.transition = "";
    arrow.style.transform = "";
    flying = false;
    setVisible(currentY > THRESHOLD);
  };

  const onClick = (): void => {
    if (flying) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return scrollToY(0, { duration: 0, easing: (t) => t });
    }
    flying = true;
    const fx = (layers = warpLayers());

    tl = gsap
      .timeline()
      // Impulso: el botón se agacha mientras la página baja un poco.
      .to(btn, { scaleY: 0.72, scaleX: 1.12, y: 6, duration: WINDUP_S, ease: "power2.out" }, 0)
      .add(() =>
        scrollToY(currentY + WINDUP_PX, {
          duration: WINDUP_S,
          easing: easeOutQuad,
          onComplete: () => scrollToY(0, { duration: FLIGHT_S, easing: easeInOutQuart }),
        }), 0)
      // Despegue: el botón sale disparado y la estela sube con la velocidad.
      .to(btn, { scaleY: 1.25, scaleX: 0.8, y: -140, opacity: 0, duration: 0.35, ease: "power3.in" }, WINDUP_S)
      .to(fx, { opacity: 1, duration: FLIGHT_S * 0.4, ease: "power2.in" }, WINDUP_S)
      .to(fx, { opacity: 0, duration: FLIGHT_S * 0.35, ease: "power2.out" }, WINDUP_S + FLIGHT_S * 0.6)
      // Aterriza por la línea de tiempo (mismo reloj que Lenis): si un toque corta el scroll, igual se limpia.
      .add(land, WINDUP_S + FLIGHT_S + 0.05);
  };

  btn.addEventListener("mouseenter", onEnter);
  btn.addEventListener("mouseleave", onLeave);
  btn.addEventListener("click", onClick);

  return () => {
    scrollCleanup();
    if (flying) land();
    btn.removeEventListener("mouseenter", onEnter);
    btn.removeEventListener("mouseleave", onLeave);
    btn.removeEventListener("click", onClick);
  };
});
