/**
 * PROMPT 11 · Regras puras: modos do motor, não repetição através de renovação e troca de
 * plano, recomendações só por sinais autorizados, modelos de mensagem, preferências e janelas.
 */
import { describe, expect, it } from 'vitest';
import { conteudo } from '@/mocks/fabrica';
import type { Conteudo, Distribuicao } from '@/types';
import { avaliarConteudos, decidirComExplicacao, decidirDistribuicao, reservaInedita, situacaoDaDistribuicao, type EntradaMotor } from './distribuicao';
import { recomendarConteudos } from './recomendacoes';
import { metaDoModelo, nomeMetaSugerido, parametrosMeta, permitidoPelaPessoa, proximaJanela, renderizar, validarModelo, validarModeloMeta } from './relacionamento';

const base: Conteudo = conteudo({ id: 'x', titulo: 'x', autorId: 'a', descricao: '', categoriaId: 'c', midia: 'midia-noite', duracaoSegundos: 60, dataProducao: '2025-01-01', dataPublicacao: '2025-01-01', espacos: ['audio_do_dia'] });
const c = (id: string, extra: Partial<Conteudo> = {}): Conteudo => ({ ...base, id, titulo: id, ...extra });
const recebido = (data: string, conteudoId: string | null, assinanteId = 'u1'): Distribuicao => ({ assinanteId, data, espaco: 'audio_do_dia', conteudoId, regra: 'atemporal', criadaEm: `${data}T09:00:00Z` });
const entrada = (e: Partial<EntradaMotor>): EntradaMotor => ({ assinanteId: 'u1', data: '2026-12-06', espaco: 'audio_do_dia', planoId: 'plano-a', conteudos: [], historico: [], calendario: [], ...e });

describe('motor: não repetição e modos (RN-16)', () => {
  it('o histórico é da pessoa, não da assinatura: renovação, troca de plano e reativação não liberam repetição', () => {
    const conteudos = [c('a1'), c('a2'), c('a3')];
    const historico = [recebido('2026-11-01', 'a1'), recebido('2026-11-02', 'a2')];
    // Depois da renovação o plano mudou; o histórico continua o mesmo.
    for (const planoId of ['plano-a', 'plano-b', null]) {
      const d = decidirDistribuicao(entrada({ conteudos: conteudos.map((x) => ({ ...x, planosAutorizados: [] })), historico, planoId, data: '2027-02-01' }));
      expect(d.conteudoId).toBe('a3');
    }
  });

  it('esgotado o acervo, não repete nem inventa: registra sem conteúdo', () => {
    const conteudos = [c('a1'), c('a2')];
    const historico = [recebido('2026-11-01', 'a1'), recebido('2026-11-02', 'a2')];
    expect(decidirDistribuicao(entrada({ conteudos, historico }))).toMatchObject({ conteudoId: null, regra: 'sem_inedito' });
    expect(reservaInedita({ assinanteId: 'u1', data: '2026-12-06', espaco: 'audio_do_dia', planoId: 'plano-a', conteudos, historico })).toBe(0);
  });

  it('cada exclusão tem motivo explicável', () => {
    const conteudos = [c('ok'), c('plano', { planosAutorizados: ['outro'] }), c('ja'), c('futuro', { statusEditorial: 'programado', publicarEm: '2027-01-01T00:00:00Z' })];
    const avaliados = avaliarConteudos(entrada({ conteudos, historico: [recebido('2026-11-01', 'ja')] }));
    const motivos = Object.fromEntries(avaliados.map((a) => [a.conteudoId, a.motivos]));
    expect(motivos.ok).toEqual([]);
    expect(motivos.plano).toContain('plano');
    expect(motivos.ja).toContain('ja_recebido');
    expect(motivos.futuro?.length).toBeGreaterThan(0);
  });

  it('modo calendário: só o programado; dia sem programação fica sem áudio', () => {
    const conteudos = [c('domingo', { reutilizavel: false }), c('comum')];
    const calendario = [{ data: '2026-12-13', espaco: 'audio_do_dia' as const, conteudoId: 'domingo' }];
    const configuracao = { modo: 'calendario' as const, ordem: 'mais_antigo' as const };
    expect(decidirDistribuicao(entrada({ conteudos, calendario, configuracao, data: '2026-12-13' })).conteudoId).toBe('domingo');
    expect(decidirDistribuicao(entrada({ conteudos, calendario, configuracao, data: '2026-12-12' }))).toMatchObject({ conteudoId: null, regra: 'sem_inedito' });
  });

  it('modo histórico: ignora o calendário, mas a data específica continua valendo', () => {
    const conteudos = [c('domingo', { reutilizavel: false }), c('comum'), c('natal', { classificacaoTemporal: 'data_especifica', dataEspecifica: '2026-12-25', reutilizavel: false })];
    const calendario = [{ data: '2026-12-13', espaco: 'audio_do_dia' as const, conteudoId: 'domingo' }];
    const configuracao = { modo: 'historico' as const, ordem: 'mais_antigo' as const };
    expect(decidirDistribuicao(entrada({ conteudos, calendario, configuracao, data: '2026-12-13' })).conteudoId).toBe('comum');
    expect(decidirDistribuicao(entrada({ conteudos, calendario, configuracao, data: '2026-12-25' })).conteudoId).toBe('natal');
  });

  it('ordem própria de cada pessoa: estável para a pessoa e diferente entre pessoas', () => {
    const conteudos = Array.from({ length: 12 }, (_, i) => c(`a${String(i).padStart(2, '0')}`));
    const configuracao = { modo: 'hibrido' as const, ordem: 'variado' as const };
    const de = (assinanteId: string) => decidirDistribuicao(entrada({ assinanteId, conteudos, configuracao })).conteudoId;
    expect(de('u1')).toBe(de('u1'));
    const escolhas = new Set(['u1', 'u2', 'u3', 'u4', 'u5', 'u6'].map(de));
    expect(escolhas.size).toBeGreaterThan(1);
  });

  it('a decisão de um dia já registrado é reaproveitada, nunca refeita', () => {
    const conteudos = [c('a1'), c('a2')];
    const historico = [recebido('2026-12-06', 'a2')];
    expect(decidirComExplicacao(entrada({ conteudos, historico }))).toMatchObject({ conteudoId: 'a2', reaproveitada: true });
  });

  it('situação: realizada, sem conteúdo e interrompida quando o conteúdo sai do ar depois', () => {
    const mapa = new Map([['a1', c('a1')], ['a2', c('a2', { statusEditorial: 'despublicado' })]]);
    expect(situacaoDaDistribuicao(recebido('2026-12-01', 'a1'), mapa)).toBe('realizada');
    expect(situacaoDaDistribuicao(recebido('2026-12-01', 'a2'), mapa)).toBe('interrompida');
    expect(situacaoDaDistribuicao({ ...recebido('2026-12-01', null), regra: 'sem_inedito' }, mapa)).toBe('sem_conteudo');
  });
});

describe('recomendações (seção 11)', () => {
  const categorias = [{ id: 'fe', nome: 'Fé' }, { id: 'familia', nome: 'Família' }];
  const acervo = [c('f1', { categoriaId: 'fe', dataPublicacao: '2026-01-01' }), c('f2', { categoriaId: 'fe', dataPublicacao: '2026-03-01' }), c('f3', { categoriaId: 'fe', planosAutorizados: ['outro'] }), c('m1', { categoriaId: 'familia' }), c('col', { categoriaId: 'fe', somenteEmColecao: true })];
  const progresso = (conteudoId: string, concluido = false) => ({ conteudoId, posicaoSegundos: 30, duracaoSegundos: 60, iniciadoEm: '2026-12-01T10:00:00Z', atualizadoEm: '2026-12-01T10:00:00Z', concluidoEm: concluido ? '2026-12-01T10:01:00Z' : null });

  it('sem favoritos nem histórico, não sugere nada', () => {
    expect(recomendarConteudos({ conteudos: acervo, categorias, planoId: 'plano-a', favoritos: [], progresso: [] })).toEqual([]);
  });

  it('sugere do mesmo tema, no plano da pessoa, sem repetir o que ela já tocou, e diz o motivo', () => {
    const r = recomendarConteudos({ conteudos: acervo, categorias, planoId: 'plano-a', favoritos: ['f1'], progresso: [] });
    expect(r.map((x) => x.conteudo.id)).toEqual(['f2']);
    expect(r[0]?.motivo).toBe('Do tema Fé, que você salvou');
  });

  it('o que foi começado também conta, com outra explicação', () => {
    const r = recomendarConteudos({ conteudos: acervo, categorias, planoId: 'plano-a', favoritos: [], progresso: [progresso('m1')] });
    expect(r).toEqual([]);
    const r2 = recomendarConteudos({ conteudos: acervo, categorias, planoId: 'plano-a', favoritos: [], progresso: [progresso('f1', true)] });
    expect(r2[0]).toMatchObject({ conteudo: { id: 'f2' }, motivo: 'Do tema Fé, que você tem acompanhado' });
  });

  it('a entrada não tem campo para diário, humor ou planner', () => {
    const chaves = Object.keys({ conteudos: [], categorias: [], planoId: null, favoritos: [], progresso: [] } satisfies Parameters<typeof recomendarConteudos>[0]);
    expect(chaves.some((k) => /diario|humor|planner|emoc/i.test(k))).toBe(false);
  });
});

describe('modelos de mensagem (seção 18)', () => {
  it('recusa travessão, variável não autorizada e chave aberta', () => {
    const p = validarModelo({ nome: 'X', canal: 'app', titulo: 'Olá — {{primeiro_nome}}', texto: 'Seu {{cpf}} e {{plano' });
    const textos = p.map((x) => x.texto).join(' ');
    expect(textos).toMatch(/travessão/);
    expect(textos).toMatch(/\{\{cpf\}\}/);
    expect(textos).toMatch(/Feche as chaves/);
  });

  it('exige título no aplicativo e assunto no e-mail; WhatsApp não usa título', () => {
    expect(validarModelo({ nome: 'X', canal: 'app', titulo: '', texto: 'Oi' }).map((p) => p.campo)).toContain('titulo');
    expect(validarModelo({ nome: 'X', canal: 'email', titulo: '', texto: 'Oi' }).map((p) => p.campo)).toContain('titulo');
    expect(validarModelo({ nome: 'X', canal: 'whatsapp', titulo: '', texto: 'Oi, {{primeiro_nome}}.' })).toEqual([]);
  });

  it('mostra o que falta ao montar', () => {
    expect(renderizar('Oi, {{primeiro_nome}}. Vence em {{vencimento}}.', { primeiro_nome: 'Ana', vencimento: null })).toEqual({ texto: 'Oi, Ana. Vence em .', faltando: ['vencimento'] });
  });

  it('aplica as regras da Meta ao modelo do WhatsApp', () => {
    const base = { nome: 'Aviso de vencimento', texto: 'Oi, {{primeiro_nome}}.', meta: metaDoModelo({ nome: 'Aviso de vencimento' }) };
    expect(validarModeloMeta(base)).toEqual([]);
    expect(nomeMetaSugerido('Aviso de vencimento')).toBe('aviso_de_vencimento');

    const nomeInvalido = validarModeloMeta({ ...base, meta: { ...base.meta, nome: 'Aviso Vencimento' } }).map((p) => p.campo);
    expect(nomeInvalido).toContain('meta_nome');

    const cabecalhoLongo = validarModeloMeta({ ...base, meta: { ...base.meta, cabecalho: 'x'.repeat(61) } }).map((p) => p.campo);
    expect(cabecalhoLongo).toContain('meta_cabecalho');

    const muitosBotoes = validarModeloMeta({ ...base, meta: { ...base.meta, botoes: Array.from({ length: 11 }, () => ({ tipo: 'resposta_rapida' as const, texto: 'Ok', valor: '' })) } }).map((p) => p.texto);
    expect(muitosBotoes.join(' ')).toMatch(/respostas rápidas/);

    const urlSemEndereco = validarModeloMeta({ ...base, meta: { ...base.meta, botoes: [{ tipo: 'url', texto: 'Abrir', valor: 'www.exemplo.com' }] } }).map((p) => p.texto);
    expect(urlSemEndereco.join(' ')).toMatch(/https:\/\//);
  });

  it('monta os parâmetros na ordem das variáveis do texto', () => {
    expect(parametrosMeta('Oi, {{primeiro_nome}}. Seu plano {{plano}} vence em {{vencimento}}.', { primeiro_nome: 'Ana', plano: 'Anual', vencimento: null })).toEqual([
      { nome: 'primeiro_nome', texto: 'Ana' },
      { nome: 'plano', texto: 'Anual' },
    ]);
  });
});

describe('preferências e janelas (seções 17 e 21)', () => {
  it('comercial nunca ignora a recusa; aviso da conta no aplicativo sempre chega', () => {
    expect(permitidoPelaPessoa('comercial', 'ofertas', 'app', undefined, true)).not.toBeNull(); // ofertas começam desligadas
    expect(permitidoPelaPessoa('comercial', 'ofertas', 'app', { ofertas: { app: true, email: false, whatsapp: false } }, false)).not.toBeNull();
    expect(permitidoPelaPessoa('comercial', 'ofertas', 'app', { ofertas: { app: true, email: false, whatsapp: false } }, true)).toBeNull();
    expect(permitidoPelaPessoa('operacional', 'assinatura', 'app', { assinatura: { app: false, email: false, whatsapp: false } }, false)).toBeNull();
    expect(permitidoPelaPessoa('solicitada', 'audio_diario', 'app', { audio_diario: { app: false, email: false, whatsapp: false } }, true)).not.toBeNull();
  });

  it('fora do horário, a mensagem espera a próxima janela de Recife', () => {
    expect(proximaJanela(new Date('2026-12-05T15:00:00Z'), '08:00', '20:00')).toBeNull(); // 12h em Recife
    expect(proximaJanela(new Date('2026-12-05T02:00:00Z'), '08:00', '20:00')?.toISOString()).toBe('2026-12-05T11:00:00.000Z'); // 23h do dia 4: espera 8h do dia 5
    expect(proximaJanela(new Date('2026-12-05T10:00:00Z'), '08:00', '20:00')?.toISOString()).toBe('2026-12-05T11:00:00.000Z'); // 7h: espera 8h
  });
});
