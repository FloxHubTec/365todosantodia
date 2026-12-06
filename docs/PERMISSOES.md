# Permissões

Fonte oficial do modelo de acesso. As regras de governança estão em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) (RN-08 e RN-09) e não são repetidas aqui.

Fase 1: experiência simulada (menus e botões filtrados por uma matriz fictícia). Fase 2: autorização efetiva no backend e com RLS no PostgreSQL. Esconder na interface não substitui a verificação no servidor.

## 1. Perfis

| Perfil | Ambiente | Origem das permissões |
|---|---|---|
| Assinante | 01 | Fixas: só os próprios dados e os conteúdos do plano |
| Administrador 365 | 02 | Funções e permissões concedidas pela FloxHub |
| ADM Master FloxHub | 02 e 03 | Total. Não pode ser alterado por nenhum outro perfil |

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
