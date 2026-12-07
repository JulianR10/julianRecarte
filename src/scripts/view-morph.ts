import type { TransitionBeforePreparationEvent, TransitionBeforeSwapEvent } from "astro:transitions/client";

// La tarjeta de un proyecto (v2/Portfolio.astro) se transforma en el mockup de su case study
// (CaseStudy.astro) al navegar, y vuelve al regresar. Un solo par con nombre por navegación: si
// todas las tarjetas lo llevaran, las que no tienen pareja quedarían flotando sobre el barrido.
// Del Portfolio al case study: la tarjeta tocada. De vuelta: el mockup del case study, solo con el
// botón atrás del navegador o un link marcado `data-vt-back` (con el logo o el nav, la tarjeta de
// destino quedaría fuera de pantalla).
const NAME = "mock";
let slug: string | undefined;

document.addEventListener("astro:before-preparation", (e) => {
  const ev = e as TransitionBeforePreparationEvent;
  document.querySelectorAll<HTMLElement>("[data-vt-mock]").forEach((el) => (el.style.viewTransitionName = ""));
  const card = ev.sourceElement?.closest("[data-vt-card]")?.querySelector<HTMLElement>("[data-vt-mock]");
  const back = ev.direction === "back" || !!ev.sourceElement?.closest("[data-vt-back]");
  const from = card ?? (back ? document.querySelector<HTMLElement>("[data-vt-mock][data-vt-main]") : null);
  slug = from?.dataset.vtMock;
  if (from) from.style.viewTransitionName = NAME;
});

document.addEventListener("astro:before-swap", (e) => {
  if (!slug) return;
  const to = (e as TransitionBeforeSwapEvent).newDocument.querySelector<HTMLElement>(`[data-vt-mock="${slug}"]`);
  if (to) to.style.viewTransitionName = NAME;
});
