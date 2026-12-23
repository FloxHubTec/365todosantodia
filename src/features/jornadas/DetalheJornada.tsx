import type { MouseEvent } from 'react';
import { CalendarRange, CircleCheck, Clock, FileText, Layers, ListOrdered, Play, RotateCcw } from 'lucide-react';
import { Link } from 'react-router';
import { BotaoLink } from '@/components/ui/Botao';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { AutorConteudo } from '@/features/conteudos/AutorConteudo';
import { AvisoAcesso } from '@/features/conteudos/AvisoAcesso';
import { AvisoCuidado } from '@/features/conteudos/AvisoCuidado';
import { BotaoFavorito } from '@/features/conteudos/BotaoFavorito';
import { CapaConteudo } from '@/features/conteudos/CapaConteudo';
import { capaDaJornada } from '@/features/conteudos/capas';
import { ICONE_JORNADA } from '@/features/conteudos/icones';
import { MarcadorEtapa, periodoJornada, rotaDaEtapa, tamanhoJornada, useResumoJornada } from '@/features/conteudos/jornadas';
import { MateriaisComplementares } from '@/features/conteudos/MateriaisComplementares';
import { VOCABULARIO } from '@/features/conteudos/rotulos';
import { useAutores } from '@/features/conteudos/useAcervo';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos } from '@/services/conteudos';
import type { SituacaoEtapa } from '@/services/jornadas';
import type { Jornada } from '@/types';
import { minutosDeLeitura } from '@/utils/texto';

const ARTIGO: Record<Jornada['tipo'], string> = { serie: 'esta série', curso: 'este curso', treinamento: 'este treinamento', travessia: 'esta travessia', retiro: 'este retiro' };

/** Duração estimada: a cadastrada ou a soma das mídias e leituras das etapas. */
function useDuracaoEstimada(j: Jornada) {
  const ids = j.etapas.flatMap((e) => e.conteudoIds);
  const consulta = useConsulta(() => listarConteudos({ ids }), [j.id]);
  if (j.duracaoEstimadaMinutos) return j.duracaoEstimadaMinutos;
  if (!consulta.dados) return null;
  const segundos = consulta.dados.reduce((t, c) => t + (c.duracaoSegundos ?? (c.texto ? minutosDeLeitura(c.texto) * 60 : 0)), 0);
  return segundos > 0 ? Math.max(1, Math.round(segundos / 60)) : null;
}

/**
 * Página comum de séries, cursos, treinamentos, Travessias e retiros (A25, A29, A51, A58).
 * Uma estrutura, um componente: o Fortemente aparece em Bem estar e na Escola da Vida
 * sem cópia (DT-044, DT-049).
 */
export function DetalheJornada({ jornada: j }: { jornada: Jornada }) {
  const autores = useAutores();
  const { resumo, acesso } = useResumoJornada(j);
  const v = VOCABULARIO[j.tipo];
  const minutos = useDuracaoEstimada(j);
  const periodo = periodoJornada(j);
  const liberado = acesso.situacao === 'liberado';
  const primeira = resumo.etapas.find((e) => e.estado === 'disponivel' || e.estado === 'concluida');
  const apresentador = j.apresentadorId ? autores.get(j.apresentadorId) : undefined;

  const acaoPrincipal = !liberado ? null : resumo.concluida && primeira ? (
    <BotaoLink to={rotaDaEtapa(j, primeira.etapa)} icone={RotateCcw} variante="secundario">
      Rever desde o início
    </BotaoLink>
  ) : resumo.proxima ? (
    <BotaoLink to={rotaDaEtapa(j, resumo.proxima.etapa)} icone={Play}>
      {resumo.iniciada ? v.continuar : v.comecar}
    </BotaoLink>
  ) : null;

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        <CapaConteudo url={capaDaJornada(j)} icone={ICONE_JORNADA[j.tipo]} proporcao="larga" />
        <div className="flex flex-col gap-2">
          <p className="sobretitulo text-sobretitulo text-destaque">
            {v.tipo}
            {j.edicao ? ` · Edição ${j.edicao}` : ''}
          </p>
          <h1 className="hyphens-auto break-words font-titulo text-titulo-tela font-semibold">{j.titulo}</h1>
          {j.subtitulo && <p className="font-semibold text-texto-secundario">{j.subtitulo}</p>}
          <p className="text-texto-secundario">{j.descricao}</p>
        </div>
        <p>
          <span className="font-semibold">Objetivo: </span>
          {j.finalidade}
        </p>
        <ul className="flex flex-col gap-1.5 text-apoio text-texto-secundario">
          <li className="inline-flex items-center gap-2">
            <Layers aria-hidden size={18} className="shrink-0" /> {tamanhoJornada(j)}
          </li>
          {minutos && (
            <li className="inline-flex items-center gap-2">
              <Clock aria-hidden size={18} className="shrink-0" /> Cerca de {minutos} minutos no total
            </li>
          )}
          {periodo && (
            <li className="inline-flex items-center gap-2">
              <CalendarRange aria-hidden size={18} className="shrink-0" /> {periodo}
            </li>
          )}
        </ul>
        <AutorConteudo autor={autores.get(j.autorId)} />
        {apresentador && <p className="text-apoio text-texto-secundario">Apresentação: {apresentador.nome}</p>}
      </header>

      {!liberado ? (
        <AvisoAcesso acesso={acesso} item={ARTIGO[j.tipo]} jornadaId={j.id} />
      ) : (
        <section aria-label="Seu progresso" className="flex flex-col gap-4">
          {resumo.concluida ? (
            <p className="inline-flex items-center gap-2 font-semibold text-sucesso" role="status">
              <CircleCheck aria-hidden size={20} /> Você concluiu {ARTIGO[j.tipo]}.
            </p>
          ) : (
            <IndicadorProgresso rotulo="Seu progresso" atual={resumo.feitas} total={resumo.total} textoValor={`${resumo.feitas} de ${resumo.total} ${v.etapas} concluídas`} />
          )}
          {resumo.iniciada && resumo.proxima && !resumo.concluida && (
            <p className="text-texto-secundario">
              Próxima {v.etapa}: <span className="font-semibold text-texto">{resumo.proxima.etapa.titulo}</span>
            </p>
          )}
          {!resumo.proxima && !resumo.concluida && resumo.etapas.some((e) => e.estado === 'bloqueada') && (
            <p className="text-texto-secundario">A próxima {v.etapa} ainda não abriu. Veja abaixo quando ela fica disponível.</p>
          )}
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        {acaoPrincipal}
        <BotaoLink to="#etapas" variante="secundario" icone={ListOrdered} onClick={(e) => irPara(e, 'etapas')}>
          Ver {v.etapas}
        </BotaoLink>
        {j.materiais.length > 0 && (
          <BotaoLink to="#materiais" variante="secundario" icone={FileText} onClick={(e) => irPara(e, 'materiais')}>
            Ver materiais
          </BotaoLink>
        )}
        <BotaoFavorito conteudoId={j.id} titulo={j.titulo} tipo="jornada" />
      </div>

      <section aria-labelledby="titulo-etapas" id="etapas" className="scroll-mt-24">
        <CabecalhoSecao id="titulo-etapas" titulo={v.etapas.charAt(0).toUpperCase() + v.etapas.slice(1)} />
        {j.modulos.length > 0 ? (
          <div className="flex flex-col gap-6">
            {j.modulos.map((m, i) => (
              <section key={m.id} aria-labelledby={`modulo-${m.id}`} className="flex flex-col gap-3">
                <div>
                  <h3 id={`modulo-${m.id}`} className="font-titulo text-titulo-destaque font-semibold">
                    Módulo {i + 1}: {m.titulo}
                  </h3>
                  {m.descricao && <p className="text-apoio text-texto-secundario">{m.descricao}</p>}
                </div>
                <ListaEtapas jornada={j} etapas={resumo.etapas.filter((e) => e.etapa.moduloId === m.id)} liberado={liberado} />
              </section>
            ))}
          </div>
        ) : (
          <ListaEtapas jornada={j} etapas={resumo.etapas} liberado={liberado} />
        )}
      </section>

      <MateriaisComplementares ids={j.materiais} />
      {j.modulo === 'mente' && <AvisoCuidado />}
      {j.demonstrativo && (
        <AvisoDemonstracao titulo="Estrutura de demonstração">Textos, áudios e vídeos feitos pela equipe do aplicativo como exemplo. Os conteúdos oficiais substituem este material.</AvisoDemonstracao>
      )}
    </article>
  );
}

/** Rola até a seção sem trocar de rota (âncora dentro da página). */
function irPara(e: MouseEvent, id: string) {
  e.preventDefault();
  const alvo = document.getElementById(id);
  alvo?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
}

function ListaEtapas({ jornada: j, etapas, liberado }: { jornada: Jornada; etapas: SituacaoEtapa[]; liberado: boolean }) {
  const v = VOCABULARIO[j.tipo];
  return (
    <ol className="flex flex-col gap-2" aria-label={`Lista de ${v.etapas}`}>
      {etapas.map((s) => {
        const aberta = liberado && (s.estado === 'disponivel' || s.estado === 'concluida');
        const conteudo = (
          <>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-total border border-borda font-semibold numeros-tabulares" aria-hidden>
              {s.etapa.numero}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="hyphens-auto break-words font-semibold">
                <span className="sr-only">{v.etapa.charAt(0).toUpperCase() + v.etapa.slice(1)} {s.etapa.numero}: </span>
                {s.etapa.titulo}
              </span>
              <MarcadorEtapa situacao={s} tipo={j.tipo} />
            </span>
          </>
        );
        return (
          <li key={s.etapa.id}>
            {aberta ? (
              <Link to={rotaDaEtapa(j, s.etapa)} className="flex min-h-16 items-center gap-3 rounded-grande border border-borda bg-card p-3 pressionavel foco-visivel transicao-rapida hover:bg-card-selecionado">
                {conteudo}
              </Link>
            ) : (
              <div className="flex min-h-16 items-center gap-3 rounded-grande border border-dashed border-borda p-3 text-texto-secundario">{conteudo}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
