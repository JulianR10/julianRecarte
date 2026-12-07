// Retrato del hero de /v2. Lo comparten <Image> (v2/HeroStage.astro) y el preload
// (pages/[lang]/v2.astro): si difieren, el navegador baja la imagen dos veces.
//
// El retrato mide min(130svh, 240vw) de alto en celular y min(160svh, 200vw) desde tablet
// (HeroStage.astro › .portrait), y la foto es 1024×1537 (≈ 0.666 de ancho por alto):
// en celular ocupa ~190vw de ancho; desde tablet, ~107vh.

export const V2_HERO_WIDTHS = [480, 640, 800, 1024];

export const V2_HERO_SIZES = "(min-width: 768px) 107vh, 190vw";
