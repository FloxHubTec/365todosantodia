import { describe, expect, it } from 'vitest';
import type { Conteudo, Distribuicao } from '@/types';
import { decidirDistribuicao, type EntradaMotor } from './motorDistribuicao';

const PLANO_A = 'plano-a';
const base: Conteudo = {
  id: 'x', titulo: 'x', autorId: 'a', descricao: '', categoriaId: 'c', palavrasChave: [], tipoMidia: 'audio', arquivoUrl: '/a.webm', capaUrl: null,
  duracaoSegundos: 60, texto: null, roteiro: null, pratica: null, dataProducao: '2025-01-01', dataPublicacao: '2025-01-01', classificacaoTemporal: 'atemporal',
  dataEspecifica: null, janela: null, reutilizavel: true, espacos: ['audio_do_dia'], statusEditorial: 'publicado', planosAutorizados: [], permiteDownload: true,
  validadeAte: null, demonstrativo: true,
};
const c = (id: string, extra: Partial<Conteudo> = {}): Conteudo => ({ ...base, id, ...extra });
const recebido = (data: string, conteudoId: string | null, regra: Distribuicao['regra'] = 'atemporal'): Distribuicao => ({ assinanteId: 'u1', data, espaco: 'audio_do_dia', conteudoId, regra, criadaEm: `${data}T09:00:00Z` });
const entrada = (e: Partial<EntradaMotor>): EntradaMotor => ({ assinanteId: 'u1', data: '2026-12-06', espaco: 'audio_do_dia', planoId: PLANO_A, conteudos: [], historico: [], calendario: [], ...e });

const ADVENTO = { nome: 'Advento', inicio: '2026-11-29', fim: '2026-12-24' };

describe('motor de distribuição (RN-04)', () => {
  it('é idempotente: o mesmo dia devolve a mesma decisão', () => {
    const decisao = decidirDistribuicao(entrada({ conteudos: [c('a'), c('b')], historico: [recebido('2026-12-06', 'b')] }));
    expect(decisao).toEqual({ conteudoId: 'b', regra: 'atemporal', reaproveitada: true });
  });

  it('não repete o que já foi distribuído, mesmo que não tenha sido ouvido', () => {
    const decisao = decidirDistribuicao(entrada({ conteudos: [c('a', { dataProducao: '2024-01-01' }), c('b')], historico: [recebido('2026-12-01', 'a')] }));
    expect(decisao.conteudoId).toBe('b');
  });

  it('escolhe o atemporal mais antigo primeiro', () => {
    const decisao = decidirDistribuicao(entrada({ conteudos: [c('novo', { dataProducao: '2025-06-01' }), c('antigo', { dataProducao: '2023-01-01' })] }));
    expect(decisao.conteudoId).toBe('antigo');
  });

  it('usa sazonal só dentro da janela e antes do atemporal', () => {
    const conteudos = [c('advento', { classificacaoTemporal: 'sazonal', janela: ADVENTO }), c('comum', { dataProducao: '2020-01-01' })];
    expect(decidirDistribuicao(entrada({ conteudos })).conteudoId).toBe('advento');
    expect(decidirDistribuicao(entrada({ conteudos, data: '2026-12-26' })).conteudoId).toBe('comum');
    expect(decidirDistribuicao(entrada({ conteudos: [conteudos[0] as Conteudo], data: '2027-01-10' })).regra).toBe('sem_inedito');
  });

  it('respeita a data específica, que vence o calendário e o sazonal', () => {
    const conteudos = [c('natal', { classificacaoTemporal: 'data_especifica', dataEspecifica: '2026-12-25', reutilizavel: false }), c('advento', { classificacaoTemporal: 'sazonal', janela: { ...ADVENTO, fim: '2026-12-31' } })];
    expect(decidirDistribuicao(entrada({ conteudos, data: '2026-12-25' }))).toMatchObject({ conteudoId: 'natal', regra: 'data_especifica' });
    expect(decidirDistribuicao(entrada({ conteudos, data: '2026-12-24' })).conteudoId).toBe('advento');
  });

  it('segue o calendário editorial do dia', () => {
    const conteudos = [c('domingo', { reutilizavel: false }), c('comum')];
    const calendario = [{ data: '2026-12-13', espaco: 'audio_do_dia' as const, conteudoId: 'domingo' }];
    expect(decidirDistribuicao(entrada({ conteudos, calendario, data: '2026-12-13' }))).toMatchObject({ conteudoId: 'domingo', regra: 'calendario' });
    expect(decidirDistribuicao(entrada({ conteudos, calendario, data: '2026-12-12' })).conteudoId).toBe('comum');
  });

  it('respeita plano, publicação, validade, espaço e reutilização', () => {
    const conteudos = [
      c('outro-plano', { planosAutorizados: ['plano-b'], dataProducao: '2020-01-01' }),
      c('futuro', { dataPublicacao: '2027-01-01', dataProducao: '2020-01-02' }),
      c('vencido', { validadeAte: '2026-11-30', dataProducao: '2020-01-03' }),
      c('rascunho', { statusEditorial: 'rascunho', dataProducao: '2020-01-04' }),
      c('outro-espaco', { espacos: [], dataProducao: '2020-01-05' }),
      c('nao-reutilizavel', { reutilizavel: false, dataProducao: '2020-01-06' }),
      c('do-plano', { planosAutorizados: [PLANO_A], classificacaoTemporal: 'exclusivo', dataProducao: '2024-01-01' }),
    ];
    expect(decidirDistribuicao(entrada({ conteudos })).conteudoId).toBe('do-plano');
    expect(decidirDistribuicao(entrada({ conteudos, planoId: null })).regra).toBe('sem_inedito');
  });

  it('sem conteúdo inédito, não repete: devolve vazio', () => {
    const decisao = decidirDistribuicao(entrada({ conteudos: [c('a')], historico: [recebido('2026-12-01', 'a')] }));
    expect(decisao).toEqual({ conteudoId: null, regra: 'sem_inedito', reaproveitada: false });
  });

  it('assinantes com históricos diferentes recebem conteúdos diferentes no mesmo dia', () => {
    const conteudos = [c('a', { dataProducao: '2023-01-01' }), c('b', { dataProducao: '2024-01-01' })];
    const veterano = decidirDistribuicao(entrada({ conteudos, historico: [recebido('2026-12-01', 'a')] }));
    const novo = decidirDistribuicao(entrada({ assinanteId: 'u2', conteudos }));
    expect([veterano.conteudoId, novo.conteudoId]).toEqual(['b', 'a']);
  });
});
