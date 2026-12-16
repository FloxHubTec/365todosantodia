/**
 * Dados financeiros protegidos. Somente o servidor acessa estas tabelas com service_role.
 * A SPA nunca recebe a chave de serviço e não consulta estas tabelas diretamente.
 */
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';

const banco = () => clienteServidor();

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar os dados financeiros.', { causa: error });
}

export async function lerDadosFinanceiros() {
  const [ocorrencias, externos, ajustes, analises, cupons, historico, regras, beneficiarios, saques, gateway, historicoSplit] =
    await Promise.all([
      banco().from('conciliacao_registros').select('*').order('conciliado_em', { ascending: false }),
      banco().from('conciliacao_registros').select('*'),
      banco().from('dados_administrativos').select('dados').eq('modulo', 'financeiro').eq('colecao', 'ajustes'),
      banco().from('dados_administrativos').select('dados').eq('modulo', 'financeiro').eq('colecao', 'analises'),
      banco().from('dados_administrativos').select('dados').eq('modulo', 'financeiro').eq('colecao', 'cupons'),
      banco().from('dados_administrativos').select('dados').eq('modulo', 'financeiro').eq('colecao', 'historico'),
      banco().from('regras_split_versoes').select('*').order('versao', { ascending: false }),
      banco().from('beneficiarios').select('*').order('nome_fantasia'),
      banco().from('saques').select('*').order('criado_em', { ascending: false }),
      banco().from('dados_administrativos').select('dados').eq('modulo', 'financeiro').eq('colecao', 'gateway').eq('registro_id', 'principal').maybeSingle(),
      banco().from('dados_administrativos').select('dados').eq('modulo', 'financeiro').eq('colecao', 'historico_split'),
    ]);

  for (const resultado of [ocorrencias, externos, ajustes, analises, cupons, historico, regras, beneficiarios, saques, gateway, historicoSplit]) {
    conferir(resultado.error);
  }

  return {
    ocorrencias: (ocorrencias.data ?? []).map((r) => ({ ...r, parcela: Number(r.parcela), tarifa_centavos: Number(r.tarifa_centavos ?? 0), valor_centavos: Number(r.valor_centavos) })),
    registrosExternos: externos.data ?? [],
    ajustes: (ajustes.data ?? []).map((r) => r.dados),
    analises: (analises.data ?? []).map((r) => r.dados),
    cupons: (cupons.data ?? []).map((r) => r.dados),
    historico: (historico.data ?? []).map((r) => r.dados),
    regras: regras.data ?? [],
    beneficiarios: beneficiarios.data ?? [],
    saques: (saques.data ?? []).map((r) => ({ ...r, valor_centavos: Number(r.valor_centavos) })),
    gateway: (gateway.data?.dados as Record<string, unknown> | undefined) ?? null,
    historicoSplit: (historicoSplit.data ?? []).map((r) => r.dados),
  };
}

export interface EscritaFinanceira {
  recurso: 'regra' | 'beneficiario' | 'saque' | 'gateway' | 'historico_split' | 'ajuste' | 'analise' | 'cupom' | 'historico' | 'cobranca';
  dados: Record<string, unknown>;
}

export async function escreverDadosFinanceiros(escrita: EscritaFinanceira): Promise<void> {
  const d = escrita.dados;
  switch (escrita.recurso) {
    case 'regra': {
      const { error } = await banco().from('regras_split_versoes').upsert({
        versao: Number(d.versao),
        valor_fixo_centavos: Number(d.valorFixoCentavos),
        responsavel_tarifa: String(d.responsavelTarifa ?? 'a_definir'),
        vigente_desde: String(d.vigenteDesde),
        vigente_ate: (d.vigenteAte as string | null) ?? null,
      }, { onConflict: 'versao' });
      conferir(error);
      break;
    }
    case 'beneficiario': {
      const { error } = await banco().from('beneficiarios').upsert({
        id: String(d.id),
        nome_fantasia: String(d.nomeFantasia),
        wallet_id: String(d.walletId ?? d.id),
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
