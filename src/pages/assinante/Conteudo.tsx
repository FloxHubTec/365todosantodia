import type { ReactNode } from 'react';
import { FileText, SearchX } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { useSessao } from '@/contexts/SessaoContext';
import { AutorConteudo } from '@/features/conteudos/AutorConteudo';
import { BotaoDownload } from '@/features/conteudos/BotaoDownload';
import { BotaoFavorito } from '@/features/conteudos/BotaoFavorito';
import { CapaConteudo } from '@/features/conteudos/CapaConteudo';
import { useCapaDe } from '@/features/conteudos/capas';
import { DetalheConteudo } from '@/features/conteudos/DetalheConteudo';
import { ICONE_MODULO } from '@/features/conteudos/icones';
import { useAutores } from '@/features/conteudos/useAcervo';
import { useModuloDe } from '@/features/conteudos/useModuloDe';
import { ControlesPlayer } from '@/features/player/ControlesPlayer';
import { useConsulta } from '@/hooks/useConsulta';
import { liberadoNoPlano, obterConteudo } from '@/services/conteudos';
import type { Conteudo } from '@/types';

function useConteudo(id: string | undefined) {
  return useConsulta(() => obterConteudo(id ?? ''), [id]);
}

function Estados({ consulta, filho }: { consulta: ReturnType<typeof useConteudo>; filho: (c: Conteudo) => ReactNode }) {
  if (consulta.situacao === 'carregando' && !consulta.dados) return <Carregando />;
  if (consulta.situacao === 'erro') return <EstadoErro titulo="Não conseguimos abrir este conteúdo agora" aoTentarNovamente={consulta.recarregar} />;
  if (!consulta.dados)
    return <EstadoVazio nivelTitulo={1} icone={SearchX} titulo="Conteúdo não encontrado" descricao="Ele pode ter saído do ar ou o endereço está incompleto." acao={<Link to="/app/hoje" className="font-semibold text-link underline underline-offset-4">Voltar para Hoje</Link>} />;
  return <>{filho(consulta.dados)}</>;
}

/** A30. Detalhe de qualquer conteúdo. */
export function ConteudoDetalhe() {
  const { id } = useParams();
  const consulta = useConteudo(id);
  return (
    <>
      <div className="mb-4">
        <BotaoVoltar destinoPadrao="/app/hoje" />
      </div>
      <Estados consulta={consulta} filho={(c) => <DetalheConteudo conteudo={c} />} />
    </>
  );
}

/** A18. Player em tela cheia. O mini player fica oculto aqui. */
export function Ouvir() {
  const { conteudoId } = useParams();
  const consulta = useConteudo(conteudoId);
  const autores = useAutores();
  const moduloDe = useModuloDe();
  const capaDe = useCapaDe();
  const { planoAcesso } = useSessao();
  return (
    <>
      <div className="mb-4">
        <BotaoVoltar destinoPadrao="/app/hoje" />
      </div>
      <Estados
        consulta={consulta}
        filho={(c) =>
          !liberadoNoPlano(c, planoAcesso) || !c.arquivoUrl ? (
            <DetalheConteudo conteudo={c} />
          ) : (
            <article className="flex flex-col gap-6">
              <CapaConteudo url={capaDe(c, 'grande')} icone={ICONE_MODULO[moduloDe(c)]} className="mx-auto max-w-72" />
              <header className="flex flex-col gap-2 text-center">
                <p className="sobretitulo text-sobretitulo text-destaque">Ouvindo agora</p>
                <h1 className="hyphens-auto break-words font-titulo text-titulo-tela font-semibold">{c.titulo}</h1>
                {autores.get(c.autorId) && <p className="text-texto-secundario">{autores.get(c.autorId)?.nome}</p>}
              </header>
              <ControlesPlayer conteudo={c} />
              <div className="flex flex-wrap justify-center gap-3">
                <BotaoFavorito conteudoId={c.id} titulo={c.titulo} />
                <BotaoDownload conteudo={c} />
              </div>
              <div className="flex flex-col gap-4 border-t border-divisor pt-5">
                {c.descricao && <p className="text-texto-secundario">{c.descricao}</p>}
                <AutorConteudo autor={autores.get(c.autorId)} />
                <Link to={`/app/conteudo/${c.id}`} className="inline-flex toque-minimo items-center gap-2 self-start rounded-medio font-semibold text-link underline underline-offset-4 foco-visivel">
                  <FileText aria-hidden size={18} /> Ver detalhes do conteúdo
                </Link>
              </div>
            </article>
          )
        }
      />
    </>
  );
}
