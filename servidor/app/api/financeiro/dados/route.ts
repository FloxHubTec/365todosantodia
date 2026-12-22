import { cacheLife, cacheTag } from 'next/cache';
import { exigirConta, exigirSegundoFatorSeAtivo } from '@/lib/conta';
import { comCors, respostaPreflight } from '@/lib/cors';
import { lerDadosFinanceiros, SECOES_FINANCEIRAS, type SecaoFinanceira } from '@/lib/dadosFinanceiros';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { exigirLeituraFinanceira, recortarParaConta } from '@/lib/leituraFinanceira';
import { agora, comTempos, registrarTempo } from '@/lib/tempo';

const ehSecao = (valor: string): valor is SecaoFinanceira => (SECOES_FINANCEIRAS as readonly string[]).includes(valor);

/**
 * A leitura financeira muda em segundos, não a cada clique: um cache curto
 * absorve a navegação entre telas. A escrita financeira invalida a marca.
 */
async function dadosEmCache(secao?: SecaoFinanceira) {
  'use cache';
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag('financeiro');
  return lerDadosFinanceiros(secao);
}

/** Dados financeiros protegidos, lidos pelo servidor com service_role. `?secao=` limita o que volta. */
export async function GET(requisicao: Request): Promise<Response> {
  const inicio = agora();
  try {
    const conta = await exigirConta(requisicao);
    const pedida = new URL(requisicao.url).searchParams.get('secao');
    let secao: SecaoFinanceira | undefined;
    if (pedida) {
      if (!ehSecao(pedida)) throw new ErroApi('DADOS_INVALIDOS', 'Seção financeira desconhecida.');
      secao = pedida;
    }
    await exigirLeituraFinanceira(conta, secao);
    await exigirSegundoFatorSeAtivo(conta);
    const aposAutorizacao = agora();
    const dados = recortarParaConta(conta, await dadosEmCache(secao));
    const fim = agora();
    const tempos = {
      auth: Math.round(aposAutorizacao - inicio),
      financeiro: Math.round(fim - aposAutorizacao),
      total: Math.round(fim - inicio),
    };
    registrarTempo('/api/financeiro/dados', tempos);
    return comTempos(comCors(Response.json(dados)), tempos);
  } catch (erro) {
    registrarTempo('/api/financeiro/dados', { total: Math.round(agora() - inicio) });
    return comCors(respostaDeErro(erro));
  }
}

export function OPTIONS(): Response {
  return respostaPreflight();
}
