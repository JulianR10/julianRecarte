// Retrato de píxeles del hero v2 (v2-stages.ts › hero). La foto real queda quieta y nítida; cuando
// algo la mueve, un <canvas> la reemplaza por una grilla de píxeles con física de resorte:
//   - el dedo o el mouse los aparta como arena (un toque los hace saltar) y vuelven a su lugar;
//   - al empezar a scrollear se desintegra (los píxeles salen volando y se achican) y al volver
//     arriba se rearma desde donde quedaron;
//   - una vez al cargar, un barrido automático cruza la cara para mostrar que está viva.
// El loop corre solo mientras algo se mueve; quieto, vuelve la foto y el canvas se apaga.
// Movimiento reducido: no se crea (queda la salida con desenfoque del CSS).

export type Pixels = {
  /** Posición de casa (px CSS) de cada píxel visible. */
  hx: Float32Array;
  hy: Float32Array;
  /** Índices de píxeles agrupados por color (cuantizado): un fillStyle por grupo al dibujar. */
  buckets: [string, number[]][];
};

/** Lado de cada píxel según el ancho del retrato: ~110 columnas, entre 4 y 9 px. */
export const cellSize = (w: number) => Math.min(9, Math.max(4, Math.round(w / 110)));

/**
 * Grilla de píxeles a partir de la foto reducida a cols×rows (RGBA). Solo los opacos (la foto es
 * un recorte sin fondo). El color se cuantiza a 16 niveles por canal para agrupar los dibujos.
 */
export function samplePixels(data: Uint8ClampedArray, cols: number, rows: number, cell: number): Pixels {
  const hx: number[] = [];
  const hy: number[] = [];
  const groups = new Map<string, number[]>();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const o = (r * cols + c) * 4;
      if (data[o + 3] < 140) continue;
      const q = (v: number) => (v & 0xf0) | 0x08;
      const key = `rgb(${q(data[o])},${q(data[o + 1])},${q(data[o + 2])})`;
      const i = hx.length;
      hx.push(c * cell);
      hy.push(r * cell);
      const g = groups.get(key);
      if (g) g.push(i);
      else groups.set(key, [i]);
    }
  }
  return { hx: Float32Array.from(hx), hy: Float32Array.from(hy), buckets: [...groups] };
}

type Mode = "rest" | "out" | "in";

export type PixelPortrait = { burst: (out: boolean, instant?: boolean) => void; demo: () => void; stop: () => void };

export function pixelPortrait(img: HTMLImageElement, host: HTMLElement, area: HTMLElement): PixelPortrait {
  const canvas = document.createElement("canvas");
  canvas.className = "px-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;
  const dpr = Math.min(2, window.devicePixelRatio || 1);

  let w = 0, h = 0, cell = 4, radius = 60;
  let px: Pixels = { hx: new Float32Array(), hy: new Float32Array(), buckets: [] };
  let x = new Float32Array(), y = new Float32Array(), vx = new Float32Array(), vy = new Float32Array();
  // Desvío propio de cada píxel (-1..1): al apartarse no se mueven en bloque, se desparraman como arena.
  let jit = new Float32Array();
  let size = new Float32Array(), delay = new Float32Array();
  let mode: Mode = "rest";
  let gone = false; // desintegrado del todo (fuera de pantalla)
  let pointer: { x: number; y: number } | null = null;
  let sweep: { t: number } | null = null;
  let raf = 0, last = 0, frames = 0;

  const build = () => {
    w = img.offsetWidth;
    h = img.offsetHeight;
    if (!w || !h) return;
    cell = cellSize(w);
    radius = Math.max(90, w * 0.22);
    const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
    const off = document.createElement("canvas");
    off.width = cols;
    off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true })!;
    octx.drawImage(img, 0, 0, cols, rows);
    px = samplePixels(octx.getImageData(0, 0, cols, rows).data, cols, rows, cell);
    const n = px.hx.length;
    x = px.hx.slice(); y = px.hy.slice();
    vx = new Float32Array(n); vy = new Float32Array(n);
    jit = Float32Array.from({ length: n }, () => Math.random() * 2 - 1);
    size = new Float32Array(n).fill(gone ? 0 : cell);
    delay = new Float32Array(n);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  };

  const show = (on: boolean) => host.classList.toggle("is-px", on);

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const [color, idx] of px.buckets) {
      ctx.fillStyle = color;
      for (const i of idx) if (size[i] > 0.2) ctx.fillRect(x[i], y[i], size[i] + 0.35, size[i] + 0.35);
    }
  };

  const step = (now: number) => {
    const dt = Math.min(3, Math.max(0.5, (now - last) / 16.67));
    last = now;
    frames += dt;
    const n = px.hx.length;
    let moving = false;

    // Barrido de muestra: un puntero virtual cruza la cara de izquierda a derecha.
    let p = pointer;
    if (sweep) {
      sweep.t += dt / 80;
      if (sweep.t >= 1) sweep = null;
      else p = { x: w * (-0.1 + sweep.t * 1.2), y: h * (0.3 + Math.sin(sweep.t * Math.PI) * 0.05) };
    }

    for (let i = 0; i < n; i++) {
      if (mode === "out") {
        if (delay[i] > 0) { delay[i] -= dt; moving = true; continue; }
        x[i] += vx[i] * dt;
        y[i] += vy[i] * dt;
        vx[i] *= Math.pow(0.985, dt);
        vy[i] *= Math.pow(0.985, dt);
        size[i] *= Math.pow(0.955, dt);
        if (size[i] > 0.2) moving = true;
        continue;
      }
      if (mode === "in" && delay[i] > 0) { delay[i] -= dt; moving = true; continue; }
      // Vuelta lenta y con un rebote leve: se nota que se fueron y que vuelven.
      const k = mode === "in" ? 0.07 : 0.022;
      const damp = Math.pow(mode === "in" ? 0.82 : 0.9, dt);
      let ax = (px.hx[i] - x[i]) * k;
      let ay = (px.hy[i] - y[i]) * k;
      if (p && mode === "rest") {
        const dx = x[i] - p.x, dy = y[i] - p.y;
        const d = Math.hypot(dx, dy);
        if (d < radius && d > 0.01) {
          const f = (1 - d / radius) ** 2 * 5;
          const j = jit[i] * 0.6; // giro propio: cada uno sale con su ángulo
          ax += ((dx - dy * j) / d) * f;
          ay += ((dy + dx * j) / d) * f;
        }
      }
      vx[i] = (vx[i] + ax * dt) * damp;
      vy[i] = (vy[i] + ay * dt) * damp;
      x[i] += vx[i] * dt;
      y[i] += vy[i] * dt;
      if (size[i] < cell) size[i] = Math.min(cell, size[i] + 0.25 * dt);
      if (!moving && (Math.abs(px.hx[i] - x[i]) > 0.3 || Math.abs(px.hy[i] - y[i]) > 0.3 || Math.abs(vx[i]) > 0.05 || size[i] < cell)) moving = true;
    }
    draw();

    if (mode === "out" && (!moving || frames > 100)) {
      gone = true;
      size.fill(0);
      draw();
      raf = 0;
      return;
    }
    if (!moving && !p) {
      // Quieto en casa: vuelve la foto.
      mode = "rest";
      show(false);
      raf = 0;
      return;
    }
    if (mode === "in" && !moving) mode = "rest";
    raf = requestAnimationFrame(step);
  };

  const wake = () => {
    if (!w) build();
    if (!w) return;
    show(true);
    if (!raf) {
      last = performance.now();
      frames = 0;
      raf = requestAnimationFrame(step);
    }
  };

  // Coordenadas del puntero en el sistema del retrato (el rect incluye la escala del scroll).
  const local = (cx: number, cy: number) => {
    const r = canvas.getBoundingClientRect();
    const sx = w / (r.width || w), sy = h / (r.height || h);
    return { x: (cx - r.left) * sx, y: (cy - r.top) * sy };
  };
  const inside = (pt: { x: number; y: number }) => pt.x > -radius && pt.x < w + radius && pt.y > -radius && pt.y < h + radius;

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || mode !== "rest" || gone) return;
    const pt = local(e.clientX, e.clientY);
    pointer = inside(pt) ? pt : null;
    if (pointer) wake();
  };
  const onLeave = () => (pointer = null);
  // Táctil: el toque hace saltar los píxeles de alrededor; arrastrando, el dedo los aparta.
  const onTouchStart = (e: TouchEvent) => {
    if (mode !== "rest" || gone) return;
    const t = e.touches[0];
    const pt = local(t.clientX, t.clientY);
    if (!inside(pt)) return;
    wake();
    for (let i = 0; i < px.hx.length; i++) {
      const dx = x[i] - pt.x, dy = y[i] - pt.y;
      const d = Math.hypot(dx, dy);
      if (d < radius * 1.6 && d > 0.01) {
        const f = (1 - d / (radius * 1.6)) * (14 + jit[i] * 6);
        const j = jit[i] * 0.5;
        vx[i] += ((dx - dy * j) / d) * f;
        vy[i] += ((dy + dx * j) / d) * f;
      }
    }
    pointer = pt;
  };
  const onTouchMove = (e: TouchEvent) => {
    if (!pointer || mode !== "rest") return;
    const t = e.touches[0];
    pointer = local(t.clientX, t.clientY);
  };
  const onTouchEnd = () => (pointer = null);

  area.addEventListener("pointermove", onMove, { passive: true });
  area.addEventListener("pointerleave", onLeave);
  area.addEventListener("touchstart", onTouchStart, { passive: true });
  area.addEventListener("touchmove", onTouchMove, { passive: true });
  area.addEventListener("touchend", onTouchEnd);
  area.addEventListener("touchcancel", onTouchEnd);

  const ro = new ResizeObserver(() => {
    if (img.offsetWidth === w && img.offsetHeight === h) return;
    build();
    if (gone) draw();
  });
  ro.observe(img);

  return {
    burst(out, instant = false) {
      if (!w) build();
      if (!w) return;
      pointer = null;
      sweep = null;
      const n = px.hx.length;
      if (out) {
        if (instant) {
          gone = true;
          size.fill(0);
          show(true);
          draw();
          return;
        }
        mode = "out";
        // Salen desde el centro de la cara hacia afuera y un poco hacia arriba, escalonados.
        const cx = w / 2, cy = h * 0.35;
        for (let i = 0; i < n; i++) {
          const dx = x[i] - cx, dy = y[i] - cy;
          const d = Math.hypot(dx, dy) || 1;
          const sp = 3 + Math.random() * 9;
          vx[i] = (dx / d) * sp + (Math.random() - 0.5) * 2;
          vy[i] = (dy / d) * sp - Math.random() * 4;
          delay[i] = Math.random() * 14;
        }
      } else {
        mode = "in";
        for (let i = 0; i < n; i++) {
          if (gone || size[i] < 0.5) {
            // Vuelven desde afuera (por donde se fueron).
            x[i] = px.hx[i] + (Math.random() - 0.5) * w * 1.4;
            y[i] = px.hy[i] - h * (0.2 + Math.random() * 0.6);
            size[i] = cell * 0.4;
          }
          vx[i] = vy[i] = 0;
          delay[i] = Math.random() * 12;
        }
        gone = false;
      }
      wake();
    },
    demo() {
      if (mode !== "rest" || gone) return;
      sweep = { t: 0 };
      wake();
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", onLeave);
      area.removeEventListener("touchstart", onTouchStart);
      area.removeEventListener("touchmove", onTouchMove);
      area.removeEventListener("touchend", onTouchEnd);
      area.removeEventListener("touchcancel", onTouchEnd);
      show(false);
      canvas.remove();
    },
  };
}
