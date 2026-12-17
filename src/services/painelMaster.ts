/**
 * Dashboard executivo FloxHub (PROMPT 14, seção 3). Cada indicador sai da mesma função que monta a
 * lista para onde ele leva. Nada de disponibilidade, infraestrutura, segurança ou desempenho:
 * essas métricas só existem com o servidor da segunda fase.
 */
import { repositorios } from '@/adapters';
import { INTEGRACOES } from '@/config/integracoes';
import { listarEventos } from './auditoria';
import { obterPainelEditorial } from './editorial';
import { obterPainel, type Operador } from './gestao';
import { listarAdministradores } from './governanca';
import { listarAutomacoes } from './relacionamento';
import { obterPainelSplit } from './split';
import { listarChamadosAdmin } from './suporte';
import { ErroAcesso, mensagemDeErro } from '@/types/erros';
import { dataCivil } from '@/utils/formatacao';
import { filtrarEventos } from '@/utils/auditoria';
import { resolverPeriodo } from '@/utils/periodos';

export interface IndicadorExecutivo {
  chave: string;
  titulo: string;
  valor: number;
  formato: 'numero' | 'moeda';
  periodo: string;
  para: string;
}

export async function obterPainelExecutivo(op: Operador | null, agora: Date = new Date()) {
  if (!op || op.perfil !== 'master') throw new ErroAcesso('sem_permissao');
  const ano = { de: `${dataCivil(agora).slice(0, 4)}-01-01`, ate: `${dataCivil(agora).slice(0, 4)}-12-31` };
  // Uma área com falha não apaga as demais: cada fonte tem seu próprio tratamento e a
  // tela mostra o que não carregou. O erro nunca é escondido.
  const falhas: string[] = [];
  const comFalha = async <T>(area: string, fonte: () => Promise<T>, padrao: T): Promise<T> => {
    try {
      return await fonte();
    } catch (erro) {
      falhas.push(`${area}: ${mensagemDeErro(erro)}`);
      return padrao;
    }
  };
  const [painel, split, editorial, automacoes, administradores, chamados, ocorrencias, eventos] = await Promise.all([
    comFalha('Assinantes', () => obterPainel({ periodo: resolverPeriodo('30d', agora) }, agora), { indicadores: [] } as unknown as Awaited<ReturnType<typeof obterPainel>>),
    comFalha('Financeiro do split', () => obterPainelSplit(op, 'floxhub', ano, agora), { indicadores: [], regraVigente: null, alertas: [] } as unknown as Awaited<ReturnType<typeof obterPainelSplit>>),
    comFalha('Editorial', () => obterPainelEditorial(op, agora), { indicadores: { porStatus: { publicado: 0 } } } as unknown as Awaited<ReturnType<typeof obterPainelEditorial>>),
    comFalha('Automações', () => listarAutomacoes(op), [] as Awaited<ReturnType<typeof listarAutomacoes>>),
    comFalha('Governança', () => listarAdministradores(op, {}), [] as Awaited<ReturnType<typeof listarAdministradores>>),
    comFalha('Suporte', () => listarChamadosAdmin(op, { grupoStatus: 'com_floxhub' }), { linhas: [], todos: [], responsaveis: [] } as Awaited<ReturnType<typeof listarChamadosAdmin>>),
    comFalha('Diagnóstico', () => repositorios.diagnostico.listarTodas(), [] as Awaited<ReturnType<typeof repositorios.diagnostico.listarTodas>>),
    comFalha('Logs', () => listarEventos(op, {}), [] as Awaited<ReturnType<typeof listarEventos>>),
  ]);
  const doPainel = (id: string) => painel.indicadores.find((i) => i.id === id);
  const doSplit = (chave: string) => split.indicadores.find((i) => i.chave === chave);
  const posicao = 'Posição de hoje';
  const noAno = `Ano de ${ano.de.slice(0, 4)}`;
  const ind = (chave: string, titulo: string, valor: number | undefined, periodo: string, para: string | undefined, formato: 'numero' | 'moeda' = 'numero'): IndicadorExecutivo[] => (valor === undefined || !para ? [] : [{ chave, titulo, valor, formato, periodo, para }]);
  const indicadores: IndicadorExecutivo[] = [
    ...ind('assinantes', 'Contas de assinantes', doPainel('contas')?.valor, posicao, doPainel('contas')?.para),
    ...ind('assinaturas', 'Assinaturas ativas', doPainel('ativas')?.valor, posicao, doPainel('ativas')?.para),
    ...ind('vendas', 'Vendas confirmadas', doSplit('vendas')?.valor, noAno, doSplit('vendas')?.para),
    ...ind('receita', 'Receita contratada', doSplit('bruto')?.valor, noAno, doSplit('bruto')?.para, 'moeda'),
    ...ind('remuneracao', 'Remuneração FloxHub', doSplit('contratada')?.valor, noAno, doSplit('contratada')?.para, 'moeda'),
    ...ind('conteudos', 'Conteúdos publicados', editorial.indicadores.porStatus.publicado, posicao, '/admin/conteudos/lista?status=publicado'),
    ...ind('automacoes', 'Automações ativas', automacoes.filter((a) => a.automacao.status === 'ativa').length, posicao, '/admin/automacoes?status=ativa'),
    ...ind('administradores', 'Administradores ativos', administradores.filter((l) => l.situacao === 'ativo' && !l.master).length, posicao, '/master/administradores?situacao=ativo'),
    ...ind('chamados', 'Chamados com a FloxHub', chamados.linhas.length, posicao, '/admin/suporte/solicitacoes?grupoStatus=com_floxhub'),
    ...ind('ocorrencias', 'Ocorrências técnicas', ocorrencias.length, 'Registradas neste aparelho', '/master/infraestrutura'),
    ...ind('falhas', 'Falhas registradas', filtrarEventos(eventos, { resultado: 'falha' }).length, 'Central de Logs', '/master/auditoria?resultado=falha'),
    ...ind('integracoes', 'Integrações conectadas', 0, `De ${INTEGRACOES.length} previstas`, '/master/integracoes'),
  ];
  return { indicadores, regraVigente: split.regraVigente, alertas: split.alertas ?? [], falhas };
}
