import { describe, expect, it } from "vitest";
import { charify, decode, starts } from "./decode";

const html = (s: string) => {
  const el = document.createElement("p");
  el.innerHTML = s;
  return el;
};

describe("charify", () => {
  it("parte en letras sin cambiar el texto y se saltea lo que no se ve", () => {
    const el = html('Hago <span class="sr-only">webs</span><span>sitios web</span><span data-rot-zap>x</span><span data-rot-ghost>y</span>');
    const chars = charify(el);
    expect(el.textContent).toBe("Hago webssitios webxy");
    expect(chars.map((c) => c.textContent).join("")).toBe("Hagositiosweb");
    expect(el.querySelector(".sr-only")!.children).toHaveLength(0);
  });

  it("solo parte el texto nuevo si se llama otra vez", () => {
    const el = html("<span>ab</span><span>cd</span>");
    charify(el);
    el.lastElementChild!.textContent = "xyz";
    expect(charify(el).map((c) => c.textContent).join("")).toBe("abxyz");
    expect(el.querySelectorAll(".dc .dc")).toHaveLength(0);
  });
});

describe("starts", () => {
  it("van de izquierda a derecha dentro del tramo", () => {
    const at = starts(5, { delay: 100, spread: 400, hold: 0 }, () => 0);
    expect(at).toEqual([100, 170, 240, 310, 380]);
    const rnd = starts(5, { delay: 100, spread: 400, hold: 0 }, () => 0.999);
    rnd.forEach((t) => expect(t).toBeLessThanOrEqual(500));
  });
});

describe("decode", () => {
  it("sin animación, cada letra queda en su estado final", () => {
    const chars = charify(html("hola"));
    decode(chars, "out", { spread: 100, hold: 50, instant: true });
    expect(chars.every((c) => c.classList.contains("dc-h"))).toBe(true);
    decode(chars, "in", { spread: 100, hold: 50, instant: true });
    expect(chars.some((c) => c.classList.contains("dc-h") || c.classList.contains("dc-s"))).toBe(false);
  });
});
