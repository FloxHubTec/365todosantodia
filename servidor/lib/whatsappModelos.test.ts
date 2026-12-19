import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  extrairModelo,
  lerModeloParaTeste,
  lerPagina,
  listarModelosDaMeta,
  montarUrlModelos,
  parametrosDeExemplo,
  traduzirCategoria,
  traduzirQualidade,
  traduzirSituacao,
} from './whatsappModelos';

const modeloLocal = {
  canal: 'whatsapp',
  status: 'ativo',
  texto: 'Olá, {{primeiro_nome}}. Sua assinatura vence em {{vencimento}}.',
  meta: { nome: 'aviso_vencimento', idioma: 'pt_BR', situacao: 'aprovado', formatoParametros: 'nomeado' },
};

const modeloMeta = {
  id: '123',
  name: 'aviso_vencimento',
  language: 'pt_BR',
  category: 'UTILITY',
  status: 'APPROVED',
  quality_score: { score: 'GREEN' },
  parameter_format: 'NAMED',
  components: [
    { type: 'HEADER', text: 'Aviso' },
    { type: 'BODY', text: 'Olá, {{primeiro_nome}}. Sua assinatura vence em {{vencimento}}.' },
    { type: 'FOOTER', text: '365 Todo Santo Dia' },
    { type: 'BUTTONS', buttons: [] },
  ],
  rejected_reason: '',
  last_updated_time: '2026-12-18T12:00:00+0000',
};

afterEach(() => {
  delete process.env.META_ACCESS_TOKEN;
  delete process.env.META_WABA_ID;
  delete process.env.META_API_VERSION;
  vi.unstubAllGlobals();
});

describe('modelos do WhatsApp na Meta', () => {
  it('traduz situação, qualidade e categoria sem inventar aprovação', () => {
    expect(traduzirSituacao('APPROVED')).toBe('aprovado');
    expect(traduzirSituacao('PENDING')).toBe('em_analise');
    expect(traduzirSituacao('REJECTED')).toBe('recusado');
    expect(traduzirSituacao('PAUSED')).toBe('pausado');
    expect(traduzirSituacao('DISABLED')).toBe('desativado');
    expect(traduzirSituacao('OUTRA_COISA')).toBe('em_analise');

    expect(traduzirQualidade({ score: 'GREEN' })).toBe('alta');
    expect(traduzirQualidade('YELLOW')).toBe('media');
    expect(traduzirQualidade('RED')).toBe('baixa');
    expect(traduzirQualidade(undefined)).toBe('pendente');

    expect(traduzirCategoria('MARKETING')).toBe('marketing');
    expect(traduzirCategoria('AUTHENTICATION')).toBe('autenticacao');
    expect(traduzirCategoria('UTILITY')).toBe('utilidade');
    expect(traduzirCategoria('DESCONHECIDA')).toBe('utilidade');
  });

  it('extrai só os campos operacionais do modelo', () => {
    expect(extrairModelo(modeloMeta)).toEqual({
      idMeta: '123',
      nome: 'aviso_vencimento',
      idioma: 'pt_BR',
      categoria: 'utilidade',
      situacao: 'aprovado',
      qualidade: 'alta',
      motivoRecusa: null,
      formatoParametros: 'nomeado',
      cabecalho: 'Aviso',
      corpo: 'Olá, {{primeiro_nome}}. Sua assinatura vence em {{vencimento}}.',
      rodape: '365 Todo Santo Dia',
      parametros: ['primeiro_nome', 'vencimento'],
      atualizadoEm: '2026-12-18T12:00:00+0000',
    });
    expect(extrairModelo({ name: 'sem_id' })).toBeNull();
    expect(extrairModelo({ id: '1' })).toBeNull();
    expect(extrairModelo(null)).toBeNull();
  });

  it('deduz parâmetros posicionais quando a Meta não informa o formato', () => {
    const modelo = extrairModelo({ ...modeloMeta, parameter_format: undefined, components: [{ type: 'BODY', text: 'Olá, {{1}} e {{2}}.' }] });
    expect(modelo?.formatoParametros).toBe('posicional');
    expect(modelo?.parametros).toEqual(['1', '2']);
  });

  it('monta a URL com os campos fixos e o cursor codificado', () => {
    const url = montarUrlModelos({ versao: 'v21.0', wabaId: '101 202', depois: 'cursor+/=' });
    const lida = new URL(url);
    expect(lida.origin).toBe('https://graph.facebook.com');
    expect(lida.pathname).toBe('/v21.0/101%20202/message_templates');
    expect(lida.searchParams.get('after')).toBe('cursor+/=');
    expect(lida.searchParams.get('fields')).toContain('quality_score');
    expect(lida.searchParams.get('limit')).toBe('100');
  });

  it('recusa resposta fora do formato e ignora itens inválidos', () => {
    expect(() => lerPagina(null)).toThrow();
    expect(() => lerPagina({ data: 'nada' })).toThrow();
    expect(lerPagina({ data: [modeloMeta, { sem: 'id' }] }).modelos).toHaveLength(1);
    expect(lerPagina({ data: [] })).toEqual({ modelos: [], depois: null });
  });

  it('percorre as páginas com o token do cofre e sem devolvê-lo', async () => {
    process.env.META_ACCESS_TOKEN = 'token-de-teste';
    process.env.META_WABA_ID = 'waba-1';
    process.env.META_API_VERSION = 'v21.0';

    const respostas = [
      { data: [modeloMeta], paging: { cursors: { after: 'pagina-2' } } },
      { data: [{ ...modeloMeta, id: '456', name: 'outro_modelo' }] },
    ];
    const urls: string[] = [];
    const autorizacoes: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: RequestInit) => {
        urls.push(String(url));
        autorizacoes.push(String((init.headers as Record<string, string>).Authorization));
        return new Response(JSON.stringify(respostas.shift()), { status: 200 });
      }),
    );

    const resultado = await listarModelosDaMeta();
    expect(resultado.total).toBe(2);
    expect(resultado.truncado).toBe(false);
    expect(urls[1]).toContain('after=pagina-2');
    expect(autorizacoes).toEqual(['Bearer token-de-teste', 'Bearer token-de-teste']);
    expect(JSON.stringify(resultado)).not.toContain('token-de-teste');
  });

  it('prepara o envio de teste só com modelo ativo e aprovado, usando valores de exemplo', () => {
    const leitura = lerModeloParaTeste(modeloLocal);
    expect(leitura).toEqual({
      ok: true,
      modelo: {
        nome: 'aviso_vencimento',
        idioma: 'pt_BR',
        formato: 'nomeado',
        parametros: [
          { nome: 'primeiro_nome', texto: 'Maria' },
          { nome: 'vencimento', texto: '05/12/2027' },
        ],
      },
    });
    expect(parametrosDeExemplo('Olá, {{1}} e {{variavel_nova}}.')).toEqual([
      { nome: '1', texto: 'Exemplo de 1' },
      { nome: 'variavel_nova', texto: 'Exemplo de variavel_nova' },
    ]);

    expect(lerModeloParaTeste({ ...modeloLocal, status: 'rascunho' })).toMatchObject({ ok: false, motivo: expect.stringMatching(/Ative/) });
    expect(lerModeloParaTeste({ ...modeloLocal, meta: { ...modeloLocal.meta, situacao: 'em_analise' } })).toMatchObject({ ok: false, motivo: expect.stringMatching(/aprovado/) });
    expect(lerModeloParaTeste({ ...modeloLocal, canal: 'app' })).toMatchObject({ ok: false });
    expect(lerModeloParaTeste(null)).toMatchObject({ ok: false });
  });

  it('sem credencial não chama a Meta e, com recusa, devolve mensagem segura', async () => {
    await expect(listarModelosDaMeta()).rejects.toThrow(/configurados/);

    process.env.META_ACCESS_TOKEN = 'token-de-teste';
    process.env.META_WABA_ID = 'waba-1';
    vi.stubGlobal('fetch', vi.fn(async () => new Response('erro do provedor com detalhe', { status: 401 })));
    await expect(listarModelosDaMeta()).rejects.toThrow(/não aceitou a consulta/);
  });
});
