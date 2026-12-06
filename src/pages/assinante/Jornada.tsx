import { CalendarRange, Feather, Lock } from 'lucide-react';
import { useParams } from 'react-router';
import { BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { AutorConteudo } from '@/features/conteudos/AutorConteudo';
import { AvisoCuidado } from '@/features/conteudos/AvisoCuidado';
import { CapaConteudo } from '@/features/conteudos/CapaConteudo';
import { ICONE_MODULO } from '@/features/conteudos/icones';
import { periodoJornada, useProgressoJornada } from '@/features/conteudos/jornadas';
import { ListaConteudos } from '@/features/conteudos/ListaConteudos';
import { useAutores } from '@/features/conteudos/useAcervo';
import { useConsulta } from '@/hooks/useConsulta';
import { liberadoNoPlano, listarConteudos, obterJornada } from '@/services/conteudos';
import type { Jornada as TipoJornada } from '@/types';

/** A25 (retiro) e A29 (treinamento): a mesma página para toda jornada em etapas (DT-044). */
export function Jornada({ voltarPara }: { voltarPara: string }) {
  const { slug } = useParams();
  const consulta = useConsulta(() => obterJornada(slug ?? ''), [slug]);
  return (
    <>
      <div className="mb-4">
        <BotaoVoltar destinoPadrao={voltarPara} />
      </div>
      {consulta.situacao === 'carregando' && !consulta.dados ? (
        <Carregando />
      ) : consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir esta página agora" aoTentarNovamente={consulta.recarregar} />
      ) : consulta.dados ? (
        <Detalhe jornada={consulta.dados} />
      ) : (
        <EstadoVazio nivelTitulo={1} icone={Feather} titulo="Não encontramos esta página" descricao="Ela pode ter sido encerrada ou o endereço está incompleto." />
      )}
    </>
  );
}

function Detalhe({ jornada: j }: { jornada: TipoJornada }) {
  const { assinatura } = useSessao();
  const autores = useAutores();
  const { feitas, total } = useProgressoJornada(j);
  const liberado = liberadoNoPlano(j, assinatura?.planoId ?? null);
  const periodo = periodoJornada(j);
  const proxima = j.etapas.findIndex((e) => e.numero === feitas + 1);
  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        <CapaConteudo url={j.capaUrl} icone={ICONE_MODULO[j.modulo]} proporcao="larga" />
        <p className="sobretitulo text-sobretitulo text-destaque">{j.tipo === 'retiro' ? 'Retiro digital' : j.tipo === 'treinamento' ? 'Treinamento' : 'Travessia'}</p>
        <h1 className="hyphens-auto break-words font-titulo text-titulo-tela font-semibold">{j.titulo}</h1>
        <p className="text-texto-secundario">{j.descricao}</p>
        <p>{j.finalidade}</p>
        {periodo && (
          <p className="inline-flex items-center gap-2 text-apoio text-texto-secundario">
            <CalendarRange aria-hidden size={18} /> {periodo}
          </p>
        )}
        <AutorConteudo autor={autores.get(j.autorId)} />
      </header>
      {!liberado ? (
        <div className="flex flex-col items-start gap-3 rounded-grande border border-borda bg-card p-5">
          <p className="inline-flex items-center gap-2 font-semibold">
            <Lock aria-hidden size={20} className="text-destaque" /> Disponível em outros planos
          </p>
          <p className="text-texto-secundario">Esta jornada faz parte de um plano diferente do seu.</p>
          <BotaoLink to="/app/perfil/assinatura" variante="secundario" tamanho="compacto">Ver minha assinatura</BotaoLink>
        </div>
      ) : (
        <>
          <IndicadorProgresso rotulo="Seu progresso" atual={feitas} total={total} textoValor={`${feitas} de ${total} etapas concluídas`} />
          {proxima >= 0 && feitas > 0 && <p className="font-semibold">Continue pela etapa {feitas + 1}.</p>}
          {j.etapas.map((e) => (
            <Etapa key={e.numero} numero={e.numero} titulo={e.titulo} ids={e.conteudoIds} modulo={j.modulo} />
          ))}
        </>
      )}
      {j.modulo === 'mente' && <AvisoCuidado />}
      {j.demonstrativo && <AvisoDemonstracao titulo="Estrutura de demonstração">As etapas mostram como a jornada vai funcionar. Os conteúdos oficiais e a experiência completa chegam nas próximas versões.</AvisoDemonstracao>}
    </article>
  );
}

function Etapa({ numero, titulo, ids, modulo }: { numero: number; titulo: string; ids: string[]; modulo: TipoJornada['modulo'] }) {
  const consulta = useConsulta(async () => {
    const lista = await listarConteudos({ ids });
    return ids.flatMap((id) => lista.find((c) => c.id === id) ?? []);
  }, [ids.join(',')]);
  return (
    <section aria-labelledby={`etapa-${numero}`}>
      <CabecalhoSecao id={`etapa-${numero}`} titulo={`Etapa ${numero}: ${titulo}`} />
      <ListaConteudos consulta={consulta} modulo={modulo} rotulo={`Conteúdos da etapa ${numero}`} vazio={{ titulo: 'Esta etapa ainda está em preparação' }} />
    </section>
  );
}
