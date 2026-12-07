// Flechas dibujadas en una grilla de píxeles (→ 7×5, ↗ 7×7), a 2px por píxel y con
// shape-rendering="crispEdges". Un solo dibujo para Button.astro y los links de /v2.
export const pixelArrow = (external: boolean) =>
  external
    ? { box: "0 0 7 7", w: 14, h: 14, d: "M2 0h5v1H2zM6 1h1v4H6zM5 1h1v1H5zM4 2h1v1H4zM3 3h1v1H3zM2 4h1v1H2zM1 5h1v1H1zM0 6h1v1H0z" }
    : { box: "0 0 7 5", w: 14, h: 10, d: "M4 0h1v5H4zM5 1h1v3H5zM0 2h7v1H0z" };
