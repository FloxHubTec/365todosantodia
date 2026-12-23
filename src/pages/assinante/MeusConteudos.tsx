/**
 * A63 Meus favoritos e A64 Meus downloads (PROMPT 08, seções 12 a 14). Leem a lista única de
 * favoritos e os downloads reais do aparelho (BibliotecaPessoal): nada é copiado.
 */
import { PLANO_GRATIS } from '@/utils/acessoInstitucional';
import { useEffect, useState } from 'react';
import { ChevronRight, CircleAlert, Download, HardDrive, Heart, HeartOff, RotateCcw, Trash2, X } from 'lucide-react';
import { Link } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Seletor } from '@/components/ui/Campo';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { Interruptor } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { SeloStatus, type TomStatus } from '@/components/ui/SeloStatus';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { destinoConteudo } from '@/features/conteudos/destino';
import { rotaDaJornada } from '@/features/conteudos/jornadas';
import { TIPO_MIDIA, VOCABULARIO } from '@/features/conteudos/rotulos';
import { ListaDados } from '@/features/perfil/Blocos';
import { conexaoIdentificavel, usePreferenciasDownload } from '@/features/perfil/preferencias';
import { downloadsVencidos, porTamanho } from '@/utils/downloadAutomatico';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos, listarJornadas } from '@/services/conteudos';
import { listarDownloads } from '@/services/downloads';
import { acessoAoConteudo, acessoAJornada } from '@/services/elegibilidade';
import { listarModelos } from '@/services/planner';
import type { Conteudo, Jornada, SituacaoDownload } from '@/types';
import { dataCivil, formatarData } from '@/utils/formatacao';
import { formatarTamanho, normalizar } from '@/utils/texto';

const voltarPerfil = <BotaoVoltar destinoPadrao="/app/perfil" />;


type TipoFavoritoTela = 'audio' | 'video' | 'reflexao' | 'oracao' | 'ebook' | 'aula' | 'ferramenta' | 'serie' | 'travessia' | 'retiro' | 'treinamento' | 'modelo';

const TIPOS_FAVORITO: Array<{ valor: TipoFavoritoTela; texto: string }> = [
  { valor: 'audio', texto: 'Áudios' },
  { valor: 'video', texto: 'Vídeos' },
  { valor: 'reflexao', texto: 'Reflexões e leituras' },
  { valor: 'oracao', texto: 'Orações' },
  { valor: 'ebook', texto: 'E-books e PDFs' },
  { valor: 'aula', texto: 'Aulas' },
  { valor: 'ferramenta', texto: 'Ferramentas práticas' },
  { valor: 'serie', texto: 'Séries e cursos' },
  { valor: 'travessia', texto: 'Travessias' },
  { valor: 'retiro', texto: 'Retiros' },
  { valor: 'treinamento', texto: 'Treinamentos' },
  { valor: 'modelo', texto: 'Modelos de planejamento' },
];

interface ItemFavorito {
  id: string;
  tipo: TipoFavoritoTela | null;
  titulo: string;
  rotuloTipo: string;
  para: string | null;
  /** Motivo de não abrir agora, em linguagem simples. */
  aviso: string | null;
  conteudo: Conteudo | null;
}

function classificarConteudo(c: Conteudo, aulas: Set<string>): TipoFavoritoTela {
  if (c.pratica === 'oracao_manha' || c.pratica === 'oracao_noite') return 'oracao';
  if (aulas.has(c.id)) return 'aula';
  if (c.tipoMidia === 'audio') return 'audio';
  if (c.tipoMidia === 'video') return 'video';
  if (c.tipoMidia === 'pdf') return 'ebook';
  if (c.tipoMidia === 'exercicio' || c.checklist) return 'ferramenta';
  return 'reflexao';
}

const tipoDaJornada = (j: Jornada): TipoFavoritoTela => (j.tipo === 'curso' ? 'serie' : j.tipo);

interface FontesFavoritos {
  conteudos: Conteudo[];
  jornadas: Jornada[];
  modelos: Array<{ id: string; titulo: string }>;
}

/** Um item por favorito, na ordem salva. Favorito que saiu do acervo continua listado (seção 12). */
function montarFavoritos(ids: string[], { conteudos, jornadas, modelos }: FontesFavoritos, planoId: string | null, hoje: string): ItemFavorito[] {
  const aulas = new Set(jornadas.filter((j) => ['serie', 'curso', 'treinamento'].includes(j.tipo)).flatMap((j) => j.etapas.flatMap((e) => e.conteudoIds)));
  return ids.map((id): ItemFavorito => {
    const c = conteudos.find((x) => x.id === id);
    if (c) {
      const acesso = acessoAoConteudo(c, { planoId, hoje });
      const t = classificarConteudo(c, aulas);
      return {
        id,
        tipo: t,
        titulo: c.titulo,
        rotuloTipo: TIPOS_FAVORITO.find((x) => x.valor === t)?.texto ?? TIPO_MIDIA[c.tipoMidia],
        para: destinoConteudo(c),
        aviso: acesso.situacao === 'outro_plano' ? (planoId === PLANO_GRATIS ? 'Disponível para assinantes' : 'Disponível em outro plano') : acesso.situacao === 'indisponivel' ? 'Temporariamente indisponível' : null,
        conteudo: c,
      };
    }
    const j = jornadas.find((x) => x.id === id);
    if (j) {
      const acesso = acessoAJornada(j, { planoId, hoje });
      return { id, tipo: tipoDaJornada(j), titulo: j.titulo, rotuloTipo: VOCABULARIO[j.tipo].tipo, para: rotaDaJornada(j), aviso: acesso.situacao === 'outro_plano' ? (planoId === PLANO_GRATIS ? 'Disponível para assinantes' : 'Disponível em outro plano') : null, conteudo: null };
    }
    const m = modelos.find((x) => x.id === id);
    if (m) return { id, tipo: 'modelo', titulo: m.titulo, rotuloTipo: 'Modelo de planejamento', para: '/app/planner/modelos', aviso: null, conteudo: null };
    return { id, tipo: null, titulo: 'Conteúdo que não está mais disponível', rotuloTipo: 'Indisponível', para: null, aviso: 'Este conteúdo saiu do aplicativo. Você pode removê-lo da lista.', conteudo: null };
  });
}

/** A63 Meus favoritos: conteúdos e coleções salvos, num só lugar. */
export function MeusFavoritos() {
  const { planoAcesso } = useSessao();
  const biblioteca = useBibliotecaPessoal();
  const [termo, setTermo] = useState('');
  const [tipo, setTipo] = useState('');
  const chave = biblioteca.favoritos.join(',');
  const consulta = useConsulta(async () => {
    const ids = biblioteca.favoritos;
    const [conteudos, jornadas, modelos] = await Promise.all([ids.length ? listarConteudos({ ids }) : Promise.resolve([]), listarJornadas(), listarModelos()]);
    return { conteudos, jornadas, modelos };
  }, [chave]);
  const hoje = dataCivil();

  const itens = consulta.dados ? montarFavoritos(biblioteca.favoritos, consulta.dados, planoAcesso, hoje) : [];
  const busca = normalizar(termo);
  const filtrados = itens.filter((i) => (!tipo || i.tipo === tipo) && (!busca || normalizar(i.titulo).includes(busca)));
  const tiposPresentes = TIPOS_FAVORITO.filter((t) => itens.some((i) => i.tipo === t.valor));

  return (
    <>
      <CabecalhoPagina antes={voltarPerfil} icone={Heart} titulo="Meus favoritos" descricao="Tudo o que você salvou no aplicativo, num só lugar." />
      {consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir seus favoritos agora" aoTentarNovamente={consulta.recarregar} />
      ) : !biblioteca.carregado || !consulta.dados ? (
        <EsqueletoLista linhas={4} rotulo="Carregando seus favoritos" />
      ) : itens.length === 0 ? (
        <EstadoVazio icone={Heart} titulo="Nenhum favorito ainda" descricao="Toque em Favoritar em um conteúdo, uma série ou uma travessia para encontrá-los aqui." />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-1 gap-3 celular:grid-cols-2 texto-ampliado:celular:grid-cols-1">
            <CampoBusca rotulo="Buscar nos favoritos" aoBuscar={setTermo} />
            <Seletor rotulo="Tipo" opcaoVazia="Todos os tipos" opcoes={tiposPresentes} value={tipo} onChange={(e) => setTipo(e.target.value)} />
          </div>
          <p className="mb-3 text-apoio text-texto-secundario" aria-live="polite">
            {filtrados.length === 1 ? '1 favorito' : `${filtrados.length} favoritos`}
          </p>
          {filtrados.length === 0 ? (
            <EstadoVazio titulo="Nenhum favorito com esse filtro" descricao="Mude a busca ou o tipo para ver outros itens." />
          ) : (
            <ul className="flex flex-col gap-3" aria-label="Favoritos">
              {filtrados.map((i) => (
                <li key={i.id} className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-4">
                  <div className="flex min-w-0 flex-col gap-0.5 wrap-break-word">
                    <span className="text-legenda font-semibold text-destaque">{i.rotuloTipo}</span>
                    {i.para ? (
                      <Link to={i.para} className="self-start rounded-medio text-titulo-item font-semibold text-link foco-visivel">
                        {i.titulo}
                      </Link>
                    ) : (
                      <span className="text-titulo-item font-semibold">{i.titulo}</span>
                    )}
                    {i.aviso && (
                      <span className="flex items-center gap-1.5 text-apoio text-texto-secundario">
                        <CircleAlert aria-hidden size={18} /> {i.aviso}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {i.conteudo?.permiteDownload && i.conteudo.arquivoUrl && !i.aviso && biblioteca.downloads.get(i.id)?.situacao !== 'concluido' && (
                      <Botao variante="secundario" tamanho="compacto" icone={Download} onClick={() => i.conteudo && void biblioteca.baixar(i.conteudo)} disabled={biblioteca.downloads.get(i.id)?.situacao === 'baixando'}>
                        {biblioteca.downloads.get(i.id)?.situacao === 'baixando' ? 'Baixando' : 'Baixar'}
                      </Botao>
                    )}
                    {biblioteca.downloads.get(i.id)?.situacao === 'concluido' && <SeloStatus tom="sucesso">Disponível sem internet</SeloStatus>}
                    <Botao variante="terciario" tamanho="compacto" icone={HeartOff} onClick={() => void biblioteca.alternarFavorito(i.id, i.tipo === 'modelo' ? 'modelo' : i.conteudo ? 'conteudo' : 'jornada')}>
                      Remover dos favoritos
                    </Botao>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

const SITUACAO_DOWNLOAD: Record<SituacaoDownload, { texto: string; tom: TomStatus }> = {
  concluido: { texto: 'Disponível sem internet', tom: 'sucesso' },
  baixando: { texto: 'Baixando', tom: 'informacao' },
  interrompido: { texto: 'Download interrompido', tom: 'atencao' },
  falha: { texto: 'Download não concluído', tom: 'erro' },
};

/** Espaço usado pelo aplicativo neste aparelho, quando o navegador informa. */
function useEspacoUsado() {
  const [uso, setUso] = useState<number | null>(null);
  useEffect(() => {
    let ativo = true;
    void navigator.storage?.estimate?.().then((e) => ativo && setUso(typeof e.usage === 'number' ? e.usage : null)).catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, []);
  return uso;
}

/** A64 Meus downloads. Só mostra "sem internet" quando o arquivo está mesmo guardado. */
export function MeusDownloads() {
  const { titularId } = useSessao();
  const biblioteca = useBibliotecaPessoal();
  const espaco = useEspacoUsado();
  const [prefs] = usePreferenciasDownload(titularId ?? 'sem-conta');
  const [ordem, setOrdem] = useState<'recentes' | 'maiores'>('recentes');
  const [confirmarLimpeza, setConfirmarLimpeza] = useState(false);
  const [limpando, setLimpando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const estados = [...biblioteca.downloads.entries()].map(([id, e]) => `${id}:${e.situacao}`).join(',');
  const consulta = useConsulta(async () => {
    if (!titularId) return { registros: [], conteudos: [] };
    const registros = await listarDownloads(titularId);
    const ids = registros.map((r) => r.conteudoId);
    return { registros, conteudos: ids.length ? await listarConteudos({ ids }) : [] };
  }, [titularId, estados]);
  const todos = consulta.dados?.registros ?? [];
  const registros = ordem === 'maiores' ? porTamanho(todos) : todos;
  const totalBytes = todos.filter((r) => r.situacao === 'concluido').reduce((s, r) => s + r.bytes, 0);
  const vencidos = downloadsVencidos(todos, prefs.removerAposDias, new Date()).map((r) => r.conteudoId).join(',');

  // Preferência "Remover downloads antigos": aplicada ao abrir esta tela. Só arquivos de mídia.
  useEffect(() => {
    if (!vencidos) return;
    const ids = vencidos.split(',');
    void (async () => {
      for (const id of ids) await biblioteca.removerDoAparelho(id, true);
      setAviso(`${ids.length === 1 ? '1 download antigo foi removido' : `${ids.length} downloads antigos foram removidos`} conforme sua preferência.`);
      consulta.recarregar();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vencidos]);

  const limparTudo = async () => {
    setLimpando(true);
    for (const r of todos.filter((x) => x.situacao !== 'baixando')) await biblioteca.removerDoAparelho(r.conteudoId, true);
    setLimpando(false);
    setConfirmarLimpeza(false);
    setAviso('Todos os downloads foram removidos deste aparelho. Seu diário e seu planner continuam guardados.');
    consulta.recarregar();
  };

  return (
    <>
      <CabecalhoPagina antes={voltarPerfil} icone={Download} titulo="Meus downloads" descricao="Conteúdos guardados neste aparelho para ouvir, assistir ou ler sem internet." />
      {consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir seus downloads agora" aoTentarNovamente={consulta.recarregar} />
      ) : !consulta.dados ? (
        <EsqueletoLista linhas={3} rotulo="Carregando seus downloads" />
      ) : (
        <div className="flex flex-col gap-8">
          <ListaDados
            rotulo="Espaço"
            itens={[
              { rotulo: 'Downloads guardados', valor: registros.filter((r) => r.situacao === 'concluido').length },
              { rotulo: 'Espaço dos downloads', valor: totalBytes ? formatarTamanho(totalBytes) : 'Nenhum' },
              espaco !== null && { rotulo: 'Espaço usado pelo aplicativo', valor: formatarTamanho(espaco) },
            ]}
          />
          {aviso && (
            <Alerta tom="informacao" titulo={aviso} />
          )}
          {registros.length > 0 && (
            <div className="flex flex-wrap items-end justify-between gap-3">
              <Seletor rotulo="Ordenar" value={ordem} onChange={(e) => setOrdem(e.target.value as 'recentes' | 'maiores')} opcoes={[{ valor: 'recentes', texto: 'Mais recentes' }, { valor: 'maiores', texto: 'Maiores primeiro' }]} />
              <Botao variante="secundario" icone={Trash2} onClick={() => setConfirmarLimpeza(true)}>
                Remover todos os downloads
              </Botao>
            </div>
          )}
          {registros.length === 0 ? (
            <EstadoVazio icone={HardDrive} titulo="Nenhum download neste aparelho" descricao="Nos conteúdos com a opção Baixar, você guarda o arquivo para usar sem internet." />
          ) : (
            <ul className="flex flex-col gap-3" aria-label="Downloads">
              {registros.map((r) => {
                const c = consulta.dados?.conteudos.find((x) => x.id === r.conteudoId);
                const vivo = biblioteca.downloads.get(r.conteudoId);
                const situacao = vivo?.situacao ?? r.situacao;
                const guardado = situacao === 'concluido' && biblioteca.arquivoLocal(r.conteudoId) !== null;
                const rotulo = situacao === 'concluido' && !guardado ? { texto: 'Arquivo removido do aparelho', tom: 'neutro' as TomStatus } : SITUACAO_DOWNLOAD[situacao];
                return (
                  <li key={r.conteudoId} className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 basis-48 flex-col gap-0.5 wrap-break-word">
                        <span className="text-legenda font-semibold text-destaque">{c ? TIPO_MIDIA[c.tipoMidia] : 'Conteúdo'}</span>
                        <span className="text-titulo-item font-semibold">{c?.titulo ?? 'Conteúdo que não está mais disponível'}</span>
                        <span className="text-apoio text-texto-secundario">
                          {[r.bytes ? formatarTamanho(r.bytes) : null, r.baixadoEm ? `baixado em ${formatarData(r.baixadoEm)}` : null].filter(Boolean).join(', ') || 'Ainda sem arquivo'}
                        </span>
                      </div>
                      <SeloStatus tom={rotulo.tom}>{rotulo.texto}</SeloStatus>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {c && guardado && (
                        <Link to={destinoConteudo(c)} className="inline-flex items-center gap-1 rounded-medio font-semibold text-link foco-visivel toque-minimo">
                          Abrir <ChevronRight aria-hidden size={18} />
                        </Link>
                      )}
                      {situacao === 'baixando' && (
                        <Botao variante="terciario" tamanho="compacto" icone={X} onClick={() => biblioteca.cancelarDownload(r.conteudoId)}>
                          Cancelar download
                        </Botao>
                      )}
                      {c && (situacao === 'falha' || situacao === 'interrompido' || (situacao === 'concluido' && !guardado)) && (
                        <Botao variante="secundario" tamanho="compacto" icone={RotateCcw} onClick={() => void biblioteca.baixar(c)}>
                          Baixar de novo
                        </Botao>
                      )}
                      {situacao !== 'baixando' && (
                        <Botao variante="terciario" tamanho="compacto" icone={Trash2} onClick={() => void biblioteca.removerDoAparelho(r.conteudoId).then(consulta.recarregar)}>
                          Remover do aparelho
                        </Botao>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <PreferenciasDownloadSecao />
        </div>
      )}
      <DialogoConfirmacao
        aberto={confirmarLimpeza}
        aoFechar={() => setConfirmarLimpeza(false)}
        aoConfirmar={() => void limparTudo()}
        titulo="Remover todos os downloads?"
        mensagem="Os arquivos de áudio, vídeo e leitura saem deste aparelho. Seu diário, seu planner, seus favoritos e seu progresso continuam guardados. Você pode baixar de novo com internet."
        textoConfirmar="Remover todos"
        textoCancelar="Manter os downloads"
        critico
        carregando={limpando}
      />
    </>
  );
}

function PreferenciasDownloadSecao() {
  const { titularId } = useSessao();
  const [prefs, mudar] = usePreferenciasDownload(titularId ?? 'sem-conta');
  const identificavel = conexaoIdentificavel();
  return (
    <section aria-labelledby="titulo-preferencias-download" className="flex flex-col gap-4">
      <CabecalhoSecao id="titulo-preferencias-download" titulo="Preferências de download" descricao="Suas escolhas ficam guardadas neste aparelho." />
      <div className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-5">
        <Interruptor
          rotulo="Baixar o áudio do dia sozinho"
          descricao="Começa desligado para não gastar seus dados. Baixa o áudio do dia quando você abre o aplicativo com internet. Com o aplicativo fechado, nenhum navegador garante o download."
          ligado={prefs.automaticoAudioDiario}
          aoMudar={(v) => mudar({ ...prefs, automaticoAudioDiario: v })}
        />
        <Interruptor
          rotulo="Baixar só no Wi-Fi"
          descricao={identificavel ? 'Downloads automáticos esperam uma rede Wi-Fi.' : 'Seu navegador não informa se a conexão é Wi-Fi. Com esta opção ligada, o download automático espera. Para baixar em qualquer conexão, desligue.'}
          ligado={prefs.somenteWifi}
          aoMudar={(v) => mudar({ ...prefs, somenteWifi: v })}
        />
        <Seletor
          rotulo="Remover downloads antigos"
          ajuda="Só os arquivos de áudio, vídeo e leitura. Seu diário e seu planner nunca são apagados por esta opção."
          opcoes={[
            { valor: '', texto: 'Nunca remover sozinho' },
            { valor: '30', texto: 'Depois de 30 dias' },
            { valor: '90', texto: 'Depois de 90 dias' },
          ]}
          value={prefs.removerAposDias === null ? '' : String(prefs.removerAposDias)}
          onChange={(e) => mudar({ ...prefs, removerAposDias: e.target.value ? Number(e.target.value) : null })}
        />
      </div>
      <Alerta tom="informacao" titulo="Qualidade de mídia">
        Os arquivos são baixados na qualidade em que foram publicados. A escolha de qualidade aparece aqui quando houver mais de uma versão disponível.
      </Alerta>
    </section>
  );
}
