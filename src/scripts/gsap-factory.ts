import gsap from "gsap";

// Alias: dentro de una firma con un parámetro `gsap`, `typeof gsap` apunta al
// parámetro (tipo circular), no al import.
type Gsap = typeof gsap;

export type GsapSetup = (gsap: Gsap) => (() => void) | void;

export interface AnimationModule {
  init(gsap: Gsap): void;
  destroy(): void;
}

export function defineAnimation(
  setup: GsapSetup,
  { checkReducedMotion = true }: { checkReducedMotion?: boolean } = {}
): AnimationModule {
  let ctx: gsap.Context | null = null;
  let cleanup: (() => void) | null = null;

  return {
    init(gsap: Gsap) {
      if (checkReducedMotion && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (ctx) return;
      let cleanupFn: (() => void) | void = undefined;
      ctx = gsap.context(() => {
        cleanupFn = setup(gsap);
      });
      cleanup = cleanupFn ?? null;
    },
    destroy() {
      if (cleanup) {
        cleanup();
        cleanup = null;
      }
      if (ctx) {
        ctx.kill();
        ctx = null;
      }
    },
  };
}
