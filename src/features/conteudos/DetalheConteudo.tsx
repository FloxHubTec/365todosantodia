import { BookOpenText, CircleCheck, Maximize2 } from 'lucide-react';
import { Link } from 'react-router';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { ControlesPlayer } from '@/features/player/ControlesPlayer';
import { PlayerVideo } from '@/features/player/PlayerVideo';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos, listarJornadas } from '@/services/conteudos';
import { acessoAoConteudo } from '@/services/elegibilidade';
import { cx } from '@/utils/classes';
import type { Conteudo } from '@/types';
import { dataCivil, formatarData, formatarDuracaoCurta } from '@/utils/formatacao';
import { formatarTamanho, minutosDeLeitura } from '@/utils/texto';
import { AutorConteudo } from './AutorConteudo';
import { AvisoAcesso } from './AvisoAcesso';
import { AvisoCuidado } from './AvisoCuidado';
import { BotaoDownload } from './BotaoDownload';
import { BotaoFavorito } from './BotaoFavorito';
import { CapaConteudo } from './CapaConteudo';
import { nomeNaCapa, useCapaDe } from './capas';
import { ChecklistInterativo } from './ChecklistInterativo';
import { iconeDoConteudo, ICONE_JORNADA } from './icones';
import { rotaDaJornada } from './jornadas';
import { ListaConteudos } from './ListaConteudos';
import { MateriaisComplementares } from './MateriaisComplementares';
import { RoteiroGuiado } from './RoteiroGuiado';
import { TIPO_MIDIA, VOCABULARIO } from './rotulos';
import { useAutores } from './useAcervo';
import { useModuloDe } from './useModuloDe';

const AVISO_DEMO: Record<Conteudo['tipoMidia'], string> = {
  audio: 'Texto escrito pela equipe do aplicativo como exemplo. O áudio é uma trilha instrumental de exemplo, sem voz.',
  video: 'Vídeo de exemplo feito pela equipe do aplicativo, com música instrumental e sem narração. A legenda descreve o que se ouve.',
  pdf: 'Material escrito pela equipe do aplicativo como exemplo.',
  texto: 'Texto escrito pela equipe do aplicativo como exemplo.',
  exercicio: 'Exercício escrito pela equipe do aplicativo como exemplo.',
};

/**
 * Detalhe de qualquer conteúdo (A30): áudio, vídeo, texto, PDF, exercício ou checklist. Abrir
 * a página não conclui nada: concluir exige ouvir ou assistir até o limite, ou um toque.
 */
/**
 * `tituloOculto`: na aula cujo título repete o do conteúdo, o título fica só para leitores de
 * tela, sem aparecer duas vezes na tela.
 */
export function DetalheConteudo({ conteudo: c, sobretitulo, nivelTitulo = 1, emColecao = false, tituloOculto = false }: { conteudo: Conteudo; sobretitulo?: string; nivelTitulo?: 1 | 2 | 3; emColecao?: boolean; tituloOculto?: boolean }) {
  const { planoAcesso } = useSessao();
  const biblioteca = useBibliotecaPessoal();
  const autores = useAutores();
  const moduloDe = useModuloDe();
  const modulo = moduloDe(c);
  const capaDe = useCapaDe();
  const hoje = dataCivil();
  const acesso = acessoAoConteudo(c, { planoId: planoAcesso, hoje });
  const salvo = biblioteca.progresso.get(c.id);
  const praticasDoTipo = c.pratica ? biblioteca.praticas.filter((p) => p.tipo === c.pratica) : [];
  const feitaHoje = praticasDoTipo.some((p) => p.data === hoje);
  const Titulo = (['h1', 'h2', 'h3'] as const)[nivelTitulo - 1] ?? 'h2';
  const detalhes = [
    TIPO_MIDIA[c.tipoMidia],
    c.duracaoSegundos ? formatarDuracaoCurta(c.duracaoSegundos) : null,
    c.texto && c.tipoMidia === 'texto' ? `${minutosDeLeitura(c.texto)} min de leitura` : null,
    c.paginas ? `${c.paginas} páginas` : null,
    c.tipoMidia === 'pdf' && c.tamanhoBytes ? formatarTamanho(c.tamanhoBytes) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const concluirLeitura = () => {
    const agora = new Date().toISOString();
    biblioteca.salvarProgresso({ ...salvo, conteudoId: c.id, posicaoSegundos: salvo?.posicaoSegundos ?? 0, duracaoSegundos: salvo?.duracaoSegundos ?? c.duracaoSegundos ?? 0, iniciadoEm: salvo?.iniciadoEm ?? agora, atualizadoEm: agora, concluidoEm: salvo?.concluidoEm ?? agora });
  };
  const registrar = async () => {
    if (c.pratica) await biblioteca.registrarPratica(c.pratica, c.id);
    concluirLeitura();
  };

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        {nivelTitulo === 1 && <CapaConteudo url={capaDe(c, 'grande')} nome={nomeNaCapa(c)} icone={iconeDoConteudo(c.tipoMidia, modulo)} proporcao="larga" noite={c.pratica === 'oracao_noite'} />}
        <div className="flex flex-col gap-2">
          {sobretitulo && <p className="sobretitulo text-sobretitulo text-destaque">{sobretitulo}</p>}
          <Titulo className={tituloOculto ? 'sr-only' : cx('hyphens-auto break-words font-titulo font-semibold', nivelTitulo === 1 ? 'text-titulo-tela' : 'text-titulo-secao')}>{c.titulo}</Titulo>
          <p className="text-apoio text-texto-secundario">{detalhes}</p>
          {c.descricao && <p className="text-texto-secundario">{c.descricao}</p>}
        </div>
        {!emColecao && <AutorConteudo autor={autores.get(c.autorId)} />}
      </header>

      {acesso.situacao !== 'liberado' ? (
        <AvisoAcesso acesso={acesso} item="este conteúdo" conteudoId={c.id} />
      ) : (
        <>
          {c.tipoMidia === 'video' && <PlayerVideo conteudo={c} />}
          {c.arquivoUrl && c.tipoMidia === 'audio' && (
            <section aria-label="Áudio" className="flex flex-col gap-3">
              <ControlesPlayer conteudo={c} />
              <Link to={`/app/ouvir/${c.id}`} className="inline-flex toque-minimo items-center gap-2 self-start rounded-medio font-semibold text-link underline-offset-4 foco-visivel hover:underline">
                <Maximize2 aria-hidden size={18} /> Abrir player completo
              </Link>
            </section>
          )}
          {c.tipoMidia === 'pdf' && (
            <div className="flex flex-col items-start gap-3">
              <BotaoLink to={`/app/conteudo/${c.id}/ler`} icone={BookOpenText}>
                {salvo?.paginaAtual && salvo.paginaAtual > 1 ? `Continuar na página ${salvo.paginaAtual}` : 'Ler o material'}
              </BotaoLink>
              {salvo?.concluidoEm && (
                <p className="inline-flex items-center gap-2 font-semibold text-sucesso">
                  <CircleCheck aria-hidden size={20} /> Você concluiu esta leitura.
                </p>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-start gap-3">
            <BotaoFavorito conteudoId={c.id} titulo={c.titulo} />
            <BotaoDownload conteudo={c} />
          </div>

          {c.checklist?.length ? (
            <ChecklistInterativo conteudo={c} aoConcluir={concluirLeitura} concluido={Boolean(salvo?.concluidoEm)} />
          ) : c.roteiro?.length ? (
            <RoteiroGuiado conteudo={c} aoConcluir={registrar} textoConcluir={c.pratica ? 'Concluir prática' : 'Concluir exercício'} />
          ) : c.texto?.length ? (
            <section aria-label="Texto" className="flex flex-col gap-4">
              {c.texto.map((p) => (
                <p key={p} className="max-w-leitura text-leitura">
                  {p}
                </p>
              ))}
              {c.fonte && <p className="text-apoio text-texto-secundario">Fonte: {c.fonte}</p>}
              {c.tipoMidia === 'texto' && (
                <Link to={`/app/conteudo/${c.id}/ler`} className="inline-flex toque-minimo items-center gap-2 self-start rounded-medio font-semibold text-link underline underline-offset-4 foco-visivel">
                  <BookOpenText aria-hidden size={18} /> Ler com letra maior
                </Link>
              )}
              {c.pratica ? (
                feitaHoje ? (
                  <p className="inline-flex items-center gap-2 font-semibold text-sucesso" role="status">
                    <CircleCheck aria-hidden size={20} /> Você marcou esta prática hoje.
                  </p>
                ) : (
                  <Botao variante="secundario" icone={CircleCheck} onClick={() => void registrar()} className="self-start">
                    Marcar como realizada
                  </Botao>
                )
              ) : salvo?.concluidoEm ? (
                <p className="inline-flex items-center gap-2 font-semibold text-sucesso" role="status">
                  <CircleCheck aria-hidden size={20} /> Você concluiu esta leitura.
                </p>
              ) : (
                <Botao variante="secundario" icone={CircleCheck} onClick={concluirLeitura} className="self-start">
                  Marcar como lido
                </Botao>
              )}
            </section>
          ) : null}

          {c.pratica && praticasDoTipo.length > 0 && (
            <section aria-labelledby="historico-pratica">
              <CabecalhoSecao id="historico-pratica" titulo="Últimas vezes" />
              <ul className="flex flex-col gap-1 text-texto-secundario">
                {praticasDoTipo.slice(0, 5).map((p) => (
                  <li key={p.realizadaEm}>{formatarData(p.realizadaEm)}</li>
                ))}
              </ul>
              <Link to="/app/espiritualidade/historico" className="mt-2 inline-flex toque-minimo items-center rounded-medio font-semibold text-link underline underline-offset-4 foco-visivel">
                Ver todas as minhas práticas
              </Link>
            </section>
          )}
          {!emColecao && <MateriaisComplementares ids={c.materiais} id={`materiais-${c.id}`} />}
        </>
      )}

      {!emColecao && (modulo === 'mente' || modulo === 'pausa') && <AvisoCuidado />}
      {!emColecao && c.demonstrativo && <AvisoDemonstracao titulo="Conteúdo de demonstração">{AVISO_DEMO[c.tipoMidia]} Os conteúdos oficiais substituem este material.</AvisoDemonstracao>}
      {!emColecao && <TambemEm conteudo={c} />}
      {!emColecao && <Relacionados conteudo={c} />}
    </article>
  );
}

/** O mesmo conteúdo em séries e jornadas: mesmo id, mesmo arquivo, sem cópia (PROMPT 06, seção 6). */
function TambemEm({ conteudo }: { conteudo: Conteudo }) {
  const consulta = useConsulta(async () => (await listarJornadas()).filter((j) => j.etapas.some((e) => e.conteudoIds.includes(conteudo.id))), [conteudo.id]);
  const lista = consulta.dados ?? [];
  if (lista.length === 0) return null;
  return (
    <section aria-labelledby="titulo-tambem-em">
      <CabecalhoSecao id="titulo-tambem-em" titulo="Também faz parte de" />
      <ul className="flex flex-col gap-2">
        {lista.map((j) => {
          const Icone = ICONE_JORNADA[j.tipo];
          return (
            <li key={j.id}>
              <Link to={rotaDaJornada(j)} className="flex toque-minimo items-center gap-3 rounded-medio px-1 font-semibold text-link underline-offset-4 foco-visivel hover:underline">
                <Icone aria-hidden size={20} className="shrink-0 text-destaque" />
                <span>
                  {VOCABULARIO[j.tipo].tipo}: {j.titulo}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Relacionados({ conteudo }: { conteudo: Conteudo }) {
  const moduloDe = useModuloDe();
  const consulta = useConsulta(async () => (await listarConteudos({ categoriaId: conteudo.categoriaId })).filter((x) => x.id !== conteudo.id).slice(0, 3), [conteudo.id, conteudo.categoriaId]);
  if (consulta.situacao !== 'sucesso' || consulta.dados.length === 0) return null;
  return (
    <section aria-labelledby="titulo-relacionados">
      <CabecalhoSecao id="titulo-relacionados" titulo="Você também pode gostar" />
      <ListaConteudos consulta={consulta} modulo={moduloDe(conteudo)} rotulo="Conteúdos relacionados" vazio={{ titulo: '' }} />
    </section>
  );
}
