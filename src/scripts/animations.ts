import { defineAnimation } from "@scripts/gsap-factory";

export const progressAnimations = defineAnimation((gsap) => {
  const bar = document.getElementById("progress-bar");
  if (bar) {
    gsap.to(bar, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: {
        trigger: document.body,
        start: "top top",
        end: "bottom bottom",
        scrub: 0,
      },
    });
  }
});
