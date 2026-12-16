// Retrato del hero de /v2. Lo comparten <Image> (v2/HeroStage.astro) y el preload
// (pages/[lang]/v2.astro): si difieren, el navegador baja la imagen dos veces.
//
// Desde tablet el retrato mide min(150svh, 130vw) de alto (HeroStage.astro › .portrait) y la foto
// es 1024×1537 (≈ 0.666 de ancho por alto): ~100vh de ancho. En celular solo se ve el avatar
// (4rem de círculo, la foto a 3.2 veces: ~140px de ancho); el retrato grande (oculto) y el avatar
// usan este mismo srcset y sizes, así eligen el mismo archivo y se baja una sola vez.

export const V2_HERO_WIDTHS = [480, 640, 800, 1024];

export const V2_HERO_SIZES = "(min-width: 768px) 107vh, 150px";
