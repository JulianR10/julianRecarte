import { describe, expect, it } from "vitest";
import { outline, roundedPath } from "./work-shape";

describe("outline", () => {
  it("une la pantalla y la ficha más alta con 8 vértices", () => {
    expect(outline(100, 200, 20, 80, 0, 100).map(([p]) => p)).toEqual([
      [0, 20], [100, 20], [100, 0], [200, 0], [200, 100], [100, 100], [100, 80], [0, 80],
    ]);
  });

  it("si tienen el mismo alto, la unión es recta (sin vértices repetidos)", () => {
    expect(outline(100, 200, 0, 100, 0, 100)).toHaveLength(6);
  });
});

describe("roundedPath", () => {
  it("cierra el contorno y achica el radio en un escalón bajo", () => {
    const d = roundedPath(outline(100, 200, 4, 96, 0, 100));
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    // Escalón de 4px: la curva de la unión no puede pasar de 2px.
    expect(d).toContain("L98 4C");
  });

  it("swap cambia los ejes (la ficha debajo de la pantalla)", () => {
    const pts = outline(100, 200, 20, 80, 0, 100);
    const [x, y] = roundedPath(pts).match(/^M(\S+) (\S+)C/)!.slice(1);
    expect(roundedPath(pts, true).startsWith(`M${y} ${x}C`)).toBe(true);
  });
});
