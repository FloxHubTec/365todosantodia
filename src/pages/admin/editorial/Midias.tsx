/**
 * B25M e B25MD · Biblioteca de mídias (PROMPT 10, seção 6). Um arquivo, vários conteúdos:
 * nada é duplicado. Antes de remover, a tela mostra onde o arquivo é usado; mídia em uso por
 * conteúdo ativo não pode ser removida.
 */
import { useMemo, useState } from 'react';
import { ArrowLeft, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { AbrirArquivo, HistoricoEditorial, LINK, ListaVinculos, PreviaMidia, tamanhoLegivel, useBaseEditorial } from '@/features/editorial/comum';
import { DialogoNovaMidia, DialogoTrocarArquivo, OPCOES_TIPO_ARQUIVO } from '@/features/editorial/DialogoMidia';
import { usePermissao } from '@/hooks/usePermissao';
import { editarMidia, removerMidia } from '@/services/editorial';
import type { ArquivoMidia, BaseEditorial } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { vinculosDaMidia, type TipoArquivo } from '@/utils/editorial';
import { formatarDataHora, formatarDuracaoCurta } from '@/utils/formatacao';
import { normalizar } from '@/utils/texto';

const ROTULO_TIPO = Object.fromEntries(OPCOES_TIPO_ARQUIVO.map((o) => [o.valor, o.texto.split(' (')[0]])) as Record<TipoArquivo, string>;
const SITUACAO: Record<ArquivoMidia['status'], { texto: string; tom: 'sucesso' | 'neutro' | 'atencao' }> = { ativo: { texto: 'Em uso', tom: 'sucesso' }, substituido: { texto: 'Substituída', tom: 'neutro' }, removido: { texto: 'Removida', tom: 'atencao' } };

export function BibliotecaMidias() {
  const consulta = useBaseEditorial();
  const permitido = usePermissao();
  const [parametros, setParametros] = useSearchParams();
  const [cadastrando, setCadastrando] = useState(false);
  const base = consulta.dados;
  const tipo = parametros.get('tipo') ?? '';
  const termo = parametros.get('q') ?? '';
  const mostrarRemovidas = parametros.get('removidas') === '1';
  const lista = useMemo(
    () => (base?.midias ?? []).filter((m) => (!tipo || m.tipo === tipo) && (mostrarRemovidas || m.status !== 'removido') && (!termo || normalizar(`${m.nome} ${m.autor ?? ''} ${m.origem}`).includes(normalizar(termo)))).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [base, tipo, termo, mostrarRemovidas],
  );
  const definir = (k: string, v: string) => {
    const p = new URLSearchParams(parametros);
    if (v) p.set(k, v);
    else p.delete(k);
    setParametros(p, { replace: true });
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Biblioteca de mídias"
        descricao="Áudios, vídeos, imagens, PDFs e legendas usados no aplicativo. Cada arquivo existe uma vez e pode servir a vários conteúdos."
        acoes={
          permitido('midias', 'criar') ? (
            <Botao tamanho="admin" icone={Plus} onClick={() => setCadastrando(true)}>
              Cadastrar mídia
            </Botao>
          ) : undefined
        }
      />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar a biblioteca" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !base ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid gap-3 tablet:grid-cols-2">
            <CampoBusca tamanho="admin" rotulo="Buscar por nome, autor ou origem" valorInicial={termo} aoBuscar={(t) => definir('q', t)} />
            <Seletor tamanho="admin" rotulo="Tipo" value={tipo} onChange={(e) => definir('tipo', e.target.value)} opcaoVazia="Todos" opcoes={OPCOES_TIPO_ARQUIVO.map((o) => ({ valor: o.valor, texto: ROTULO_TIPO[o.valor] }))} />
          </div>
          <CaixaSelecao tamanho="admin" rotulo="Mostrar mídias removidas" checked={mostrarRemovidas} onChange={(e) => definir('removidas', e.target.checked ? '1' : '')} />
          <p className="text-admin-corpo" role="status">
            {lista.length} {lista.length === 1 ? 'mídia' : 'mídias'}
          </p>
          <Tabela<ArquivoMidia, string>
            legenda="Mídias"
            itens={lista}
            chaveItem={(m) => m.id}
            vazio="Nenhuma mídia com esses filtros."
            colunas={[
              { chave: 'nome', titulo: 'Nome', cabecalhoLinha: true, render: (m) => <Link to={`/admin/midias/${m.id}`} className={`${LINK} break-words`}>{m.nome}</Link> },
              { chave: 'tipo', titulo: 'Tipo', render: (m) => ROTULO_TIPO[m.tipo as TipoArquivo] },
              { chave: 'tamanho', titulo: 'Tamanho', render: (m) => tamanhoLegivel(m.tamanhoBytes), alinhamento: 'direita' },
              { chave: 'duracao', titulo: 'Duração', render: (m) => (m.duracaoSegundos ? formatarDuracaoCurta(m.duracaoSegundos) : m.paginas ? `${m.paginas} páginas` : 'Não se aplica') },
              { chave: 'versao', titulo: 'Versão', render: (m) => m.versao, alinhamento: 'direita' },
              { chave: 'usos', titulo: 'Usada em', render: (m) => { const n = vinculosDaMidia(m.id, base).length; return n ? `${n} ${n === 1 ? 'item' : 'itens'}` : 'Nenhum'; } },
              { chave: 'situacao', titulo: 'Situação', render: (m) => <SeloStatus tom={SITUACAO[m.status].tom} tamanho="admin">{SITUACAO[m.status].texto}</SeloStatus> },
            ]}
          />
        </div>
      )}
      <DialogoNovaMidia aberto={cadastrando} tipoInicial="audio" aoFechar={() => setCadastrando(false)} aoCadastrar={() => consulta.recarregar()} />
    </>
  );
}

export function DetalheMidia() {
  const { id } = useParams();
  const consulta = useBaseEditorial(id);
  const base = consulta.dados;
  if (consulta.situacao === 'erro' && !base) return <EstadoErro tamanho="admin" titulo="Não foi possível abrir a mídia" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!base) return <Carregando />;
  const midia = base.midias.find((m) => m.id === id);
  if (!midia) return consulta.situacao === 'carregando' ? <Carregando /> : <EstadoVazio nivelTitulo={1} titulo="Mídia não encontrada" acao={<BotaoLink to="/admin/midias" tamanho="admin">Ver biblioteca</BotaoLink>} />;
  return <FichaMidia key={`${midia.id}-${midia.versao}-${base.atualizacoes[`midia:${midia.id}`]?.em ?? ''}`} base={base} midia={midia} aoMudar={consulta.recarregar} />;
}

function FichaMidia({ base, midia, aoMudar }: { base: BaseEditorial; midia: ArquivoMidia; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [dados, setDados] = useState({ nome: midia.nome, origem: midia.origem, direitos: midia.direitos, autor: midia.autor ?? '', permiteDownload: midia.permiteDownload });
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [trocando, setTrocando] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const vinculos = vinculosDaMidia(midia.id, base);
  const emUso = vinculos.filter((v) => v.ativo);
  // Arquivo protegido: a prévia usa o link temporário de um conteúdo que usa esta mídia.
  const conteudoDaMidia = vinculos.find((v) => v.tipo === 'conteudo')?.id ?? null;
  const removida = midia.status === 'removido';
  const podeEditar = permitido('midias', 'editar') && !removida;

  const salvar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      await editarMidia(operador, midia.id, { ...dados, autor: dados.autor || null, duracaoSegundos: midia.duracaoSegundos, paginas: midia.paginas });
      mostrar({ tom: 'sucesso', mensagem: 'Informações da mídia salvas.' });
      aoMudar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  };
  const remover = async () => {
    try {
      await removerMidia(operador, midia.id);
      mostrar({ tom: 'sucesso', mensagem: 'Mídia removida da biblioteca.' });
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
    setRemovendo(false);
  };

  const info: Array<[string, string]> = [
    ['Identificador', midia.id],
    ['Tipo', ROTULO_TIPO[midia.tipo as TipoArquivo]],
    ['Formato', midia.formato],
    ['Tamanho', tamanhoLegivel(midia.tamanhoBytes)],
    ['Duração', midia.duracaoSegundos ? formatarDuracaoCurta(midia.duracaoSegundos) : midia.paginas ? `${midia.paginas} páginas` : 'Não se aplica'],
    ['Versão', String(midia.versao)],
    ['Situação', SITUACAO[midia.status].texto],
    ['Cadastro', midia.cadastradoEm ? formatarDataHora(midia.cadastradoEm) : 'Sem data registrada'],
    ['Onde está o arquivo', midia.url ? 'No armazenamento do aplicativo' : 'Arquivo ainda não enviado'],
  ];

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={midia.nome}
        antes={
          <BotaoLink to="/admin/midias" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Biblioteca de mídias
          </BotaoLink>
        }
        acoes={
          <span className="flex flex-wrap gap-2">
            {podeEditar && midia.tipo !== 'legenda' && (
              <Botao tamanho="admin" variante="secundario" icone={RefreshCw} onClick={() => setTrocando(true)}>
                Trocar arquivo
              </Botao>
            )}
            {permitido('midias', 'excluir') && !removida && (
              <Botao tamanho="admin" variante="secundario" icone={Trash2} onClick={() => setRemovendo(true)}>
                Remover
              </Botao>
            )}
          </span>
        }
      />
      <div className="flex max-w-4xl flex-col gap-6">
        {removida && <Alerta tom="atencao" titulo="Mídia removida">Ela não aparece mais para novas escolhas. Conteúdos arquivados que a usavam mantêm o registro.</Alerta>}
        <dl className="grid gap-x-6 gap-y-3 rounded-grande border border-borda bg-superficie p-4 tablet:grid-cols-2">
          {info.map(([rotulo, valor]) => (
            <div key={rotulo} className="flex min-w-0 flex-col">
              <dt className="text-admin-legenda text-texto-secundario">{rotulo}</dt>
              <dd className="font-semibold wrap-anywhere">{valor}</dd>
            </div>
          ))}
        </dl>
        {midia.url && !removida && (
          <section aria-labelledby="previa-midia" className="flex flex-col gap-2">
            <h2 id="previa-midia" className="text-admin-subtitulo font-semibold">
              Prévia
            </h2>
            {midia.tipo === 'audio' && <PreviaMidia tipo="audio" url={midia.url} conteudoId={conteudoDaMidia} rotulo={`Ouvir ${midia.nome}`} className="w-full max-w-md" />}
            {midia.tipo === 'video' && <PreviaMidia tipo="video" url={midia.url} conteudoId={conteudoDaMidia} rotulo={`Assistir ${midia.nome}`} className="w-full max-w-md" />}
            {midia.tipo === 'imagem' && <img src={midia.url} alt={`Prévia de ${midia.nome}`} className="max-h-64 w-auto rounded-medio border border-borda" />}
            {(midia.tipo === 'pdf' || midia.tipo === 'legenda') && (
              <AbrirArquivo url={midia.url} conteudoId={conteudoDaMidia}>
                Abrir o arquivo numa nova aba
              </AbrirArquivo>
            )}
          </section>
        )}
        <section aria-labelledby="usos" className="flex flex-col gap-2">
          <h2 id="usos" className="text-admin-subtitulo font-semibold">
            Onde é usada
          </h2>
          <ListaVinculos vinculos={vinculos} vazio="Nenhum conteúdo usa esta mídia." />
          {emUso.length > 0 && <p className="text-admin-legenda text-texto-secundario">Em uso por {emUso.length} {emUso.length === 1 ? 'item ativo' : 'itens ativos'}: não pode ser removida.</p>}
        </section>
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void salvar();
          }}
        >
          <fieldset className="flex flex-col gap-4" disabled={!podeEditar}>
            <legend className="mb-2 text-admin-subtitulo font-semibold">Informações e direitos</legend>
            <Campo tamanho="admin" rotulo="Nome na biblioteca" value={dados.nome} onChange={(e) => setDados({ ...dados, nome: e.target.value })} maxLength={120} obrigatorio />
            <Campo tamanho="admin" rotulo="Origem" value={dados.origem} onChange={(e) => setDados({ ...dados, origem: e.target.value })} maxLength={120} />
            <AreaTexto tamanho="admin" rotulo="Direitos de uso" value={dados.direitos} onChange={(e) => setDados({ ...dados, direitos: e.target.value })} rows={2} maxLength={300} obrigatorio />
            <Campo tamanho="admin" rotulo="Autor ou responsável" value={dados.autor} onChange={(e) => setDados({ ...dados, autor: e.target.value })} maxLength={120} />
            <CaixaSelecao tamanho="admin" rotulo="Permitir download pelo assinante" checked={dados.permiteDownload} onChange={(e) => setDados({ ...dados, permiteDownload: e.target.checked })} />
          </fieldset>
          {erro && (
            <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
              {erro}
            </Alerta>
          )}
          {podeEditar && (
            <Botao type="submit" tamanho="admin" carregando={salvando} textoCarregando="Salvando" className="self-start">
              Salvar informações
            </Botao>
          )}
        </form>
        <HistoricoEditorial tipo="midia" id={midia.id} versao={`${midia.versao}`} />
      </div>
      {trocando && <DialogoTrocarArquivo midia={midia} aberto aoFechar={() => setTrocando(false)} aoTrocar={aoMudar} />}
      <DialogoConfirmacao
        tamanho="admin"
        aberto={removendo}
        aoFechar={() => setRemovendo(false)}
        aoConfirmar={() => void remover()}
        titulo="Remover esta mídia?"
        mensagem={emUso.length ? `Ela é usada em: ${emUso.map((v) => v.titulo).join('; ')}. Troque o arquivo desses conteúdos ou arquive-os antes.` : vinculos.length ? `Só conteúdos arquivados a usam: ${vinculos.map((v) => v.titulo).join('; ')}.` : 'Nenhum conteúdo usa esta mídia.'}
        textoConfirmar="Remover mídia"
        textoCancelar="Manter mídia"
        critico
      />
    </>
  );
}
