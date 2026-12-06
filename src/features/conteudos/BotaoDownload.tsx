import { CircleAlert, CircleCheck, Download, Trash2, X } from 'lucide-react';
import { Botao } from '@/components/ui/Botao';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useConexao } from '@/contexts/ConexaoContext';
import type { Conteudo } from '@/types';

/**
 * Estados de download (DESIGN_SYSTEM seção 11). Só aparece para conteúdo com permissão
 * (RN-03.5). O arquivo é guardado de verdade neste aparelho; nada é simulado.
 */
export function BotaoDownload({ conteudo }: { conteudo: Conteudo }) {
  const { downloads, baixar, cancelarDownload, removerDoAparelho } = useBibliotecaPessoal();
  const { estado: conexao } = useConexao();
  if (!conteudo.permiteDownload || !conteudo.arquivoUrl) return null;
  const estado = downloads.get(conteudo.id);

  if (estado?.situacao === 'baixando') {
    const pct = estado.fracao === null ? null : Math.round(estado.fracao * 100);
    return (
      <div className="flex flex-wrap items-center gap-3" role="status">
        <span className="font-semibold numeros-tabulares">{pct === null ? 'Baixando...' : `Baixando... ${pct}%`}</span>
        <Botao variante="terciario" tamanho="compacto" icone={X} onClick={() => cancelarDownload(conteudo.id)}>
          Cancelar
        </Botao>
      </div>
    );
  }
  if (estado?.situacao === 'concluido') {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 font-semibold text-sucesso">
          <CircleCheck aria-hidden size={20} /> Disponível sem internet
        </span>
        <Botao variante="terciario" tamanho="compacto" icone={Trash2} onClick={() => void removerDoAparelho(conteudo.id)}>
          Remover download
        </Botao>
      </div>
    );
  }
  const problema = estado?.situacao === 'interrompido' ? 'O download parou.' : estado?.situacao === 'falha' ? 'Não conseguimos baixar agora.' : null;
  return (
    <div className="flex flex-col items-start gap-2">
      {problema && (
        <p className="inline-flex items-center gap-2 text-apoio text-texto-secundario">
          <CircleAlert aria-hidden size={18} className="text-erro" /> {problema}
        </p>
      )}
      <Botao variante="secundario" tamanho="compacto" icone={Download} disabled={conexao === 'offline'} onClick={() => void baixar(conteudo)}>
        {problema ? 'Tentar de novo' : 'Baixar para ouvir sem internet'}
      </Botao>
      {conexao === 'offline' && <p className="text-apoio text-texto-secundario">Para baixar, conecte-se à internet.</p>}
    </div>
  );
}
