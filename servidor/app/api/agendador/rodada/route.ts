/**
 * Rodada única dos processos agendados.
 *
 * Chamada por Vercel Cron uma vez por dia. Cada etapa é independente: a falha de
 * uma não impede as outras, e o resultado é registrado na auditoria sem dados
 * pessoais.
 */
import { connection } from 'next/server';
import { exigirAgendador } from '@/lib/agendador';
import { registrarEvento } from '@/lib/auditoria';
import { processarFila } from '@/lib/automacoes';
import { conciliar } from '@/lib/conciliacao';
import { ErroApi, respostaDeErro } from '@/lib/erros';
import { importarLiturgia } from '@/lib/liturgia';
import { processarEventos } from '@/lib/webhooks';

export async function GET(requisicao: Request): Promise<Response> {
  // Roda sempre em tempo de execução, nunca no build.
  await connection();
  try {
    exigirAgendador(requisicao);
    const etapas: Record<string, unknown> = {};
    const falhas: string[] = [];

    const executar = async (nome: string, tarefa: () => Promise<unknown>) => {
      try {
        etapas[nome] = await tarefa();
      } catch {
        etapas[nome] = { erro: true };
        falhas.push(nome);
      }
    };

    await executar('webhooks', () => processarEventos());
    await executar('automacoes', () => processarFila());
    await executar('conciliacao', () => conciliar());
    await executar('liturgia', () => importarLiturgia());

    await registrarEvento({
      categoria: 'infraestrutura',
      acao: 'rodada_agendada',
      ator: { id: '', nome: 'agendador', perfil: 'sistema' },
      resultado: falhas.length ? 'falha' : 'sucesso',
      detalhe: 'Rodada diária de processamento executada.',
      dados: { etapas: falhas },
    });

    return Response.json({ etapas, falhas }, { status: falhas.length ? 500 : 200 });
  } catch (erro) {
    if (erro instanceof ErroApi && erro.codigo === 'NAO_AUTENTICADO') return respostaDeErro(erro);
    return respostaDeErro(erro);
  }
}
