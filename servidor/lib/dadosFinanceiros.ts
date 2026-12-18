/**
 * Dados financeiros protegidos. Somente o servidor acessa estas tabelas com service_role.
 * A SPA nunca recebe a chave de serviço e não consulta estas tabelas diretamente.
 */
import { clienteServidor } from './clienteServidor';
import { ocorrenciasDe, registrosExternosDe, type LinhaConciliacao } from './conciliacaoDominio';
import { ErroApi } from './erros';

const banco = () => clienteServidor();

const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length > 0) : []);
const objetos = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)) : []);
const registro = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar os dados financeiros.', { causa: error });
}

/**
 * Seções de leitura. Cada tela pede só o que mostra, em vez de baixar todas as tabelas
 * financeiras a cada chamada. Sem seção, tudo é lido (compatível com chamadas antigas).
 */
export const SECOES_FINANCEIRAS = [
  'conciliacao',
  'regras',
  'beneficiarios',
  'saques',
  'gateway',
  'historico_split',
  'ajustes',
  'analises',
  'cupons',
  'historico',
] as const;

export type SecaoFinanceira = (typeof SECOES_FINANCEIRAS)[number];

const vazio = () => ({
  ocorrencias: [] as unknown[],
  registrosExternos: [] as unknown[],
  ajustes: [] as unknown[],
  analises: [] as unknown[],
  cupons: [] as unknown[],
  historico: [] as unknown[],
  regras: [] as Array<Record<string, unknown>>,
  beneficiarios: [] as Array<Record<string, unknown>>,
  saques: [] as unknown[],
  gateway: null as Record<string, unknown> | null,
  historicoSplit: [] as unknown[],
});

type ParteFinanceira = Partial<ReturnType<typeof vazio>>;

const colecaoAdministrativa = (colecao: string) =>
  banco().from('dados_administrativos').select('dados').eq('modulo', 'financeiro').eq('colecao', colecao);

const leitores: Record<SecaoFinanceira, () => Promise<ParteFinanceira>> = {
  async conciliacao() {
    const [registros, gateway] = await Promise.all([
      banco().from('conciliacao_registros').select('*').order('conciliado_em', { ascending: false }),
      banco().from('pagamentos_gateway').select('id_externo, pagamento_id'),
    ]);
    conferir(registros.error);
    conferir(gateway.error);
    const linhas = (registros.data ?? []) as unknown as LinhaConciliacao[];
    // O vínculo com o pagamento interno (e daí com o assinante) não está na tabela de conciliação.
    const pagamentoPorExterno = new Map(
      (gateway.data ?? [])
        .filter((g) => g.pagamento_id)
        .map((g) => [String(g.id_externo), String(g.pagamento_id)] as const),
    );
    const idsPagamento = [...new Set(pagamentoPorExterno.values())];
    const pagamentos = idsPagamento.length
      ? await banco().from('pagamentos').select('id, assinante_id').in('id', idsPagamento)
      : { data: [] as Array<{ id: string; assinante_id: string }>, error: null };
    conferir(pagamentos.error);
    const assinantePorPagamento = new Map((pagamentos.data ?? []).map((p) => [String(p.id), String(p.assinante_id)] as const));
    return {
      ocorrencias: ocorrenciasDe(linhas, pagamentoPorExterno, assinantePorPagamento),
      registrosExternos: registrosExternosDe(linhas, pagamentoPorExterno),
    };
  },
  async regras() {
    const { data, error } = await banco().from('regras_split_versoes').select('*').order('versao', { ascending: false });
    conferir(error);
    return { regras: data ?? [] };
  },
  async beneficiarios() {
    const { data, error } = await banco().from('beneficiarios').select('*').order('nome_fantasia');
    conferir(error);
    return { beneficiarios: data ?? [] };
  },
  async saques() {
    const { data, error } = await banco().from('saques').select('*').order('criado_em', { ascending: false });
    conferir(error);
    return { saques: (data ?? []).map((r) => ({ ...r, valor_centavos: Number(r.valor_centavos) })) };
  },
  async gateway() {
    const { data, error } = await banco()
      .from('dados_administrativos')
      .select('dados')
      .eq('modulo', 'financeiro')
      .eq('colecao', 'gateway')
      .eq('registro_id', 'principal')
      .maybeSingle();
    conferir(error);
    return { gateway: (data?.dados as Record<string, unknown> | undefined) ?? null };
  },
  async historico_split() {
    const { data, error } = await colecaoAdministrativa('historico_split');
    conferir(error);
    return { historicoSplit: (data ?? []).map((r) => r.dados) };
  },
  async ajustes() {
    const { data, error } = await colecaoAdministrativa('ajustes');
    conferir(error);
    return { ajustes: (data ?? []).map((r) => r.dados) };
  },
  async analises() {
    const { data, error } = await colecaoAdministrativa('analises');
    conferir(error);
    return { analises: (data ?? []).map((r) => r.dados) };
  },
  async cupons() {
    const { data, error } = await colecaoAdministrativa('cupons');
    conferir(error);
    return { cupons: (data ?? []).map((r) => r.dados) };
  },
  async historico() {
    const { data, error } = await colecaoAdministrativa('historico');
    conferir(error);
    return { historico: (data ?? []).map((r) => r.dados) };
  },
};

export async function lerDadosFinanceiros(secao?: SecaoFinanceira) {
  const secoes = secao ? [secao] : SECOES_FINANCEIRAS;
  const partes = await Promise.all(secoes.map((s) => leitores[s]()));
  return Object.assign(vazio(), ...partes);
}

export interface EscritaFinanceira {
  recurso: 'regra' | 'beneficiario' | 'saque' | 'gateway' | 'historico_split' | 'ajuste' | 'analise' | 'cupom' | 'historico' | 'cobranca';
  dados: Record<string, unknown>;
}

export async function escreverDadosFinanceiros(escrita: EscritaFinanceira): Promise<void> {
  const d = escrita.dados;
  switch (escrita.recurso) {
    case 'regra': {
      const tarifas = registro(d.tarifas);
      const versao = Number(d.versao);
      if (!Number.isInteger(versao) || versao <= 0) throw new ErroApi('DADOS_INVALIDOS', 'O número da versão da regra é inválido.');
      const { error } = await banco().from('regras_split_versoes').upsert({
        versao,
        valor_fixo_centavos: Number(d.valorFixoCentavos),
        responsavel_tarifa: String(d.responsavelTarifa ?? 'a_definir'),
        vigente_desde: String(d.vigenteDesde),
        vigente_ate: (d.vigenteAte as string | null) ?? null,
        observacao: texto(d.observacao) ?? '',
        tarifas: Object.keys(tarifas).length ? tarifas : null,
        parametros: d.parametros && typeof d.parametros === 'object' ? d.parametros : null,
        criada_por: texto(d.criadaPor),
      }, { onConflict: 'versao' });
      conferir(error);
      break;
    }
    case 'beneficiario': {
      const contaDestino = registro(d.contaDestino);
      const { error } = await banco().from('beneficiarios').upsert({
        id: String(d.id),
        nome_fantasia: texto(d.nomeFantasia) ?? '',
        wallet_id: String(d.walletId ?? d.id),
        razao_social: texto(d.razaoSocial),
        cnpj: texto(d.cnpj),
        responsavel_legal: texto(d.responsavelLegal),
        contato_email: texto(d.contatoEmail),
        contato_telefone: texto(d.contatoTelefone),
        conta_gateway: texto(d.contaGateway),
        status_cadastral: texto(d.statusCadastral) ?? 'em_preparacao',
        conta_destino: Object.keys(contaDestino).length ? contaDestino : null,
        chave_pix: texto(d.chavePix),
        administradores_financeiros: lista(d.administradoresFinanceiros),
        estruturas: objetos(d.estruturas),
        atualizado_por: texto(d.atualizadoPor),
      }, { onConflict: 'id' });
      conferir(error);
      break;
    }
    case 'saque': {
      const { error } = await banco().from('saques').upsert({
        id: String(d.id),
        beneficiario_id: String(d.beneficiarioId),
        valor_centavos: Number(d.valorCentavos),
        situacao: String(d.situacao ?? 'solicitado'),
        chave_idempotencia: String(d.chaveIdempotencia),
        solicitado_por: texto(d.solicitadoPor) ?? 'sistema',
        confirmado_por: texto(d.confirmadoPor) ?? texto(d.solicitadoPor) ?? 'sistema',
        codigo: texto(d.codigo),
        conta_destino_id: texto(d.contaDestinoId),
        conta_destino_descricao: texto(d.contaDestinoDescricao),
        concluido_em: texto(d.concluidoEm),
        historico: objetos(d.historico),
      }, { onConflict: 'chave_idempotencia' });
      conferir(error);
      break;
    }
    case 'gateway': {
      const { error } = await banco().from('dados_administrativos').upsert({
        modulo: 'financeiro', colecao: 'gateway', registro_id: 'principal', dados: d,
      }, { onConflict: 'modulo,colecao,registro_id' });
      conferir(error);
      break;
    }
    default: {
      const colecao: Record<string, string> = {
        historico_split: 'historico_split', ajuste: 'ajustes', analise: 'analises',
        cupom: 'cupons', historico: 'historico', cobranca: 'historico',
      };
      const { error } = await banco().from('dados_administrativos').insert({
        modulo: 'financeiro',
        colecao: colecao[escrita.recurso] ?? escrita.recurso,
        registro_id: String(d.id ?? crypto.randomUUID()),
        dados: d,
      });
      conferir(error);
    }
  }
}
