/**
 * Histórico de distribuição demonstrativo dos demais assinantes fictícios (PROMPT 11). Gerado uma
 * única vez pelo mesmo motor, sobre o acervo e o calendário de semente, para que a Central de
 * distribuição tenha registros a mostrar. Fica fixo: editar o acervo depois não reescreve o
 * passado (regras versionadas, histórico nunca recalculado).
 */
import * as acervo from '@/mocks/conteudos';
import * as dados from '@/mocks/dados';
import type { Distribuicao } from '@/types';
import { avaliarAcesso } from '@/utils/acesso';
import { somarDias } from '@/utils/datas';
import { CONFIGURACAO_DISTRIBUICAO_PADRAO, decidirDistribuicao } from '@/utils/distribuicao';
import { dataCivil } from '@/utils/formatacao';

/** Último dia com histórico na semente: o dia de referência da demonstração. */
const ULTIMO_DIA = dataCivil(new Date(dados.DATA_REFERENCIA));

let cache: Distribuicao[] | null = null;

export function sementesDistribuicao(): Distribuicao[] {
  if (cache) return cache;
  const lista: Distribuicao[] = [...acervo.distribuicoesSemente.map((d) => ({ ...d, origem: 'semente' as const, configuracaoVersao: 1 }))];
  const comHistorico = new Set(lista.map((d) => d.assinanteId));
  dados.assinaturas.forEach((assinatura, i) => {
    if (comHistorico.has(assinatura.assinanteId)) return;
    // De 2 a 14 dias de uso antes do dia de referência, conforme a pessoa.
    const dias = 2 + ((i * 7) % 13);
    const inicio = dataCivil(new Date(assinatura.inicio));
    const historico: Distribuicao[] = [];
    for (let d = somarDias(ULTIMO_DIA, -(dias - 1)); d <= ULTIMO_DIA; d = somarDias(d, 1)) {
      if (d < inicio || !avaliarAcesso(assinatura, new Date(`${d}T12:00:00-03:00`)).acessoConteudo) continue;
      const decisao = decidirDistribuicao({
        assinanteId: assinatura.assinanteId,
        data: d,
        espaco: 'audio_do_dia',
        planoId: assinatura.planoId,
        conteudos: acervo.conteudos,
        historico,
        calendario: acervo.calendarioEditorial,
        configuracao: CONFIGURACAO_DISTRIBUICAO_PADRAO,
      });
      historico.push({ assinanteId: assinatura.assinanteId, data: d, espaco: 'audio_do_dia', conteudoId: decisao.conteudoId, regra: decisao.regra, criadaEm: `${d}T09:00:00.000Z`, origem: 'semente', configuracaoVersao: 1 });
    }
    lista.push(...historico);
  });
  cache = lista;
  return lista;
}
