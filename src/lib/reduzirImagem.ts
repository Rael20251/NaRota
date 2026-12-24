/**
 * Reduz a foto no próprio celular (JPEG) antes de enviar: sobe rápido e gasta pouco dado.
 * Só roda no navegador.
 */
export async function reduzirImagem(arquivo: File, lado = 1280, maxBytes = 900 * 1024): Promise<Blob> {
  const img = await createImageBitmap(arquivo);
  const escala = Math.min(1, lado / Math.max(img.width, img.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(img.width * escala);
  tela.height = Math.round(img.height * escala);
  const c = tela.getContext("2d")!;
  // JPEG não tem transparência: sem o fundo branco, um logo em PNG ficaria com fundo preto.
  c.fillStyle = "#fff";
  c.fillRect(0, 0, tela.width, tela.height);
  c.drawImage(img, 0, 0, tela.width, tela.height);
  for (const q of [0.82, 0.7, 0.55]) {
    const b = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", q));
    if (b && b.size < maxBytes) return b;
  }
  throw new Error("grande");
}
