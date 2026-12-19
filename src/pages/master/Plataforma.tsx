/**
 * ADM Master (PROMPT 14, seções 17, 22 a 24): C10 · Configurações gerais, C10S · Segurança,
 * C11 · Integrações, C13 · Canais de comunicação, C27 · Monitoramento e infraestrutura,
 * C28 · Privacidade e LGPD e C29 · Minha conta Master. Nada aqui conecta serviço externo, pede
 * credencial ou mostra métrica que não existe.
 */
import { useState, type FormEvent, type ReactNode } from 'react';
import { LogOut, RefreshCw } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';

import { Tabela } from '@/components/ui/Tabela';
import { useAvisos } from '@/components/feedback/Avisos';
import { ROTULO_CATEGORIA_META, ROTULO_GRUPO, ROTULO_QUALIDADE_META, ROTULO_SITUACAO_META, TOM_SITUACAO_META, VARIAVEIS } from '@/config/gatilhos';
import { CANAIS_PREVISTOS, WEBHOOKS_COMUNICACAO } from '@/config/integracoes';
import { POLITICA_RETENCAO } from '@/config/retencao';
import { useSessao } from '@/contexts/SessaoContext';
import { useOperador } from '@/features/administracao/comum';
import { EditorCredenciais, SecaoWebhook } from '@/features/integracoes/Credenciais';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { enviarTesteEmail, enviarTesteWhatsapp, importarModeloWhatsApp, listarDestinatariosDeTeste, obterIntegracoes, sincronizarModelosWhatsapp } from '@/services/integracoes';
import { listarModelos } from '@/services/relacionamento';
import { estadoAplicacaoInstalavel } from '@/pwa/registrar';
import { obterConfiguracoes, obterMonitoramento, obterPrivacidade, PARAMETROS_PLATAFORMA, salvarConfiguracoes } from '@/services/plataforma';
import { executarManutencao, obterManutencao } from '@/services/manutencao';

import type { GrupoGatilho, ModeloMensagem, ModeloWhatsAppNaMeta, ResumoSincronizacaoWhatsapp, ResultadoTesteEmail, ResultadoTesteWhatsapp } from '@/types';
import { ErroEditorial, mensagemDeErro } from '@/types/erros';
import { formatarDataHora, formatarNumero } from '@/utils/formatacao';
import { EXEMPLO_VARIAVEIS, metaDoModelo, renderizar, textoComParametrosMapeados } from '@/utils/relacionamento';
import { validarEmail } from '@/utils/validacao';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';
const errosDoCampo = (e: unknown): Record<string, string> => (e instanceof ErroEditorial ? Object.fromEntries(e.faltas.map((f) => [f.campo, f.texto])) : {});

function ListaDados({ itens }: { itens: ReadonlyArray<readonly [string, string]> }) {
  return (
    <dl className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
      {itens.map(([t, v]) => (
        <div key={t} className="min-w-0 rounded-medio border border-borda bg-superficie p-4">
          <dt className="text-admin-legenda text-texto-secundario">{t}</dt>
          <dd className="text-admin-corpo font-semibold wrap-anywhere">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- C10 · Configurações gerais ---------- */

const ONDE_CONFIGURAR = [
  { titulo: 'Informações institucionais e canais de suporte', para: '/admin/institucional', texto: 'Textos institucionais, contatos e canais exibidos no aplicativo.' },
  { titulo: 'Configurações editoriais', para: '/admin/editorial/calendario', texto: 'Calendário, pendências e alimentação do aplicativo.' },
  { titulo: 'Configurações comerciais', para: '/admin/planos', texto: 'Planos, versões, preços e benefícios.' },
  { titulo: 'Configurações financeiras', para: '/master/financeiro/regras', texto: 'Regras de split, beneficiários e tarifas.' },
  { titulo: 'Parâmetros de distribuição', para: '/master/distribuicao', texto: 'Modo do motor, reutilização, alertas e horizonte.' },
  { titulo: 'Segurança', para: '/master/configuracoes/seguranca', texto: 'O que é simulado agora e o que a segunda fase exige.' },
  { titulo: 'Privacidade e retenção', para: '/master/privacidade', texto: 'Pedidos de titulares, documentos legais e retenção em preparação.' },
];

export function ConfiguracoesMaster() {
  const operador = useOperador();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => obterConfiguracoes(operador), [operador]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível carregar as configurações" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  const d = consulta.dados;
  const salvar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setErros({});
    setErroGeral(null);
    try {
      await salvarConfiguracoes(operador, { periodoPadraoLogsDias: Number(f.get('periodo')), avisoEquipe: String(f.get('aviso') ?? '') }, String(f.get('motivo') ?? ''));
      mostrar({ tom: 'sucesso', mensagem: 'Configurações salvas e registradas no histórico.' });
      setVersao((v) => v + 1);
      consulta.recarregar();
    } catch (x) {
      setErros(errosDoCampo(x));
      setErroGeral(mensagemDeErro(x));
    }
  };
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Configurações gerais" descricao="Parâmetros da plataforma e preferências operacionais autorizadas. Definições jurídicas, comerciais e financeiras definitivas dependem de decisão da responsável." />
      {!d ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-10">
          <section aria-labelledby="sec-conf-plat" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-conf-plat" titulo="Plataforma" descricao="Definidos no projeto. Mudança exige nova versão do aplicativo." />
            <ListaDados itens={PARAMETROS_PLATAFORMA} />
          </section>
          <section aria-labelledby="sec-conf-oper" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-conf-oper" titulo="Preferências operacionais" descricao={`Atualizadas em ${formatarDataHora(d.config.atualizadoEm)} por ${d.config.atualizadoPor}.`} />
            <form key={versao} onSubmit={salvar} className="flex max-w-2xl flex-col gap-4 rounded-grande border border-borda bg-superficie p-5" aria-label="Preferências operacionais" noValidate>
              <Campo tamanho="admin" rotulo="Período padrão da Central de Logs (dias)" name="periodo" type="number" min={1} max={365} defaultValue={String(d.config.periodoPadraoLogsDias)} ajuda="Período mostrado quando nenhuma data é escolhida. Nenhum registro é apagado." erro={erros.periodo} obrigatorio />
              <AreaTexto tamanho="admin" rotulo="Aviso para a equipe" name="aviso" defaultValue={d.config.avisoEquipe} ajuda="Aparece no topo dos painéis administrativos. Deixe vazio para não mostrar." erro={erros.aviso} />
              <AreaTexto tamanho="admin" rotulo="Motivo da alteração" name="motivo" erro={erros.motivo} obrigatorio />
              {erroGeral && !Object.keys(erros).length && <Alerta tom="erro" titulo={erroGeral} />}
              <div>
                <Botao type="submit" tamanho="admin">
                  Salvar configurações
                </Botao>
              </div>
            </form>
          </section>
          <section aria-labelledby="sec-conf-onde" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-conf-onde" titulo="Onde cada configuração fica" descricao="Cada assunto tem um módulo próprio. Nada é duplicado aqui." />
            <ul className="grid gap-3 tablet:grid-cols-2">
              {ONDE_CONFIGURAR.map((c) => (
                <li key={c.para} className="flex flex-col gap-1 rounded-medio border border-borda bg-superficie p-4">
                  <Link to={c.para} className={link}>
                    {c.titulo}
                  </Link>
                  <p className="text-admin-corpo text-texto-secundario">{c.texto}</p>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="sec-conf-hist" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-conf-hist" titulo="Histórico das configurações" descricao="Somente inserção." />
            <Tabela
              legenda="Histórico das configurações"
              colunas={[
                { chave: 'em', titulo: 'Quando', render: (h) => formatarDataHora(h.em) },
                { chave: 'd', titulo: 'O que mudou', cabecalhoLinha: true, render: (h) => h.detalhe },
                { chave: 'm', titulo: 'Motivo', render: (h) => h.motivo },
                { chave: 'p', titulo: 'Responsável', render: (h) => h.por.nome },
              ]}
              itens={d.historico}
              chaveItem={(h) => h.id}
              vazio={<EstadoVazio titulo="Nenhuma alteração registrada" />}
            />
          </section>
          <ManutencaoMaster />
        </div>
      )}
    </>
  );
}

/* ---------- C10S · Segurança ---------- */

const SEGURANCA: Array<[string, string, string]> = [
  ['Sessões administrativas', 'A sessão fica neste aparelho; sair encerra a sessão local.', 'Sessão no servidor com prazo, renovação e encerramento remoto.'],
  ['Autenticação reforçada', 'Não existe na demonstração.', 'Segundo fator obrigatório para o ADM Master no mesmo fluxo de entrada.'],
  ['Autorização efetiva', 'Conferida no aplicativo, só para demonstrar as regras.', 'Conferida no servidor e no banco (RLS) a cada leitura e gravação.'],
  ['Controle de dispositivos', 'Só o aparelho atual aparece.', 'Lista de aparelhos conectados com nome, data e encerramento.'],
  ['Revogação de sessões', 'Suspender ou arquivar um administrador vale na próxima leitura da sessão.', 'Revogação imediata no servidor.'],
  ['Alertas de segurança', 'Tentativas negadas e falhas aparecem na Central de Logs.', 'Alertas automáticos para a FloxHub em padrões suspeitos.'],
  ['Backup', 'Não há servidor; os dados de demonstração ficam neste aparelho.', 'Cópias periódicas do banco com teste de restauração.'],
  ['Recuperação', 'Recuperação de senha simulada, sem e-mail.', 'Recuperação por e-mail autenticado e procedimento de desastre.'],
  ['Retenção', 'Nada é apagado automaticamente ainda.', 'Política aprovada em 17/12/2026 por categoria de dado; a eliminação automática será ligada após ensaio com relatório.'],
  ['Proteção de dados', 'Diário e registros emocionais nunca saem do repositório da pessoa para a administração.', 'Criptografia em repouso, acesso mínimo e registro protegido contra alteração.'],
];

export function SegurancaMaster() {
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Configurações de segurança" descricao="Preparação dos requisitos da segunda fase. Nada aqui é segurança efetiva antes da integração real." />
      <Alerta tom="atencao" titulo="Fase 1: segurança simulada" className="mb-6">
        Ocultar na interface não é segurança. Autorização, autenticação reforçada e auditoria protegida só valem quando estiverem no servidor.
      </Alerta>
      <Tabela
        legenda="Requisitos de segurança"
        colunas={[
          { chave: 'i', titulo: 'Item', cabecalhoLinha: true, render: (x) => x[0] },
          { chave: 'h', titulo: 'Hoje, na demonstração', render: (x) => x[1] },
          { chave: 'f', titulo: 'Segunda fase', render: (x) => x[2] },
        ]}
        itens={SEGURANCA}
        chaveItem={(x) => x[0]}
        vazio={null}
      />
    </>
  );
}

/* ---------- C11 · Integrações ---------- */

export function IntegracoesMaster() {
  const operador = useOperador();
  const consulta = useConsulta(() => obterIntegracoes(operador), [operador]);

  if (consulta.situacao === 'erro') {
    return <EstadoErro tamanho="admin" titulo="Não foi possível carregar as integrações" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  }
  const lista = consulta.dados;

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Integrações" descricao="Credenciais dos serviços externos, guardadas cifradas no banco. A chave de criptografia fica só no servidor e o valor nunca volta para esta tela." />
      <Alerta tom="informacao" titulo="Sem redeploy para trocar uma credencial" className="mb-6">
        Ao salvar aqui, o servidor passa a usar o novo valor na próxima chamada. Os campos são de escrita apenas: depois de guardados, mostram só a dica dos últimos caracteres e o histórico. O Supabase continua configurado por variável de ambiente do servidor.
      </Alerta>
      {!lista ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          <EditorCredenciais servicos={lista} operador={operador} aoAlterar={consulta.recarregar} />
        </div>
      )}
    </>
  );
}

/* ---------- C13 · Canais de comunicação ---------- */

/** Requisitos do canal, além das credenciais, dentro da aba do próprio canal. */
function RequisitosDoCanal({ chave }: { chave: string }) {
  const canal = CANAIS_PREVISTOS.find((c) => c.chave === chave);
  if (!canal) return null;
  return (
    <section aria-labelledby={`canal-requisitos-${chave}`} className="flex flex-col gap-3 border-t border-borda pt-5">
      <CabecalhoSecao variante="admin" nivel={3} id={`canal-requisitos-${chave}`} titulo="Antes de conectar" descricao={`Requisitos do ${canal.nome}, além das credenciais.`} />
      <div className="flex flex-col gap-2 rounded-grande border border-borda bg-superficie p-5">
        <ul className="flex list-disc flex-col gap-1 pl-5 text-admin-corpo">
          {canal.previsto.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
      {chave === 'whatsapp' && (
        <p className="text-admin-corpo">
          A janela de atendimento de 24 horas permite responder livremente a quem escreveu. Fora dela, só modelo aprovado e com consentimento. Decisões pendentes em PD-070 e PD-148.
        </p>
      )}
    </section>
  );
}

export function CanaisComunicacao() {
  const operador = useOperador();
  const permitido = usePermissao();
  const consulta = useConsulta(() => obterIntegracoes(operador), [operador]);
  // WhatsApp primeiro: é o canal com modelo da Meta e webhook próprio.
  const servicos = ['whatsapp', 'email']
    .map((chave) => (consulta.dados ?? []).find((i) => i.chave === chave))
    .filter((i): i is NonNullable<typeof i> => Boolean(i));
  const webhook = WEBHOOKS_COMUNICACAO[0];
  const podeVerModelos = permitido('automacoes', 'visualizar');

  // Cada aba reúne só o que é do seu canal: credenciais, webhook, modelos e requisitos.
  const extras: Partial<Record<string, ReactNode>> = {
    whatsapp: (
      <>
        {webhook && <SecaoWebhook webhook={webhook} />}
        {podeVerModelos && <ModelosWhatsApp operador={operador} />}
        <RequisitosDoCanal chave="whatsapp" />
      </>
    ),
    email: (
      <>
        {podeVerModelos && <ModelosEmail operador={operador} />}
        <RequisitosDoCanal chave="email" />
      </>
    ),
  };

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Canais de comunicação" descricao="WhatsApp e e-mail: credenciais guardadas no cofre, endereço do webhook e modelos do WhatsApp segundo as regras da Meta." />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os canais" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !consulta.dados ? (
        <Carregando />
      ) : (
        <EditorCredenciais servicos={servicos} operador={operador} aoAlterar={consulta.recarregar} mostrarWebhook={false} extras={extras} />
      )}
    </>
  );
}

const contar = (n: number, um: string, muitos: string) => `${n} ${n === 1 ? um : muitos}`;

/** Nome local sugerido a partir do nome do template: sem sublinhado e com a primeira letra maiúscula. */
const nomeLocalSugerido = (nome: string) => {
  const limpo = nome.replace(/_+/g, ' ').trim();
  return limpo ? limpo.charAt(0).toUpperCase() + limpo.slice(1) : 'Modelo do WhatsApp';
};

/** Resultado da sincronização com a WABA: o que mudou, o que só existe na Meta e a importação. */
function ResumoSincronizacao({ resumo, operador, aoImportar }: { resumo: ResumoSincronizacaoWhatsapp; operador: ReturnType<typeof useOperador>; aoImportar: (importado: ModeloWhatsAppNaMeta) => void }) {
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const podeImportar = permitido('automacoes', 'criar');
  const [selecionado, setSelecionado] = useState<ModeloWhatsAppNaMeta | null>(null);
  const [nome, setNome] = useState('');
  const [grupo, setGrupo] = useState<GrupoGatilho>('boas_vindas');
  const [mapeamento, setMapeamento] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [faltas, setFaltas] = useState<Record<string, string>>({});
  const tom = resumo.aviso ? 'informacao' : resumo.falhas.length ? 'atencao' : 'sucesso';

  const abrir = (remoto: ModeloWhatsAppNaMeta) => {
    setSelecionado(remoto);
    setNome(nomeLocalSugerido(remoto.nome));
    setGrupo('boas_vindas');
    setMapeamento(Object.fromEntries(remoto.parametros.map((p) => [p, VARIAVEIS.some((v) => v.chave === p) ? p : ''])));
    setErro(null);
    setFaltas({});
  };

  const importar = async () => {
    if (!selecionado) return;
    setSalvando(true);
    setErro(null);
    setFaltas({});
    try {
      const salvo = await importarModeloWhatsApp(operador, {
        remoto: selecionado,
        nome,
        grupo,
        parametros: selecionado.parametros.map((origem) => ({ origem, destino: mapeamento[origem] ?? '' })),
      });
      mostrar({ tom: 'sucesso', mensagem: `${salvo.nome} entrou como rascunho. Ative em Modelos de mensagem para escolhê-lo nas automações.` });
      aoImportar(selecionado);
      setSelecionado(null);
    } catch (e) {
      setFaltas(errosDoCampo(e));
      if (!(e instanceof ErroEditorial)) setErro(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Alerta tom={tom} titulo={resumo.aviso ? 'Demonstração' : 'Sincronização concluída'}>
        {resumo.aviso ?? (
          <ul className="flex list-disc flex-col gap-1 pl-5">
            <li>{contar(resumo.naMeta, 'modelo na conta comercial da Meta', 'modelos na conta comercial da Meta')}{resumo.truncado ? ', com a lista limitada às primeiras páginas' : ''}.</li>
            <li>{contar(resumo.atualizados.length, 'atualizado no aplicativo', 'atualizados no aplicativo')}.</li>
            <li>{contar(resumo.semModeloLocal.length, 'existe só na Meta', 'existem só na Meta')}, sem modelo local.</li>
            {resumo.divergentes.length > 0 && <li>{contar(resumo.divergentes.length, 'tem texto diferente do aprovado na Meta', 'têm texto diferente do aprovado na Meta')}: {resumo.divergentes.map((d) => d.nome).join(', ')}.</li>}
            {resumo.falhas.map((f) => <li key={f.nome}>{f.nome}: {f.mensagem}</li>)}
          </ul>
        )}
      </Alerta>
      {resumo.semModeloLocal.length > 0 && (
        <Tabela
          legenda="Modelos na Meta sem modelo local"
          colunas={[
            { chave: 'nome', titulo: 'Nome na Meta', cabecalhoLinha: true, render: (m) => <code className="rounded-pequeno bg-fundo-secundario px-2 py-0.5 text-admin-legenda">{m.nome}</code> },
            { chave: 'idioma', titulo: 'Idioma', render: (m) => m.idioma },
            { chave: 'categoria', titulo: 'Categoria', render: (m) => ROTULO_CATEGORIA_META[m.categoria] },
            { chave: 'situacao', titulo: 'Situação na Meta', render: (m) => <SeloStatus tom={TOM_SITUACAO_META[m.situacao]} tamanho="admin">{ROTULO_SITUACAO_META[m.situacao]}</SeloStatus> },
            { chave: 'qualidade', titulo: 'Qualidade', render: (m) => ROTULO_QUALIDADE_META[m.qualidade] },
            ...(podeImportar
              ? [{ chave: 'acao', titulo: 'Ação', render: (m: ModeloWhatsAppNaMeta) => <Botao tamanho="adminPequeno" variante="secundario" onClick={() => abrir(m)}>Trazer para o aplicativo</Botao> }]
              : []),
          ]}
          itens={resumo.semModeloLocal}
          chaveItem={(m) => `${m.idMeta}:${m.idioma}`}
          vazio={null}
        />
      )}
      {selecionado && (
        <section aria-labelledby="importar-modelo-meta" className="flex flex-col gap-4 rounded-grande border border-borda bg-superficie p-5">
          <CabecalhoSecao variante="admin" nivel={3} id="importar-modelo-meta" titulo={`Trazer ${selecionado.nome} para o aplicativo`} descricao="O modelo entra como rascunho. Depois de ativado em Modelos de mensagem, ele aparece no seletor das automações." />
          <Campo tamanho="admin" rotulo="Nome no aplicativo" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} erro={faltas.nome} obrigatorio />
          <Seletor
            tamanho="admin"
            rotulo="Grupo"
            value={grupo}
            onChange={(e) => setGrupo(e.target.value as GrupoGatilho)}
            opcoes={(Object.keys(ROTULO_GRUPO) as GrupoGatilho[]).filter((g) => g !== 'avulso').map((g) => ({ valor: g, texto: ROTULO_GRUPO[g] }))}
            erro={faltas.grupo}
            ajuda="Organiza o modelo na lista. A categoria da Meta é guardada separada."
          />
          {selecionado.parametros.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-borda pt-4">
              <p className="text-admin-rotulo font-semibold">Parâmetros do template</p>
              <p className="text-admin-corpo text-texto-secundario">Cada parâmetro precisa de uma variável autorizada do aplicativo. A ordem é mantida.</p>
              {selecionado.parametros.map((parametro) => (
                <Seletor
                  key={parametro}
                  tamanho="admin"
                  rotulo={`{{${parametro}}}`}
                  value={mapeamento[parametro] ?? ''}
                  onChange={(e) => setMapeamento((m) => ({ ...m, [parametro]: e.target.value }))}
                  opcoes={VARIAVEIS.map((v) => ({ valor: v.chave, texto: `${v.nome} ({{${v.chave}}})` }))}
                  opcaoVazia="Escolha a variável"
                  erro={faltas.parametros}
                />
              ))}
              {faltas.parametros && <p className="text-erro text-admin-legenda font-semibold">{faltas.parametros}</p>}
            </div>
          )}
          <div className="flex flex-col gap-1 border-t border-borda pt-4">
            <p className="text-admin-rotulo font-semibold">Prévia do texto</p>
            <p className="whitespace-pre-wrap text-admin-corpo">
              {textoComParametrosMapeados(selecionado.corpo, Object.entries(mapeamento).map(([origem, destino]) => ({ origem, destino })))}
            </p>
          </div>
          {erro && <Alerta tom="erro" titulo="Não foi possível trazer o modelo">{erro}</Alerta>}
          <div className="flex flex-wrap gap-3">
            <Botao tamanho="admin" carregando={salvando} textoCarregando="Criando" onClick={() => void importar()}>
              Criar modelo em rascunho
            </Botao>
            <Botao tamanho="admin" variante="terciario" onClick={() => setSelecionado(null)}>
              Cancelar
            </Botao>
          </div>
        </section>
      )}
    </div>
  );
}

/** Envio de teste de um modelo para uma assinante, fora da fila das automações. */
function TesteWhatsApp({ modelo, operador, aoFechar }: { modelo: ModeloMensagem; operador: ReturnType<typeof useOperador>; aoFechar: () => void }) {
  const consulta = useConsulta(() => listarDestinatariosDeTeste(operador), [operador]);
  const { mostrar } = useAvisos();
  const [usuarioId, setUsuarioId] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoTesteWhatsapp | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const meta = metaDoModelo(modelo);
  const previa = renderizar(modelo.texto, EXEMPLO_VARIAVEIS);

  const enviar = async () => {
    if (!usuarioId) {
      setErro('Escolha a assinante que vai receber o teste.');
      return;
    }
    setEnviando(true);
    setErro(null);
    setResultado(null);
    try {
      const r = await enviarTesteWhatsapp(operador, { modeloId: modelo.id, usuarioId });
      setResultado(r);
      mostrar({ tom: r.ok ? 'sucesso' : 'informacao', mensagem: r.mensagem });
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section aria-labelledby="teste-whatsapp" className="flex flex-col gap-4 rounded-grande border border-borda bg-superficie p-5">
      <CabecalhoSecao variante="admin" nivel={3} id="teste-whatsapp" titulo={`Enviar teste: ${modelo.nome}`} descricao="A mensagem sai para o telefone do cadastro da assinante escolhida, com valores de exemplo. Não entra na fila das automações." />
      <dl className="grid gap-3 tablet:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-admin-legenda text-texto-secundario">Modelo na Meta</dt>
          <dd className="text-admin-corpo font-semibold wrap-anywhere">{meta.nome} ({meta.idioma})</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-admin-legenda text-texto-secundario">Situação na Meta</dt>
          <dd>
            <SeloStatus tom={TOM_SITUACAO_META[meta.situacao]} tamanho="admin">{ROTULO_SITUACAO_META[meta.situacao]}</SeloStatus>
          </dd>
        </div>
      </dl>
      <div className="flex flex-col gap-1">
        <p className="text-admin-rotulo font-semibold">Prévia com valores de exemplo</p>
        <p className="whitespace-pre-wrap rounded-medio bg-fundo-secundario p-3 text-admin-corpo">{previa.texto}</p>
        {previa.faltando.length > 0 && <p className="text-admin-legenda text-texto-secundario">Sem exemplo para: {previa.faltando.join(', ')}.</p>}
      </div>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as assinantes" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <Seletor
          tamanho="admin"
          rotulo="Assinante"
          value={usuarioId}
          onChange={(e) => setUsuarioId(e.target.value)}
          opcaoVazia={consulta.situacao === 'carregando' ? 'Carregando' : 'Escolha'}
          opcoes={(consulta.dados ?? []).map((d) => ({ valor: d.usuarioId, texto: `${d.nome} (${d.numero})` }))}
          ajuda="O número vem do cadastro. Sem telefone válido, o envio é recusado."
        />
      )}
      {erro && <Alerta tom="erro" titulo="Não foi possível enviar">{erro}</Alerta>}
      {resultado && <Alerta tom={resultado.ok ? 'sucesso' : 'atencao'} titulo={resultado.mensagem} />}
      <div className="flex flex-wrap gap-3">
        <Botao tamanho="admin" carregando={enviando} textoCarregando="Enviando" onClick={() => void enviar()}>
          Enviar mensagem de teste
        </Botao>
        <Botao tamanho="admin" variante="terciario" onClick={aoFechar}>
          Fechar
        </Botao>
      </div>
    </section>
  );
}

/** Modelos do WhatsApp com a situação na Meta. O envio real exige modelo aprovado. */
function ModelosWhatsApp({ operador }: { operador: ReturnType<typeof useOperador> }) {
  const consulta = useConsulta(() => listarModelos(operador), [operador]);
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [sincronizando, setSincronizando] = useState(false);
  const [resumo, setResumo] = useState<ResumoSincronizacaoWhatsapp | null>(null);
  const [teste, setTeste] = useState<ModeloMensagem | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const modelos = (consulta.dados ?? []).filter((l) => l.modelo.canal === 'whatsapp' && l.modelo.categoria !== 'avulso');
  const podeSincronizar = permitido('integracoes', 'gerenciar') && permitido('automacoes', 'editar');
  const podeTestar = permitido('integracoes', 'gerenciar');

  const aoImportar = (importado: ModeloWhatsAppNaMeta) => {
    setResumo((r) => (r ? { ...r, semModeloLocal: r.semModeloLocal.filter((m) => m.idMeta !== importado.idMeta) } : r));
    consulta.recarregar();
  };

  const sincronizar = async () => {
    setSincronizando(true);
    setErro(null);
    try {
      const resultado = await sincronizarModelosWhatsapp(operador);
      setResumo(resultado);
      if (resultado.aviso) mostrar({ tom: 'informacao', mensagem: resultado.aviso });
      else if (resultado.atualizados.length) mostrar({ tom: 'sucesso', mensagem: `${contar(resultado.atualizados.length, 'modelo atualizado', 'modelos atualizados')} com a Meta.` });
      else mostrar({ tom: 'informacao', mensagem: 'Nenhum modelo local precisou de atualização.' });
      consulta.recarregar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSincronizando(false);
    }
  };

  return (
    <section aria-labelledby="c13-modelos" className="flex flex-col gap-3">
      <CabecalhoSecao
        variante="admin"
        id="c13-modelos"
        titulo="Modelos do WhatsApp"
        descricao="Cada modelo precisa ser aprovado pela Meta antes de sair. A situação abaixo é a registrada no modelo."
        acao={
          podeSincronizar ? (
            <Botao tamanho="admin" variante="secundario" icone={RefreshCw} carregando={sincronizando} textoCarregando="Sincronizando" onClick={() => void sincronizar()}>
              Sincronizar com a Meta
            </Botao>
          ) : undefined
        }
      />
      <Alerta tom="informacao" titulo="Aprovação e qualidade são da Meta">
        Criar e acompanhar o modelo no WhatsApp Manager. O envio também exige consentimento da pessoa e, fora da janela de 24 horas, um modelo aprovado.
      </Alerta>
      {erro && <Alerta tom="erro" titulo="Não foi possível sincronizar">{erro}</Alerta>}
      {resumo && <ResumoSincronizacao resumo={resumo} operador={operador} aoImportar={aoImportar} />}
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os modelos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <Tabela
          legenda="Modelos do WhatsApp"
          carregando={consulta.situacao === 'carregando'}
          colunas={[
            { chave: 'nome', titulo: 'Modelo', cabecalhoLinha: true, render: (l) => <Link className={link} to={`/admin/automacoes/modelos/${l.modelo.id}`}>{l.modelo.nome}</Link> },
            { chave: 'grupo', titulo: 'Grupo', render: (l) => ROTULO_GRUPO[l.modelo.categoria] },
            { chave: 'meta', titulo: 'Nome na Meta', render: (l) => <code className="rounded-pequeno bg-fundo-secundario px-2 py-0.5 text-admin-legenda">{metaDoModelo(l.modelo).nome}</code> },
            { chave: 'situacao', titulo: 'Situação na Meta', render: (l) => { const m = metaDoModelo(l.modelo); return <SeloStatus tom={TOM_SITUACAO_META[m.situacao]} tamanho="admin">{ROTULO_SITUACAO_META[m.situacao]}</SeloStatus>; } },
            { chave: 'qualidade', titulo: 'Qualidade', render: (l) => ROTULO_QUALIDADE_META[metaDoModelo(l.modelo).qualidade] },
            ...(podeTestar ? [{ chave: 'teste', titulo: 'Ação', render: (l: { modelo: ModeloMensagem }) => <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setTeste(l.modelo)}>Enviar teste</Botao> }] : []),
          ]}
          itens={modelos}
          chaveItem={(l) => l.modelo.id}
          vazio={<EstadoVazio titulo="Nenhum modelo do WhatsApp" descricao="Crie um modelo no canal WhatsApp em Modelos de mensagem." acao={<Link to="/admin/automacoes/modelos/novo" className={link}>Novo modelo</Link>} />}
        />
      )}
      {teste && <TesteWhatsApp modelo={teste} operador={operador} aoFechar={() => setTeste(null)} />}
    </section>
  );
}

/** Envio de teste de um modelo de e-mail para um endereço. */
function TesteEmail({ modelo, operador, aoFechar }: { modelo: ModeloMensagem; operador: ReturnType<typeof useOperador>; aoFechar: () => void }) {
  const { sessao } = useSessao();
  const { mostrar } = useAvisos();
  const [destino, setDestino] = useState(sessao?.usuario.email ?? '');
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoTesteEmail | null>(null);
  const [erroDestino, setErroDestino] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const previa = renderizar(modelo.texto, EXEMPLO_VARIAVEIS);

  const enviar = async () => {
    const problema = validarEmail(destino);
    setErroDestino(problema);
    if (problema) return;
    setEnviando(true);
    setErro(null);
    setResultado(null);
    try {
      const r = await enviarTesteEmail(operador, { modeloId: modelo.id, email: destino.trim() });
      setResultado(r);
      mostrar({ tom: r.ok ? 'sucesso' : 'informacao', mensagem: r.mensagem });
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section aria-labelledby="teste-email" className="flex flex-col gap-4 rounded-grande border border-borda bg-superficie p-5">
      <CabecalhoSecao variante="admin" nivel={3} id="teste-email" titulo={`Enviar teste: ${modelo.nome}`} descricao="O e-mail sai com os valores de exemplo das variáveis. Não entra na fila das automações." />
      <dl className="grid gap-3 tablet:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-admin-legenda text-texto-secundario">Assunto</dt>
          <dd className="text-admin-corpo font-semibold wrap-anywhere">{modelo.titulo}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-admin-legenda text-texto-secundario">Grupo</dt>
          <dd className="text-admin-corpo font-semibold">{ROTULO_GRUPO[modelo.categoria]}</dd>
        </div>
      </dl>
      <div className="flex flex-col gap-1">
        <p className="text-admin-rotulo font-semibold">Prévia com valores de exemplo</p>
        <p className="whitespace-pre-wrap rounded-medio bg-fundo-secundario p-3 text-admin-corpo">{previa.texto}</p>
        {previa.faltando.length > 0 && <p className="text-admin-legenda text-texto-secundario">Sem exemplo para: {previa.faltando.join(', ')}.</p>}
      </div>
      <Campo
        tamanho="admin"
        rotulo="E-mail de destino"
        name="destino-email"
        type="email"
        value={destino}
        onChange={(e) => setDestino(e.target.value)}
        erro={erroDestino ?? undefined}
        ajuda="Endereço que recebe o teste. Nada é enviado para assinantes."
        obrigatorio
      />
      {erro && <Alerta tom="erro" titulo="Não foi possível enviar">{erro}</Alerta>}
      {resultado && <Alerta tom={resultado.ok ? 'sucesso' : 'atencao'} titulo={resultado.mensagem} />}
      <div className="flex flex-wrap gap-3">
        <Botao tamanho="admin" carregando={enviando} textoCarregando="Enviando" onClick={() => void enviar()}>
          Enviar e-mail de teste
        </Botao>
        <Botao tamanho="admin" variante="terciario" onClick={aoFechar}>
          Fechar
        </Botao>
      </div>
    </section>
  );
}

/** Modelos de e-mail com o envio de teste para um endereço. */
function ModelosEmail({ operador }: { operador: ReturnType<typeof useOperador> }) {
  const consulta = useConsulta(() => listarModelos(operador), [operador]);
  const permitido = usePermissao();
  const [teste, setTeste] = useState<ModeloMensagem | null>(null);
  const modelos = (consulta.dados ?? []).filter((l) => l.modelo.canal === 'email');
  const podeTestar = permitido('integracoes', 'gerenciar');

  return (
    <section aria-labelledby="c13-modelos-email" className="flex flex-col gap-3 border-t border-borda pt-5">
      <CabecalhoSecao variante="admin" nivel={3} id="c13-modelos-email" titulo="Modelos de e-mail" descricao="Escolha um modelo para enviar um e-mail de teste com valores de exemplo." />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os modelos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <Tabela
          legenda="Modelos de e-mail"
          carregando={consulta.situacao === 'carregando'}
          colunas={[
            { chave: 'nome', titulo: 'Modelo', cabecalhoLinha: true, render: (l) => <Link className={link} to={`/admin/automacoes/modelos/${l.modelo.id}`}>{l.modelo.nome}</Link> },
            { chave: 'grupo', titulo: 'Grupo', render: (l) => ROTULO_GRUPO[l.modelo.categoria] },
            { chave: 'assunto', titulo: 'Assunto', render: (l) => l.modelo.titulo },
            ...(podeTestar ? [{ chave: 'teste', titulo: 'Ação', render: (l: { modelo: ModeloMensagem }) => <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setTeste(l.modelo)}>Enviar teste</Botao> }] : []),
          ]}
          itens={modelos}
          chaveItem={(l) => l.modelo.id}
          vazio={<EstadoVazio titulo="Nenhum modelo de e-mail" descricao="Crie um modelo no canal E-mail em Modelos de mensagem." acao={<Link to="/admin/automacoes/modelos/novo" className={link}>Novo modelo</Link>} />}
        />
      )}
      {teste && <TesteEmail modelo={teste} operador={operador} aoFechar={() => setTeste(null)} />}
    </section>
  );
}

/* ---------- C27 · Monitoramento e infraestrutura ---------- */
export function MonitoramentoMaster() {
  const operador = useOperador();
  const consulta = useConsulta(() => obterMonitoramento(operador), [operador]);
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível carregar o monitoramento" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  const d = consulta.dados;
  const periodo = 'Registros deste aparelho';
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Monitoramento e infraestrutura" descricao="Só o que o aplicativo registra de fato. Disponibilidade, desempenho e infraestrutura serão medidos no servidor na segunda fase." />
      <Alerta tom="informacao" titulo="Dados demonstrativos" className="mb-6">
        Os números vêm da base local deste aparelho e das simulações. Não há servidor nem métricas de infraestrutura nesta fase.
      </Alerta>
      {!d ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-10">
          <section aria-labelledby="sec-mon-servicos" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-mon-servicos" titulo={`Versão ${d.versao} e serviços`} />
            <ListaDados itens={d.servicos.map((s) => [s.nome, s.situacao] as const)} />
          </section>
          <section aria-labelledby="sec-mon-ind" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-mon-ind" titulo="Ocorrências e falhas" descricao="Cada número abre a lista correspondente." />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
              <CartaoMetrica titulo="Falhas registradas" valor={d.falhasRegistradas} formatar={formatarNumero} periodo={periodo} para="/master/auditoria?resultado=falha" />
              <CartaoMetrica titulo="Problemas de permissão" valor={d.problemasPermissao} formatar={formatarNumero} periodo={periodo} para="/master/auditoria?resultado=negado" />
              <CartaoMetrica titulo="Registros aguardando o servidor" valor={d.sincronizacaoPendente} formatar={formatarNumero} periodo="Fila de sincronização local" para="/master/auditoria?categoria=sincronizacao" />
              <CartaoMetrica titulo="Falhas de automação" valor={d.falhasAutomacao} formatar={formatarNumero} periodo="Fila de comunicações simuladas" para="/admin/automacoes/fila?status=falhou" />
              <CartaoMetrica titulo="Divergências financeiras" valor={d.divergenciasFinanceiras} formatar={formatarNumero} periodo="Divergências e registros ausentes" para="/admin/financeiro/conciliacao?situacao=divergencia" />
              <CartaoMetrica titulo="Divergências do split" valor={d.divergenciasSplit} formatar={formatarNumero} periodo="Conciliação do split" para="/admin/financeiro/conciliacao-split?situacao=divergencia" />
            </div>
          </section>
          <EsteAparelho />
          <section aria-labelledby="sec-mon-oc" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-mon-oc" titulo="Ocorrências técnicas por tipo" descricao={`${formatarNumero(d.totalOcorrencias)} ocorrências registradas no aplicativo, só com códigos. O detalhe por pessoa fica na Central de suporte.`} />
            <Tabela
              legenda="Ocorrências técnicas por tipo"
              colunas={[
                { chave: 'n', titulo: 'Tipo', cabecalhoLinha: true, render: (o) => o.nome },
                { chave: 'q', titulo: 'Quantidade', alinhamento: 'direita', render: (o) => formatarNumero(o.quantidade) },
              ]}
              itens={d.ocorrencias}
              chaveItem={(o) => o.tipo}
              vazio={null}
            />
            <Link to="/master/suporte" className={link}>
              Investigar uma pessoa na Central de suporte
            </Link>
          </section>
        </div>
      )}
    </>
  );
}

/** Aplicativo instalável neste aparelho (PROMPT 15, seção 25). De outra pessoa, só pelo pedido de ajuda. */
function EsteAparelho() {
  const consulta = useConsulta(() => estadoAplicacaoInstalavel(), []);
  const d = consulta.dados;
  return (
    <section aria-labelledby="sec-mon-aparelho" className="flex flex-col gap-3">
      <CabecalhoSecao variante="admin" id="sec-mon-aparelho" titulo="Este aparelho" descricao="Instalação, preparação para uso sem internet e versão guardada. De um assinante, estas informações chegam pelo pedido de ajuda, com autorização dele." />
      {!d ? (
        <Carregando />
      ) : (
        <ListaDados
          itens={[
            ['Aberto como aplicativo instalado', d.instalado ? 'Sim' : 'Não'],
            ['Uso sem internet', !d.suportado ? 'Navegador sem suporte' : d.ativo ? 'Preparado' : 'Não preparado (só no build de produção, depois da primeira abertura)'],
            ['Versão guardada', d.versao ?? 'Nenhuma'],
            ['Caches do aplicativo', d.caches.length ? d.caches.join(', ') : 'Nenhum'],
          ]}
        />
      )}
    </section>
  );
}

/* ---------- C28 · Privacidade e LGPD ---------- */

/** Política aprovada: a fonte fica em src/config/retencao.ts. */
const RETENCAO = POLITICA_RETENCAO;

export function PrivacidadeMaster() {
  const operador = useOperador();
  const consulta = useConsulta(() => obterPrivacidade(operador), [operador]);
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Privacidade e LGPD" descricao="Pedidos de titulares, documentos legais vigentes e retenção em preparação. Nenhuma exclusão definitiva acontece nesta fase." />
      <div className="flex flex-col gap-10">
        <section aria-labelledby="sec-priv-pedidos" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-priv-pedidos" titulo="Pedidos de exclusão de conta" descricao="Registrados pela própria pessoa no aplicativo. A exclusão definitiva fica para a segunda fase." />
          {consulta.situacao === 'erro' ? (
            <EstadoErro tamanho="admin" titulo="Não foi possível carregar os pedidos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
          ) : (
            <Tabela
              legenda="Pedidos de exclusão de conta"
              carregando={consulta.situacao === 'carregando'}
              colunas={[
                { chave: 'n', titulo: 'Número', cabecalhoLinha: true, render: (p) => p.numero },
                { chave: 'e', titulo: 'Pedido em', render: (p) => formatarDataHora(p.solicitacao.solicitadaEm) },
                { chave: 's', titulo: 'Situação', render: () => 'Registrado, aguardando a segunda fase' },
              ]}
              itens={consulta.dados?.pedidos ?? []}
              chaveItem={(p) => p.usuarioId}
              vazio={<EstadoVazio titulo="Nenhum pedido registrado" descricao="Quando alguém pedir a exclusão da conta no aplicativo, o pedido aparece aqui." />}
            />
          )}
        </section>
        <section aria-labelledby="sec-priv-docs" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-priv-docs" titulo="Documentos legais vigentes" descricao="Versões de demonstração, sem texto jurídico definitivo." />
          <ul className="flex flex-col gap-2">
            <li>
              <a href="/termos" className={link} target="_blank" rel="noreferrer">
                Termos de uso (abre em nova aba)
              </a>
            </li>
            <li>
              <a href="/privacidade" className={link} target="_blank" rel="noreferrer">
                Política de privacidade (abre em nova aba)
              </a>
            </li>
          </ul>
        </section>
        <section aria-labelledby="sec-priv-ret" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-priv-ret" titulo="Retenção de dados" descricao="Política aprovada pela responsável em 17/12/2026. Os prazos jurídicos ainda passam por assessoria. A eliminação automática só será ligada depois de um ensaio com relatório." />
          <Tabela
            legenda="Retenção de dados"
            colunas={[
              { chave: 'c', titulo: 'Dados', cabecalhoLinha: true, render: (x) => x.nome },
              { chave: 'r', titulo: 'Prazo', render: (x) => x.prazo },
              { chave: 'o', titulo: 'Observação', render: (x) => x.observacao },
            ]}
            itens={RETENCAO}
            chaveItem={(x) => x.chave}
            vazio={null}
          />
        </section>
      </div>
    </>
  );
}

/* ---------- C29 · Minha conta Master ---------- */

export function MinhaContaMaster() {
  const { sessao, sair } = useSessao();
  const navegar = useNavigate();
  if (!sessao) return <Carregando />;
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Minha conta Master" descricao="Dados da conta, sessão atual e segurança. Senha e foto são alteradas em Minha conta, no aplicativo." />
      <div className="flex flex-col gap-10">
        <ListaDados
          itens={[
            ['Nome', sessao.usuario.nome],
            ['E-mail', sessao.usuario.email],
            ['Perfil', 'ADM Master FloxHub'],
            ['Sessão iniciada em', formatarDataHora(sessao.iniciadaEm)],
            ['Aparelhos conectados', 'Só este aparelho aparece nesta fase'],
            ['Segundo fator', 'Previsto para a segunda fase'],
          ]}
        />
        <div className="flex flex-wrap gap-3">
          <Link to="/app/perfil/seguranca" className={link}>
            Trocar a senha em Minha conta
          </Link>
          <Link to={`/master/auditoria/linha-do-tempo/${sessao.usuario.id}`} className={link}>
            Ver minhas atividades na auditoria
          </Link>
        </div>
        <div>
          <Botao
            tamanho="admin"
            variante="secundario"
            icone={LogOut}
            onClick={() =>
              void sair().then(() => {
                void navegar('/entrar', { replace: true });
              })
            }
          >
            Sair deste aparelho
          </Botao>
        </div>
      </div>
    </>
  );
}

/* ---------- C30 · Manutenção da base ---------- */

/**
 * Ações irreversíveis do ADM Master, com motivo e confirmação.
 * O servidor confere de novo a conta e repete as validações.
 */
export function ManutencaoMaster() {
  const operador = useOperador();
  const { sessao } = useSessao();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => obterManutencao(operador), [operador]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<'bloquear_contas_teste' | 'reiniciar' | null>(null);
  const email = sessao?.usuario.email ?? '';
  const d = consulta.dados;

  const executar = async (acao: 'bloquear_contas_teste' | 'reiniciar', dados: { motivo: string; confirmacao?: string }) => {
    setErros({});
    setErroGeral(null);
    setEnviando(acao);
    try {
      const r = await executarManutencao(operador, acao, dados);
      if (r.tipo === 'bloquear_contas_teste') {
        mostrar({ tom: 'sucesso', mensagem: r.bloqueadas.length ? `${r.bloqueadas.length} conta${r.bloqueadas.length > 1 ? 's' : ''} de teste bloqueada${r.bloqueadas.length > 1 ? 's' : ''}.` : 'Nenhuma conta @exemplo.test encontrada.' });
      } else {
        mostrar({ tom: 'sucesso', mensagem: `Base reiniciada. Foi mantida a conta ${r.mantido}. Saia e entre de novo.` });
      }
      consulta.recarregar();
    } catch (x) {
      setErros(errosDoCampo(x));
      setErroGeral(mensagemDeErro(x));
    } finally {
      setEnviando(null);
    }
  };

  return (
    <section aria-labelledby="sec-manutencao" className="flex flex-col gap-6">
      <CabecalhoSecao variante="admin" id="sec-manutencao" titulo="Manutenção da base" descricao="Limpeza de contas de teste e reinício da base pelo ADM Master. Área não delegável." />
      <Alerta tom="atencao" titulo="Ações irreversíveis">
        O reinício apaga assinantes, conteúdos, pagamentos, registros de auditoria e todas as contas do Auth, menos a sua. Não há como desfazer pelo aplicativo. Faça uma cópia de segurança do banco antes.
      </Alerta>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar a manutenção" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : consulta.situacao === 'carregando' && !d ? (
        <Carregando />
      ) : !d ? (
        <EstadoVazio titulo="Só no ambiente real" descricao="Na demonstração não há banco para limpar ou reiniciar." />
      ) : (
        <div className="flex flex-col gap-10">
          <section aria-labelledby="sec-man-prev" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-man-prev" titulo="O que existe agora" descricao="Números da base conectada, atualizados ao abrir esta tela." />
            <ListaDados
              itens={[
                ['Conta Master', d.emailMaster],
                ['Usuários', formatarNumero(d.usuarios)],
                ['Administradores', formatarNumero(d.administradores)],
                ['Assinantes', formatarNumero(d.assinantes)],
                ['Contas @exemplo.test', formatarNumero(d.contasTeste)],
                ['Contas de teste com acesso', formatarNumero(d.contasTesteComAcesso)],
              ]}
            />
          </section>

          <section aria-labelledby="sec-man-teste" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-man-teste" titulo="Bloquear contas de teste" descricao="Bane no Auth e suspende o perfil só das contas terminadas em @exemplo.test. A exclusão é recusada pelo banco porque o histórico de auditoria as referencia." />
            <form
              className="flex max-w-2xl flex-col gap-4 rounded-grande border border-borda bg-superficie p-5"
              aria-label="Bloquear contas de teste"
              noValidate
              onSubmit={(e: FormEvent<HTMLFormElement>) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void executar('bloquear_contas_teste', { motivo: String(f.get('motivoTeste') ?? '') });
              }}
            >
              <AreaTexto tamanho="admin" rotulo="Motivo" name="motivoTeste" erro={erros.motivo} obrigatorio />
              {enviando === 'bloquear_contas_teste' ? null : erroGeral && !Object.keys(erros).length ? <Alerta tom="erro" titulo={erroGeral} /> : null}
              <div>
                <Botao type="submit" tamanho="admin" variante="secundario" carregando={enviando === 'bloquear_contas_teste'} disabled={enviando !== null}>
                  Bloquear contas @exemplo.test
                </Botao>
              </div>
            </form>
          </section>

          <section aria-labelledby="sec-man-reiniciar" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-man-reiniciar" titulo="Reiniciar a base" descricao="Deixa só a sua conta. Tudo o mais é apagado, inclusive o histórico de auditoria e os registros financeiros." />
            <form
              className="flex max-w-2xl flex-col gap-4 rounded-grande border border-erro bg-superficie p-5"
              aria-label="Reiniciar a base"
              noValidate
              onSubmit={(e: FormEvent<HTMLFormElement>) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void executar('reiniciar', { motivo: String(f.get('motivoReinicio') ?? ''), confirmacao: String(f.get('confirmacao') ?? '') });
              }}
            >
              <Campo tamanho="admin" rotulo="Digite o seu e-mail para confirmar" name="confirmacao" type="email" ajuda={email ? `A conta atual é ${email}.` : 'O e-mail da conta Master.'} erro={erros.confirmacao} obrigatorio />
              <AreaTexto tamanho="admin" rotulo="Motivo" name="motivoReinicio" erro={erros.motivo} obrigatorio />
              {enviando === 'reiniciar' ? null : erroGeral && !Object.keys(erros).length ? <Alerta tom="erro" titulo={erroGeral} /> : null}
              <div>
                <Botao type="submit" tamanho="admin" variante="critico" carregando={enviando === 'reiniciar'} disabled={enviando !== null}>
                  Reiniciar a base e manter só a minha conta
                </Botao>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
