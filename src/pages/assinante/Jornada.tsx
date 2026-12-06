import type { ReactNode } from 'react';
import { Feather, SearchX } from 'lucide-react';
import { useParams } from 'react-router';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { rotaDaJornada } from '@/features/conteudos/jornadas';
import { DetalheJornada } from '@/features/jornadas/DetalheJornada';
import { PaginaEtapa } from '@/features/jornadas/PaginaEtapa';
import { useConsulta, type EstadoConsulta } from '@/hooks/useConsulta';
import { obterEtapa, obterJornada } from '@/services/conteudos';

function Estados<T>({ consulta, filho, vazio }: { consulta: EstadoConsulta<T | null> & { recarregar: () => void }; filho: (dados: T) => ReactNode; vazio: string }) {
  if (consulta.situacao === 'carregando' && !consulta.dados) return <Carregando />;
  if (consulta.situacao === 'erro') return <EstadoErro titulo="Não conseguimos abrir esta página agora" aoTentarNovamente={consulta.recarregar} />;
  if (!consulta.dados) return <EstadoVazio nivelTitulo={1} icone={Feather} titulo={vazio} descricao="Ela pode ter sido encerrada ou o endereço está incompleto." />;
  return <>{filho(consulta.dados)}</>;
}

/** A25, A29, A51 e A58: a mesma página para toda coleção em etapas (DT-044). */
export function Jornada({ voltarPara }: { voltarPara: string }) {
  const { slug } = useParams();
  const consulta = useConsulta(() => obterJornada(slug ?? ''), [slug]);
  return (
    <>
      <div className="mb-4">
        <BotaoVoltar destinoPadrao={voltarPara} />
      </div>
      <Estados consulta={consulta} vazio="Não encontramos esta página" filho={(j) => <DetalheJornada jornada={j} />} />
    </>
  );
}

/** A59: etapa de Travessia ou retiro, pelo número. */
export function EtapaJornada({ voltarPara }: { voltarPara: string }) {
  const { slug, numero } = useParams();
  const consulta = useConsulta(() => obterJornada(slug ?? ''), [slug]);
  const etapa = consulta.dados?.etapas.find((e) => String(e.numero) === numero);
  return (
    <>
      <div className="mb-4">
        <BotaoVoltar destinoPadrao={consulta.dados ? rotaDaJornada(consulta.dados) : voltarPara} />
      </div>
      <Estados
        consulta={consulta}
        vazio="Não encontramos esta página"
        filho={(j) => (etapa ? <PaginaEtapa key={etapa.id} jornada={j} etapa={etapa} /> : <EstadoVazio nivelTitulo={1} icone={SearchX} titulo="Etapa não encontrada" descricao="Volte e escolha uma etapa da lista." />)}
      />
    </>
  );
}

/** A52: aula da Escola da Vida, pelo id. */
export function Aula() {
  const { etapaId } = useParams();
  const consulta = useConsulta(() => obterEtapa(etapaId ?? ''), [etapaId]);
  return (
    <>
      <div className="mb-4">
        <BotaoVoltar destinoPadrao={consulta.dados ? rotaDaJornada(consulta.dados.jornada) : '/app/escola'} />
      </div>
      <Estados consulta={consulta} vazio="Aula não encontrada" filho={({ jornada, etapa }) => <PaginaEtapa key={etapa.id} jornada={jornada} etapa={etapa} />} />
    </>
  );
}
