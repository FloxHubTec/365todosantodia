import { createRequire } from 'node:module';
import { expect, test, type Page } from '@playwright/test';

const require = createRequire(import.meta.url);
const CAMINHO_AXE = require.resolve('axe-core/axe.min.js');

const USUARIOS = {
  assinante: '00000000-0000-4000-8000-000000000001',
  administrador: '00000000-0000-4000-8000-000000000002',
  master: '00000000-0000-4000-8000-000000000003',
} as const;

type Perfil = keyof typeof USUARIOS;

/** Pasta das capturas; CAPTURAS permite gravar fora do projeto. */
const PASTA = process.env.CAPTURAS ?? 'test-results/capturas';

const LARGURAS = [320, 390, 768, 1024, 1440] as const;

const TELAS: Array<{ nome: string; caminho: string; perfil?: Perfil }> = [
  { nome: 'boas-vindas', caminho: '/boas-vindas' },
  { nome: 'entrar', caminho: '/entrar' },
  { nome: 'cadastro', caminho: '/cadastro' },
  { nome: 'recuperar-senha', caminho: '/recuperar-senha' },
  { nome: 'tutorial', caminho: '/tutorial' },
  { nome: 'instalar', caminho: '/instalar' },
  { nome: 'ajuda', caminho: '/ajuda' },
  { nome: 'ajuda-topico', caminho: '/ajuda/instalar' },
  { nome: 'termos', caminho: '/termos' },
  { nome: 'minha-assinatura', caminho: '/app/perfil/assinatura', perfil: 'assinante' },
  { nome: 'minha-foto', caminho: '/app/perfil/foto', perfil: 'assinante' },
  { nome: 'hoje', caminho: '/app/hoje', perfil: 'assinante' },
  { nome: 'avisos', caminho: '/app/avisos', perfil: 'assinante' },
  { nome: 'espiritualidade', caminho: '/app/espiritualidade', perfil: 'assinante' },
  { nome: 'evangelho', caminho: '/app/espiritualidade/evangelho', perfil: 'assinante' },
  { nome: 'oracao-manha', caminho: '/app/espiritualidade/oracao/manha', perfil: 'assinante' },
  { nome: 'exame', caminho: '/app/espiritualidade/exame', perfil: 'assinante' },
  { nome: 'retiros', caminho: '/app/espiritualidade/retiros', perfil: 'assinante' },
  { nome: 'retiro', caminho: '/app/espiritualidade/retiros/retiro-quaresmal', perfil: 'assinante' },
  { nome: 'praticas', caminho: '/app/espiritualidade/historico', perfil: 'assinante' },
  { nome: 'mente', caminho: '/app/mente', perfil: 'assinante' },
  { nome: 'mente-categoria', caminho: '/app/mente/ansiedade', perfil: 'assinante' },
  { nome: 'fortemente', caminho: '/app/mente/treinamentos/fortemente', perfil: 'assinante' },
  { nome: 'pausa', caminho: '/app/pausa', perfil: 'assinante' },
  { nome: 'pausa-tema', caminho: '/app/pausa/ansiedade', perfil: 'assinante' },
  { nome: 'conteudo', caminho: '/app/conteudo/cont-mente-limites-1', perfil: 'assinante' },
  { nome: 'ouvir', caminho: '/app/ouvir/cont-atemp-5', perfil: 'assinante' },
  { nome: 'apoio', caminho: '/app/apoio', perfil: 'assinante' },
  { nome: 'planner', caminho: '/app/planner?data=2026-12-06', perfil: 'assinante' },
  { nome: 'diario', caminho: '/app/diario', perfil: 'assinante' },
  { nome: 'diario-escrever', caminho: '/app/diario/escrever?tipo=pergunta', perfil: 'assinante' },
  { nome: 'diario-registro', caminho: '/app/diario/reg-demo-2', perfil: 'assinante' },
  { nome: 'diario-reflexoes', caminho: '/app/diario/reflexoes', perfil: 'assinante' },
  { nome: 'diario-calendario', caminho: '/app/diario/calendario', perfil: 'assinante' },
  { nome: 'diario-exportar', caminho: '/app/diario/exportar', perfil: 'assinante' },
  { nome: 'planner-semana', caminho: '/app/planner/semana?data=2026-12-06', perfil: 'assinante' },
  { nome: 'planner-mes', caminho: '/app/planner/mes?data=2026-12-06', perfil: 'assinante' },
  { nome: 'planner-tarefa', caminho: '/app/planner/tarefas/tar-demo-1', perfil: 'assinante' },
  { nome: 'planner-metas', caminho: '/app/planner/metas', perfil: 'assinante' },
  { nome: 'planner-meta', caminho: '/app/planner/metas/meta-demo-1', perfil: 'assinante' },
  { nome: 'planner-habitos', caminho: '/app/planner/habitos', perfil: 'assinante' },
  { nome: 'planner-gratidao', caminho: '/app/planner/gratidao', perfil: 'assinante' },
  { nome: 'planner-lembretes', caminho: '/app/planner/lembretes', perfil: 'assinante' },
  { nome: 'planner-historico', caminho: '/app/planner/historico', perfil: 'assinante' },
  { nome: 'planner-modelos', caminho: '/app/planner/modelos', perfil: 'assinante' },
  { nome: 'explorar', caminho: '/app/explorar', perfil: 'assinante' },
  { nome: 'busca', caminho: '/app/explorar/busca?q=fam%C3%ADlia', perfil: 'assinante' },
  { nome: 'biblioteca-audios', caminho: '/app/explorar/biblioteca/audios', perfil: 'assinante' },
  { nome: 'biblioteca-ebooks', caminho: '/app/explorar/biblioteca/ebooks', perfil: 'assinante' },
  { nome: 'tema-explorar', caminho: '/app/explorar/tema/vida-cotidiana', perfil: 'assinante' },
  { nome: 'escola', caminho: '/app/escola', perfil: 'assinante' },
  { nome: 'escola-progresso', caminho: '/app/escola/progresso', perfil: 'assinante' },
  { nome: 'serie', caminho: '/app/escola/series/conversar-melhor-em-familia', perfil: 'assinante' },
  { nome: 'aula-video', caminho: '/app/escola/aulas/aula-familia-1', perfil: 'assinante' },
  { nome: 'aula-roteiro', caminho: '/app/escola/aulas/aula-familia-4', perfil: 'assinante' },
  { nome: 'travessias', caminho: '/app/travessias', perfil: 'assinante' },
  { nome: 'travessia', caminho: '/app/travessias/7-dias-de-gratidao', perfil: 'assinante' },
  { nome: 'etapa-travessia', caminho: '/app/travessias/caminho-do-advento/etapa/2', perfil: 'assinante' },
  { nome: 'etapa-bloqueada', caminho: '/app/travessias/caminho-do-advento/etapa/3', perfil: 'assinante' },
  { nome: 'leitor-texto', caminho: '/app/conteudo/cont-leitura-tempo/ler', perfil: 'assinante' },
  { nome: 'leitor-pdf', caminho: '/app/conteudo/cont-ebook-oracao/ler', perfil: 'assinante' },
  { nome: 'checklist', caminho: '/app/conteudo/cont-checklist-noite', perfil: 'assinante' },
  { nome: 'perfil', caminho: '/app/perfil', perfil: 'assinante' },
  { nome: 'visualizacao', caminho: '/app/perfil/visualizacao', perfil: 'assinante' },
  { nome: 'perfil-editar', caminho: '/app/perfil/editar', perfil: 'assinante' },
  { nome: 'minha-jornada', caminho: '/app/perfil/jornada', perfil: 'assinante' },
  { nome: 'meu-progresso', caminho: '/app/perfil/progresso', perfil: 'assinante' },
  { nome: 'meu-historico', caminho: '/app/perfil/historico', perfil: 'assinante' },
  { nome: 'meus-favoritos', caminho: '/app/perfil/favoritos', perfil: 'assinante' },
  { nome: 'meus-downloads', caminho: '/app/perfil/downloads', perfil: 'assinante' },
  { nome: 'planos', caminho: '/app/planos', perfil: 'assinante' },
  { nome: 'checkout', caminho: '/app/checkout/30000000-0000-4000-8000-000000000012', perfil: 'assinante' },
  { nome: 'gerenciar-renovacao', caminho: '/app/perfil/assinatura/renovacao', perfil: 'assinante' },
  { nome: 'cancelar-assinatura', caminho: '/app/perfil/assinatura/cancelar', perfil: 'assinante' },
  { nome: 'pagamentos', caminho: '/app/perfil/pagamentos', perfil: 'assinante' },
  { nome: 'comprovante', caminho: '/app/perfil/pagamentos/50000000-0000-4000-8000-000000000002', perfil: 'assinante' },
  { nome: 'notificacoes', caminho: '/app/perfil/notificacoes', perfil: 'assinante' },
  { nome: 'seguranca', caminho: '/app/perfil/seguranca', perfil: 'assinante' },
  { nome: 'perfil-administrador', caminho: '/app/perfil', perfil: 'administrador' },
  { nome: 'perfil-master', caminho: '/app/perfil', perfil: 'master' },
  { nome: 'hoje-master', caminho: '/app/hoje', perfil: 'master' },
  { nome: 'assinatura-equipe', caminho: '/app/perfil/assinatura', perfil: 'administrador' },
  { nome: 'admin-painel-master', caminho: '/admin', perfil: 'master' },
  { nome: 'admin-painel', caminho: '/admin', perfil: 'administrador' },
  { nome: 'admin-assinantes', caminho: '/admin/assinantes', perfil: 'administrador' },
  // PROMPT 09: gestão de assinantes, CRM, planos, assinaturas, acessos, suporte e relatórios.
  { nome: 'admin-assinantes-master', caminho: '/admin/assinantes', perfil: 'master' },
  { nome: 'admin-ficha', caminho: '/admin/assinantes/10000000-0000-4000-8000-000000000001', perfil: 'administrador' },
  { nome: 'admin-crm', caminho: '/admin/crm', perfil: 'administrador' },
  { nome: 'admin-segmentos', caminho: '/admin/segmentos', perfil: 'administrador' },
  { nome: 'admin-planos', caminho: '/admin/planos', perfil: 'master' },
  { nome: 'admin-editar-plano', caminho: '/admin/planos/30000000-0000-4000-8000-000000000012', perfil: 'master' },
  { nome: 'admin-assinaturas', caminho: '/admin/assinaturas', perfil: 'administrador' },
  { nome: 'admin-vencimentos', caminho: '/admin/assinaturas/vencimentos', perfil: 'administrador' },
  { nome: 'admin-renovacoes', caminho: '/admin/assinaturas/renovacoes', perfil: 'administrador' },
  { nome: 'admin-cancelamentos', caminho: '/admin/assinaturas/cancelamentos', perfil: 'administrador' },
  { nome: 'admin-acessos', caminho: '/admin/acessos', perfil: 'administrador' },
  { nome: 'admin-acesso-pessoa', caminho: '/admin/acessos/10000000-0000-4000-8000-000000000001', perfil: 'master' },
  { nome: 'admin-engajamento', caminho: '/admin/engajamento', perfil: 'administrador' },
  { nome: 'admin-suporte', caminho: '/admin/suporte', perfil: 'administrador' },
  { nome: 'admin-solicitacoes', caminho: '/admin/suporte/solicitacoes', perfil: 'administrador' },
  { nome: 'admin-pedido-ajuda', caminho: '/admin/suporte/chamado-101', perfil: 'administrador' },
  { nome: 'admin-relatorios', caminho: '/admin/relatorios', perfil: 'master' },
  { nome: 'admin-relatorio-base', caminho: '/admin/relatorios/base', perfil: 'master' },
  { nome: 'admin-busca', caminho: '/admin/busca?q=maria', perfil: 'administrador' },
  { nome: 'master-suporte', caminho: '/master/suporte', perfil: 'master' },
  { nome: 'app-pedir-ajuda', caminho: '/app/ajuda/pedido', perfil: 'assinante' },
  { nome: 'app-meus-pedidos', caminho: '/app/ajuda/pedidos', perfil: 'assinante' },
  { nome: 'app-meu-pedido', caminho: '/app/ajuda/pedidos/chamado-101', perfil: 'assinante' },
  { nome: 'admin-central-editorial', caminho: '/admin/conteudos', perfil: 'master' },
  { nome: 'admin-alimentacao', caminho: '/admin/conteudos/alimentacao', perfil: 'master' },
  { nome: 'admin-pendencias-editoriais', caminho: '/admin/conteudos/pendencias', perfil: 'master' },
  { nome: 'admin-conteudos', caminho: '/admin/conteudos/lista', perfil: 'administrador' },
  { nome: 'admin-editor-conteudo', caminho: '/admin/conteudos/cont-advento-1', perfil: 'master' },
  { nome: 'admin-audios-diarios', caminho: '/admin/conteudos/audios-diarios', perfil: 'master' },
  { nome: 'admin-midias', caminho: '/admin/midias', perfil: 'master' },
  { nome: 'admin-midia', caminho: '/admin/midias/midia-amanhecer', perfil: 'master' },
  { nome: 'admin-series', caminho: '/admin/series', perfil: 'master' },
  { nome: 'admin-editor-colecao', caminho: '/admin/jornadas/jor-retiro-quaresmal', perfil: 'master' },
  { nome: 'admin-categorias', caminho: '/admin/categorias', perfil: 'master' },
  { nome: 'admin-autores', caminho: '/admin/autores', perfil: 'master' },
  { nome: 'admin-calendario', caminho: '/admin/editorial/calendario', perfil: 'master' },
  { nome: 'admin-calendario-lista', caminho: '/admin/editorial/calendario?vista=lista&lacunas=1', perfil: 'master' },
  { nome: 'admin-previa', caminho: '/admin/previa?caminho=%2Fapp%2Fhoje', perfil: 'master' },
  { nome: 'admin-hoje', caminho: '/admin/hoje', perfil: 'master' },
  { nome: 'admin-evangelho', caminho: '/admin/evangelho', perfil: 'master' },
  { nome: 'admin-modulo-mente', caminho: '/admin/modulos/mente', perfil: 'master' },
  { nome: 'admin-explorar', caminho: '/admin/explorar', perfil: 'master' },
  { nome: 'admin-perguntas', caminho: '/admin/diario/perguntas', perfil: 'master' },
  { nome: 'admin-editor-pergunta', caminho: '/admin/diario/perguntas/perg-1', perfil: 'master' },
  { nome: 'admin-modelos', caminho: '/admin/planner/modelos', perfil: 'master' },
  { nome: 'admin-editor-modelo', caminho: '/admin/planner/modelos/mod-semana', perfil: 'master' },
  { nome: 'admin-institucional', caminho: '/admin/institucional', perfil: 'master' },
  { nome: 'master-painel', caminho: '/master', perfil: 'master' },
  { nome: 'master-auditoria', caminho: '/master/auditoria', perfil: 'master' },
  { nome: 'admin-central-distribuicao', caminho: '/admin/editorial/central', perfil: 'master' },
  { nome: 'admin-simular-distribuicao', caminho: '/admin/editorial/previa', perfil: 'master' },
  { nome: 'admin-historico-distribuicao', caminho: '/admin/editorial/historico', perfil: 'master' },
  { nome: 'admin-automacoes', caminho: '/admin/automacoes', perfil: 'master' },
  { nome: 'admin-editor-automacao', caminho: '/admin/automacoes/aut-venc-7', perfil: 'master' },
  { nome: 'admin-fila-comunicacoes', caminho: '/admin/automacoes/fila', perfil: 'master' },
  { nome: 'admin-modelos-mensagem', caminho: '/admin/automacoes/modelos', perfil: 'master' },
  { nome: 'admin-editor-modelo-mensagem', caminho: '/admin/automacoes/modelos/mod-boas-vindas-app', perfil: 'master' },
  { nome: 'admin-notificacoes', caminho: '/admin/notificacoes', perfil: 'master' },
  { nome: 'admin-comunicacoes', caminho: '/admin/relacionamento', perfil: 'master' },
  { nome: 'master-motor-distribuicao', caminho: '/master/distribuicao', perfil: 'master' },
  { nome: 'admin-central-financeira', caminho: '/admin/financeiro', perfil: 'master' },
  { nome: 'admin-vendas', caminho: '/admin/financeiro/vendas', perfil: 'master' },
  { nome: 'admin-ficha-venda', caminho: '/admin/financeiro/vendas/50000000-0000-4000-8000-000000000002', perfil: 'master' },
  { nome: 'admin-transacoes', caminho: '/admin/financeiro/transacoes', perfil: 'master' },
  { nome: 'admin-cobrancas-pix', caminho: '/admin/financeiro/pix', perfil: 'master' },
  { nome: 'admin-cobrancas-cartao', caminho: '/admin/financeiro/cartao', perfil: 'master' },
  { nome: 'admin-recorrencia', caminho: '/admin/financeiro/recorrencia', perfil: 'master' },
  { nome: 'admin-a-receber', caminho: '/admin/financeiro/a-receber', perfil: 'master' },
  { nome: 'admin-reembolsos', caminho: '/admin/financeiro/reembolsos', perfil: 'master' },
  { nome: 'admin-ocorrencias-financeiras', caminho: '/admin/financeiro/ocorrencias', perfil: 'master' },
  { nome: 'admin-conciliacao', caminho: '/admin/financeiro/conciliacao', perfil: 'master' },
  { nome: 'admin-tarifas', caminho: '/admin/financeiro/tarifas', perfil: 'master' },
  { nome: 'admin-cupons', caminho: '/admin/financeiro/cupons', perfil: 'master' },
  { nome: 'master-financeiro-consolidado', caminho: '/master/financeiro', perfil: 'master' },
  { nome: 'admin-relatorio-conciliacao', caminho: '/admin/relatorios/fin_conciliacao', perfil: 'master' },
  { nome: 'admin-distribuicao-financeira', caminho: '/admin/financeiro/distribuicao', perfil: 'master' },
  { nome: 'admin-distribuicao-venda', caminho: '/admin/financeiro/distribuicao/50000000-0000-4000-8000-000000000002', perfil: 'master' },
  { nome: 'admin-simulador-split', caminho: '/admin/financeiro/simulador', perfil: 'master' },
  { nome: 'admin-conciliacao-split', caminho: '/admin/financeiro/conciliacao-split', perfil: 'master' },
  { nome: 'admin-carteira', caminho: '/admin/financeiro/carteira', perfil: 'master' },
  { nome: 'admin-extrato', caminho: '/admin/financeiro/extrato', perfil: 'master' },
  { nome: 'admin-recebimentos-futuros', caminho: '/admin/financeiro/recebimentos-futuros', perfil: 'master' },
  { nome: 'admin-saques', caminho: '/admin/financeiro/saques', perfil: 'master' },
  { nome: 'admin-saque', caminho: '/admin/financeiro/saques/saque-demo-1', perfil: 'master' },
  { nome: 'admin-solicitar-saque', caminho: '/admin/financeiro/saques/novo', perfil: 'master' },
  { nome: 'master-beneficiarios', caminho: '/master/financeiro/beneficiarios', perfil: 'master' },
  { nome: 'master-beneficiario', caminho: '/master/financeiro/beneficiarios/floxhub', perfil: 'master' },
  { nome: 'master-regras-split', caminho: '/master/financeiro/regras', perfil: 'master' },
  { nome: 'master-nova-regra', caminho: '/master/financeiro/regras/nova', perfil: 'master' },
  { nome: 'master-todos-saques', caminho: '/master/financeiro/saques', perfil: 'master' },
  { nome: 'master-pagamentos', caminho: '/master/integracoes/pagamentos', perfil: 'master' },
  { nome: 'admin-relatorio-split', caminho: '/admin/relatorios/spl_distribuicao', perfil: 'master' },
  { nome: 'master-painel-executivo', caminho: '/master', perfil: 'master' },
  { nome: 'master-administradores', caminho: '/master/administradores', perfil: 'master' },
  { nome: 'master-administrador', caminho: '/master/administradores/20000000-0000-4000-8000-000000000002', perfil: 'master' },
  { nome: 'master-novo-administrador', caminho: '/master/administradores/novo', perfil: 'master' },
  { nome: 'master-usuarios', caminho: '/master/usuarios', perfil: 'master' },
  { nome: 'master-funcoes', caminho: '/master/funcoes', perfil: 'master' },
  { nome: 'master-editor-funcao', caminho: '/master/funcoes/funcao-financeiro-365', perfil: 'master' },
  { nome: 'master-matriz', caminho: '/master/permissoes', perfil: 'master' },
  { nome: 'master-simulador-permissoes', caminho: '/master/permissoes/simulador?administrador=20000000-0000-4000-8000-000000000002', perfil: 'master' },
  { nome: 'master-modulos', caminho: '/master/modulos', perfil: 'master' },
  { nome: 'master-configuracoes', caminho: '/master/configuracoes', perfil: 'master' },
  { nome: 'master-seguranca', caminho: '/master/configuracoes/seguranca', perfil: 'master' },
  { nome: 'master-integracoes', caminho: '/master/integracoes', perfil: 'master' },
  { nome: 'master-canais', caminho: '/master/integracoes/comunicacao', perfil: 'master' },
  { nome: 'master-monitoramento', caminho: '/master/infraestrutura', perfil: 'master' },
  { nome: 'master-privacidade', caminho: '/master/privacidade', perfil: 'master' },
  { nome: 'master-minha-conta', caminho: '/master/minha-conta', perfil: 'master' },
  { nome: 'master-registro-auditoria', caminho: '/master/auditoria/aud-demo-02', perfil: 'master' },
  { nome: 'master-linha-do-tempo', caminho: '/master/auditoria/linha-do-tempo/00000000-0000-4000-8000-000000000002', perfil: 'master' },
  { nome: 'master-exportacoes', caminho: '/master/auditoria/exportacoes', perfil: 'master' },
  { nome: 'app-sem-internet', caminho: '/app/sem-internet', perfil: 'assinante' },
];

async function preparar(page: Page, perfil?: Perfil, extras: Record<string, unknown> = {}) {
  await page.addInitScript(
    ({ usuario, extras }) => {
      if (sessionStorage.getItem('preparado')) return;
      sessionStorage.setItem('preparado', '1');
      localStorage.clear();
      if (usuario) localStorage.setItem('365tsd.v1.sessao-demonstrativa', JSON.stringify(usuario));
      for (const [chave, valor] of Object.entries(extras)) localStorage.setItem(`365tsd.v1.${chave}`, JSON.stringify(valor));
    },
    { usuario: perfil ? USUARIOS[perfil] : null, extras },
  );
}

/** Testes que percorrem várias telas em sequência precisam de mais tempo que o padrão de 30 s. */
const TEMPO_VARIAS_TELAS = 120_000;

async function aguardarTela(page: Page) {
  await page.locator('h1').first().waitFor();
  // O leitor de PDF do próprio Chrome mantém a rede ocupada; nesse caso segue após o limite.
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => undefined);
  await page.waitForTimeout(400);
}

/** Largura do documento maior que a janela indica rolagem horizontal indevida. */
async function semRolagemHorizontal(page: Page) {
  const { documento, janela, culpados } = await page.evaluate(() => {
    const janela = document.documentElement.clientWidth;
    const culpados = [...document.querySelectorAll('body *')]
      .filter((e) => e.getBoundingClientRect().right > janela + 0.5)
      .slice(0, 3)
      .map((e) => `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim().slice(0, 30)}"`);
    return { documento: document.documentElement.scrollWidth, janela, culpados };
  });
  expect(documento, `rolagem horizontal em ${page.url()}: ${culpados.join('; ')}`).toBeLessThanOrEqual(janela);
}

for (const largura of LARGURAS) {
  for (const tela of TELAS) {
    test(`${tela.nome} em ${largura}px`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 900 });
      await preparar(page, tela.perfil);
      await page.goto(tela.caminho);
      await aguardarTela(page);
      await semRolagemHorizontal(page);
      await page.screenshot({ path: `${PASTA}/${tela.nome}-${largura}.png`, fullPage: true });
    });
  }
}

test('texto extra grande em 320px não gera rolagem horizontal', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'assinante', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of ['/app/hoje', '/app/perfil', '/app/perfil/visualizacao', '/app/perfil/assinatura', '/boas-vindas', '/entrar', '/cadastro', '/tutorial', '/ajuda', '/instalar']) {
    await page.goto(caminho);
    await aguardarTela(page);
    expect(await page.evaluate(() => document.documentElement.dataset.texto)).toBe('extra');
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll('/', '-')}.png`, fullPage: true });
  }
});

test('texto extra grande em 320px nas telas do PROMPT 05', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'assinante', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of ['/app/espiritualidade', '/app/espiritualidade/exame', '/app/mente', '/app/pausa', '/app/pausa/ansiedade', '/app/ouvir/cont-pausa-fe', '/app/conteudo/cont-oracao-noite', '/app/avisos']) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll('/', '-')}.png`, fullPage: true });
  }
});

test('texto extra grande em 320px nas telas do PROMPT 06', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'assinante', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of ['/app/explorar', '/app/explorar/busca?q=perdao', '/app/explorar/biblioteca/audios', '/app/escola', '/app/escola/series/conversar-melhor-em-familia', '/app/escola/aulas/aula-familia-1', '/app/travessias', '/app/travessias/caminho-do-advento/etapa/3', '/app/conteudo/cont-leitura-tempo/ler', '/app/conteudo/cont-ebook-oracao/ler']) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll(/[/?=%]/g, '-')}.png`, fullPage: true });
  }
});

test('texto extra grande em 320px nas telas do PROMPT 07', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'assinante', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of ['/app/diario', '/app/diario/escrever', '/app/diario/reflexoes?ver=calendario', '/app/diario/calendario', '/app/diario/exportar', '/app/planner?data=2026-12-06', '/app/planner/semana?data=2026-12-06', '/app/planner/mes?data=2026-12-06', '/app/planner/metas/meta-demo-1', '/app/planner/habitos', '/app/planner/lembretes']) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll(/[/?=%&]/g, '-')}.png`, fullPage: true });
  }
});

test('texto extra grande em 320px nas telas do PROMPT 08', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'assinante', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of ['/app/perfil/jornada', '/app/perfil/favoritos', '/app/perfil/downloads', '/app/planos', '/app/checkout/30000000-0000-4000-8000-000000000012', '/app/perfil/pagamentos', '/app/perfil/pagamentos/50000000-0000-4000-8000-000000000002', '/app/perfil/assinatura/cancelar', '/app/perfil/notificacoes', '/app/perfil/seguranca']) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll(/[/?=%&]/g, '-')}.png`, fullPage: true });
  }
});

for (const largura of [320, 1024] as const) {
  test(`pagamento PIX e cartão demonstrativos em ${largura}px`, async ({ page }) => {
    test.setTimeout(TEMPO_VARIAS_TELAS);
    await page.setViewportSize({ width: largura, height: 900 });
    await preparar(page, 'assinante');
    await page.goto('/app/checkout/30000000-0000-4000-8000-000000000001');
    await aguardarTela(page);
    await page.getByRole('button', { name: 'Confirmar e pagar com PIX' }).click();
    await expect(page.getByRole('img', { name: /Não serve para pagar/ })).toBeVisible();
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/pagar-pix-${largura}.png`, fullPage: true });
    await page.goto('/app/checkout/30000000-0000-4000-8000-000000000003');
    await aguardarTela(page);
    await page.getByRole('radio', { name: /Cartão de crédito/ }).check();
    await page.getByRole('button', { name: 'Confirmar e pagar com cartão' }).click();
    await expect(page.getByRole('radio', { name: /final 0001/ })).toBeVisible();
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/pagar-cartao-${largura}.png`, fullPage: true });
  });
}

test('calendário emocional anda pelos dias com o teclado', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await preparar(page, 'assinante');
  await page.goto('/app/diario/calendario');
  await aguardarTela(page);
  const dia = page.locator('[data-dia][tabindex="0"]');
  await dia.focus();
  const inicial = await dia.getAttribute('data-dia');
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('data-dia'))).not.toBe(inicial);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 2, name: /de dezembro|de janeiro/ }).first()).toBeVisible();
});

test('vídeo toca de verdade, com legenda, e pausa', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await preparar(page, 'assinante');
  await page.goto('/app/escola/aulas/aula-familia-1');
  await aguardarTela(page);
  await page.getByRole('main').getByRole('button', { name: /^Assistir/ }).click();
  await expect.poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 10_000 }).toBeGreaterThan(0.5);
  expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.textTracks[0]?.mode)).toBe('showing');
  await page.getByRole('main').getByRole('button', { name: /^Pausar/ }).click();
  expect(await page.locator('video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await page.screenshot({ path: `${PASTA}/video-aula.png` });
});

test('áudio e vídeo nunca tocam juntos na mesma navegação', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await preparar(page, 'assinante');
  await page.goto('/app/hoje');
  await aguardarTela(page);
  await page.getByRole('main').getByRole('button', { name: /^Ouvir áudio de hoje/ }).click();
  const mini = page.getByRole('region', { name: 'Áudio em reprodução' });
  await page.getByRole('link', { name: 'Explorar' }).first().click();
  await page.getByRole('link', { name: /Biblioteca de Vídeos/ }).click();
  await page.getByRole('link', { name: /Como funciona a Escola da Vida/ }).click();
  await aguardarTela(page);
  await page.getByRole('main').getByRole('button', { name: /^Assistir/ }).click();
  await expect.poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.paused), { timeout: 10_000 }).toBe(false);
  // O mini player volta para "Ouvir": o áudio foi pausado quando o vídeo começou.
  await expect(mini.getByRole('button', { name: /^Ouvir/ })).toBeVisible();
  await mini.getByRole('button', { name: /^Ouvir/ }).click();
  // E o contrário: retomar o áudio pausa o vídeo.
  await expect.poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.paused), { timeout: 10_000 }).toBe(true);
  await page.screenshot({ path: `${PASTA}/audio-e-video.png` });
});

test('leitor de PDF abre no navegador ou oferece abrir o material', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await preparar(page, 'assinante');
  await page.goto('/app/conteudo/cont-ebook-oracao/ler');
  await aguardarTela(page);
  const visualizador = await page.evaluate(() => navigator.pdfViewerEnabled);
  if (visualizador) await expect(page.getByText(/Página 1 de 6/)).toBeVisible();
  const resposta = await page.request.get(await page.getByRole('link', { name: /Abrir o material/ }).getAttribute('href') ?? '');
  expect(resposta.headers()['content-type']).toContain('pdf');
});

test('áudio toca de verdade, segue no mini player e pausa', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await preparar(page, 'assinante');
  await page.goto('/app/ouvir/cont-pausa-fe');
  await aguardarTela(page);
  await page.getByRole('button', { name: /^Ouvir/ }).click();
  // A barra avança com o tempo real do arquivo.
  await expect.poll(async () => Number(await page.getByRole('slider').inputValue()), { timeout: 10_000 }).toBeGreaterThanOrEqual(0);
  await expect.poll(async () => (await page.getByRole('slider').getAttribute('aria-valuetext')) ?? '', { timeout: 10_000 }).toMatch(/^[1-9]\d* segundos? de/);
  await page.getByRole('link', { name: 'Hoje' }).click();
  const mini = page.getByRole('region', { name: 'Áudio em reprodução' });
  await expect(mini).toBeVisible();
  const caixaMini = await mini.boundingBox();
  const caixaNav = await page.getByRole('navigation', { name: 'Navegação principal' }).boundingBox();
  expect((caixaMini?.y ?? 0) + (caixaMini?.height ?? 0)).toBeLessThanOrEqual((caixaNav?.y ?? 0) + 1);
  await mini.getByRole('button', { name: 'Pausar' }).click();
  await expect(mini.getByRole('button', { name: 'Ouvir' })).toBeVisible();
  await page.screenshot({ path: `${PASTA}/mini-player-hoje.png` });
});

test('contraste ampliado aplica tema próprio do assinante', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await preparar(page, 'assinante', { visualizacao: { tamanhoTexto: 'normal', contrasteAmpliado: true, reduzirAnimacoes: false } });
  await page.goto('/app/hoje');
  await aguardarTela(page);
  expect(await page.evaluate(() => document.documentElement.dataset.contraste)).toBe('ampliado');
  await page.screenshot({ path: `${PASTA}/contraste-ampliado-hoje.png`, fullPage: true });
});

/** Contraste de cores calculado pelo navegador real (o jsdom não calcula). */
for (const tela of TELAS) {
  test(`contraste e acessibilidade no navegador: ${tela.nome}`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await preparar(page, tela.perfil);
    await page.goto(tela.caminho);
    await aguardarTela(page);
    await page.addScriptTag({ path: CAMINHO_AXE });
    const violacoes = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run: (c: Document, o: unknown) => Promise<{ violations: Array<{ id: string; nodes: Array<{ target: string[] }> }> }> } }).axe;
      // Quadros (pré-visualização) mostram telas do aplicativo que já têm verificação própria.
      const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }, iframes: false });
      return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
    });
    expect(violacoes).toEqual([]);
  });
}

test('modo offline mostra o aviso e volta ao normal', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await preparar(page, 'assinante');
  await page.goto('/app/hoje');
  await aguardarTela(page);
  await context.setOffline(true);
  await expect(page.getByText('Você está sem internet.')).toBeVisible();
  await page.screenshot({ path: `${PASTA}/offline-hoje.png` });
  await context.setOffline(false);
  await expect(page.getByText('Conexão restabelecida.')).toBeVisible();
});

test('texto extra grande em 320px nas telas do PROMPT 09', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'assinante', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of ['/app/ajuda', '/app/ajuda/pedido', '/app/ajuda/pedidos', '/app/ajuda/pedidos/chamado-101']) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll(/[/?=%&]/g, '-')}.png`, fullPage: true });
  }
});

test('pré-visualização abre a tela real marcada, com rascunho visível e texto ampliado', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 1440, height: 900 });
  await preparar(page, 'master');
  await page.goto('/admin/previa?caminho=%2Fapp%2Fpausa&texto=ampliado');
  await aguardarTela(page);
  const quadro = page.frameLocator('iframe');
  await expect(quadro.getByRole('note').filter({ hasText: 'Pré-visualização da equipe' })).toBeVisible({ timeout: 15_000 });
  await expect(quadro.locator('h1').first()).toBeVisible();
  expect(await quadro.locator('html').getAttribute('data-texto')).toBe('extra');
  await page.screenshot({ path: `${PASTA}/previa-pausa-1440.png`, fullPage: true });
  // Fora do quadro, o mesmo endereço é o aplicativo comum, sem o aviso da equipe.
  await page.goto('/app/pausa?previa=1');
  await aguardarTela(page);
  await expect(page.getByText('Pré-visualização da equipe')).toHaveCount(0);
});

test('texto extra grande em 320px nas telas do PROMPT 10', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'master', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of ['/admin/conteudos', '/admin/conteudos/cont-advento-1', '/admin/editorial/calendario', '/admin/diario/perguntas', '/admin/institucional']) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll(/[/?=%&]/g, '-')}.png`, fullPage: true });
  }
});

test('texto extra grande em 320px nas telas do PROMPT 11', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'master', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of ['/admin/editorial/central', '/admin/editorial/historico', '/admin/automacoes/aut-venc-7', '/admin/relacionamento', '/master/distribuicao']) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll(/[/?=%&]/g, '-')}.png`, fullPage: true });
  }
});

test('texto extra grande em 320px nas telas do PROMPT 12', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'master', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of [
    '/admin/financeiro',
    '/admin/financeiro/vendas',
    '/admin/financeiro/vendas/50000000-0000-4000-8000-000000000002',
    '/admin/financeiro/reembolsos',
    '/admin/financeiro/conciliacao',
    '/admin/financeiro/cupons',
    '/app/perfil/pagamentos',
  ]) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll(/[/?=%&]/g, '-')}.png`, fullPage: true });
  }
});

test('texto extra grande em 320px nas telas do PROMPT 13', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'master', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of [
    '/admin/financeiro/distribuicao',
    '/admin/financeiro/distribuicao/50000000-0000-4000-8000-000000000002',
    '/admin/financeiro/simulador',
    '/admin/financeiro/carteira',
    '/admin/financeiro/extrato',
    '/admin/financeiro/saques/novo',
    '/master/financeiro/regras',
    '/master/integracoes/pagamentos',
  ]) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll(/[/?=%&]/g, '-')}.png`, fullPage: true });
  }
});

test('texto extra grande em 320px nas telas do PROMPT 14', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'master', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of [
    '/master',
    '/master/administradores',
    '/master/administradores/20000000-0000-4000-8000-000000000002',
    '/master/funcoes/funcao-financeiro-365',
    '/master/permissoes',
    '/master/permissoes/simulador?administrador=20000000-0000-4000-8000-000000000002',
    '/master/auditoria',
    '/master/configuracoes',
    '/master/suporte',
  ]) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll(/[/?=%&]/g, '-')}.png`, fullPage: true });
  }
});

test('texto extra grande em 320px nas telas do PROMPT 15', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 320, height: 900 });
  await preparar(page, 'assinante', { visualizacao: { tamanhoTexto: 'extra', contrasteAmpliado: false, reduzirAnimacoes: false } });
  for (const caminho of ['/app/sem-internet', '/app/perfil/downloads', '/instalar', '/app/hoje']) {
    await page.goto(caminho);
    await aguardarTela(page);
    await semRolagemHorizontal(page);
    await page.screenshot({ path: `${PASTA}/texto-extra${caminho.replaceAll(/[/?=%&]/g, '-')}.png`, fullPage: true });
  }
});

/**
 * PROMPT 16, seção 10: alvos de toque de pelo menos 48 px no aplicativo do assinante. Links dentro
 * de frases ficam de fora (exceção do WCAG 2.5.8), assim como o atalho "Pular para o conteúdo",
 * que só aparece com foco, e o botão do painel de desenvolvimento, que não existe no build.
 */
test('alvos de toque do assinante com pelo menos 48 px', async ({ page }) => {
  test.setTimeout(TEMPO_VARIAS_TELAS);
  await page.setViewportSize({ width: 390, height: 900 });
  await preparar(page, 'assinante');
  for (const caminho of ['/app/hoje', '/app/perfil', '/app/diario', '/app/planner', '/app/explorar', '/app/espiritualidade', '/app/mente', '/app/pausa', '/app/escola', '/app/travessias', '/app/perfil/downloads', '/app/perfil/visualizacao', '/app/sem-internet', '/app/avisos']) {
    await page.goto(caminho);
    await aguardarTela(page);
    const pequenos = await page.evaluate(() => {
      const els = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=switch]')] as HTMLElement[];
      return els
        .filter((e) => {
          const r = e.getBoundingClientRect();
          if (r.width === 0 || r.height === 0 || getComputedStyle(e).visibility === 'hidden') return false;
          if (e.closest('[data-desenvolvimento]') || e.classList.contains('sr-only')) return false;
          const pai = e.parentElement;
          const emFrase = e.tagName === 'A' && pai !== null && ['P', 'LI', 'SPAN', 'DD'].includes(pai.tagName) && (pai.textContent ?? '').trim().length > (e.textContent ?? '').trim().length + 3;
          if (emFrase) return false;
          const marcavel = e.tagName === 'INPUT' && ['checkbox', 'radio'].includes((e as HTMLInputElement).type);
          const alvo = marcavel ? (e.closest('label') ?? e.parentElement ?? e).getBoundingClientRect() : r;
          return alvo.height < 47.5 || alvo.width < 47.5;
        })
        .map((e) => `${e.tagName.toLowerCase()} "${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 30)}"`);
    });
    expect(pequenos, `alvos menores que 48 px em ${caminho}`).toEqual([]);
  }
});
