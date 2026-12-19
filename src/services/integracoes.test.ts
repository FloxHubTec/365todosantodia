/**
 * Credenciais das integrações: catálogo sem valor, motivo obrigatório, dica curta,
 * remoção, exclusividade do ADM Master e teste de conexão só na demonstração.
 */
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { funcoes, IDS } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { ErroEditorial } from '@/types/erros';
import type { Operador } from './gestao';
import type { ModeloWhatsAppNaMeta } from '@/types';
import { enviarModeloParaMeta, enviarTesteEmail, enviarTesteWhatsapp, importarModeloWhatsApp, listarDestinatariosDeTeste, obterIntegracoes, removerCredencial, salvarCredencial, sincronizarModelosWhatsapp, testarIntegracao, verificarModeloWhatsapp } from './integracoes';

const MASTER: Operador = { ctx: { perfil: 'master', administrador: null, funcoes }, autor: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' }, perfil: 'master' };
const CARLA: Operador = {
  ctx: { perfil: 'administrador', administrador: { id: IDS.administradorDemo, usuarioId: IDS.usuarioAdminDemo, situacao: 'ativo', funcaoIds: [IDS.funcaoFinanceiro], permissoesIndividuais: [] }, funcoes },
  autor: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes' },
  perfil: 'administrador',
};

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
});

describe('credenciais das integrações', () => {
  it('lista o catálogo sem devolver valor de segredo', async () => {
    const lista = await obterIntegracoes(MASTER);
    expect(lista.map((i) => i.chave)).toContain('asaas');
    expect(lista.flatMap((i) => i.campos).some((c) => 'valor' in c)).toBe(false);
    expect(lista.flatMap((i) => i.campos).every((c) => c.origem === 'nao_configurada' || c.origem === 'ambiente')).toBe(true);
  });

  it('exige valor e motivo ao salvar', async () => {
    await expect(salvarCredencial(MASTER, { servico: 'asaas', campo: 'api_key', valor: '', motivo: 'curto' })).rejects.toBeInstanceOf(ErroEditorial);
  });

  it('guarda no cofre mostrando só a dica e permite remover', async () => {
    const valor = 'chave-de-teste-com-mais-de-12';
    await salvarCredencial(MASTER, { servico: 'asaas', campo: 'api_key', valor, motivo: 'Configuração inicial do provedor' });

    const guardado = (await obterIntegracoes(MASTER)).find((i) => i.chave === 'asaas')?.campos.find((c) => c.campo === 'api_key');
    expect(guardado?.origem).toBe('banco');
    expect(guardado?.dica).toBe(valor.slice(-4));

    await removerCredencial(MASTER, { servico: 'asaas', campo: 'api_key', motivo: 'Retirada da chave de teste' });
    const removido = (await obterIntegracoes(MASTER)).find((i) => i.chave === 'asaas')?.campos.find((c) => c.campo === 'api_key');
    expect(removido?.origem).toBe('nao_configurada');
  });

  it('nega a administrador delegado: integrações é exclusivo do ADM Master', async () => {
    await expect(obterIntegracoes(CARLA)).rejects.toMatchObject({ motivo: 'sem_permissao' });
    await expect(salvarCredencial(CARLA, { servico: 'asaas', campo: 'api_key', valor: 'x', motivo: 'Tentativa sem permissão' })).rejects.toMatchObject({ motivo: 'sem_permissao' });
  });

  it('o teste de conexão na demonstração não sai do aparelho', async () => {
    const resultado = await testarIntegracao(MASTER, 'asaas');
    expect(resultado.ok).toBe(false);
    expect(resultado.mensagem).toMatch(/demonstração/);
  });

  it('a sincronização dos modelos do WhatsApp na demonstração não consulta a Meta', async () => {
    const resultado = await sincronizarModelosWhatsapp(MASTER);
    expect(resultado.aviso).toMatch(/demonstração/);
    expect(resultado.naMeta).toBe(0);
    expect(resultado.atualizados).toEqual([]);
    expect(resultado.semModeloLocal).toEqual([]);
  });

  it('nega a sincronização a quem não é ADM Master', async () => {
    await expect(sincronizarModelosWhatsapp(CARLA)).rejects.toMatchObject({ motivo: 'sem_permissao' });
  });

  it('lista destinatários do teste com o número público e sem o telefone', async () => {
    const destinatarios = await listarDestinatariosDeTeste(MASTER);
    expect(destinatarios.length).toBeGreaterThan(0);
    expect(destinatarios[0]).toMatchObject({ usuarioId: expect.any(String), nome: expect.any(String), numero: expect.stringMatching(/^365-/) });
    expect(JSON.stringify(destinatarios)).not.toMatch(/telefone/);
    await expect(listarDestinatariosDeTeste(CARLA)).rejects.toMatchObject({ motivo: 'sem_permissao' });
  });

  it('o envio de teste na demonstração não chama a Meta', async () => {
    const resultado = await enviarTesteWhatsapp(MASTER, { modeloId: 'mod-vencimento-whatsapp', usuarioId: 'usuario-1' });
    expect(resultado.ok).toBe(false);
    expect(resultado.mensagem).toMatch(/demonstração/);
    await expect(enviarTesteWhatsapp(CARLA, { modeloId: 'mod-vencimento-whatsapp', usuarioId: 'usuario-1' })).rejects.toMatchObject({ motivo: 'sem_permissao' });
  });

  it('o envio de teste de e-mail na demonstração não chama o Resend', async () => {
    const resultado = await enviarTesteEmail(MASTER, { modeloId: 'mod-boas-vindas-email', email: 'teste@exemplo.test' });
    expect(resultado.ok).toBe(false);
    expect(resultado.mensagem).toMatch(/demonstração/);
    await expect(enviarTesteEmail(CARLA, { modeloId: 'mod-boas-vindas-email', email: 'teste@exemplo.test' })).rejects.toMatchObject({ motivo: 'sem_permissao' });
  });

  it('o envio do modelo para a Meta na demonstração não sai do aparelho', async () => {
    const resultado = await enviarModeloParaMeta(MASTER, 'mod-vencimento-whatsapp');
    expect(resultado.ok).toBe(false);
    expect(resultado.mensagem).toMatch(/demonstração/);
    expect(resultado.idMeta).toBeUndefined();
    await expect(enviarModeloParaMeta(CARLA, 'mod-vencimento-whatsapp')).rejects.toMatchObject({ motivo: 'sem_permissao' });
  });

  it('verifica a situação na Meta na demonstração sem consultar nada', async () => {
    const resultado = await verificarModeloWhatsapp(MASTER, 'mod-vencimento-whatsapp');
    expect(resultado.local.id).toBe('mod-vencimento-whatsapp');
    expect(resultado.remoto).toBeNull();
    expect(resultado.aviso).toMatch(/demonstração/);
    await expect(verificarModeloWhatsapp(CARLA, 'mod-vencimento-whatsapp')).rejects.toMatchObject({ motivo: 'sem_permissao' });
  });
});

const template = (parcial: Partial<ModeloWhatsAppNaMeta> = {}): ModeloWhatsAppNaMeta => ({
  idMeta: 'meta-tpl-1',
  nome: 'aviso_teste',
  idioma: 'pt_BR',
  categoria: 'utilidade',
  situacao: 'aprovado',
  qualidade: 'alta',
  motivoRecusa: null,
  formatoParametros: 'posicional',
  cabecalho: '',
  corpo: 'Olá, {{1}}. Sua assinatura vence em {{2}}.',
  rodape: '',
  parametros: ['1', '2'],
  atualizadoEm: null,
  ...parcial,
});

describe('trazer um template da WABA para o aplicativo', () => {
  it('cria o modelo em rascunho com o texto mapeado e os dados da Meta', async () => {
    const salvo = await importarModeloWhatsApp(MASTER, {
      remoto: template(),
      nome: 'Aviso de vencimento trazido',
      grupo: 'renovacao',
      parametros: [
        { origem: '1', destino: 'primeiro_nome' },
        { origem: '2', destino: 'vencimento' },
      ],
    });
    expect(salvo.status).toBe('rascunho');
    expect(salvo.canal).toBe('whatsapp');
    expect(salvo.categoria).toBe('renovacao');
    expect(salvo.texto).toBe('Olá, {{primeiro_nome}}. Sua assinatura vence em {{vencimento}}.');
    expect(salvo.meta).toMatchObject({ nome: 'aviso_teste', idioma: 'pt_BR', situacao: 'aprovado', qualidade: 'alta', idMeta: 'meta-tpl-1', formatoParametros: 'posicional' });

    const segunda = await importarModeloWhatsApp(MASTER, {
      remoto: template(),
      nome: 'Aviso de vencimento trazido',
      grupo: 'renovacao',
      parametros: [
        { origem: '1', destino: 'primeiro_nome' },
        { origem: '2', destino: 'vencimento' },
      ],
    });
    expect(segunda.id).toBe(salvo.id);
    expect(segunda.versao).toBeGreaterThan(salvo.versao);
  });

  it('recusa parâmetro sem variável e variável repetida', async () => {
    await expect(
      importarModeloWhatsApp(MASTER, { remoto: template(), nome: 'Sem o segundo', grupo: 'renovacao', parametros: [{ origem: '1', destino: 'primeiro_nome' }] }),
    ).rejects.toBeInstanceOf(ErroEditorial);

    await expect(
      importarModeloWhatsApp(MASTER, {
        remoto: template(),
        nome: 'Repetida',
        grupo: 'renovacao',
        parametros: [
          { origem: '1', destino: 'primeiro_nome' },
          { origem: '2', destino: 'primeiro_nome' },
        ],
      }),
    ).rejects.toBeInstanceOf(ErroEditorial);
  });

  it('no formato nomeado da Meta exige o mesmo nome do parâmetro', async () => {
    const nomeado = template({ formatoParametros: 'nomeado', corpo: 'Pedido {{order_id}} confirmado.', parametros: ['order_id'] });
    await expect(
      importarModeloWhatsApp(MASTER, { remoto: nomeado, nome: 'Pedido', grupo: 'financeiro', parametros: [{ origem: 'order_id', destino: 'numero_assinante' }] }),
    ).rejects.toBeInstanceOf(ErroEditorial);

    const salvo = await importarModeloWhatsApp(MASTER, {
      remoto: template({ idMeta: 'meta-tpl-2', formatoParametros: 'nomeado', corpo: 'Olá, {{primeiro_nome}}.', parametros: ['primeiro_nome'] }),
      nome: 'Saudação trazida',
      grupo: 'boas_vindas',
      parametros: [{ origem: 'primeiro_nome', destino: 'primeiro_nome' }],
    });
    expect(salvo.texto).toBe('Olá, {{primeiro_nome}}.');
  });
});
