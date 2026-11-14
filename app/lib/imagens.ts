// Otimiza as fotos NO CELULAR/COMPUTADOR de quem envia, antes do upload:
// - reduz para no máximo 1600 px (foto) e 600 px (miniatura)
// - converte para WebP (≈150–300 KB por foto em vez de 3–8 MB)
// - remove dados ocultos da câmera (EXIF, incluindo localização GPS) — LGPD
// Assim 1 GB do Supabase Free comporta milhares de fotos e o servidor não gasta CPU.

export type FotoOtimizada = {
  grande: Blob;
  mini: Blob;
  extensao: "webp" | "jpg";
  largura: number;
  altura: number;
};

const LIMITE_ORIGINAL = 30 * 1024 * 1024;

export async function otimizarFoto(arquivo: File): Promise<FotoOtimizada> {
  if (!arquivo.type.startsWith("image/")) throw new Error(`"${arquivo.name}" não é uma imagem.`);
  if (arquivo.size > LIMITE_ORIGINAL) throw new Error(`"${arquivo.name}" passa de 30 MB.`);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`Não consegui abrir "${arquivo.name}". Envie em JPG ou PNG.`);
  }
  try {
    const grande = await reduzir(bitmap, 1600, 0.82);
    const mini = await reduzir(bitmap, 600, 0.72, grande.tipo);
    return {
      grande: grande.blob,
      mini: mini.blob,
      extensao: grande.tipo === "image/webp" ? "webp" : "jpg",
      largura: grande.largura,
      altura: grande.altura,
    };
  } finally {
    bitmap.close();
  }
}

type Reduzida = { blob: Blob; largura: number; altura: number; tipo: "image/webp" | "image/jpeg" };

async function reduzir(
  bitmap: ImageBitmap,
  ladoMaximo: number,
  qualidade: number,
  tipoForcado?: Reduzida["tipo"],
): Promise<Reduzida> {
  const escala = Math.min(1, ladoMaximo / Math.max(bitmap.width, bitmap.height));
  const largura = Math.round(bitmap.width * escala);
  const altura = Math.round(bitmap.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Seu navegador não permitiu processar a imagem.");
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(bitmap, 0, 0, largura, altura);

  const gerar = (tipo: Reduzida["tipo"]) =>
    new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, qualidade));

  if (tipoForcado !== "image/jpeg") {
    const webp = await gerar("image/webp");
    // Navegadores antigos ignoram WebP e devolvem PNG: nesse caso usamos JPEG.
    if (webp && webp.type === "image/webp") return { blob: webp, largura, altura, tipo: "image/webp" };
  }
  const jpeg = await gerar("image/jpeg");
  if (!jpeg) throw new Error("Falha ao converter a imagem.");
  return { blob: jpeg, largura, altura, tipo: "image/jpeg" };
}
