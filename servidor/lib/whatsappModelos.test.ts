import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  consultarModeloNaMeta,
  criarModeloNaMeta,
  editarModeloNaMeta,
  extrairModelo,
  lerModeloParaCriar,
  lerModeloParaStatus,
  lerModeloParaTeste,
  lerPagina,
  listarModelosDaMeta,
  montarCorpoModelo,
  montarUrlModeloPorNome,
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

  it('prepara a criação na Meta só com modelo válido, ainda não enviado', () => {
    const modeloNovo = {
      canal: 'whatsapp',
      status: 'rascunho',
      texto: 'Olá, {{primeiro_nome}}! Sua assinatura do {{plano}} foi ativada.',
      meta: {
        nome: 'boas_vindas_assinante',
        idioma: 'pt_BR',
        categoria: 'utilidade',
        formatoParametros: 'nomeado',
        cabecalho: 'Boas-vindas',
        rodape: '365 Todo Santo Dia',
        botoes: [{ tipo: 'resposta_rapida', texto: 'Falar com o suporte', valor: '' }],
      },
    };

    expect(lerModeloParaCriar(modeloNovo)).toEqual({
      ok: true,
      modelo: {
        nome: 'boas_vindas_assinante',
        idioma: 'pt_BR',
        categoria: 'utilidade',
        formato: 'nomeado',
        cabecalho: 'Boas-vindas',
        corpo: 'Olá, {{primeiro_nome}}! Sua assinatura do {{plano}} foi ativada.',
        rodape: '365 Todo Santo Dia',
        botoes: [{ tipo: 'resposta_rapida', texto: 'Falar com o suporte', valor: '' }],
        idMeta: null,
      },
    });

    expect(lerModeloParaCriar({ ...modeloNovo, status: 'arquivado' })).toMatchObject({ ok: false, motivo: expect.stringMatching(/arquivado/) });
    expect(lerModeloParaCriar({ ...modeloNovo, canal: 'app' })).toMatchObject({ ok: false });
    expect(lerModeloParaCriar({ ...modeloNovo, meta: { ...modeloNovo.meta, idMeta: '123' } })).toMatchObject({ ok: false, motivo: expect.stringMatching(/já foi enviado/) });
    expect(lerModeloParaCriar({ ...modeloNovo, meta: { ...modeloNovo.meta, idMeta: '123', situacao: 'aprovado' } })).toMatchObject({ ok: false });
    expect(lerModeloParaCriar({ ...modeloNovo, meta: { ...modeloNovo.meta, idMeta: '123', situacao: 'recusado' } })).toMatchObject({ ok: true, modelo: { idMeta: '123' } });
    expect(lerModeloParaCriar({ ...modeloNovo, meta: { ...modeloNovo.meta, categoria: 'autenticacao' } })).toMatchObject({ ok: false, motivo: expect.stringMatching(/Autenticação/) });
    expect(lerModeloParaCriar({ ...modeloNovo, texto: 'Olá, {{variavel_nao_autorizada}}.' })).toMatchObject({ ok: false, motivo: expect.stringMatching(/não autorizada/) });
    expect(lerModeloParaCriar({ ...modeloNovo, texto: 'Olá, {{constructor}}.' })).toMatchObject({ ok: false, motivo: expect.stringMatching(/não autorizada/) });
    expect(lerModeloParaCriar({ ...modeloNovo, texto: 'Olá, {{1}} e {{3}}.', meta: { ...modeloNovo.meta, formatoParametros: 'posicional' } })).toMatchObject({ ok: false, motivo: expect.stringMatching(/em ordem/) });
    expect(lerModeloParaCriar({ ...modeloNovo, meta: { ...modeloNovo.meta, rodape: 'Vem {{plano}}' } })).toMatchObject({ ok: false, motivo: expect.stringMatching(/Rodapé/) });
    expect(lerModeloParaCriar({ ...modeloNovo, meta: { ...modeloNovo.meta, botoes: [{ tipo: 'url', texto: 'Ver', valor: 'http://inseguro' }] } })).toMatchObject({ ok: false, motivo: expect.stringMatching(/https/) });
  });

  it('monta o corpo oficial com exemplos dos parâmetros e dos botões', () => {
    const base = {
      nome: 'boas_vindas_assinante',
      idioma: 'pt_BR',
      categoria: 'utilidade' as const,
      formato: 'nomeado' as const,
      cabecalho: 'Olá, {{primeiro_nome}}',
      corpo: 'Olá, {{primeiro_nome}}! Sua assinatura do {{plano}} está ativa.',
      rodape: '365 Todo Santo Dia',
      idMeta: null,
      botoes: [
        { tipo: 'resposta_rapida' as const, texto: 'Falar com o suporte', valor: '' },
        { tipo: 'url' as const, texto: 'Abrir o app', valor: 'https://365todosantodia.com.br/app/hoje' },
        { tipo: 'telefone' as const, texto: 'Ligar', valor: '+5511999999999' },
      ],
    };
    expect(montarCorpoModelo(base)).toEqual({
      name: 'boas_vindas_assinante',
      language: 'pt_BR',
      category: 'UTILITY',
      parameter_format: 'NAMED',
      components: [
        { type: 'HEADER', format: 'TEXT', text: 'Olá, {{primeiro_nome}}', example: { header_text_named_params: [{ param_name: 'primeiro_nome', example: 'Maria' }] } },
        {
          type: 'BODY',
          text: 'Olá, {{primeiro_nome}}! Sua assinatura do {{plano}} está ativa.',
          example: {
            body_text_named_params: [
              { param_name: 'primeiro_nome', example: 'Maria' },
              { param_name: 'plano', example: 'Plano Anual' },
            ],
          },
        },
        { type: 'FOOTER', text: '365 Todo Santo Dia' },
        {
          type: 'BUTTONS',
          buttons: [
            { type: 'QUICK_REPLY', text: 'Falar com o suporte' },
            { type: 'URL', text: 'Abrir o app', url: 'https://365todosantodia.com.br/app/hoje' },
            { type: 'PHONE_NUMBER', text: 'Ligar', phone_number: '+5511999999999' },
          ],
        },
      ],
    });

    const posicional = montarCorpoModelo({ ...base, formato: 'posicional', cabecalho: '', rodape: '', botoes: [], corpo: 'Olá, {{1}} e {{2}}.' });
    expect(posicional).toMatchObject({
      parameter_format: 'POSITIONAL',
      components: [{ type: 'BODY', text: 'Olá, {{1}} e {{2}}.', example: { body_text: [['Exemplo de 1', 'Exemplo de 2']] } }],
    });
  });

  it('cria na Meta com o token do cofre, sem devolvê-lo, e traduz a análise', async () => {
    process.env.META_ACCESS_TOKEN = 'token-de-teste';
    process.env.META_WABA_ID = 'waba-1';
    process.env.META_API_VERSION = 'v21.0';

    const chamadas: Array<{ url: string; init: RequestInit }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: RequestInit) => {
        chamadas.push({ url, init });
        return new Response(JSON.stringify({ id: 'tpl-1', status: 'PENDING', category: 'UTILITY' }), { status: 200 });
      }),
    );

    const modelo = {
      nome: 'boas_vindas_assinante',
      idioma: 'pt_BR',
      categoria: 'utilidade' as const,
      formato: 'nomeado' as const,
      cabecalho: '',
      corpo: 'Olá, {{primeiro_nome}}!',
      rodape: '',
      botoes: [],
      idMeta: null,
    };
    const criado = await criarModeloNaMeta(modelo);
    expect(criado).toEqual({ idMeta: 'tpl-1', nome: 'boas_vindas_assinante', idioma: 'pt_BR', categoria: 'utilidade', situacao: 'em_analise' });
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0]?.url).toBe('https://graph.facebook.com/v21.0/waba-1/message_templates');
    expect(chamadas[0]?.init.method).toBe('POST');
    expect((chamadas[0]?.init.headers as Record<string, string>).Authorization).toBe('Bearer token-de-teste');
    expect(JSON.parse(String(chamadas[0]?.init.body))).toMatchObject({ name: 'boas_vindas_assinante', category: 'UTILITY' });
    expect(JSON.stringify(criado)).not.toContain('token-de-teste');
  });

  it('sem credencial não cria e, com recusa, devolve mensagem segura', async () => {
    const modelo = { nome: 'teste', idioma: 'pt_BR', categoria: 'utilidade' as const, formato: 'nomeado' as const, cabecalho: '', corpo: 'Olá.', rodape: '', botoes: [], idMeta: null };
    await expect(criarModeloNaMeta(modelo)).rejects.toThrow(/configurados/);

    process.env.META_ACCESS_TOKEN = 'token-de-teste';
    process.env.META_WABA_ID = 'waba-1';
    vi.stubGlobal('fetch', vi.fn(async () => new Response('erro do provedor com detalhe', { status: 400 })));
    await expect(criarModeloNaMeta(modelo)).rejects.toThrow(/não aceitou o modelo/);
  });

  it('lê o modelo local para conferir a situação na Meta', () => {
    const modeloNovo = { canal: 'whatsapp', meta: { nome: 'boas_vindas_assinante', idioma: 'pt_BR' } };
    expect(lerModeloParaStatus(modeloNovo)).toEqual({ ok: true, nome: 'boas_vindas_assinante', idioma: 'pt_BR' });
    expect(lerModeloParaStatus({ ...modeloNovo, canal: 'app' })).toMatchObject({ ok: false });
    expect(lerModeloParaStatus({ canal: 'whatsapp', meta: { nome: 'Nome inválido', idioma: 'pt_BR' } })).toMatchObject({ ok: false });
    expect(lerModeloParaStatus(null)).toMatchObject({ ok: false });
  });

  it('consulta a situação de um modelo pelo nome e idioma, sem devolver o token', async () => {
    process.env.META_ACCESS_TOKEN = 'token-de-teste';
    process.env.META_WABA_ID = 'waba-1';

    const urls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        urls.push(String(url));
        return new Response(JSON.stringify({ data: [modeloMeta, { ...modeloMeta, id: '456', language: 'en_US' }] }), { status: 200 });
      }),
    );

    const urlDireta = montarUrlModeloPorNome({ versao: 'v21.0', wabaId: 'waba 1', nome: 'aviso_vencimento' });
    expect(urlDireta).toContain('name=aviso_vencimento');
    expect(urlDireta).toContain('waba%201');
    const encontrado = await consultarModeloNaMeta('aviso_vencimento', 'pt_BR');
    expect(encontrado?.idMeta).toBe('123');
    expect(urls[0]).toContain('name=aviso_vencimento');
    expect(urls[0]).toContain('waba-1');
    expect(await consultarModeloNaMeta('aviso_vencimento', 'es_ES')).toBeNull();
    expect(JSON.stringify(encontrado)).not.toContain('token-de-teste');
  });

  it('só corrige na Meta um modelo recusado, sem trocar nome nem idioma', async () => {
    process.env.META_ACCESS_TOKEN = 'token-de-teste';

    const chamadas: Array<{ url: string; init: RequestInit }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: RequestInit) => {
        chamadas.push({ url, init });
        return init.method === 'GET'
          ? new Response(JSON.stringify({ status: 'REJECTED' }), { status: 200 })
          : new Response(JSON.stringify({ success: true }), { status: 200 });
      }),
    );

    const modelo = {
      nome: 'boas_vindas_assinante',
      idioma: 'pt_BR',
      categoria: 'utilidade' as const,
      formato: 'nomeado' as const,
      cabecalho: '',
      corpo: 'Olá, {{primeiro_nome}}!',
      rodape: '',
      botoes: [],
      idMeta: 'tpl-1',
    };
    const resultado = await editarModeloNaMeta('tpl-1', modelo);
    expect(resultado).toEqual({ idMeta: 'tpl-1', nome: 'boas_vindas_assinante', idioma: 'pt_BR', categoria: 'utilidade', situacao: 'em_analise' });
    expect(chamadas[0]?.url).toBe('https://graph.facebook.com/v21.0/tpl-1?fields=status');
    expect(chamadas[1]?.url).toBe('https://graph.facebook.com/v21.0/tpl-1');
    const enviado = JSON.parse(String(chamadas[1]?.init.body)) as Record<string, unknown>;
    expect(enviado).toMatchObject({ category: 'UTILITY', components: expect.any(Array) });
    expect(enviado).not.toHaveProperty('name');
    expect(enviado).not.toHaveProperty('language');

    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ status: 'APPROVED' }), { status: 200 })));
    await expect(editarModeloNaMeta('tpl-1', modelo)).rejects.toThrow(/não está recusado/);
  });
});
