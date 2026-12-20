/**
 * Endereço do arquivo de um conteúdo pronto para tocar ou abrir. Arquivos da pasta
 * protegida recebem um link temporário do servidor; os demais seguem como estão.
 */
import { useEffect, useState } from 'react';
import { enderecoDireto, origemDoArquivo } from '@/services/conteudos';

export type OrigemArquivo = { situacao: 'pronto'; url: string | null } | { situacao: 'carregando' | 'erro'; url: null };

export function useOrigemArquivo(conteudoId: string | null | undefined, url: string | null | undefined): OrigemArquivo {
  const imediato = !url || !conteudoId || enderecoDireto(url);
  const chave = `${conteudoId ?? ''}|${url ?? ''}`;
  const [resolvido, setResolvido] = useState<{ chave: string; estado: OrigemArquivo } | null>(null);

  useEffect(() => {
    if (imediato) return;
    let ativo = true;
    origemDoArquivo(conteudoId, url).then(
      (link) => ativo && setResolvido({ chave, estado: { situacao: 'pronto', url: link } }),
      () => ativo && setResolvido({ chave, estado: { situacao: 'erro', url: null } }),
    );
    return () => {
      ativo = false;
    };
  }, [chave, conteudoId, url, imediato]);

  if (imediato) return { situacao: 'pronto', url: url ?? null };
  return resolvido?.chave === chave ? resolvido.estado : { situacao: 'carregando', url: null };
}
