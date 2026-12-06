import { SearchX } from 'lucide-react';
import { Navigate, useParams } from 'react-router';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoAcesso } from '@/features/conteudos/AvisoAcesso';
import { BotaoDownload } from '@/features/conteudos/BotaoDownload';
import { BotaoFavorito } from '@/features/conteudos/BotaoFavorito';
import { LeitorPdf, LeitorTexto } from '@/features/conteudos/Leitores';
import { useConsulta } from '@/hooks/useConsulta';
import { obterConteudo } from '@/services/conteudos';
import { acessoAoConteudo } from '@/services/elegibilidade';
import { dataCivil } from '@/utils/formatacao';

/** A31. Leitura de textos e materiais (PDF e e-book), com ajuste de tamanho e retomada. */
export function Leitor() {
  const { id } = useParams();
  const { assinatura } = useSessao();
  const consulta = useConsulta(() => obterConteudo(id ?? ''), [id]);
  const c = consulta.dados;
  return (
    <>
      <div className="mb-4">
        <BotaoVoltar destinoPadrao={`/app/conteudo/${id ?? ''}`} />
      </div>
      {consulta.situacao === 'carregando' && !c ? (
        <Carregando />
      ) : consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir este material agora" aoTentarNovamente={consulta.recarregar} />
      ) : !c ? (
        <EstadoVazio nivelTitulo={1} icone={SearchX} titulo="Material não encontrado" descricao="Ele pode ter saído do ar ou o endereço está incompleto." />
      ) : c.tipoMidia !== 'pdf' && !c.texto?.length ? (
        <Navigate to={`/app/conteudo/${c.id}`} replace />
      ) : (
        <article className="flex flex-col gap-5">
          <header className="flex flex-col gap-2">
            <p className="sobretitulo text-sobretitulo text-destaque">{c.tipoMidia === 'pdf' ? 'Leitura do material' : 'Leitura'}</p>
            <h1 className="hyphens-auto break-words font-titulo text-titulo-tela font-semibold">{c.titulo}</h1>
          </header>
          {(() => {
            const acesso = acessoAoConteudo(c, { planoId: assinatura?.planoId ?? null, hoje: dataCivil() });
            if (acesso.situacao !== 'liberado') return <AvisoAcesso acesso={acesso} item="este material" conteudoId={c.id} />;
            return (
              <>
                <div className="flex flex-wrap items-start gap-3">
                  <BotaoFavorito conteudoId={c.id} titulo={c.titulo} />
                  <BotaoDownload conteudo={c} />
                </div>
                {c.tipoMidia === 'pdf' ? <LeitorPdf conteudo={c} /> : <LeitorTexto conteudo={c} />}
              </>
            );
          })()}
        </article>
      )}
    </>
  );
}
