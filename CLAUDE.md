# CLAUDE.md · 365 Todo Santo Dia

Diretrizes permanentes para qualquer agente que trabalhe neste projeto. Leia antes de cada prompt.

## Projeto

- Produto: 365 Todo Santo Dia. "Um lugar para cuidar da vida enquanto ela acontece."
- Pilares: espiritualidade, saúde emocional, vida cotidiana.
- Desenvolvimento e gestão tecnológica: FloxHub. Responsável: Luciana Delavec.
- Conteúdos: Padre Alex. A marca tem identidade própria e não depende da imagem dele.
- Domínio: 365todosantodia.com.br. Idioma pt-BR. Fuso America/Recife. Moeda BRL.
- Formato: aplicação web responsiva, instalável como PWA.

## Fase atual

FASE 2, backend e integrações, em andamento. A Fase 1 permanece preservada. Ver [docs/STATUS_DO_PROJETO.md](docs/STATUS_DO_PROJETO.md), [docs/ROADMAP.md](docs/ROADMAP.md) e [TASK.md](TASK.md).

O repositório tem duas aplicações:

- Frontend: SPA em React e Vite na raiz (`src/`), instalável como PWA.
- Servidor e API: Next.js (App Router) em `servidor/`. É o único lugar com a chave de serviço do Supabase e as credenciais do Asaas.

O modo de dados é escolhido por `VITE_PROVEDOR_DADOS`:

- `mock`: demonstração com dados fictícios no aparelho, usada em testes e na apresentação.
- `supabase`: adaptadores reais, com Supabase para banco, autenticação e armazenamento, e Asaas como gateway de pagamento.

Autorizado na Fase 2: backend real, banco Supabase, gateway em Sandbox, envio de mensagens com provedor autorizado, deploy e homologação. Continuam proibidos: usar dados pessoais reais de terceiros, commitar segredos, expor a chave de serviço ao navegador, processar pagamento real sem Sandbox e ambiente aprovados, e publicar sem autorização da responsável.

Em 21/12/2026, o histórico de migrações foi reconciliado (38 versões) e a fila de automações passou a ser processada a cada 15 minutos pelo Supabase Cron (`pg_cron` + `pg_net`, segredos no Vault); a rodada diária completa continua na Vercel.

## Metodologia obrigatória de cada prompt

1. Ler este arquivo e os documentos relacionados ao prompt.
2. Verificar o estado atual do projeto.
3. Identificar dependências.
4. Preservar o que já foi aprovado.
5. Executar somente o escopo autorizado. Não avançar para o próximo prompt sem autorização.
6. Testar o que for aplicável. Nunca declarar teste não executado.
7. Corrigir inconsistências.
8. Atualizar documentação, [CHANGELOG](docs/CHANGELOG.md) e [STATUS](docs/STATUS_DO_PROJETO.md).
9. Entregar relatório de conclusão.

## Regras que nunca mudam sem autorização da responsável

- Não alterar regras de negócio, identidade visual ou módulos aprovados.
- Não remover funcionalidades. Não trocar módulos por soluções genéricas.
- Não criar botão sem comportamento. Não criar indicador desconectado dos dados.
- Não executar comandos destrutivos, não sobrescrever arquivos sem análise, não fazer git push sem autorização explícita da responsável.
- Nenhum segredo no repositório. Chaves e tokens ficam só em `.env` (raiz) e `servidor/.env.local`, ambos ignorados pelo Git, em variáveis da infraestrutura ou cifrados no cofre do banco (gerenciado em `/master/integracoes`, com a chave mestra apenas em variável de ambiente do servidor). Os arquivos versionados são apenas os modelos `.env.example`.
- Não expor textos técnicos ao assinante.
- Ocultar na interface não é segurança. A autorização é revalidada no serviço, no servidor e no banco (RLS), não só no menu.
- Conteúdo do diário e registros emocionais nunca aparecem em administração, relatórios, marketing ou logs.
- Central de Logs e Auditoria é exclusiva do ADM Master FloxHub e não é delegável.
- Valores monetários sempre em centavos inteiros. Regras financeiras versionadas; nunca recalcular histórico.
- Gestão integral: todo conteúdo dinâmico do assinante tem módulo administrativo correspondente (cadastrar, editar, organizar, programar, publicar, despublicar, arquivar), sem alterar código. Correspondência em MAPA_DE_TELAS.
- Acesso unificado: login único, destino Hoje para todos; administradores e ADM Master também usam o app com a própria conta (acesso institucional, nunca contado como assinante) e alternam entre ambientes sem novo login. Regras em PERMISSOES seção 7.
- Visão global do ADM Master: "visualizar como" reutiliza as telas reais, é somente leitura, identificada como sessão de suporte, nunca pede senha do usuário, nunca mostra diário, registros emocionais, senhas, credenciais ou finanças protegidas, e é registrada na auditoria. Regras em PERMISSOES seção 6.
- Não inventar referências visuais nem declarar análise de arquivos inexistentes.

## Comunicação e UX writing (requisito permanente de qualidade)

- Linguagem natural, humana, profissional, em português brasileiro correto.
- Proibido travessão (—) em qualquer texto visível: títulos, botões, menus, mensagens, tutoriais.
- Sem emojis decorativos. Exceção: registro de humor.
- Sem clichês, frases genéricas, tom excessivamente motivacional ou textos longos sem necessidade.
- Assinante: tom acolhedor, sem infantilizar. Administração: tom profissional e objetivo.
- Erros claros, educativos e sem jargão técnico.
- Nomenclatura dos módulos padronizada conforme [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) seção 17.2.
- Proibidos efeitos decorativos (DESIGN_SYSTEM seção 12.2): blur, vidro, glow, halos, pontos ou círculos luminosos, degradês decorativos, luz sobre ícones, sombras luminosas, fundos abstratos artificiais. Usar cores sólidas, dourado fosco, bordas discretas e fotografias naturais autorizadas; sem fotografia, superfície sólida com ícone discreto. Efeito só com finalidade funcional. Vale para todos os prompts e para a auditoria final.
- Proibida estética associada à inteligência artificial: sem sparkles, brilhos mágicos, robôs, circuitos, visual futurista, imagens com cara de arte gerada ou textos genéricos de IA. Na dúvida, o ícone sóbrio, claro e humano. Regras em [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) seção 12.1.
- Estilos só por tokens: nenhuma cor, tamanho ou espaço literal em componente. Antes de criar componente, verificar [docs/DESIGN_COMPONENTES.md](docs/DESIGN_COMPONENTES.md).
- "Ajuda com o aplicativo" (suporte técnico) é diferente de "Preciso de uma pausa" (acolhimento). Nunca prometer atendimento psicológico.

## Acessibilidade

WCAG 2.2 AA. Público prioritário: adultos e idosos. Toque mínimo de 48 px, ícone sempre com texto, ajuste de tamanho de fonte, sem áudio automático, sem gesto complexo como única via. Facilidade de uso vence sofisticação visual.

## Stack

- Frontend: React, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons, PWA (manifest e service worker) e IndexedDB.
- Servidor: Next.js (App Router) em `servidor/`, exclusivamente API.
- Integrações: Supabase (Postgres, Auth e Storage) e Asaas (pagamentos).
- Qualidade: Vitest, Testing Library e Playwright.

Toda dependência nova é registrada em [docs/DECISOES_TECNICAS.md](docs/DECISOES_TECNICAS.md) com sua finalidade.

Camadas separadas: páginas e componentes não chamam provedores externos. Usam `services/`, que usam `adapters/` (mock ou Supabase, escolhidos por `VITE_PROVEDOR_DADOS`). O navegador nunca carrega a chave de serviço.

## Banco, permissões e escrita

- Esquema versionado em `supabase/migrations/`, com RLS em todas as tabelas e testes SQL em `supabase/tests/`. Instruções em [supabase/README.md](supabase/README.md).
- A permissão é decidida por perfil, função e concessão individual, com a negação individual vencendo. A mesma regra vale no menu, na rota, no botão, no serviço, no servidor e no banco ([docs/PERMISSOES.md](docs/PERMISSOES.md)).
- Módulos marcados como não delegáveis são exclusivos do ADM Master.
- Escrita privilegiada passa pelas rotas do servidor (`/api/escrita`, `/api/escrita/conta`, `/api/midias/upload`), que revalidam a permissão e registram a operação na auditoria.
- Diário, humor e registros íntimos nunca são lidos pela administração.

## Comandos

- Raiz (frontend): `npm run dev`, `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run verificar`.
- Servidor: `cd servidor` e depois `npm run dev`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
- Conferência do ambiente: `npm run verificar:ambiente`.

## Eficiência de contexto

Obrigatório seguir [docs/TOKEN_EFFICIENCY.md](docs/TOKEN_EFFICIENCY.md). Em resumo: consultar [docs/INDICE.md](docs/INDICE.md) e [docs/STATUS_DO_PROJETO.md](docs/STATUS_DO_PROJETO.md) primeiro, ler só as seções necessárias, uma fonte oficial por assunto, editar trechos em vez de reescrever, relatórios objetivos. Qualidade e segurança sempre vêm antes da economia.

## Mapa da documentação

Índice completo com seções e IDs: [docs/INDICE.md](docs/INDICE.md).

| Assunto | Documento |
|---|---|
| Arquitetura e camadas | [docs/ARQUITETURA.md](docs/ARQUITETURA.md) |
| Requisitos funcionais e não funcionais | [docs/REQUISITOS.md](docs/REQUISITOS.md) |
| Regras de negócio (split, distribuição, identificação) | [docs/REGRAS_DE_NEGOCIO.md](docs/REGRAS_DE_NEGOCIO.md) |
| Telas e rotas | [docs/MAPA_DE_TELAS.md](docs/MAPA_DE_TELAS.md) |
| Funções, permissões, escopos | [docs/PERMISSOES.md](docs/PERMISSOES.md) |
| Identidade visual, tokens e UX writing | [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) |
| Componentes | [docs/DESIGN_COMPONENTES.md](docs/DESIGN_COMPONENTES.md) |
| Entidades e contratos | [docs/MODELO_DE_DADOS.md](docs/MODELO_DE_DADOS.md) |
| Segurança e LGPD | [docs/SEGURANCA_E_PRIVACIDADE.md](docs/SEGURANCA_E_PRIVACIDADE.md) |
| Integrações da Fase 2 | [docs/INTEGRACOES_FUTURAS.md](docs/INTEGRACOES_FUTURAS.md) |
| Decisões técnicas | [docs/DECISOES_TECNICAS.md](docs/DECISOES_TECNICAS.md) |
| Testes e homologação | [docs/TESTES.md](docs/TESTES.md) |
| Pendências | [docs/PENDENCIAS.md](docs/PENDENCIAS.md) |
| Roadmap dos 16 prompts | [docs/ROADMAP.md](docs/ROADMAP.md) |
| Histórico | [docs/CHANGELOG.md](docs/CHANGELOG.md) |
| Situação atual | [docs/STATUS_DO_PROJETO.md](docs/STATUS_DO_PROJETO.md) |
| Eficiência de tokens | [docs/TOKEN_EFFICIENCY.md](docs/TOKEN_EFFICIENCY.md) |
| Índice central | [docs/INDICE.md](docs/INDICE.md) |
| Fase 2 e ordem de execução | [TASK.md](TASK.md) |
| Banco, migrações e RLS | [supabase/README.md](supabase/README.md) |
| Deploy na Vercel | [docs/DEPLOY_VERCEL.md](docs/DEPLOY_VERCEL.md) |
| Deploy na VPS | [docs/DEPLOY_VPS.md](docs/DEPLOY_VPS.md) |
| Diretrizes do servidor Next.js | [servidor/AGENTS.md](servidor/AGENTS.md) |
| Referências visuais | [referencias/README.md](referencias/README.md) |
