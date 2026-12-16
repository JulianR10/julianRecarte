import { describe, it, expect } from "vitest";
import { cellSize, samplePixels } from "@scripts/pixel-portrait";

describe("cellSize", () => {
  it("~110 columnas, entre 4 y 9 px", () => {
    expect(cellSize(200)).toBe(4);
    expect(cellSize(660)).toBe(6);
    expect(cellSize(2000)).toBe(9);
  });
});

describe("samplePixels", () => {
  it("toma solo los opacos, con su casa en la grilla, y agrupa por color", () => {
    // 2×2: rojo opaco, transparente, rojo casi igual opaco, azul opaco
    const data = new Uint8ClampedArray([250, 0, 0, 255, 0, 0, 0, 0, 245, 3, 2, 255, 0, 0, 250, 200]);
    const px = samplePixels(data, 2, 2, 5);
    expect([...px.hx]).toEqual([0, 0, 5]);
    expect([...px.hy]).toEqual([0, 5, 5]);
    expect(px.buckets).toHaveLength(2);
    expect(px.buckets.find(([, idx]) => idx.length === 2)?.[1]).toEqual([0, 1]);
  });
});
