// Portfolio v2 › cada obra es una sola forma (v2/Portfolio.astro): la pantalla ocupa su parte de
// borde a borde, sin marco, y donde empieza la ficha la misma superficie crece para envolver el
// texto, con curvas cóncavas en la unión. Un rectángulo con border-radius no puede hacerlo: el
// contorno es un <path> SVG detrás de la obra (lleva el fondo, el borde y la sombra), redibujado
// cuando cambia el tamaño. Sin JS queda el panel de siempre (.work sin .is-shaped).

/** Radio de las esquinas de afuera (px): el mismo que la pantalla en CSS (Portfolio.astro › --shape-r). */
const R = 20;
/** Radio de las curvas cóncavas de la unión: se achica si el escalón es más bajo. */
const RJ = 18;
/** Cubica que aproxima un cuarto de círculo: así la esquina coincide con el border-radius de la pantalla. */
const K = 0.5523;

type Pt = [number, number];

/**
 * Contorno de dos rectángulos pegados sobre un eje: `a` = [0, m] × [a0, a1] (la pantalla) y
 * `b` = [m, L] × [b0, b1] (la ficha). u = eje en que se suceden, v = el transversal.
 * Devuelve los vértices en orden y el radio de cada uno.
 */
export function outline(m: number, L: number, a0: number, a1: number, b0: number, b1: number): [Pt, number][] {
  const pts: [Pt, number][] = [
    [[0, a0], R],
    [[m, a0], RJ],
    [[m, b0], RJ],
    [[L, b0], R],
    [[L, b1], R],
    [[m, b1], RJ],
    [[m, a1], RJ],
    [[0, a1], R],
  ];
  // Si los dos tienen el mismo alto en un lado, la unión es recta: sin vértices repetidos.
  return pts.filter(([p], i) => {
    const [q] = pts[(i + 1) % pts.length];
    return Math.abs(p[0] - q[0]) > 0.5 || Math.abs(p[1] - q[1]) > 0.5;
  });
}

/** Path SVG de un polígono con esquinas redondeadas (cada radio, como mucho la mitad de sus lados). */
export function roundedPath(pts: [Pt, number][], swap = false): string {
  const xy = ([u, v]: Pt) => (swap ? `${+v.toFixed(2)} ${+u.toFixed(2)}` : `${+u.toFixed(2)} ${+v.toFixed(2)}`);
  const n = pts.length;
  const toward = (from: Pt, to: Pt, d: number): Pt => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    return [from[0] + ((to[0] - from[0]) * d) / len, from[1] + ((to[1] - from[1]) * d) / len];
  };
  let d = "";
  pts.forEach(([c, r], i) => {
    const prev = pts[(i - 1 + n) % n][0];
    const next = pts[(i + 1) % n][0];
    const rr = Math.min(r, Math.hypot(c[0] - prev[0], c[1] - prev[1]) / 2, Math.hypot(c[0] - next[0], c[1] - next[1]) / 2);
    const p1 = toward(c, prev, rr);
    const p2 = toward(c, next, rr);
    d += `${i === 0 ? "M" : "L"}${xy(p1)}C${xy(toward(p1, c, rr * K))} ${xy(toward(p2, c, rr * K))} ${xy(p2)}`;
  });
  return `${d}Z`;
}

function draw(work: HTMLElement): void {
  const screen = work.querySelector<HTMLElement>("[data-screen]");
  const body = work.querySelector<HTMLElement>("[data-shape-body]");
  const path = work.querySelector<SVGPathElement>("[data-shape-path]");
  if (!screen || !body || !path) return;
  const W = work.offsetWidth;
  const H = work.offsetHeight;
  // La ficha a la derecha de la pantalla (destacada en escritorio) o debajo (el resto).
  const row = body.offsetLeft >= screen.offsetLeft + screen.offsetWidth - 1;
  const [m, L, a0, a1, b1] = row
    ? [screen.offsetLeft + screen.offsetWidth, W, screen.offsetTop, screen.offsetTop + screen.offsetHeight, H]
    : [screen.offsetTop + screen.offsetHeight, H, screen.offsetLeft, screen.offsetLeft + screen.offsetWidth, W];
  path.ownerSVGElement!.setAttribute("viewBox", `0 0 ${W} ${H}`);
  path.setAttribute("d", roundedPath(outline(m, L, a0, a1, 0, b1), !row));
  work.classList.add("is-shaped");
}

export function workShapes(section: HTMLElement): () => void {
  const works = [...section.querySelectorAll<HTMLElement>("[data-shape]")];
  const ro = new ResizeObserver((entries) => entries.forEach((e) => draw(e.target as HTMLElement)));
  works.forEach((w) => ro.observe(w));
  return () => ro.disconnect();
}
