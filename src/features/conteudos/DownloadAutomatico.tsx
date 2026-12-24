import { useEffect, useRef, useState } from 'react';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { usePreferenciasDownload } from '@/features/perfil/preferencias';
import { previaAtiva } from '@/services/previa';
import { PLANO_GRATIS } from '@/utils/acessoInstitucional';
import type { Conteudo } from '@/types';
import { decidirDownloadAutomatico, TEXTO_SEM_DOWNLOAD, type MotivoSemDownload } from '@/utils/downloadAutomatico';

/** Motivos que valem um aviso: a pessoa ligou a opção e precisa saber por que não baixou. */
const AVISAR: MotivoSemDownload[] = ['sem_wifi', 'conexao_desconhecida', 'pouco_espaco'];

function tipoConexao(): string | null {
  const c = (navigator as Navigator & { connection?: { type?: string } }).connection;
  return c && typeof c.type === 'string' ? c.type : null;
}

async function espacoLivre(): Promise<number | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e && typeof e.quota === 'number' && typeof e.usage === 'number' ? e.quota - e.usage : null;
  } catch {
    return null;
  }
}

/**
 * Download automático do áudio do dia (PROMPT 15, seções 13 e 14). Roda com o aplicativo aberto,
 * uma vez por conteúdo e por volta da conexão. Nunca na prévia da equipe nem na sessão de suporte.
 */
export function DownloadAutomaticoDoDia({ conteudo }: { conteudo: Conteudo | null }) {
  const { titularId, suporte, planoAcesso } = useSessao();
  const [prefs] = usePreferenciasDownload(titularId ?? 'sem-conta');
  const { estado } = useConexao();
  const biblioteca = useBibliotecaPessoal();
  const [motivo, setMotivo] = useState<MotivoSemDownload | null>(null);
  const tentado = useRef<string | null>(null);
  const jaBaixado = conteudo ? biblioteca.downloads.get(conteudo.id)?.situacao === 'concluido' || biblioteca.arquivoLocal(conteudo.id) !== null : false;
  const chave = `${conteudo?.id ?? ''}:${estado}`;

  useEffect(() => {
    if (!biblioteca.carregado || tentado.current === chave) return;
    tentado.current = chave;
    let ativo = true;
    void espacoLivre().then((livre) => {
      if (!ativo) return;
      const decisao = decidirDownloadAutomatico({
        preferencias: prefs,
        conteudo: conteudo ? { id: conteudo.id, permiteDownload: conteudo.permiteDownload && planoAcesso !== PLANO_GRATIS, arquivoUrl: conteudo.arquivoUrl } : null,
        jaBaixado,
        online: estado === 'online',
        tipoConexao: tipoConexao(),
        espacoLivre: livre,
        somenteLeitura: suporte !== null || previaAtiva(),
      });
      setMotivo(decisao.motivo);
      if (decisao.baixar && conteudo) void biblioteca.baixar(conteudo);
    });
    return () => {
      ativo = false;
    };
  }, [chave, biblioteca, conteudo, estado, jaBaixado, prefs, suporte, planoAcesso]);

  if (!motivo || !AVISAR.includes(motivo)) return null;
  return (
    <p role="status" className="text-apoio text-texto-secundario">
      {TEXTO_SEM_DOWNLOAD[motivo]}
    </p>
  );
}
