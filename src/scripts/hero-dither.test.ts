import { describe, it, expect } from "vitest";
import { hexToRgb } from "./hero-dither";

describe("hexToRgb", () => {
  it("convierte el hex de una variable CSS (con espacios) a 0–1", () => {
    expect(hexToRgb(" #FF5C2B")).toEqual([1, 92 / 255, 43 / 255]);
  });
});
