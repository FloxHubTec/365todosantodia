# Design System

Status: **diretrizes preliminares**. O Design System definitivo (tokens, componentes, escalas) será elaborado no PROMPT 02.

## 1. Referências

| Referência | Situação |
|---|---|
| Logotipo | Candidato em `referencias/logotipo/`, aprovação pendente (PD-001). Descrição em [referencias/README.md](../referencias/README.md) |
| Imagens originais do aplicativo | **Não disponíveis.** Pendente (PD-002). Nenhuma análise foi feita |
| Manual de marca, paleta oficial, fontes | **Não disponíveis.** Pendente (PD-003) |

Não inventar identidade diferente das referências. Os valores exatos de cor e as fontes serão definidos no PROMPT 02 a partir das referências aprovadas.

## 2. Direção visual confirmada

- Verde-escuro como base. Dourado fosco como destaque.
- Serifa elegante em títulos selecionados. Sans-serif moderna e legível para textos e interface.
- Imagens naturais e contemplativas. Ícones vetoriais Lucide.
- Hierarquia clara, espaçamento consistente, componentes refinados, animações discretas, microinterações funcionais.

Evitar: degradês em excesso, brilhos, sombras exageradas, 3D desnecessário, ornamentação, imagens com aparência artificial, poluição visual, dashboards genéricos, cards sem finalidade, botões sem comportamento, texto técnico para o usuário.

Observação sobre o logotipo candidato: o dourado do arquivo tem brilho e gradiente. Na interface o dourado deve ser fosco e chapado, e o dourado sobre verde precisa ser validado quanto a contraste para texto pequeno.

## 3. Acessibilidade (base obrigatória)

Referência WCAG 2.2 AA. Requisitos completos em [REQUISITOS.md](REQUISITOS.md) (RNF-001 a RNF-013). Pontos de projeto:

- Toque mínimo 48 × 48 px no app do assinante.
- Texto em `rem`, com controle de tamanho no app (A75) e respeito à configuração do sistema.
- Contraste mínimo 4.5:1 para texto normal e 3:1 para texto grande e componentes.
- Ícone sempre acompanhado de texto.
- Foco visível em todos os elementos interativos.
- Sem áudio automático; respeitar `prefers-reduced-motion`.
- Botão de voltar explícito e com rótulo.
- Confirmação visual após cada ação.
- Em conflito entre sofisticação e facilidade de uso, vence a facilidade.

## 4. Nomenclatura oficial dos módulos

Usar exatamente estes nomes em menus, títulos e mensagens:

| Contexto | Nome |
|---|---|
| Navegação inferior | Hoje, Explorar, Diário, Perfil |
| Módulos | Minha Espiritualidade, Minha Mente, Meu Diário, Meu Planner, Preciso de uma Pausa, Escola da Vida |
| Jornadas | Travessias |
| Ajuda técnica | Ajuda com o aplicativo |
| Acolhimento | Preciso de uma pausa |
| Perfil | Minha Jornada 365, Meus favoritos, Meus downloads, Minha assinatura, Meus pagamentos |
| Áudio do dia | Botão "Ouvir áudio de hoje" |

Subtítulos de apoio dos módulos ("Diário da Vida Real", "Planner 365") serão definidos no PROMPT 02.

## 5. Comunicação e UX writing (requisito permanente de qualidade)

Aplica-se a títulos, subtítulos, botões, menus, notificações, formulários, confirmações, erros, tutoriais e todo texto visível.

Obrigatório:

- Linguagem natural, humana e profissional, em português brasileiro correto e acessível.
- **Proibido o travessão (—)** como pontuação, separador de frases ou em títulos.
- Sem emojis decorativos. Exceção: registro de humor.
- Sem frases genéricas, repetitivas ou rebuscadas. Sem clichês nem expressões artificiais.
- Sem tom excessivamente motivacional.
- Instrução curta quando ela basta.
- Títulos objetivos.
- Nomenclatura padronizada (seção 4).
- Erros claros, educativos, sem termos técnicos. Dizer o que aconteceu e o que fazer.
- App do assinante: tom acolhedor, sem infantilizar o público idoso.
- Administração: tom profissional e objetivo.
- Sem termos técnicos desnecessários.

Exemplos:

| Evitar | Preferir |
|---|---|
| "Erro 401: sessão inválida" | "Sua sessão terminou. Entre de novo para continuar." |
| "Ops! Algo deu errado 😢" | "Não conseguimos abrir este conteúdo agora. Tente de novo em alguns minutos." |
| "Sua jornada transformadora começa agora!" | "Tudo pronto. Vamos começar?" |
| "Sincronização pendente" | "Seus registros serão salvos quando a internet voltar." |

A auditoria final (PROMPT 16) revisa todos os textos visíveis e remove padrões artificiais, incluindo travessões.
