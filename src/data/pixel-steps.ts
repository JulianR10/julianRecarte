import sharp from "sharp";

/**
 * Versiones diminutas de una imagen, como data URI, de la más gruesa a la más fina. Estiradas
 * con `image-rendering: pixelated` se ven como pixel art: el retrato del hero (v2/HeroStage.astro)
 * y las pantallas del Portfolio aparecen por cuadros hasta quedar nítidos. Van inline (unos pocos KB) para
 * que estén desde el primer pintado; la CSP ya permite `img-src data:`. `file` es relativo a la raíz
 * del proyecto. Se calculan una vez por build (la misma foto sale en las páginas de los tres idiomas).
 */
const cache = new Map<string, Promise<string[]>>();

export const pixelSteps = (file: string, widths: number[]) => {
  const key = `${file}|${widths}`;
  if (!cache.has(key)) {
    const img = sharp(`${process.cwd()}/${file}`);
    cache.set(
      key,
      Promise.all(
        widths.map(async (w) => {
          const buf = await img.clone().resize(w).webp({ quality: 70, alphaQuality: 80 }).toBuffer();
          return `data:image/webp;base64,${buf.toString("base64")}`;
        }),
      ),
    );
  }
  return cache.get(key)!;
};
