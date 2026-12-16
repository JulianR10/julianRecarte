import { describe, it, expect } from "vitest";
import { scrollDuration } from "@scripts/screens";

describe("scrollDuration", () => {
  it("no recorre si el sitio entra entero", () => {
    expect(scrollDuration(0)).toBe(0);
    expect(scrollDuration(-20)).toBe(0);
  });
  it("acota lo corto y lo largo", () => {
    expect(scrollDuration(100)).toBe(3000);
    expect(scrollDuration(1500)).toBe(6000);
    expect(scrollDuration(10000)).toBe(14000);
  });
});
