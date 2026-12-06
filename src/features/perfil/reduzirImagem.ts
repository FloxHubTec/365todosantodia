/**
 * Recorta a foto no centro e reduz para 384 px, em JPEG. Mantém o arquivo pequeno para
 * guardar no aparelho (Fase 1) e enviar ao Supabase Storage (Fase 2).
 */
export const LADO_FOTO = 384;
export const TAMANHO_MAXIMO_BYTES = 15 * 1024 * 1024;

export async function reduzirImagem(arquivo: Blob): Promise<string> {
  const imagem = await createImageBitmap(arquivo);
  const lado = Math.min(imagem.width, imagem.height);
  const canvas = document.createElement('canvas');
  canvas.width = LADO_FOTO;
  canvas.height = LADO_FOTO;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível');
  ctx.drawImage(imagem, (imagem.width - lado) / 2, (imagem.height - lado) / 2, lado, lado, 0, 0, LADO_FOTO, LADO_FOTO);
  imagem.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
