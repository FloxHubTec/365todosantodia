import { BarChart3, ChevronRight, GraduationCap } from 'lucide-react';
import { Link } from 'react-router';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { ICONE_JORNADA, ICONE_MODULO } from '@/features/conteudos/icones';
import { CardJornada, rotaDaEtapa, rotaDaJornada } from '@/features/conteudos/jornadas';
import { VOCABULARIO } from '@/features/conteudos/rotulos';
import { useCategorias } from '@/features/conteudos/useAcervo';
import { ContinuarDeOndeParei } from '@/features/explorar/Continuidade';
import { useConsulta } from '@/hooks/useConsulta';
import { listarJornadas } from '@/services/conteudos';
import { resumoJornada } from '@/services/jornadas';
import type { Jornada, TipoJornada } from '@/types';
import { dataCivil, formatarData } from '@/utils/formatacao';

/** Formatos que compõem a Escola da Vida (DT-049). O Fortemente entra como treinamento, sem cópia. */
const TIPOS_ESCOLA: TipoJornada[] = ['serie', 'curso', 'treinamento'];
const daEscola = (j: Jornada) => TIPOS_ESCOLA.includes(j.tipo);

/** A50. Escola da Vida: séries, cursos e treinamentos, com o que a pessoa já começou primeiro. */
export function Escola() {
  const consulta = useConsulta(() => listarJornadas({ tipos: TIPOS_ESCOLA }), []);
  const categorias = useCategorias();
  const temas = (categorias.dados ?? []).filter((c) => c.modulo === 'escola' && c.ativa && !c.paiId);
  return (
    <div className="flex flex-col gap-8">
      <CabecalhoPagina titulo="Escola da Vida" descricao="Séries, cursos e treinamentos para aprender no seu ritmo." icone={ICONE_MODULO.escola} />
      <ContinuarDeOndeParei filtro={daEscola} titulo="Continuar de onde parei" />
      <Link to="/app/escola/progresso" className="flex min-h-16 items-center gap-4 rounded-grande border border-borda bg-card p-4 pressionavel foco-visivel transicao-rapida hover:bg-card-selecionado">
        <BarChart3 aria-hidden size={26} className="shrink-0 text-destaque" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold">Meu progresso na Escola</span>
          <span className="text-apoio text-texto-secundario">Aulas concluídas, séries em andamento e concluídas.</span>
        </span>
        <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
      </Link>
      {consulta.situacao === 'carregando' && !consulta.dados ? (
        <EsqueletoLista rotulo="Carregando séries" />
      ) : consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir a Escola da Vida agora" aoTentarNovamente={consulta.recarregar} />
      ) : consulta.dados?.length ? (
        <section aria-labelledby="titulo-series">
          <CabecalhoSecao id="titulo-series" titulo="Séries e cursos" />
          <ul className="flex flex-col gap-4">
            {consulta.dados.map((j) => (
              <li key={j.id}>
                <CardJornada jornada={j} para={j.tipo === 'treinamento' ? `/app/escola/series/${j.slug}` : undefined} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <EstadoVazio icone={GraduationCap} titulo="Nenhuma série disponível agora" descricao="Quando uma nova série for publicada, ela aparece aqui." />
      )}
      {temas.length > 0 && (
        <section aria-labelledby="titulo-temas-escola">
          <CabecalhoSecao id="titulo-temas-escola" titulo="Temas" />
          <ul className="flex flex-wrap gap-2">
            {temas.map((c) => (
              <li key={c.id}>
                <Link to={`/app/escola/tema/${c.slug}`} className="inline-flex toque-minimo items-center rounded-total border-[1.5px] border-borda-controle px-4 font-semibold foco-visivel pressionavel hover:bg-card-selecionado">
                  {c.nome}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** A53. Progresso na Escola, calculado das participações registradas (nunca um número fixo). */
export function ProgressoEscola() {
  const consulta = useConsulta(() => listarJornadas({ tipos: TIPOS_ESCOLA }), []);
  const { participacoes } = useBibliotecaPessoal();
  const { assinatura } = useSessao();
  const contexto = { hoje: dataCivil(), planoId: assinatura?.planoId ?? null };
  const linhas = (consulta.dados ?? []).flatMap((j) => {
    const p = participacoes.get(j.id);
    return p ? [{ j, p, resumo: resumoJornada(j, p, contexto) }] : [];
  });
  const aulas = linhas.reduce((t, l) => t + l.resumo.feitas, 0);
  const andamento = linhas.filter((l) => !l.resumo.concluida);
  const concluidas = linhas.filter((l) => l.resumo.concluida);
  const voltar = <BotaoVoltar destinoPadrao="/app/escola" />;

  return (
    <div className="flex flex-col gap-8">
      <CabecalhoPagina titulo="Meu progresso na Escola" descricao="Acompanhe o que você já aprendeu e o que falta." icone={BarChart3} antes={voltar} />
      {consulta.situacao === 'carregando' && !consulta.dados ? (
        <EsqueletoLista rotulo="Carregando progresso" />
      ) : consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir seu progresso agora" aoTentarNovamente={consulta.recarregar} />
      ) : linhas.length === 0 ? (
        <EstadoVazio icone={GraduationCap} titulo="Você ainda não começou nenhuma série" descricao="Escolha uma série na Escola da Vida. Seu progresso aparece aqui." />
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-3 celular:grid-cols-3 texto-ampliado:celular:grid-cols-1">
            {[
              { rotulo: 'Aulas concluídas', valor: aulas },
              { rotulo: 'Em andamento', valor: andamento.length },
              { rotulo: 'Concluídas', valor: concluidas.length },
            ].map((i) => (
              <div key={i.rotulo} className="flex flex-col gap-1 rounded-grande border border-borda bg-card p-4">
                <dt className="text-apoio text-texto-secundario">{i.rotulo}</dt>
                <dd className="font-titulo text-titulo-secao font-semibold numeros-tabulares">{i.valor}</dd>
              </div>
            ))}
          </dl>
          {[
            { titulo: 'Em andamento', id: 'progresso-andamento', itens: andamento },
            { titulo: 'Concluídas', id: 'progresso-concluidas', itens: concluidas },
          ].map(
            (g) =>
              g.itens.length > 0 && (
                <section key={g.id} aria-labelledby={g.id}>
                  <CabecalhoSecao id={g.id} titulo={g.titulo} />
                  <ul className="flex flex-col gap-4">
                    {g.itens.map(({ j, p, resumo }) => {
                      const v = VOCABULARIO[j.tipo];
                      const Icone = ICONE_JORNADA[j.tipo];
                      return (
                        <li key={j.id} className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-4">
                          <Link to={rotaDaJornada(j)} className="inline-flex toque-minimo items-center gap-3 rounded-medio font-semibold foco-visivel">
                            <Icone aria-hidden size={24} className="shrink-0 text-destaque" />
                            <span className="hyphens-auto break-words text-titulo-item">{j.titulo}</span>
                          </Link>
                          <IndicadorProgresso rotulo={`Progresso em ${j.titulo}`} atual={resumo.feitas} total={resumo.total} textoValor={`${resumo.feitas} de ${resumo.total} ${v.etapas} concluídas`} />
                          {resumo.concluida ? (
                            <p className="text-apoio text-texto-secundario">Concluída em {formatarData(new Date(p.concluidaEm ?? p.atualizadoEm))}.</p>
                          ) : (
                            resumo.proxima && (
                              <Link to={rotaDaEtapa(j, resumo.proxima.etapa)} className="inline-flex toque-minimo items-center gap-1 self-start rounded-medio font-semibold text-link underline underline-offset-4 foco-visivel">
                                {v.continuar}
                                <ChevronRight aria-hidden size={18} />
                              </Link>
                            )
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ),
          )}
        </>
      )}
    </div>
  );
}
