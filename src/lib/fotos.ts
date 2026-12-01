/** Fotos dos trabalhos ficam no bucket público "fotos" do Supabase Storage. */
export const MAX_FOTOS = 6;
export const MAX_BYTES_FOTO = 1024 * 1024;

export function urlFoto(caminho: string) {
  if (/^https?:\/\//.test(caminho) || caminho.startsWith("/")) return caminho;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/fotos/${caminho}`;
}

/** Confere pelos primeiros bytes se é mesmo JPEG ou WebP (não confia só no tipo informado). */
export function tipoDaImagem(b: Uint8Array): "image/jpeg" | "image/webp" | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

/** Foto do documento e selfie da verificação nível 2: um pouco maiores, para dar para ler o documento. */
export const MAX_BYTES_DOCUMENTO = 1900 * 1024;
