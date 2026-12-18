/**
 * Cofre de credenciais das integrações.
 *
 * Os valores são cifrados aqui (AES-256-GCM) antes de irem para o banco. A chave
 * mestra fica só em variável de ambiente do servidor: uma cópia do banco, sozinha,
 * não revela nenhuma credencial. O navegador nunca recebe o valor, só a dica dos
 * últimos caracteres.
 *
 * Ordem de leitura: valor guardado no cofre e, se não houver, a variável de
 * ambiente equivalente. Assim a configuração antiga continua funcionando durante
 * a transição, sem redeploy para cadastrar uma credencial nova.
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { ErroConfiguracao } from './ambiente';
import { campoDoCatalogo, CATALOGO_INTEGRACOES, type OpcaoCampo } from './catalogoIntegracoes';
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';

const TABELA = 'integracoes_credenciais';
const ALGORITMO = 'aes-256-gcm';
const TAMANHO_IV = 12;
const SAL_DERIVACAO = '365-todos-santo-dia:cofre:v1';
const TAMANHO_MAXIMO_VALOR = 4096;

interface ChaveAtiva {
  chave: Buffer;
  id: string;
}

let cacheChave: ChaveAtiva | null = null;

function chaveAtiva(): ChaveAtiva {
  if (cacheChave) return cacheChave;
  const segredo = process.env.CRIPTO_CHAVE_ATIVA?.trim();
  if (!segredo) {
    throw new ErroApi('INTERNO', 'O cofre de credenciais não está configurado neste servidor.');
  }
  const id = process.env.CRIPTO_CHAVE_ID?.trim() || 'v1';
  cacheChave = { chave: scryptSync(segredo, SAL_DERIVACAO, 32), id };
  return cacheChave;
}

/** Somente para testes: esquece a chave lida do ambiente. */
export function reiniciarChaveDoCofre(): void {
  cacheChave = null;
}

export interface ValorCifrado {
  valorCifrado: string;
  iv: string;
  tag: string;
  chaveId: string;
  dica: string | null;
}

/** Dica do segredo, só quando ele é longo o bastante para não expor o valor. */
export function dicaDoSegredo(valor: string, modo: 'inicio' | 'fim' = 'fim'): string | null {
  if (valor.length < 12) return null;
  return modo === 'inicio' ? valor.slice(0, 12) : valor.slice(-4);
}

export function cifrar(valor: string, modoDica: 'inicio' | 'fim' = 'fim'): ValorCifrado {
  const { chave, id } = chaveAtiva();
  const iv = randomBytes(TAMANHO_IV);
  const cifra = createCipheriv(ALGORITMO, chave, iv);
  const cifrado = Buffer.concat([cifra.update(valor, 'utf8'), cifra.final()]);
  return {
    valorCifrado: cifrado.toString('base64'),
    iv: iv.toString('base64'),
    tag: cifra.getAuthTag().toString('base64'),
    chaveId: id,
    dica: dicaDoSegredo(valor, modoDica),
  };
}

interface LinhaCifrada {
  valor_cifrado: string;
  iv: string;
  tag: string;
  chave_id: string;
}

export function decifrar(linha: LinhaCifrada): string {
  const { chave, id } = chaveAtiva();
  if (linha.chave_id !== id) {
    throw new ErroApi('INTERNO', 'Esta credencial foi cifrada com uma chave antiga. Peça a rotação do cofre.');
  }
  try {
    const decifra = createDecipheriv(ALGORITMO, chave, Buffer.from(linha.iv, 'base64'));
    decifra.setAuthTag(Buffer.from(linha.tag, 'base64'));
    return Buffer.concat([decifra.update(Buffer.from(linha.valor_cifrado, 'base64')), decifra.final()]).toString('utf8');
  } catch {
    throw new ErroApi('INTERNO', 'Não foi possível abrir a credencial guardada.');
  }
}

/** Lê do banco, sem cair para o ambiente. Falha de banco não é silenciada. */
async function lerDoBanco(servico: string, campos: readonly string[]): Promise<Record<string, LinhaCifrada & { campo: string }>> {
  const { data, error } = await clienteServidor().from(TABELA).select('campo, valor_cifrado, iv, tag, chave_id').eq('servico', servico).in('campo', campos as string[]);
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar as credenciais guardadas.', { causa: error });
  return Object.fromEntries(((data ?? []) as Array<LinhaCifrada & { campo: string }>).map((l) => [l.campo, l]));
}

/**
 * Valores em vigor para um serviço: banco primeiro, ambiente depois.
 * Sem banco configurado (por exemplo em teste unitário), usa só o ambiente.
 */
export async function valoresEfetivos(servico: string, campos: readonly string[]): Promise<Record<string, string | undefined>> {
  let guardados: Record<string, LinhaCifrada & { campo: string }> = {};
  try {
    guardados = await lerDoBanco(servico, campos);
  } catch (erro) {
    // Sem banco configurado, o modo é só ambiente. Qualquer outro erro sobe.
    if (!(erro instanceof ErroConfiguracao)) throw erro;
  }

  const resultado: Record<string, string | undefined> = {};
  for (const campo of campos) {
    const linha = guardados[campo];
    if (linha) {
      resultado[campo] = decifrar(linha);
      continue;
    }
    const definicao = campoDoCatalogo(servico, campo);
    const daAmbiente = definicao?.variavelAmbiente ? process.env[definicao.variavelAmbiente]?.trim() : undefined;
    resultado[campo] = daAmbiente || undefined;
  }
  return resultado;
}

export async function obterSegredo(servico: string, campo: string): Promise<string | undefined> {
  return (await valoresEfetivos(servico, [campo]))[campo];
}

export async function salvarCredencial(entrada: {
  servico: string;
  campo: string;
  valor: string;
  por: string;
}): Promise<void> {
  if (!campoDoCatalogo(entrada.servico, entrada.campo)) {
    throw new ErroApi('DADOS_INVALIDOS', 'Campo de integração desconhecido.');
  }
  const valor = entrada.valor.trim();
  if (!valor) throw new ErroApi('DADOS_INVALIDOS', 'Informe o valor da credencial.');
  if (valor.length > TAMANHO_MAXIMO_VALOR) throw new ErroApi('DADOS_INVALIDOS', 'O valor passa do tamanho máximo.');

  const definicao = campoDoCatalogo(entrada.servico, entrada.campo);
  const cifrado = cifrar(valor, definicao?.dica ?? 'fim');
  const { error } = await clienteServidor().from(TABELA).upsert({
    servico: entrada.servico,
    campo: entrada.campo,
    valor_cifrado: cifrado.valorCifrado,
    iv: cifrado.iv,
    tag: cifrado.tag,
    chave_id: cifrado.chaveId,
    dica: cifrado.dica,
    atualizado_em: new Date().toISOString(),
    atualizado_por: entrada.por,
  });
  if (error) throw new ErroApi('INTERNO', 'Não foi possível guardar a credencial.', { causa: error });
}

export async function removerCredencial(servico: string, campo: string): Promise<void> {
  if (!campoDoCatalogo(servico, campo)) throw new ErroApi('DADOS_INVALIDOS', 'Campo de integração desconhecido.');
  const { error } = await clienteServidor().from(TABELA).delete().eq('servico', servico).eq('campo', campo);
  if (error) throw new ErroApi('INTERNO', 'Não foi possível remover a credencial.', { causa: error });
}

export type OrigemCredencial = 'banco' | 'ambiente' | 'nao_configurada';

export interface CampoNaTela {
  campo: string;
  rotulo: string;
  obrigatorio: boolean;
  ajuda: string | null;
  /** Lista de escolha, quando o campo é uma opção fechada. */
  opcoes: OpcaoCampo[] | null;
  /** Valor atual de um campo público (não secreto), quando houver. */
  valorAtual: string | null;
  /** Como ler a dica: início ou fim do valor guardado. */
  dicaModo: 'inicio' | 'fim';
  origem: OrigemCredencial;
  dica: string | null;
  atualizadoEm: string | null;
  atualizadoPor: string | null;
}

export interface IntegracaoNaTela {
  chave: string;
  nome: string;
  finalidade: string;
  teste: boolean;
  campos: CampoNaTela[];
}

interface LinhaListagem {
  servico: string;
  campo: string;
  dica: string | null;
  atualizado_em: string;
  atualizado_por: string | null;
}

/** Situação para a tela: nunca inclui o valor, só origem, dica e histórico. */
export async function listarSituacao(): Promise<IntegracaoNaTela[]> {
  const { data, error } = await clienteServidor()
    .from(TABELA)
    .select('servico, campo, dica, atualizado_em, atualizado_por');
  if (error) throw new ErroApi('INTERNO', 'Não foi possível carregar as integrações.', { causa: error });

  const linhas = (data ?? []) as LinhaListagem[];
  const guardadas = new Map(linhas.map((l) => [`${l.servico}:${l.campo}`, l]));

  const ids = [...new Set(linhas.map((l) => l.atualizado_por).filter((id): id is string => Boolean(id)))];
  const nomes = new Map<string, string>();
  if (ids.length) {
    const { data: usuarios } = await clienteServidor().from('usuarios').select('id, email').in('id', ids);
    for (const u of usuarios ?? []) nomes.set(u.id as string, (u.email as string | null) ?? 'ADM Master');
  }

  // Campos públicos (por exemplo, o ambiente da API) podem voltar para a tela; os demais, só a dica.
  const publicos = new Map<string, string | null>();
  for (const servico of CATALOGO_INTEGRACOES) {
    const campos = servico.campos.filter((c) => c.publico);
    if (!campos.length) continue;
    const efetivos = await valoresEfetivos(servico.chave, campos.map((c) => c.campo));
    for (const campo of campos) publicos.set(`${servico.chave}:${campo.campo}`, efetivos[campo.campo] ?? null);
  }

  return CATALOGO_INTEGRACOES.map((servico) => ({
    chave: servico.chave,
    nome: servico.nome,
    finalidade: servico.finalidade,
    teste: servico.teste !== null,
    campos: servico.campos.map((campo) => {
      const linha = guardadas.get(`${servico.chave}:${campo.campo}`);
      const daAmbiente = campo.variavelAmbiente ? process.env[campo.variavelAmbiente]?.trim() : undefined;
      return {
        campo: campo.campo,
        rotulo: campo.rotulo,
        obrigatorio: campo.obrigatorio === true,
        ajuda: campo.ajuda ?? null,
        opcoes: campo.opcoes ?? null,
        valorAtual: campo.publico ? (publicos.get(`${servico.chave}:${campo.campo}`) ?? null) : null,
        dicaModo: campo.dica ?? 'fim',
        origem: linha ? 'banco' : daAmbiente ? 'ambiente' : 'nao_configurada',
        dica: linha?.dica ?? null,
        atualizadoEm: linha?.atualizado_em ?? null,
        atualizadoPor: linha?.atualizado_por ? (nomes.get(linha.atualizado_por) ?? null) : null,
      };
    }),
  }));
}
