import { describe, it, expect } from "vitest";
import { formatLoad } from "./load-time";

describe("formatLoad", () => {
  it("muestra milisegundos por debajo de un segundo", () => {
    expect(formatLoad(342.6, "es")).toBe("343 ms");
    expect(formatLoad(0.2, "es")).toBe("1 ms");
  });
  it("muestra segundos con un decimal, en el formato del idioma", () => {
    expect(formatLoad(1240, "es")).toBe("1,2 s");
    expect(formatLoad(1240, "en")).toBe("1.2 s");
  });
});
