import { CircleCheck, Lock, Maximize2 } from 'lucide-react';
import { Link } from 'react-router';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { ControlesPlayer } from '@/features/player/ControlesPlayer';
import { useConsulta } from '@/hooks/useConsulta';
import { liberadoNoPlano, listarConteudos } from '@/services/conteudos';
import type { Conteudo } from '@/types';
import { dataCivil, formatarData, formatarDuracaoCurta } from '@/utils/formatacao';
import { AutorConteudo } from './AutorConteudo';
import { AvisoCuidado } from './AvisoCuidado';
import { BotaoDownload } from './BotaoDownload';
import { BotaoFavorito } from './BotaoFavorito';
import { CapaConteudo } from './CapaConteudo';
import { ListaConteudos } from './ListaConteudos';
import { RoteiroGuiado } from './RoteiroGuiado';
import { ICONE_MODULO } from './icones';
import { TIPO_MIDIA } from './rotulos';
import { useAutores } from './useAcervo';
import { useModuloDe } from './useModuloDe';

/**
 * Detalhe de qualquer conteúdo (A30), reutilizado pelas orações e pelo exame. Abrir a
 * página não conclui nada: concluir exige ouvir até o limite ou um toque explícito.
 */
export function DetalheConteudo({ conteudo: c, sobretitulo, nivelTitulo = 1 }: { conteudo: Conteudo; sobretitulo?: string; nivelTitulo?: 1 | 2 }) {
  const { assinatura } = useSessao();
  const biblioteca = useBibliotecaPessoal();
  const autores = useAutores();
  const moduloDe = useModuloDe();
  const modulo = moduloDe(c);
  const liberado = liberadoNoPlano(c, assinatura?.planoId ?? null);
  const salvo = biblioteca.progresso.get(c.id);
  const hoje = dataCivil();
  const praticasDoTipo = c.pratica ? biblioteca.praticas.filter((p) => p.tipo === c.pratica) : [];
  const feitaHoje = praticasDoTipo.some((p) => p.data === hoje);
  const Titulo = nivelTitulo === 1 ? 'h1' : 'h2';
  const detalhes = [TIPO_MIDIA[c.tipoMidia], c.duracaoSegundos ? formatarDuracaoCurta(c.duracaoSegundos) : null].filter(Boolean).join(' · ');

  const concluirLeitura = () => {
    const agora = new Date().toISOString();
    biblioteca.salvarProgresso({ conteudoId: c.id, posicaoSegundos: salvo?.posicaoSegundos ?? 0, duracaoSegundos: salvo?.duracaoSegundos ?? c.duracaoSegundos ?? 0, iniciadoEm: salvo?.iniciadoEm ?? agora, atualizadoEm: agora, concluidoEm: salvo?.concluidoEm ?? agora });
  };
  const registrar = async () => {
    if (c.pratica) await biblioteca.registrarPratica(c.pratica, c.id);
    concluirLeitura();
  };

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        <CapaConteudo url={c.capaUrl} icone={ICONE_MODULO[modulo]} proporcao="larga" noite={c.pratica === 'oracao_noite'} />
        <div className="flex flex-col gap-2">
          {sobretitulo && <p className="sobretitulo text-sobretitulo text-destaque">{sobretitulo}</p>}
          <Titulo className="hyphens-auto break-words font-titulo text-titulo-tela font-semibold">{c.titulo}</Titulo>
          <p className="text-apoio text-texto-secundario">{detalhes}</p>
          {c.descricao && <p className="text-texto-secundario">{c.descricao}</p>}
        </div>
        <AutorConteudo autor={autores.get(c.autorId)} />
      </header>

      {!liberado ? (
        <div className="flex flex-col items-start gap-3 rounded-grande border border-borda bg-card p-5">
          <p className="inline-flex items-center gap-2 font-semibold">
            <Lock aria-hidden size={20} className="text-destaque" /> Disponível em outros planos
          </p>
          <p className="text-texto-secundario">Este conteúdo faz parte de um plano diferente do seu. Você pode ver os detalhes da sua assinatura no perfil.</p>
          <BotaoLink to="/app/perfil/assinatura" variante="secundario" tamanho="compacto">
            Ver minha assinatura
          </BotaoLink>
        </div>
      ) : (
        <>
          {c.arquivoUrl && (
            <section aria-label="Áudio" className="flex flex-col gap-3">
              <ControlesPlayer conteudo={c} />
              <Link to={`/app/ouvir/${c.id}`} className="inline-flex toque-minimo items-center gap-2 self-start rounded-medio font-semibold text-link underline-offset-4 foco-visivel hover:underline">
                <Maximize2 aria-hidden size={18} /> Abrir player completo
              </Link>
            </section>
          )}
          <div className="flex flex-wrap gap-3">
            <BotaoFavorito conteudoId={c.id} titulo={c.titulo} />
            <BotaoDownload conteudo={c} />
          </div>

          {c.roteiro?.length ? (
            <RoteiroGuiado conteudo={c} aoConcluir={registrar} textoConcluir={c.pratica ? 'Concluir prática' : 'Concluir exercício'} />
          ) : c.texto?.length ? (
            <section aria-label="Texto" className="flex flex-col gap-4">
              {c.texto.map((p) => (
                <p key={p} className="text-leitura">
                  {p}
                </p>
              ))}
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
        </>
      )}

      {(modulo === 'mente' || modulo === 'pausa') && <AvisoCuidado />}
      {c.demonstrativo && (
        <AvisoDemonstracao titulo="Conteúdo de demonstração">
          Texto escrito pela equipe do aplicativo como exemplo. O áudio é uma trilha instrumental de exemplo, sem voz. Os conteúdos oficiais substituem este material.
        </AvisoDemonstracao>
      )}
      <Relacionados conteudo={c} />
    </article>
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
