# Permissões

Fonte oficial do modelo de acesso. As regras de governança estão em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) (RN-08 e RN-09) e não são repetidas aqui.

Fase 1: experiência simulada (menus e botões filtrados por uma matriz fictícia). Fase 2: autorização efetiva no backend e com RLS no PostgreSQL. Esconder na interface não substitui a verificação no servidor.

## 1. Perfis

| Perfil | Ambiente | Origem das permissões |
|---|---|---|
| Assinante | 01 | Fixas: só os próprios dados e os conteúdos do plano |
| Administrador 365 | 01 e 02 | No app, acesso institucional (seção 7). No painel, funções e permissões concedidas pela FloxHub |
| ADM Master FloxHub | 01, 02 e 03 | Total. Não pode ser alterado por nenhum outro perfil |

Login único para os três perfis; o destino após entrar é sempre Hoje (seção 7).

## 2. Modelo

```
Permissão = módulo + ação + escopo
Administrador recebe: funções (conjuntos de permissões) + permissões individuais (concessões ou negações)
```

Resolução proposta [P]: negação individual > concessão individual > permissões das funções. Sem permissão explícita, o acesso é negado.

### Ações

`visualizar`, `criar`, `editar`, `excluir`, `publicar`, `agendar`, `aprovar`, `exportar`, `autorizar`, `gerenciar`.

### Escopos de dados [P]

| Escopo | Significado |
|---|---|
| `todos` | Todos os registros do módulo |
| `proprios` | Apenas registros criados pelo administrador |
| `conta_365` | Apenas dados financeiros da beneficiária 365 |
| `agregado` | Apenas números agregados, sem dados pessoais |

## 3. Catálogo de módulos e ações aplicáveis

Chave técnica entre parênteses. "Delegável" indica se pode ser concedido a administradores 365.

| Módulo | Ações aplicáveis | Delegável |
|---|---|---|
| Dashboard (`dashboard`) | visualizar | Sim |
| Assinantes (`assinantes`) | visualizar, criar, editar, exportar | Sim |
| CRM (`crm`) | visualizar, criar, editar, exportar | Sim |
| Planos e assinaturas (`planos`) | visualizar, criar, editar, aprovar | Sim |
| Gestão de acessos (`acessos`) | visualizar, autorizar | Sim |
| Áudios diários (`audios_diarios`) | visualizar, criar, editar, excluir, publicar, agendar, aprovar | Sim |
| Conteúdos e bibliotecas (`conteudos`) | visualizar, criar, editar, excluir, publicar, agendar, aprovar | Sim |
| Séries, Travessias, retiros (`jornadas`) | visualizar, criar, editar, excluir, publicar, agendar | Sim |
| Categorias (`categorias`) | visualizar, criar, editar, excluir | Sim |
| Perguntas do diário (`perguntas_diario`) | visualizar, criar, editar, excluir | Sim |
| Modelos do planner (`modelos_planner`) | visualizar, criar, editar, excluir | Sim |
| Calendário editorial (`editorial`) | visualizar, agendar, aprovar | Sim |
| Central inteligente (`distribuicao`) | visualizar | Sim |
| Automações (`automacoes`) | visualizar, criar, editar, gerenciar | Sim |
| Notificações (`notificacoes`) | visualizar, criar, agendar | Sim |
| Marketing (`marketing`) | visualizar, criar, editar, exportar | Sim |
| Financeiro (`financeiro`) | visualizar, exportar | Sim, escopo `conta_365` ou `agregado` |
| Saques próprios (`saques`) | visualizar, criar | Sim, somente escopo `conta_365` |
| Relatórios (`relatorios`) | visualizar, exportar | Sim |
| Suporte (`suporte`) | visualizar, editar | Sim |
| Administradores e funções (`governanca`) | todas | **Não** |
| Integrações (`integracoes`) | todas | **Não** |
| Beneficiários e split (`split`) | todas | **Não** (365 vê a divisão das vendas pelo módulo `financeiro`) |
| Configuração do motor (`config_distribuicao`) | todas | **Não** |
| Logs e Auditoria (`auditoria`) | todas | **Não, em hipótese alguma** |
| Infraestrutura e LGPD (`infraestrutura`) | todas | **Não** |

## 4. Bloqueios absolutos

Valem para qualquer função ou permissão individual criada, inclusive por erro de configuração:

1. Nenhum administrador 365 acessa `auditoria`, `governanca`, `integracoes`, `split`, `config_distribuicao`, `infraestrutura`.
2. Ninguém, nem o ADM Master, lê conteúdo de diário, humor, gratidão ou respostas de exercícios.
3. Nenhum administrador altera as próprias permissões.
4. Nenhum administrador 365 solicita saque de recursos da FloxHub nem vê credenciais ou movimentações particulares da FloxHub.

Na Fase 2 esses bloqueios devem existir no banco (políticas RLS e funções), não apenas na interface.

## 5. Funções de exemplo para a Fase 1 [P]

Apenas dados fictícios de demonstração. As funções reais serão criadas pela FloxHub.

| Função de exemplo | Módulos |
|---|---|
| Editorial | conteúdos, áudios diários, jornadas, categorias, editorial, perguntas do diário |
| Relacionamento | assinantes (visualizar), CRM, notificações, automações, suporte |
| Financeiro 365 | financeiro (`conta_365`), saques, relatórios |
| Coordenação 365 | dashboard e visualização de todos os módulos delegáveis |

## 6. Sessão de suporte do ADM Master (diretriz de 06/12/2026)

A FloxHub, como ADM Master e responsável pelo suporte tecnológico, tem visão global de ambientes, módulos, configurações e ferramentas (RF-410 a RF-416). Regras:

1. **Somente leitura** no início. A sessão é identificada na tela como "Sessão de suporte" e pode ser encerrada a qualquer momento.
2. **Mesmas interfaces**: visualizar como assinante ou como administrador 365 reutiliza as telas reais, com os dados daquele usuário. Nenhuma versão paralela.
3. **Sem senha do usuário**: o diagnóstico nunca pede nem usa a senha de quem está sendo atendido.
4. **Dados que continuam bloqueados** mesmo na sessão de suporte: diário, humor, gratidão e respostas de exercícios (bloqueio 2 da seção 4), registros emocionais sensíveis, senhas, credenciais e informações financeiras protegidas. Na tela aparecem como "Conteúdo privado do assinante".
5. **Auditoria**: início, encerramento e ações relevantes da sessão vão para a Central de Logs e Auditoria (C23), com quem atendeu, quem foi atendido, horário e motivo.
6. **Correções** só pelas funcionalidades administrativas autorizadas (por exemplo, Gestão de acessos), nunca editando dados pela visualização.
7. Fase 1: simulado com dados fictícios (PROMPT 14). Fase 2: autorização efetiva no servidor, diagnóstico real e auditoria imutável.

Delegação de partes da Central de suporte a administradores 365 depende de decisão (PD-090).

## 7. Acesso unificado e navegação entre ambientes (diretriz de 07/12/2026)

Texto integral em [prompts/DIRETRIZ_ACESSO_UNIFICADO.md](prompts/DIRETRIZ_ACESSO_UNIFICADO.md). Regras de acesso:

1. **Uma identidade, uma sessão**. Entrar leva qualquer perfil a Hoje. Abrir um painel autorizado não pede novo login nem troca de perfil.
2. **Camadas distintas**: identidade autenticada (sessão), função administrativa (perfil e funções), ambiente aberto (rota), permissões efetivas (`pode`, sempre calculadas pela conta, nunca pelo ambiente) e contexto de suporte (seção 6).
3. **Acesso institucional** (RN-02.10): administrador ativo e ADM Master usam o app sem assinatura comercial, com todos os planos liberados, e não contam como assinantes.
4. **Registros pessoais por conta**: diário, planner, favoritos, progresso e foto pertencem ao titular da sessão (o assinante ou, para contas administrativas, o próprio usuário). Usar o app com a própria conta não é sessão de suporte e não mascara nada.
5. **Atalhos**: Perfil, seção "Área administrativa" (só contas com painel). Administrador 365: "Acessar painel administrativo 365". ADM Master: esse e "Acessar ADM Master". Nos painéis: "Voltar ao aplicativo" fixo no cabeçalho e, no menu, o outro painel que a conta pode abrir.
6. **Sem redução de autorização**: assinante não abre `/admin` nem `/master`; administrador 365 não abre `/master`; bloqueios da seção 4 valem em qualquer ambiente. As guardas de rota continuam sendo a verificação demonstrativa.

