import type { ImageMetadata } from "astro";
import { pixelSteps } from "@data/pixel-steps";

// Captura de página completa de cada sitio (1280 de ancho), por slug. Se sacan con Playwright
// (docs/v2.md › Portfolio): al cambiar un sitio, volver a sacarla.
const files = import.meta.glob<{ default: ImageMetadata }>("../assets/images/screens/*.webp", { eager: true });

export const screenOf = (slug: string) => files[`../assets/images/screens/${slug}.webp`]?.default;

/** Los cuadros del encendido: la captura en 8, 16, 32 y 64 pixeles de ancho (se ve solo el tope). */
export const screenFrames = (slug: string) => pixelSteps(`src/assets/images/screens/${slug}.webp`, [8, 16, 32, 64]);
