import { defineAnimation } from "@scripts/gsap-factory";

/**
 * Contadores `[data-count-to]` de /sobre-mi/: 0 → N al entrar en viewport.
 * El markup trae el número final (sin JS o con movimiento reducido se ve); el 0 inicial lo pone este módulo.
 */
export const aboutIntro = defineAnimation((gsap) => {
  document.querySelectorAll<HTMLElement>("[data-count-to]").forEach((el) => {
    const target = Number(el.dataset.countTo);
    if (!Number.isFinite(target)) return;
    const counter = { value: 0 };
    el.textContent = "0";
    gsap.to(counter, {
      value: target,
      duration: 1.4,
      ease: "power2.out",
      onUpdate: () => {
        el.textContent = String(Math.round(counter.value));
      },
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
    });
  });
});
