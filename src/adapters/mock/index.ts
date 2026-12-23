/**
 * Adaptadores simulados da Fase 1. Leem a base demonstrativa (dados fixos e contas criadas
 * neste aparelho) e respondem com latência curta. Não executam nada real: nenhum e-mail,
 * nenhuma mensagem, nenhuma autenticação de verdade.
 */
import { VERSAO_DOCUMENTOS } from '@/features/legal/documentos';
import * as dados from '@/mocks/dados';
import { ErroArmazenamento } from '@/storage/erros';
import { lerSessaoLocal, limparSessaoLocal, salvarSessaoLocal } from '@/storage/sessaoLocal';
import type { AceiteDocumento, Notificacao, Sessao, Usuario } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { gerarNumeroPublico } from '@/utils/assinante';
import { somenteDigitos, validarCpfCnpj } from '@/utils/documento';
import { normalizarEmail, validarCelular, validarEmail, validarNome, validarSenhaNova } from '@/utils/validacao';
import type { AssinanteResumo, Repositorios } from '../contratos';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import { carregarBase, conferirSenha, contasLocais, credenciaisLocais, criarCredencial, dadosPessoaisLocais, fotosLocais, type Base } from './baseLocal';
import { operacoesAssinaturaMock, pagamentosMock, privacidadeMock } from './comercial';
import { planosMock } from './catalogo';
import { acessosMock, administracaoMock, crmMock, suporteMock } from './administracao';
import { conteudosMock, diagnosticoMock, distribuicaoMock, downloadsMock, usoMock } from './conteudos';
import { baseEditorial, editorialMock } from './editorial';
import { integracoesMock } from './integracoes';
import { diarioMock, plannerMock } from './pessoal';
import { fichasAtuais, governancaMock } from './governanca';
import { repositorioSobDemanda } from './sobDemanda';
import { esperar } from './latencia';

/** Versões dos documentos aceitos. Demonstrativas até existirem os textos oficiais (PD-013). */
export const VERSOES_DOCUMENTOS = { termos_uso: VERSAO_DOCUMENTOS, politica_privacidade: VERSAO_DOCUMENTOS } as const;

const perfisDemonstracao: readonly string[] = [dados.IDS.usuarioAssinanteDemo, dados.IDS.usuarioAdminDemo, dados.IDS.usuarioMasterDemo];
/** Leitura dos avisos guardada no aparelho (Fase 2: no servidor). */
const notificacoesLidas = criarRepositorioLocal<{ lidaEm: string }>('notificacoes_lidas');
/** Avisos gerados pela fila de automações (PROMPT 11), na central do próprio assinante. */
const notificacoesGeradas = criarRepositorioLocal<Notificacao>('notificacoes_geradas');
async function todasNotificacoes(usuarioId: string): Promise<Notificacao[]> {
  const geradas = (await notificacoesGeradas.listar().catch(() => [])).map((r) => r.dados);
  return [...dados.notificacoes, ...geradas].filter((n) => n.usuarioId === usuarioId);
}
/** Códigos de recuperação simulados (memória). Na Fase 2 o link vem do serviço de autenticação. */
const codigosRecuperacao = new Map<string, string>();

/**
 * Sessão da conta. O vínculo administrativo vem da ficha atual da governança (PROMPT 14): suspender
 * ou arquivar um administrador tira o acesso aos painéis na próxima leitura da sessão.
 */
async function montarSessao(usuario: Usuario, base: Base): Promise<Sessao> {
  const ficha = (await fichasAtuais()).find((f) => f.administrador.usuarioId === usuario.id);
  const administrador = ficha ? { ...ficha.administrador, situacao: ficha.arquivado ? ('suspenso' as const) : ficha.administrador.situacao } : null;
  return {
    usuario,
    perfil: usuario.tipo,
    assinante: base.assinantes.find((a) => a.usuarioId === usuario.id) ?? null,
    administrador,
    iniciadaEm: new Date().toISOString(),
    demonstrativa: true,
  };
}

function resumo(base: Base, assinanteId: string): AssinanteResumo | null {
  const assinante = base.assinantes.find((a) => a.id === assinanteId);
  if (!assinante) return null;
  const usuario = base.usuarios.find((u) => u.id === assinante.usuarioId);
  const assinatura = base.assinaturas.get(assinanteId) ?? null;
  return {
    assinante,
    email: usuario?.email ?? '',
    telefone: usuario?.telefone ?? '',
    assinatura,
    plano: base.planos.find((p) => p.id === assinatura?.planoId) ?? null,
  };
}

const normalizar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Converte falhas de armazenamento em mensagem simples. */
async function comArmazenamento<T>(operacao: () => Promise<T>): Promise<T> {
  try {
    return await operacao();
  } catch (erro) {
    if (erro instanceof ErroAcesso) throw erro;
    if (erro instanceof ErroArmazenamento) throw new ErroAcesso('armazenamento', { cause: erro });
    throw new ErroAcesso('desconhecido', { cause: erro });
  }
}

export const repositoriosMock: Repositorios = {
  autenticacao: {
    async entrar({ email, senha, manterConectado }) {
      if (!email.trim() || !senha) throw new ErroAcesso('dados_invalidos');
      const base = await carregarBase();
      const usuario = base.usuarios.find((u) => u.email === normalizarEmail(email));
      if (!usuario || !(await conferirSenha(usuario.id, senha))) {
        await esperar(undefined);
        throw new ErroAcesso('credenciais');
      }
      // Conta suspensa não entra, como no adaptador real (autenticacao.ts, montarSessao).
      if (usuario.situacao !== 'ativo') {
        await esperar(undefined);
        throw new ErroAcesso('sem_permissao');
      }
      salvarSessaoLocal(usuario.id, manterConectado);
      await administracaoMock.registrarAcesso(usuario.id);
      return esperar(await montarSessao(usuario, base));
    },

    cadastrar(d) {
      return comArmazenamento(async () => {
        const invalido =
          validarNome(d.nome) ?? validarEmail(d.email) ?? validarCelular(d.telefone) ?? validarSenhaNova(d.senha) ?? (!d.aceitouTermos || !d.cienciaPrivacidade ? 'aceites' : null);
        if (invalido) throw new ErroAcesso('dados_invalidos');
        const base = await carregarBase();
        const email = normalizarEmail(d.email);
        if (base.usuarios.some((u) => u.email === email)) throw new ErroAcesso('email_em_uso');

        const agora = new Date().toISOString();
        const usuario: Usuario = {
          id: crypto.randomUUID(),
          tipo: 'assinante',
          nome: d.nome.trim().replace(/\s+/g, ' '),
          email,
          telefone: d.telefone.replace(/\D/g, ''),
          situacao: 'ativo',
          fotoUrl: null,
          criadoEm: agora,
        };
        // Número atribuído na criação da conta e nunca mais alterado (RN-01.4, PD-087).
        const numeroPublico = gerarNumeroPublico((n) => base.assinantes.some((a) => a.numeroPublico === n));
        const aceites: AceiteDocumento[] = [
          { documento: 'termos_uso', versao: VERSOES_DOCUMENTOS.termos_uso, tipo: 'aceite', em: agora },
          { documento: 'politica_privacidade', versao: VERSOES_DOCUMENTOS.politica_privacidade, tipo: 'ciencia', em: agora },
        ];
        await contasLocais.salvar(usuario.id, {
          usuario,
          assinante: { id: crypto.randomUUID(), usuarioId: usuario.id, numeroPublico, nome: usuario.nome, fotoUrl: null, dataIngresso: agora },
          aceites,
          aceitaComunicacoes: d.aceitaComunicacoes,
        });
        await credenciaisLocais.salvar(usuario.id, await criarCredencial(d.senha));
        salvarSessaoLocal(usuario.id, true);
        return esperar(await montarSessao(usuario, await carregarBase()));
      });
    },

    async solicitarRecuperacao(email) {
      const base = await carregarBase();
      const usuario = base.usuarios.find((u) => u.email === normalizarEmail(email));
      const codigo = crypto.randomUUID();
      if (usuario) codigosRecuperacao.set(codigo, usuario.id);
      return esperar({ simulada: true as const, codigoDemonstracao: codigo });
    },

    redefinirSenha(codigo, novaSenha) {
      return comArmazenamento(async () => {
        if (validarSenhaNova(novaSenha)) throw new ErroAcesso('dados_invalidos');
        const usuarioId = codigosRecuperacao.get(codigo);
        if (!usuarioId) throw new ErroAcesso('link_invalido');
        await credenciaisLocais.salvar(usuarioId, await criarCredencial(novaSenha));
        codigosRecuperacao.delete(codigo);
        await esperar(undefined);
      });
    },

    async restaurarSessao() {
      const { usuarioId, corrompida } = lerSessaoLocal();
      if (!usuarioId) {
        if (corrompida) limparSessaoLocal();
        return { sessao: null, invalida: corrompida };
      }
      const base = await carregarBase();
      const usuario = base.usuarios.find((u) => u.id === usuarioId);
      if (!usuario || usuario.situacao !== 'ativo') {
        limparSessaoLocal();
        return { sessao: null, invalida: true };
      }
      await administracaoMock.registrarAcesso(usuario.id);
      return { sessao: await montarSessao(usuario, base), invalida: false };
    },

    async sair() {
      limparSessaoLocal();
    },

    alterarSenha(usuarioId, senhaAtual, novaSenha) {
      return comArmazenamento(async () => {
        if (validarSenhaNova(novaSenha)) throw new ErroAcesso('dados_invalidos');
        if (!(await conferirSenha(usuarioId, senhaAtual))) {
          await esperar(undefined);
          throw new ErroAcesso('credenciais');
        }
        await credenciaisLocais.salvar(usuarioId, await criarCredencial(novaSenha));
        await esperar(undefined);
      });
    },

    // Entrada sem senha só existe no desenvolvimento: no build de produção é recusada, não só escondida.
    listarPerfisDemonstracao: () => esperar(import.meta.env.DEV ? dados.usuarios.filter((u) => perfisDemonstracao.includes(u.id)) : []),
    async entrarDemonstracao(usuarioId) {
      if (!import.meta.env.DEV) throw new ErroAcesso('sem_permissao');
      const usuario = dados.usuarios.find((u) => u.id === usuarioId && perfisDemonstracao.includes(u.id));
      if (!usuario) throw new ErroAcesso('credenciais');
      salvarSessaoLocal(usuario.id, true);
      await administracaoMock.registrarAcesso(usuario.id);
      return esperar(await montarSessao(usuario, await carregarBase()));
    },
    async identidadeParaSuporte(usuarioId) {
      const base = await carregarBase();
      const usuario = base.usuarios.find((u) => u.id === usuarioId);
      if (usuario) return montarSessao(usuario, base);
      // Administrador convidado pela governança: ainda não tem conta de entrada na Fase 1.
      const ficha = (await fichasAtuais()).find((f) => f.administrador.usuarioId === usuarioId);
      if (!ficha) return null;
      const convidado: Usuario = { id: usuarioId, tipo: 'administrador', nome: ficha.nome, email: ficha.email, telefone: ficha.telefone, situacao: ficha.administrador.situacao === 'ativo' && !ficha.arquivado ? 'ativo' : 'suspenso', fotoUrl: ficha.fotoUrl, criadoEm: ficha.criadoEm };
      return montarSessao(convidado, base);
    },
  },
  assinantes: {
    async listar(filtro, { pagina, tamanho }) {
      const base = await carregarBase();
      const busca = filtro.busca ? normalizar(filtro.busca.trim()) : '';
      const todos = base.assinantes
        .flatMap((a) => resumo(base, a.id) ?? [])
        .filter((r) => !filtro.situacao || r.assinatura?.situacao === filtro.situacao)
        .filter((r) => !filtro.planoId || r.plano?.id === filtro.planoId)
        .filter(
          (r) =>
            !busca ||
            normalizar(r.assinante.nome).includes(busca) ||
            r.email.includes(busca) ||
            r.telefone.includes(busca.replace(/\D/g, '') || '§') ||
            r.assinante.numeroPublico.includes(busca),
        )
        .sort((a, b) => a.assinante.nome.localeCompare(b.assinante.nome, 'pt-BR'));
      const inicio = (pagina - 1) * tamanho;
      return esperar({ itens: todos.slice(inicio, inicio + tamanho), total: todos.length, pagina, tamanho });
    },
    async obter(id) {
      return esperar(resumo(await carregarBase(), id));
    },
    atualizarDados(usuarioId, d) {
      return comArmazenamento(async () => {
        const invalido = validarNome(d.nome) ?? validarEmail(d.email) ?? validarCelular(d.telefone) ?? (d.cpfCnpj ? validarCpfCnpj(d.cpfCnpj) : null);
        if (invalido) throw new ErroAcesso('dados_invalidos');
        const base = await carregarBase();
        const email = normalizarEmail(d.email);
        if (base.usuarios.some((u) => u.email === email && u.id !== usuarioId)) throw new ErroAcesso('email_em_uso');
        await dadosPessoaisLocais.salvar(usuarioId, {
          nome: d.nome.trim().replace(/\s+/g, ' '),
          email,
          telefone: d.telefone.replace(/\D/g, ''),
          ...(d.cpfCnpj !== undefined ? { cpfCnpj: somenteDigitos(d.cpfCnpj) || null } : {}),
        });
        await esperar(undefined);
      });
    },
    atualizarFoto(assinanteId, fotoUrl) {
      return comArmazenamento(async () => {
        if (fotoUrl) await fotosLocais.salvar(assinanteId, { fotoUrl });
        else await fotosLocais.remover(assinanteId);
        await esperar(undefined);
      });
    },
  },
  planos: planosMock,
  assinaturas: {
    async obterAtual(id) {
      return esperar((await carregarBase()).assinaturas.get(id) ?? null);
    },
    ...operacoesAssinaturaMock,
  },
  pagamentos: pagamentosMock,
  privacidade: privacidadeMock,
  administracao: administracaoMock,
  crm: crmMock,
  suporte: suporteMock,
  acessos: acessosMock,
  notificacoes: {
    async listar(usuarioId) {
      const lidas = new Map((await notificacoesLidas.listar().catch(() => [])).map((r) => [r.id, r.dados.lidaEm]));
      return esperar(
        (await todasNotificacoes(usuarioId))
          .map((n) => (!n.lidaEm && lidas.has(n.id) ? { ...n, lidaEm: lidas.get(n.id) ?? null } : n))
          .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm)),
      );
    },
    async marcarComoLida(id) {
      await notificacoesLidas.salvar(id, { lidaEm: new Date().toISOString() });
      await esperar(undefined);
    },
    async marcarTodasComoLidas(usuarioId) {
      const agora = new Date().toISOString();
      for (const n of (await todasNotificacoes(usuarioId)).filter((x) => !x.lidaEm)) await notificacoesLidas.salvar(n.id, { lidaEm: agora });
      await esperar(undefined);
    },
    async registrar(notificacao) {
      await notificacoesGeradas.salvar(notificacao.id, notificacao);
      await esperar(undefined);
    },
  },
  // Só a administração usa: carregados na primeira chamada, fora do pacote principal.
  relacionamento: repositorioSobDemanda(() => import('./relacionamento').then((m) => m.relacionamentoMock)),
  financeiro: repositorioSobDemanda(() => import('./financeiro').then((m) => m.financeiroMock)),
  split: repositorioSobDemanda(() => import('./split').then((m) => m.splitMock)),
  governanca: governancaMock,
  integracoes: integracoesMock,
  categorias: { listar: async (modulo) => esperar((await baseEditorial()).categorias.filter((c) => c.ativa && (!modulo || c.modulo === modulo)).sort((a, b) => a.ordem - b.ordem)) },
  conteudos: conteudosMock,
  editorial: editorialMock,
  distribuicao: distribuicaoMock,
  uso: usoMock,
  downloads: downloadsMock,
  diagnostico: diagnosticoMock,
  diario: diarioMock,
  planner: plannerMock,
};
