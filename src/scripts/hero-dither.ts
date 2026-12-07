// Fondo del hero de /v2: un halo en dither (pixeles de 4px, matriz de Bayer 4×4) que sigue al
// mouse. WebGL a mano, sin librerías (~2 KB). Solo dibuja cuando el mouse se mueve y hasta que el
// halo llega a su lugar: nada se anima solo. Lo carga v2-stages.ts › hero en un momento ocioso, solo
// con puntero fino y sin movimiento reducido (lo chequea el hero), y acá: sin ahorro de datos y en
// equipos con margen.

const CELL = 4; // px de pantalla por pixel del dither
const RADIUS = 260; // px de pantalla

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `
precision mediump float;
uniform vec2 uMouse;
uniform float uRadius;
uniform float uStrength;
uniform vec4 uColor;
float bayer2(vec2 a) { return mod(2.0 * a.x + 3.0 * a.y, 4.0); }
float bayer4(vec2 p) {
  vec2 a = mod(p, 2.0);
  vec2 b = mod(floor(p / 2.0), 2.0);
  return (4.0 * bayer2(a) + bayer2(b) + 0.5) / 16.0;
}
void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  float d = distance(cell, uMouse) / uRadius;
  float k = (1.0 - smoothstep(0.0, 1.0, d)) * uStrength;
  if (k <= bayer4(cell)) discard;
  gl_FragColor = uColor;
}`;

export const canRun = () =>
  !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData &&
  ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) >= 4 &&
  (navigator.hardwareConcurrency ?? 4) >= 4;

/** "#FF5C2B" → [r, g, b] en 0–1. */
export const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.trim().replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export function heroDither(host: HTMLElement, before: Element | null): () => void {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "absolute inset-0 w-full h-full pointer-events-none";
  canvas.style.imageRendering = "pixelated";
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) return () => {};
  host.insertBefore(canvas, before);

  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    canvas.remove();
    return () => {};
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uMouse = gl.getUniformLocation(prog, "uMouse");
  const uRadius = gl.getUniformLocation(prog, "uRadius");
  const uStrength = gl.getUniformLocation(prog, "uStrength");
  const uColor = gl.getUniformLocation(prog, "uColor");

  // Estado: el halo (cur) persigue al mouse (target) con un lerp por cuadro.
  const cur = { x: 0, y: 0, s: 0 };
  const target = { x: 0, y: 0, s: 0 };
  let raf = 0;
  let visible = true;
  let rect = canvas.getBoundingClientRect();

  let dark: boolean | undefined;
  const color = () => {
    const isDark = document.documentElement.classList.contains("dark");
    if (isDark === dark) return false;
    dark = isDark;
    const css = getComputedStyle(document.documentElement);
    const [r, g, b] = hexToRgb(css.getPropertyValue(dark ? "--clr-accent-orange" : "--clr-accent-pastel") || "#FFB088");
    gl.uniform4f(uColor, r, g, b, dark ? 0.16 : 0.45);
    return true;
  };

  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (cur.s < 0.01) return;
    gl.uniform2f(uMouse, cur.x / CELL, (rect.height - cur.y) / CELL);
    gl.uniform1f(uRadius, RADIUS / CELL);
    gl.uniform1f(uStrength, cur.s);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = () => {
    cur.x += (target.x - cur.x) * 0.14;
    cur.y += (target.y - cur.y) * 0.14;
    cur.s += (target.s - cur.s) * 0.1;
    draw();
    const settled = Math.abs(target.x - cur.x) < 0.5 && Math.abs(target.y - cur.y) < 0.5 && Math.abs(target.s - cur.s) < 0.005;
    raf = settled ? 0 : requestAnimationFrame(tick);
  };
  const kick = () => {
    if (!raf && visible) raf = requestAnimationFrame(tick);
  };

  const resize = () => {
    rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width / CELL));
    canvas.height = Math.max(1, Math.round(rect.height / CELL));
    color();
    draw();
  };

  const onMove = (e: PointerEvent) => {
    const first = target.s === 0 && cur.s < 0.01;
    target.x = e.clientX - rect.left;
    target.y = e.clientY - rect.top;
    target.s = 1;
    if (first) {
      cur.x = target.x; // el halo nace donde está el mouse, no viaja desde una esquina
      cur.y = target.y;
    }
    kick();
  };
  const onLeave = () => {
    target.s = 0;
    kick();
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(canvas);
  // Solo el cambio de tema: Lenis también toca las clases de <html> en cada gesto de scroll.
  const mo = new MutationObserver(() => color() && draw());
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  resize();

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    mo.disconnect();
    window.removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
}
