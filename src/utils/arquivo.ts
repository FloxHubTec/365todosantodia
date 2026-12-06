/**
 * Salva um arquivo gerado no próprio aparelho (exportação pessoal). Nada sai para a internet:
 * o navegador cria o arquivo a partir da memória e oferece para baixar.
 */
export function salvarNoAparelho(nome: string, conteudo: string, tipo: string): void {
  const url = URL.createObjectURL(new Blob([conteudo], { type: `${tipo};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
