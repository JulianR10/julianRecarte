import { waLink } from "@data/contact";
import { charify, decode, DIGITS } from "@scripts/decode";

// Soluciones › "¿No sabés cuál elegir?" (v2/SolucionesStack.astro): cada opción marcada pide un
// plan mínimo (data-level = índice en la lista de planes) y gana el más alto. Cada cambio vuelve a
// descifrar el plan y su precio (la firma de la marca, decode.ts), muestra su dibujo y arma el
// mensaje de WhatsApp con el plan y lo que se marcó.

export const pickLevel = (levels: number[]) => (levels.length ? Math.max(...levels) : -1);

export const pickMessage = (base: string, interest: string, plan: string, needLabel: string, needs: string[]) =>
  `${base} ${interest} ${plan}. ${needLabel} ${needs.map((n) => n.charAt(0).toLowerCase() + n.slice(1)).join(", ")}.`;

export function planPicker(root: HTMLElement): () => void {
  const plans = JSON.parse(root.dataset.plans ?? "[]") as [string, string][];
  const boxes = [...root.querySelectorAll<HTMLInputElement>("input[type=checkbox]")];
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const plan = q("[data-pick-plan]");
  const dash = q("[data-pick-dash]");
  const empty = q("[data-pick-empty]");
  const priceLine = q("[data-pick-price-line]");
  const price = q("[data-pick-price]");
  const count = q("[data-pick-count]");
  const cta = q<HTMLAnchorElement>("[data-pick-cta] a");
  const arts = [...root.querySelectorAll<HTMLElement>(".pick-art-svg")];
  const { msg = "", interest = "", needLabel = "" } = root.dataset;
  const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let stops: (() => void)[] = [];

  /** Pone el texto y lo descifra desde cero (el texto real queda puesto: el lector lo anuncia entero). */
  const reveal = (el: HTMLElement, text: string, glyphs?: string) => {
    el.textContent = text;
    const chars = charify(el);
    chars.forEach((c) => c.classList.add("dc-h"));
    return decode(chars, "in", { spread: 260, hold: 240, glyphs, instant });
  };

  const update = () => {
    const on = boxes.filter((b) => b.checked);
    const level = pickLevel(on.map((b) => Number(b.dataset.level)));
    count.textContent = String(on.length).padStart(2, "0");
    stops.forEach((stop) => stop());
    stops = [];
    const chosen = level >= 0 ? plans[level] : undefined;
    dash.hidden = !!chosen;
    empty.hidden = !!chosen;
    priceLine.hidden = !chosen;
    arts.forEach((a, i) => a.classList.toggle("is-on", i === level));
    if (!chosen) {
      plan.textContent = "";
      cta.href = waLink(msg); // sin nada marcado, el mensaje de siempre
      return;
    }
    const [title, cost] = chosen;
    stops = [reveal(plan, title), reveal(price, cost, DIGITS)];
    cta.href = waLink(pickMessage(msg, interest, title, needLabel, on.map((b) => b.dataset.need ?? "")));
  };
  root.addEventListener("change", update);
  update();
  return () => {
    root.removeEventListener("change", update);
    stops.forEach((stop) => stop());
  };
}
