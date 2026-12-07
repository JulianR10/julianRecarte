import { waLink } from "@data/contact";

// Soluciones › "¿No sabés cuál elegir?" (v2/SolucionesStack.astro): cada opción marcada pide un
// plan mínimo (data-level = índice en la lista de planes) y gana el más alto. El botón arma el
// mensaje de WhatsApp con el plan y lo que se marcó.

export const pickLevel = (levels: number[]) => (levels.length ? Math.max(...levels) : -1);

export const pickMessage = (base: string, interest: string, plan: string, needLabel: string, needs: string[]) =>
  `${base} ${interest} ${plan}. ${needLabel} ${needs.map((n) => n.charAt(0).toLowerCase() + n.slice(1)).join(", ")}.`;

export function planPicker(root: HTMLElement): () => void {
  const plans = JSON.parse(root.dataset.plans ?? "[]") as [string, string][];
  const boxes = [...root.querySelectorAll<HTMLInputElement>("input[type=checkbox]")];
  const result = root.querySelector<HTMLElement>("[data-pick-result]")!;
  const empty = root.querySelector<HTMLElement>("[data-pick-empty]")!;
  const plan = root.querySelector<HTMLElement>("[data-pick-plan]")!;
  const price = root.querySelector<HTMLElement>("[data-pick-price]")!;
  const cta = root.querySelector<HTMLAnchorElement>("[data-pick-cta] a")!;
  const { msg = "", interest = "", needLabel = "" } = root.dataset;

  const update = () => {
    const on = boxes.filter((b) => b.checked);
    const level = pickLevel(on.map((b) => Number(b.dataset.level)));
    result.hidden = level < 0;
    empty.hidden = level >= 0;
    if (level < 0 || !plans[level]) return;
    const [title, cost] = plans[level];
    plan.textContent = title;
    price.textContent = cost;
    cta.href = waLink(pickMessage(msg, interest, title, needLabel, on.map((b) => b.dataset.need ?? "")));
  };
  root.addEventListener("change", update);
  update();
  return () => root.removeEventListener("change", update);
}
