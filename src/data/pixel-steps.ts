import sharp from "sharp";

/**
 * Versiones diminutas de una imagen, como data URI, de la más gruesa a la más fina. Estiradas
 * con `image-rendering: pixelated` se ven como pixel art: el retrato del hero (v2/HeroStage.astro)
 * aparece por cuadros hasta quedar nítido. Van inline (unos pocos KB) para que estén desde el
 * primer pintado; la CSP ya permite `img-src data:`. `file` es relativo a la raíz del proyecto.
 */
export const pixelSteps = (file: string, widths: number[]) =>
  Promise.all(
    widths.map(async (w) => {
      const buf = await sharp(`${process.cwd()}/${file}`).resize(w).webp({ quality: 70, alphaQuality: 80 }).toBuffer();
      return `data:image/webp;base64,${buf.toString("base64")}`;
    }),
  );
