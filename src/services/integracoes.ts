/**
 * Credenciais das integrações (ADM Master, módulo `integracoes`, não delegável).
 *
 * O valor do segredo só sobe. A listagem traz origem, dica dos últimos
 * caracteres e histórico, nunca o valor. Toda alteração pede motivo e fica
 * registrada na auditoria sem o conteúdo.
 */
import { repositorios } from '@/adapters';
import type {
  DestinatarioTesteWhatsapp,
  EntradaCredencial,
  EntradaSalvarCredencial,
  EntradaTesteEmail,
  EntradaTesteWhatsapp,
  GrupoGatilho,
  Id,
  IntegracaoCredenciais,
  ModeloMensagem,
  ModeloWhatsAppNaMeta,
  ResumoSincronizacaoWhatsapp,
  ResultadoCriacaoModeloWhatsapp,
  ResultadoTesteEmail,
  ResultadoTesteIntegracao,
  ResultadoTesteWhatsapp,
} from '@/types';
import { ErroEditorial, mensagemDeErro } from '@/types/erros';
import { casarModelosComMeta, corpoDivergeDaMeta, metaDoModelo, textoComParametrosMapeados, type MapeamentoParametro } from '@/utils/relacionamento';
import { carregarBaseAdministrativa, exigir, registrarOperacao, type Operador } from './gestao';
import { modeloEmBranco, obterModelo, salvarModelo } from './relacionamento';

export async function obterIntegracoes(op: Operador | null): Promise<IntegracaoCredenciais[]> {
  exigir(op, 'integracoes', 'visualizar');
  return repositorios.integracoes.listar();
}

function conferirMotivo(motivo: string): Array<{ campo: string; texto: string }> {
  return motivo.trim().length < 10 ? [{ campo: 'motivo', texto: 'Explique o motivo em pelo menos 10 caracteres.' }] : [];
}

export async function salvarCredencial(op: Operador | null, entrada: EntradaSalvarCredencial): Promise<void> {
  exigir(op, 'integracoes', 'gerenciar');
  const faltas: Array<{ campo: string; texto: string }> = [];
  if (!entrada.valor.trim()) faltas.push({ campo: 'valor', texto: 'Informe o valor da credencial.' });
  if (entrada.valor.length > 4096) faltas.push({ campo: 'valor', texto: 'O valor passa do tamanho máximo.' });
  faltas.push(...conferirMotivo(entrada.motivo));
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);

  await repositorios.integracoes.salvar({ ...entrada, valor: entrada.valor.trim(), motivo: entrada.motivo.trim() });
  await registrarOperacao(op, 'integracoes', 'editar', { tipo: 'integracao', id: entrada.servico, rotulo: `Integração ${entrada.servico}` }, `Credencial ${entrada.campo} atualizada`);
}

export async function removerCredencial(op: Operador | null, entrada: EntradaCredencial): Promise<void> {
  exigir(op, 'integracoes', 'gerenciar');
  const faltas = conferirMotivo(entrada.motivo);
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);

  await repositorios.integracoes.remover({ ...entrada, motivo: entrada.motivo.trim() });
  await registrarOperacao(op, 'integracoes', 'editar', { tipo: 'integracao', id: entrada.servico, rotulo: `Integração ${entrada.servico}` }, `Credencial ${entrada.campo} removida`);
}

export async function testarIntegracao(op: Operador | null, servico: string): Promise<ResultadoTesteIntegracao> {
  exigir(op, 'integracoes', 'gerenciar');
  return repositorios.integracoes.testar(servico);
}

/**
 * Consulta os modelos da WABA na Meta e aplica aos modelos locais do WhatsApp
 * só o que a Meta controla: situação, qualidade, identificador, motivo da recusa
 * e data. O texto local não é sobrescrito; quando difere do aprovado, entra em
 * `divergentes` para revisão. Modelos que só existem na Meta são listados, não
 * criados.
 */
export async function sincronizarModelosWhatsapp(op: Operador | null): Promise<ResumoSincronizacaoWhatsapp> {
  exigir(op, 'integracoes', 'gerenciar');
  exigir(op, 'automacoes', 'editar');

  const [resultado, modelos] = await Promise.all([
    repositorios.integracoes.sincronizarModelosWhatsapp(),
    repositorios.relacionamento.listarModelos(),
  ]);
  const { casados, semModeloLocal } = casarModelosComMeta(modelos, resultado.modelos);

  const atualizados: ResumoSincronizacaoWhatsapp['atualizados'] = [];
  const divergentes: ResumoSincronizacaoWhatsapp['divergentes'] = [];
  const falhas: ResumoSincronizacaoWhatsapp['falhas'] = [];

  for (const { local, remoto, mudancas } of casados) {
    if (corpoDivergeDaMeta(local, remoto)) divergentes.push({ id: local.id, nome: local.nome });
    if (!Object.keys(mudancas).length) continue;
    try {
      await salvarModelo(op, { ...local, meta: { ...metaDoModelo(local), ...mudancas } });
      atualizados.push({ id: local.id, nome: local.nome });
    } catch (e) {
      falhas.push({ nome: local.nome, mensagem: mensagemDeErro(e) });
    }
  }

  return {
    aviso: resultado.aviso ?? null,
    truncado: resultado.truncado,
    naMeta: resultado.total,
    atualizados,
    semModeloLocal,
    divergentes,
    falhas,
  };
}

export interface EntradaImportarModeloWhatsApp {
  remoto: ModeloWhatsAppNaMeta;
  /** Nome local do modelo, livre. */
  nome: string;
  /** Grupo do aplicativo, que não vem da categoria da Meta. */
  grupo: GrupoGatilho;
  /** Um par por parâmetro do template, na ordem em que aparecem. */
  parametros: MapeamentoParametro[];
}

/**
 * Traz um template da WABA para o aplicativo como modelo local em rascunho, para
 * poder ser escolhido nas automações. O texto é o corpo aprovado, com cada
 * parâmetro trocado pela variável autorizada escolhida. No formato nomeado da
 * Meta, o nome do parâmetro precisa ser o mesmo da variável: é o nome que o
 * envio manda de volta.
 */
export async function importarModeloWhatsApp(op: Operador | null, entrada: EntradaImportarModeloWhatsApp): Promise<ModeloMensagem> {
  exigir(op, 'automacoes', 'criar');
  const { remoto } = entrada;
  const nome = entrada.nome.trim();
  const faltas: Array<{ campo: string; texto: string }> = [];
  if (!nome) faltas.push({ campo: 'nome', texto: 'Dê um nome ao modelo no aplicativo.' });
  if (entrada.grupo === 'avulso') faltas.push({ campo: 'grupo', texto: 'Escolha um grupo do aplicativo, sem ser o de envio avulso.' });

  const semDestino = remoto.parametros.filter((parametro) => !entrada.parametros.find((m) => m.origem === parametro && m.destino));
  if (semDestino.length) {
    faltas.push({ campo: 'parametros', texto: `Ligue ${semDestino.map((p) => `{{${p}}}`).join(', ')} a uma variável autorizada.` });
  }
  const destinos = entrada.parametros.map((m) => m.destino).filter(Boolean);
  if (new Set(destinos).size !== destinos.length) {
    faltas.push({ campo: 'parametros', texto: 'A mesma variável não pode ser usada em dois parâmetros.' });
  }
  if (remoto.formatoParametros === 'nomeado' && entrada.parametros.some((m) => m.destino && m.destino !== m.origem)) {
    faltas.push({ campo: 'parametros', texto: 'No modelo nomeado da Meta, a variável precisa ter o mesmo nome do parâmetro: é esse nome que o envio manda de volta.' });
  }
  if (faltas.length) throw new ErroEditorial('Revise antes de trazer o modelo.', faltas);

  const modelo: ModeloMensagem = {
    ...modeloEmBranco('whatsapp'),
    // Mesmo template da Meta gera o mesmo modelo local: importar de novo atualiza em vez de duplicar.
    id: `mod-meta-${remoto.idMeta}`,
    nome,
    categoria: entrada.grupo,
    texto: textoComParametrosMapeados(remoto.corpo, entrada.parametros),
    meta: {
      nome: remoto.nome,
      idioma: remoto.idioma,
      categoria: remoto.categoria,
      formatoParametros: remoto.formatoParametros,
      cabecalho: textoComParametrosMapeados(remoto.cabecalho, entrada.parametros),
      rodape: textoComParametrosMapeados(remoto.rodape, entrada.parametros),
      botoes: [],
      situacao: remoto.situacao,
      qualidade: remoto.qualidade,
      motivoRecusa: remoto.motivoRecusa,
      idMeta: remoto.idMeta,
      atualizadoEm: remoto.atualizadoEm,
    },
  };
  return salvarModelo(op, modelo);
}

/**
 * Envia um modelo local para a Meta e, quando ela aceita, aplica ao modelo
 * guardado o identificador e a situação em análise. O texto enviado é o salvo,
 * não o que estiver aberto sem salvar no editor.
 */
export async function enviarModeloParaMeta(op: Operador | null, modeloId: Id): Promise<ResultadoCriacaoModeloWhatsapp> {
  exigir(op, 'integracoes', 'gerenciar');
  exigir(op, 'automacoes', 'editar');

  const resultado = await repositorios.integracoes.criarModeloWhatsapp({ modeloId });
  if (!resultado.ok || !resultado.idMeta) return resultado;

  const atual = await obterModelo(op, modeloId);
  if (atual.modelo) {
    const meta = metaDoModelo(atual.modelo);
    await salvarModelo(op, {
      ...atual.modelo,
      meta: { ...meta, idMeta: resultado.idMeta, situacao: resultado.situacao ?? 'em_analise', categoria: resultado.categoria ?? meta.categoria },
    });
  }
  return resultado;
}

export interface VerificacaoModeloWhatsapp {
  local: ModeloMensagem;
  remoto: ModeloWhatsAppNaMeta | null;
  aviso: string | null;
}

/**
 * Consulta na Meta a situação de um modelo já enviado e aplica ao modelo local
 * só o que a Meta controla: situação, qualidade, motivo da recusa, identificador
 * e data. Devolve os detalhes para a tela mostrar o que corrigir.
 */
export async function verificarModeloWhatsapp(op: Operador | null, modeloId: Id): Promise<VerificacaoModeloWhatsapp> {
  exigir(op, 'integracoes', 'gerenciar');
  exigir(op, 'automacoes', 'editar');

  const resultado = await repositorios.integracoes.verificarModeloWhatsapp({ modeloId });
  const atual = await obterModelo(op, modeloId);
  if (!atual.modelo) throw new ErroEditorial('O modelo não existe mais.');

  const remoto = resultado.modelo ?? null;
  let local = atual.modelo;
  if (remoto) {
    const meta = metaDoModelo(local);
    const mudou =
      meta.idMeta !== remoto.idMeta ||
      meta.situacao !== remoto.situacao ||
      meta.qualidade !== remoto.qualidade ||
      (meta.motivoRecusa ?? null) !== (remoto.motivoRecusa ?? null) ||
      meta.atualizadoEm !== remoto.atualizadoEm;
    if (mudou) {
      local = await salvarModelo(op, {
        ...local,
        meta: { ...meta, idMeta: remoto.idMeta, situacao: remoto.situacao, qualidade: remoto.qualidade, motivoRecusa: remoto.motivoRecusa, atualizadoEm: remoto.atualizadoEm },
      });
    }
  }
  return { local, remoto, aviso: resultado.aviso ?? null };
}

/** Pessoas que podem receber um teste, com o número público para a tela. Nunca o telefone. */
export async function listarDestinatariosDeTeste(op: Operador | null): Promise<DestinatarioTesteWhatsapp[]> {
  exigir(op, 'integracoes', 'visualizar');
  const base = await carregarBaseAdministrativa();
  return base.registros
    .map((r) => ({ usuarioId: r.assinante.usuarioId, nome: r.assinante.nome, numero: r.assinante.numeroPublico }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

/**
 * Envia um modelo do WhatsApp para uma assinante fora da fila das automações.
 * O servidor lê o telefone do cadastro e monta os parâmetros com valores de
 * exemplo: nenhum texto digitado aqui é enviado.
 */
export async function enviarTesteWhatsapp(op: Operador | null, entrada: EntradaTesteWhatsapp): Promise<ResultadoTesteWhatsapp> {
  exigir(op, 'integracoes', 'gerenciar');
  return repositorios.integracoes.enviarTesteWhatsapp(entrada);
}

/**
 * Envia um modelo de e-mail para um endereço, fora da fila das automações.
 * O servidor lê o modelo guardado e monta o texto com valores de exemplo:
 * nenhum texto digitado aqui é enviado.
 */
export async function enviarTesteEmail(op: Operador | null, entrada: EntradaTesteEmail): Promise<ResultadoTesteEmail> {
  exigir(op, 'integracoes', 'gerenciar');
  return repositorios.integracoes.enviarTesteEmail(entrada);
}
