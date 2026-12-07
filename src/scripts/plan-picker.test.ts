import { describe, it, expect } from "vitest";
import { pickLevel, pickMessage } from "./plan-picker";

describe("plan picker", () => {
  it("elige el plan más alto que pide alguna opción", () => {
    expect(pickLevel([])).toBe(-1);
    expect(pickLevel([0, 2, 1])).toBe(2);
  });
  it("arma el mensaje con el plan y lo marcado", () => {
    expect(pickMessage("Hola!", "Me interesa:", "Landing", "Necesito:", ["Que me contacten", "Una galería"])).toBe(
      "Hola! Me interesa: Landing. Necesito: que me contacten, una galería.",
    );
  });
});
