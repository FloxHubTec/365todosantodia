# Pendências

Decisões e materiais que dependem da responsável ou de terceiros. Marcar como resolvida com data e decisão, sem apagar a linha.

## Referências e marca

| ID | Pendência | Bloqueia | Situação |
|---|---|---|---|
| PD-001 | Confirmar se `referencias/logotipo/logotipo-dourado-365-todo-santo-dia.png` é o logotipo aprovado | PROMPT 02 | Aberta |
| PD-002 | Enviar imagens originais do aplicativo para `referencias/imagens-do-aplicativo/` | PROMPT 02 | **Resolvida 05/12/2026**: 5 imagens encontradas em Downloads, copiadas e analisadas |
| PD-003 | Paleta oficial, fontes e manual de marca, se existirem | PROMPT 02 | Parcial: paleta e fontes definidas no Design System a partir das referências; validar com a responsável. Manual de marca não recebido |
| PD-004 | Logotipo em vetor (SVG ou PDF) e versão simplificada para ícone pequeno | PROMPT 02 e 15 | Aberta |
| PD-005 | Fotografia autorizada do Padre Alex como autor | PROMPT 05 | Aberta |
| PD-007 | A referência do Perfil usa a foto do Padre Alex como assinante. O Design System substituiu pela foto do próprio assinante (RF-185). Confirmar | PROMPT 08 | Aberta |
| PD-008 | Métricas de "Minha Jornada 365": a referência mostra "73%", "267 dias de caminhada" e "12 sequências de constância" sem definição. Definir quais métricas existem e evitar pressão por sequência | PROMPT 08 | Aberta |
| PD-009 | Texto de privacidade do Diário. A referência diz "100% privado. Só você tem acesso ao que escreve."; o Design System usa provisoriamente "Só você vê o que escreve aqui." Validar com a responsável e com assessoria jurídica | PROMPT 07 | Aberta |
| PD-006 | Confirmar se `Consultoria Venda 365.pdf` e a planilha de calendário de 365 dias em Downloads devem ser usados como referência | PROMPT 10 | Aberta |
| PD-099 | Ícone de Bem estar: `flower-2` no lugar de `brain`, pela diretriz contra estética de IA (DESIGN_SYSTEM 12.1). Confirmar ou indicar outro | Nenhum | Aberta |
| PD-100 | Rótulos do humor do PROMPT 05 (Muito triste, Triste, Regular, Bem, Muito bem) substituem os do DESIGN_SYSTEM 18.1 anterior (Muito mal, Mal, Mais ou menos). Confirmar | Nenhum | Aberta |

## Produto e acesso

| ID | Pendência | Situação |
|---|---|---|
| PD-010 | Produção: subdomínios (app, admin, master) ou mesmo domínio com rotas | Aberta (Fase 2) |
| PD-011 | Modalidade definitiva de autenticação (e-mail e senha, código por WhatsApp, link mágico). Fase 1 usa só e-mail e senha, com contrato preparado para outras modalidades | Aberta (Fase 2) |
| PD-012 | Planos, preços e benefícios comerciais | Aberta |
| PD-013 | Textos dos termos de uso e política de privacidade. Versão 1 publicada em 23/12/2026 na página de vendas e no app, com autorização da responsável; falta revisão jurídica | Resolvida |
| PD-014 | Nome da área no Explorar: "Travessias" (documentação e visão geral) ou "Jornadas Temáticas" (tela Explorar). Adotado "Travessias" com a descrição "Jornadas temáticas com começo, meio e fim" | Aberta |
| PD-015 | Remoção do menu de três linhas do cabeçalho do app (presente nas referências), para não esconder funções essenciais | Aberta |
| PD-016 | Não há referências visuais da Administração e do ADM Master. Os padrões propostos no Design System precisam de validação | Aberta |
| PD-017 | Confirmar a paleta (seção 3) e a dupla tipográfica Lora e Source Sans 3 | Aberta |

## Assinatura

| ID | Pendência | Situação |
|---|---|---|
| PD-020 | Cancelamento mantém acesso até o fim do período pago? Fase 1 aplica a proposta (sim), também no fluxo de cancelamento do PROMPT 08 (A71) | Aberta |
| PD-021 | Carência após vencimento. Fase 1: `em_atraso` mantém o acesso com aviso | Aberta |
| PD-022 | Proporcionalidade na troca de plano. Fase 1: troca programada para o fim do período, sem pro rata (RN-02.13, PD-123) | Aberta |
| PD-023 | Acesso ao diário e planner com assinatura expirada. Fase 1: Diário aberto, Hoje e Explorar restritos | Aberta |
| PD-087 | Momento de atribuir o número do assinante: na criação da conta (adotado na Fase 1, DT-036) ou no primeiro pagamento confirmado | Aberta, validar com a responsável |
| PD-092 | Política de acesso de quem tem conta sem assinatura ou aguardando pagamento (hoje: só Diário, Perfil e Ajuda) e prazo do aviso de vencimento (hoje: 7 dias) | Aberta, validar com a responsável |

## Conteúdo e distribuição

| ID | Pendência | Situação |
|---|---|---|
| PD-030 | Mensagem ao assinante quando não houver áudio inédito elegível | Aberta |
| PD-031 | Indicadores agregados de uso do diário são permitidos? | Aberta |
| PD-032 | Calendário litúrgico: fonte das datas móveis e leituras do Evangelho do dia (direitos de uso do texto bíblico). PROMPT 05: a tela mostra a estrutura (data, tempo litúrgico, reflexão) e "Leitura em preparação"; favoritar e compartilhar aparecem quando houver texto autorizado. 20/12: a responsável decidiu usar a liturgia diária da Canção Nova; importação automática na rodada do agendador | Resolvida |
| PD-093 | Gravações oficiais (voz humana autorizada) para substituir os sons ambientes de demonstração de `public/midias-demo/` | Aberta |
| PD-094 | Limiar de conclusão de áudio: 90% proposto (DT-043) | Aberta |
| PD-095 | Contatos de emergência e apoio a exibir em "Quando procurar ajuda" (sugestão para verificar: CVV 188 e SAMU 192). Até a validação, a tela só orienta, sem números | Aberta |
| PD-096 | Texto quando não há áudio inédito (complementa PD-030). Proposto: "Hoje não há uma pausa nova para você", com acesso a Preciso de uma Pausa | Aberta |
| PD-097 | Compatibilidade de WebM/Opus em Safari antigo (iPhone com iOS anterior ao 17). As gravações oficiais podem vir em AAC ou MP3 | Aberta, PROMPT 15 |
| PD-098 | Fortemente: é treinamento, Travessia ou série? Duração, aulas e planos. Hoje: estrutura demonstrativa, só no plano anual | Aberta |
| PD-101 | Vídeos oficiais: gravação, formato e hospedagem. A demonstração usa um vídeo sem narração feito pela equipe | Aberta |
| PD-102 | Legendas oficiais e transcrição de cada vídeo. O diagnóstico já acusa vídeo sem legenda | Aberta |
| PD-103 | Vídeo em WebM não toca em iPhones com iOS antigo. Os oficiais devem vir também em MP4 (H.264 e AAC) | Aberta, com PD-097 |
| PD-104 | Muitos celulares Android não mostram PDF dentro da página: o material abre no leitor do aparelho, sem página salva. Avaliar pdf.js no PROMPT 15 se for necessário | Aberta |
| PD-105 | Calendário dos retiros: Quaresma 2027 começa em 10/02/2027 (Quarta-feira de Cinzas) na demonstração. Validar datas, duração e uma etapa por dia | Aberta |
| PD-106 | Edições anteriores de retiros e Travessias: continuam abertas depois do período (`acessoAposPeriodo`) ou se encerram? Demonstração: Quaresma 2026 aberta | Aberta |
| PD-107 | Coleções demonstrativas (séries, cursos, Travessias, retiros) têm títulos, durações e aulas de exemplo. Substituir pelo planejamento editorial oficial | Aberta |
| PD-108 | Critério de conclusão por formato: vídeo ao terminar, texto e PDF por toque, checklist com todos os itens. Confirmar | Aberta |
| PD-109 | Fase 2: liberação e conclusão de etapas validadas no servidor, com proteção dos arquivos (endereço assinado) | Aberta, Fase 2 |
| PD-110 | Anotações das aulas: desde o PROMPT 07 são registros do diário (tipo `aula`) e entram na fila de sincronização só com id e versão. Confirmar que devem acompanhar a pessoa em outros aparelhos na Fase 2, com a proteção do diário | Atualizada 06/12/2026, com PD-113 |
| PD-111 | Área "E-books" e "Biblioteca de Vídeos" acrescentadas às 5 áreas do DESIGN_SYSTEM 18.2. Confirmar nomes e ordem | Aberta |
| PD-112 | O logotipo oficial (ícone do aplicativo e cabeçalho) tem dourado metálico em degradê, o que destoa da diretriz de 06/12/2026 contra efeitos decorativos (DESIGN_SYSTEM 12.2). Por ser identidade da marca, não foi alterado. Avaliar uma versão em dourado fosco chapado | Aberta, decisão da responsável |
| PD-113 | Sincronização dos registros pessoais na Fase 2: conflito entre aparelhos preserva as duas versões e pede escolha (proposta); exclusões pendentes; tentativas; criptografia do diário (PD-062) | Aberta, Fase 2 |
| PD-114 | Aparelho compartilhado: bloquear o diário com senha ou PIN? Apagar os registros locais ao sair da conta (só depois de sincronizados)? Hoje: separação por conta e aviso em "Como seus registros são guardados" | Aberta, decisão da responsável |
| PD-115 | Acesso aos registros pessoais depois do vencimento ou cancelamento (RN-02.8, PD-023). Hoje, na demonstração: diário e planner abertos em qualquer situação da assinatura, com escrita; nada é apagado. A proposta de RN-02.8 (leitura e exportação) aguarda decisão | Aberta, decisão da responsável |
| PD-116 | Perguntas do dia oficiais, categorias e calendário editorial. Repetição de perguntas atemporais depois que todas foram usadas: confirmar | Aberta |
| PD-117 | Lembretes com o aplicativo fechado (notificação real) dependem de service worker e permissão. Hoje: aviso dentro do aplicativo aberto | Aberta, PROMPT 15 |
| PD-118 | Exportação em PDF formatado. Hoje: texto e CSV; PDF pela impressão do aparelho | Aberta |
| PD-119 | Calendário mensal abaixo de 360 px de largura: dias com cerca de 44 px de toque (meta do projeto: 48 px). A lista é sempre oferecida junto. Aceitar ou propor visão alternativa | Aberta |
| PD-120 | Fora do escopo do PROMPT 07: no cabeçalho do aplicativo a 320 px com texto extra grande, o selo de Avisos sobrepõe "TODO SANTO DIA" (`src/layouts/AppLayout.tsx`). Revisão direcionada sugerida no PROMPT 08 | Aberta |
| PD-121 | Diário com perguntas e modelos sem materiais relacionados oficiais; favoritos do diário listam exercícios, leituras e modelos. Confirmar o que deve aparecer em "Favoritos" do diário e em "Meus favoritos" do Perfil (PROMPT 08) | Aberta |
| PD-122 | Validade do código PIX. Proposta da Fase 1: 30 minutos (`config/comercial.ts`), com "Gerar novo código" ao vencer | Aberta |
| PD-123 | Política de vigência: renovação antecipada soma ao período restante; troca de plano no fim do período atual; contratação e reativação na confirmação (RN-02.13). Confirmar, junto com créditos, diferença de valores e migração de benefícios na troca (PD-022) | Aberta |
| PD-124 | Política de reembolso: prazos, condições, direito de arrependimento e reembolso parcial, com assessoria jurídica. Hoje: pedido registrado no aparelho, em análise, sem aprovação automática | Aberta, PROMPT 12 |
| PD-125 | Envio real de notificações por e-mail e WhatsApp: consentimento, descadastro e integração. Hoje: preferências guardadas no aparelho, nada é enviado | Aberta, PROMPT 11 e Fase 2 |
| PD-126 | Validade do acesso sem internet e dos dados de assinatura guardados no aparelho. Hoje: aviso de que podem não estar atualizados; contratar, pagar, renovar e cancelar exigem conexão | Aberta, PROMPT 15 |
| PD-127 | Exclusão da conta: confirmação de identidade, prazo, o que é apagado e o que fica guardado por obrigação legal (pagamentos). Hoje: pedido registrado no aparelho, nada é excluído | Aberta |
| PD-128 | Troca de e-mail e celular com código de confirmação enviado ao novo contato. Hoje: confirmação demonstrativa na tela, sem envio e sem marcar como verificado | Aberta, Fase 2 |
| PD-129 | Pacote principal acima de 500 kB depois do PROMPT 08 (523,69 kB, gzip 159,90 kB; base 504,26 kB). Depois do PROMPT 09: 575,51 kB, gzip 174,32 kB, principalmente pelas sementes administrativas carregadas no início. Separar dados demonstrativos e partes pesadas | Tratada no PROMPT 16: 633,31 kB (191,43 kB comprimido), medições em RELATORIO_OTIMIZACAO_FASE_1. O aviso de 500 kB continua por React DOM e React Router |
| PD-130 | B07 Cadastro manual de assinante pela equipe não foi construído: definir quem pode, como a pessoa recebe o primeiro acesso e como registra o consentimento | Aberta, decidir com a responsável |
| PD-131 | B03 Minha conta administrativa (dados, senha, permissões que possui, somente leitura) não foi construída; hoje a pessoa da equipe usa o Perfil do aplicativo e o menu mostra só o que pode abrir | **Resolvida 17/12/2026**: `/admin/minha-conta` (B03) mostra os dados da conta, o atalho para trocar a senha e as permissões efetivas e ajustes individuais em modo somente leitura, com o mesmo cálculo do menu e das rotas |
| PD-132 | Exportação dos relatórios administrativos em Excel (.xlsx) e PDF. Hoje: CSV com ponto e vírgula, que o Excel em português abre | Aberta, PROMPT 12 ou Fase 2 |
| PD-133 | Coerência entre aparelhos: etiquetas, segmentos, observações, pedidos de ajuda e ações de acesso ficam no armazenamento do navegador na Fase 1. Equipe e assinante só se veem no mesmo navegador. Na Fase 2 vêm do banco | Revisão em 17/12/2026: no modo Supabase os adaptadores reais leem e gravam esses dados no banco pelo servidor. Conferir no navegador o que ainda fica local antes de encerrar (PD-183) |
| PD-134 | Prazo de atendimento (SLA) por prioridade e horário de atendimento. Hoje: sem prazo; o painel mostra tempo médio de resolução | Aberta, decidir com a responsável |
| PD-135 | Preços comerciais dos planos. Em 16/12/2026 os três planos de exemplo (Mensal R$ 120, Trimestral R$ 300, Anual R$ 1.440) foram cadastrados na produção, ativos e marcados como ilustrativos. Em 17/12/2026 a responsável confirmou esses valores como os preços comerciais | **Resolvida 17/12/2026**: o marcador ilustrativo foi retirado dos três planos e das versões vigentes na produção, sem mudar preços nem versões; os avisos de preço ilustrativo só aparecem no modo simulado ou se algum plano voltar a ser marcado |
| PD-136 | Fortemente e Retiro Quaresmal: em quais planos entram. Hoje: bloqueados na matriz de conteúdos por plano até a definição comercial | Aberta, aprovação comercial |
| PD-137 | Regras das ações excepcionais de acesso: quem autoriza, limite de dias de liberação e extensão, cortesia, necessidade de segunda aprovação. Hoje: proposta com justificativa obrigatória, prazo e registro | Aberta, decidir com a responsável |
| PD-138 | Política de exportação de dados de contato (finalidade, consentimento, retenção do arquivo fora do sistema). Hoje: aviso no diálogo, exportação só com permissão e registro sem o conteúdo | Aberta, com SEGURANCA_E_PRIVACIDADE |
| PD-139 | "Acesso recente" usa o último acesso conhecido pelos dados demonstrativos e pelo registro de acesso no aparelho. Na Fase 2 vem do servidor | **Resolvida 17/12/2026**: a entrada grava `usuarios.ultimo_acesso` na própria conta (RLS do titular) e a administração e a governança leem essa coluna, sem voltar a `null` nem depender do registro local |
| PD-140 | Edição pela equipe de apresentação (tutorial), instruções de instalação e tópicos de ajuda. Hoje: textos em código, situação visível em Institucional (B27I). Boas-vindas é texto fixo da marca | Aberta, Fase 2 |
| PD-141 | Termos de uso e política de privacidade: texto jurídico aprovado, encarregado de dados, versão e data. Nenhum texto de exemplo é tratado como definitivo; gestão das versões no ADM Master (PROMPT 14) | Aberta, assessoria jurídica |
| PD-142 | Alterações editoriais ficam no navegador de quem editou (IndexedDB): não chegam a outros aparelhos nem a outras pessoas. Na Fase 2 o servidor é a fonte única, com o mesmo contrato `EditorialRepository` | Revisão em 17/12/2026: no modo Supabase a escrita editorial passa por `/api/escrita` e a base real vem do banco; a base demonstrativa continua local só no modo mock. Validar no navegador antes de encerrar (PD-183) |
| PD-143 | Validação de arquivos no servidor (tipo real, tamanho, varredura de vírus) e armazenamento definitivo. Hoje: extensão, tipo informado, assinatura do arquivo e tamanho conferidos no navegador; SVG e HTML recusados | Parcial em 17/12/2026: `servidor/lib/arquivos.ts` confere no servidor o tipo permitido, o limite de 50 MB e a assinatura real do conteúdo. A varredura antivírus segue na PD-178 e o armazenamento definitivo na configuração do bucket |
| PD-144 | Direitos de uso de fotografias, áudios e vídeos: o campo "direitos" é informativo. Definir quem autoriza e como comprovar antes de publicar material de terceiros | Aberta, decidir com a responsável |
| PD-145 | Recomendações individualizadas no Explorar. Hoje: recomendados editoriais, iguais para todos; as personalizadas vêm com o motor (PROMPT 11) | Resolvida no PROMPT 11: seção "A partir do que você salvou e ouviu" (RN-16.12); os pesos seguem em PD-147 |
| PD-146 | Política de aprovação: na demonstração, a função Editorial cadastra e publica só o que foi aprovado; aprovar, arquivar, excluir e alterar categorias, áreas e textos institucionais ficam com quem tem essas ações. Confirmar quem aprova na operação real | Aberta, decidir com a responsável |
| PD-147 | Configurações demonstrativas do PROMPT 11 a aprovar: motor híbrido com ordem do mais antigo, alerta de 14 dias e horizonte de 30; prazos de vencimento (15, 7, 3, 1 e 0 dias antes) e de expiração (1, 7 e 30 dias depois); atrasos (24 h instalação, 48 h apresentação, 2 h pagamento pendente); janelas (aplicativo 6h às 21h, e-mail 8h às 20h, WhatsApp 9h às 19h); limites diários (3, 2 e 1), tentativas e intervalos; textos de todos os modelos; pesos das sugestões pessoais (favorito 2, concluído 2, iniciado 1) | Aberta, decidir com a responsável |
| PD-148 | E-mail e WhatsApp reais: provedor, domínio e remetente autenticados, número oficial e modelos de WhatsApp aprovados pela Meta. Parcial em 14/12/2026: e-mail implementado com Resend e desligado até credenciais e domínio. Parcial em 16/12/2026: WhatsApp com envio pela Cloud API, webhook verificado e modelos validados pelas regras da Meta; faltam número oficial, token e modelos aprovados na conta | Aberta, Fase 2 (Etapa 8) |
| PD-149 | Agendadores no servidor para o processamento diário da distribuição e para a fila de comunicações. Hoje: decisão ao abrir a tela Hoje e processamento pelos botões da central e da fila | Aberta, Fase 2 |
| PD-150 | Revisão de duplicados no acervo: a demonstração reutiliza poucos arquivos de amostra, então a revisão considera só o acervo do áudio do dia e o mesmo arquivo. Na Fase 2, comparar pelo conteúdo real do arquivo | Aberta, Fase 2 |
| PD-151 | Bloco principal do build cresceu para 627 kB (188 kB comprimido) com o PROMPT 11. Otimizar na auditoria final (PD-129) | Tratada no PROMPT 16 (DT-114); restante recomendado em RELATORIO_OTIMIZACAO_FASE_1 seção 6 |
| PD-152 | Suíte completa sob carga da máquina: numa execução, 7 testes de tela excederam o tempo de abertura do aplicativo; passaram isolados (76 testes) e na repetição completa (623 de 623). Revisar tempos e paralelismo na auditoria final | Resolvida no PROMPT 16 (DT-115): limite por teste de 15 s; suíte completa aprovada sozinha em 62,40 s |
| PD-153 | Tarifas e prazos de liquidação reais do provedor escolhido (Asaas ou Mercado Pago), por forma de pagamento e parcelamento. Hoje: parâmetros demonstrativos `demonstracao-1` (PIX R$ 1,00; cartão 3%; parcelamento +1%; PIX em 1 dia; parcela do cartão a cada 30 dias) | Aberta, decisão comercial e Fase 2 |
| PD-154 | Quem arca com cada tarifa (FloxHub, 365 ou divisão) e com reembolsos, estornos e contestações perdidas | Aberta, decisão da responsável |
| PD-155 | Quem aprova reembolsos na operação real e prazos de resposta; efeito do reembolso, do estorno e da contestação sobre o acesso da pessoa (relaciona PD-054 e PD-124) | Aberta, decisão da responsável |
| PD-156 | Excel (.xlsx) e PDF nativos com cabeçalho e assinatura do relatório. Hoje: CSV compatível com o Excel e impressão do navegador | Aberta, Fase 2 |
| PD-157 | Uso de cupons no checkout (campo, validação de vigência e limites, contagem de usos) e política comercial de descontos | Aberta, depende de campanha aprovada |
| PD-158 | Identificadores externos e webhooks que atualizam situação e liquidação. Parcial em 14/12/2026: tabela de eventos com id único, validação do header `asaas-access-token`, resposta 200 antes do processamento e reivindicação atômica; falta conferir a configuração real no painel do Sandbox | Aberta, Fase 2 (Etapa 6) |
| PD-164 | Capacidades do provedor escolhido. Confirmado em 14/12/2026 pela documentação oficial: split por valor fixo como template na assinatura, `PAYMENT_SPLIT_DONE` por split liquidado e bloqueio por divergência (RN-16). Faltam antecipação, saque por subconta e extrato por beneficiária | Parcial, Fase 2 (Etapa 6) |
| PD-159 | Envio real de documentos de defesa em contestações e acompanhamento do prazo junto ao provedor | Aberta, Fase 2 |
| PD-160 | Responsabilidade definitiva pelas tarifas no split (uma empresa, rateio, por forma ou por tipo). Hoje: "a definir", e a tarifa sem responsável fica reservada nas duas carteiras até a decisão (RN-18.6; relaciona PD-050 e PD-154) | Aberta, decisão da responsável |
| PD-161 | Divisão entre FloxHub e 365 de reembolsos, estornos, contestações perdidas e tarifas não recuperadas. Hoje: a venda inteira fica reservada (RN-18.7; relaciona PD-054 e PD-155) | Aberta, decisão da responsável |
| PD-162 | Empresa emissora principal das cobranças e estrutura de contas no provedor (conta principal, subconta, carteira, conta beneficiária e conta bancária), com validação contratual e técnica | Aberta, decisão da responsável e Fase 2 |
| PD-163 | Limites, prazos e segurança dos saques reais. Parcial em 14/12/2026: confirmação reforçada obrigatória (`CONFIRMO`), limite por saque e diário em código, idempotência e auditoria; os valores e a aprovação adicional seguem pendentes. A documentação do Asaas exige mecanismo de segurança ativo na conta para transferências | Aberta, Fase 2 (Etapa 7). Decidido em 17/12/2026: acima de R$ 500,00 o saque exige segunda aprovação, diferente de quem solicitou e de quem confirmou, com a migração `saque_aprovacao` aplicada. A SPA ainda registra o pedido no banco sem chamar a rota de transferência real (`/api/financeiro/saques`); ativar a transferência exige homologação no Sandbox e a configuração de segurança da conta Asaas |
| PD-164 | Capacidades do provedor escolhido (split por valor fixo, por parcela, na recorrência, estorno do split, antecipação, saque por subconta, extrato por beneficiária), registradas como "a verificar" em C12 | Parcial em 14/12/2026: confirmadas por documentação oficial as de split e os eventos de liquidação e divergência; faltam antecipação, saque e extrato |
| PD-165 | Antecipação de recebíveis: disponibilidade no provedor, tarifa e quem arca. Hoje: só cálculo, sem tarifa definida (RN-18.12) | Aberta, decisão da responsável |
| PD-166 | Distribuição por parcela definitiva (proporcional, como hoje, ou outra ordem) e momento do repasse (confirmação ou liquidação), conforme o suporte do provedor (relaciona PD-053) | Aberta, decisão da responsável |
| PD-167 | Retenção, proteção contra alteração e armazenamento seguro da auditoria e política de retenção por categoria de dado (conta, diário, pagamentos, logs). Hoje: nada é apagado e os registros ficam neste aparelho, sem garantia de imutabilidade (RN-19.12) | **Política aprovada em 17/12/2026**: conta (30 dias após a exclusão), diário e planner (junto com a conta), pagamentos (5 anos), suporte (2 anos após o encerramento), auditoria (5 anos, imutável), sessões de suporte (4 horas), exportações (7 dias) e segredos (30 dias após a rotação), registrada em `src/config/retencao.ts` e exibida em C28. A eliminação automática dos vencidos ainda não roda: será ligada depois de um ensaio com relatório. A auditoria já é imutável no banco por gatilho |
| PD-168 | Ativar e desativar módulos inteiros para a Administração 365 (C08). Hoje: catálogo só para consulta; a liberação é feita pelas funções | **Resolvida 17/12/2026**: C08 tem interruptor por módulo, só para o ADM Master, com motivo obrigatório, histórico e auditoria. O módulo desativado vence funções e concessões na sessão, no menu, nas rotas e no servidor; o Master nunca é afetado. Nunca são desligados Dashboard, Suporte e os módulos exclusivos do Master. A purga automática não se aplica |
| PD-169 | Convite real de administradores (e-mail, primeiro acesso, segundo fator) e último acesso registrado no servidor. Hoje: convite só registrado, sem entrada (RN-19.6) | Aberta, Fase 2 |
| PD-170 | Filtros de chamados por módulo afetado e por administrador que abriu, e prazos de atendimento da FloxHub. Hoje: filtros por situação, categoria, prioridade, responsável, pessoa e período; nenhum prazo prometido | Parcial em 17/12/2026: o chamado guarda `moduloAfetado` (classificado pela equipe no atendimento, com histórico interno) e `abertoPor` (preenchido quando a equipe registra o pedido), e a lista filtra pelos dois campos na URL. Os prazos de atendimento continuam pendentes de decisão |
| PD-171 | Validade da autorização sem internet (por quanto tempo o conteúdo baixado vale sem reconectar) e proteção de arquivos baixados. Hoje: sem prazo; a interface não declara proteção contra uso indevido (relaciona PD-060) | Aberta, decisão da responsável e Fase 2 |
| PD-172 | Validação em celulares físicos (Android com Chrome, iPhone com Safari): instalação, abertura pelo ícone, áreas seguras, teclado, reprodução com tela bloqueada e em segundo plano. Hoje: só emulação no Chrome do computador | Aberta, antes da homologação |
| PD-173 | Download do áudio do dia com o aplicativo fechado e notificações push. Parcial em 14/12/2026: rodada agendada no servidor e fila de automações prontas; push pendente de chaves VAPID e inscrição do navegador | Aberta, Fase 2 (Etapa 8) |
| PD-174 | O que fazer com os registros locais ao sair da conta num aparelho compartilhado (manter, criptografar ou apagar depois de sincronizar). Hoje: ficam isolados por conta, sem exclusão | Aberta, decisão da responsável e Fase 2 |
| PD-175 | Segundo fator (MFA) do ADM Master. Parcial em 14/12/2026: servidor exige aal2 com fator verificado e a interface tem desafio na entrada e ativação em Segurança. Falta validar ponta a ponta com conta real | Aberta, Fase 2 (Etapa 3) |
| PD-176 | Sessão de suporte real: escopo, prazo e registro na auditoria no servidor, com a leitura sem dados íntimos. Parcial em 14/12/2026: tabelas, RLS, prazo de 4 horas, rotas e auditoria prontas, e a SPA usa o servidor quando disponível. Falta validar com conta Master real | Aberta, Fase 2 (Etapa 3) |
| PD-177 | Suíte completa instável sob carga nesta máquina (relacionada a PD-152): telas longas no jsdom passam do tempo de espera e falham de forma intermitente, variando a cada execução. A espera assíncrona dos testes foi para 5 s; as telas passam isoladas | Aberta, ambiente de desenvolvimento |
| PD-181 | Cofre de segredos gerenciado. Parcial em 16/12/2026: credenciais das integrações cifradas no banco e gerenciadas em `/master/integracoes`, com auditoria da alteração e teste de conexão. Restam a rotação de chave, a recifragem dos valores antigos e a auditoria de acesso ao segredo em si | Aberta, Fase 2 (Etapa 9) |
| PD-178 | Varredura antivírus dos arquivos enviados ao storage. Hoje: validação de tipo, tamanho e assinatura real do conteúdo, sem análise de malware | Aberta, Fase 2 (Etapa 5) |
| PD-179 | Política de validade dos downloads sem internet. Parcial em 14/12/2026: distribuição e automações migradas para o servidor; a validade dos arquivos baixados segue sem prazo definido | Aberta, decisão da responsável e Fase 2 (Etapa 5) |
| PD-180 | Unificar a regra de decisão da distribuição em um pacote compartilhado entre SPA e servidor. Hoje: a decisão roda nas regras puras da SPA e o servidor valida e persiste o resultado; não há duplicação da regra, mas o cálculo não roda no servidor | Aberta, Fase 2 (Etapa 5) |
| PD-182 | Quatro contas de teste antigas no projeto Supabase real. A exclusão física é recusada porque os eventos de auditoria delas são imutáveis. Em 15/12/2026 foram suspensas e a entrada foi bloqueada; a limpeza definitiva depende de decisão da responsável | Aberta, decisão da responsável |
| PD-183 | Validação no navegador do CRUD editorial completo no modo Supabase com conta Master real (criar, editar, publicar, enviar mídia e reabrir). Hoje: testes automatizados e teste SQL aprovados; falta a conferência visual ponta a ponta | Aberta, Fase 2 |
| PD-184 | Chave canônica das beneficiárias no modo Supabase. Resolvida em 16/12/2026: `beneficiarios.id` e `saques.beneficiario_id` passaram de UUID para a chave da interface (`floxhub`, `casa365`), com a migração `beneficiarios_chave_dominio` aplicada ao banco. Falta cadastrar as duas beneficiárias quando a carteira do gateway existir (relaciona PD-185) | Resolvida; cadastro inicial na PD-185 |
| PD-185 | Dados iniciais da base de produção. Em 16/12/2026 a semente de teste (`supabase/seed.sql`) e as contas `@exemplo.test`/`@exemplo.invalid` foram removidas da produção, com backup fora do repositório. Ficaram 2 assinantes reais (Douglas e Operação FloxHub), 2 administradores (ADM Master e Pe. Alex), 3 funções, 60 permissões e a configuração do gateway; beneficiárias, regras do split, saques, chamados, automações, modelos e planos de venda ainda não. Configurações e distribuição usam os valores padrão até alguém salvar | Parcial: governança existe; faltam os dados da operação (planos, carteira, modelos e chamados) |
| PD-186 | Escrita de suporte por assinante e por administrador 365: a RLS de `dados_administrativos` só permite gravar ao ADM Master. | Resolvida em 16/12/2026: a escrita passa pela rota `/api/suporte/escrita`, que confere o perfil e grava com `service_role`; o assinante lê os próprios chamados pela política `dados_administrativos_suporte_do_proprio` |
| PD-187 | Histórico de versões, versão futura e arquivamento de planos no modo Supabase. Resolvida em 16/12/2026: a migração `planos_versoes` foi aplicada (colunas `arquivado_em` e `vigente_desde` em `planos` e tabela `planos_versoes` com RLS, leitura para autenticados e escrita só do servidor). O servidor grava cada versão comercial, programa versão futura, aplica as vencidas e arquiva; o adaptador real mostra histórico e versão programada. Validada por ensaio SQL revertido e teste de integração contra o banco | Resolvida |
| PD-188 | Checkout real ponta a ponta. Em 17/12/2026 o pedido passou a ser criado pelo servidor (`pagamento_iniciar`), o PIX real é criado em `/api/pagamentos/cobranca` com QR Code oficial, o cartão usa o Checkout hospedado do Asaas, o cliente do provedor é criado a partir do CPF/CNPJ do perfil e a confirmação por webhook ativa a assinatura. As migrações `documento_pagador` e `clientes_gateway` foram aplicadas em 17/12/2026. No Sandbox, a confirmação de pagamento pode ser pedida pelo próprio aplicativo (`/api/pagamentos/sandbox`, exclusivo do Sandbox). Em 17/12/2026 o webhook foi diagnosticado: a fila estava interrompida e nenhum evento chegava; o servidor foi ajustado para aceitar todos os eventos e vincular o pagamento do cartão pelo `checkoutSession`. Em 17/12/2026 o reembolso passou a ser executado pelo servidor após a aprovação da equipe (estorno no Asaas, confirmação simulada no Sandbox), o retorno do estorno atualiza o app pelo webhook processado na hora e a assinatura é cancelada quando o pagamento estornado é o vigente. Falta configurar `ORIGEM_PERMITIDA` com o endereço público HTTPS do aplicativo (o Asaas recusa `localhost`), homologar o cartão com cartão de teste e aplicar automaticamente a troca de plano programada quando vencer | Aberta, Fase 2 (homologação Asaas) |

## Privacidade e segurança

| ID | Pendência | Situação |
|---|---|---|
| PD-040 | Política de retenção de logs e dados | Aberta |
| PD-041 | Política de backup e recuperação | Aberta (Fase 2) |
| PD-042 | Bases legais LGPD com assessoria jurídica | Aberta |
| PD-043 | Encarregado de dados (DPO) | Aberta |

## Financeiro

| ID | Pendência | Situação |
|---|---|---|
| PD-050 | Quem arca com tarifas, estornos e antecipações | Aberta |
| PD-051 | Comportamento para plano com valor menor que 45 × meses | Aberta |
| PD-052 | Efeito de cupons e descontos no split | Aberta |
| PD-053 | Rateio e arredondamento em parcelamento | Aberta |
| PD-054 | Rateio de reembolso parcial | Aberta |
| PD-055 | Validação definitiva do gateway (Asaas ou Mercado Pago) | Aberta (Fase 2) |

## Offline

| ID | Pendência | Situação |
|---|---|---|
| PD-060 | Expiração de downloads offline | Aberta (Fase 2) |
| PD-061 | Resolução de conflitos de sincronização | Aberta (Fase 2) |
| PD-062 | Criptografia do texto do diário | Aberta (Fase 2) |

## Comunicação

| ID | Pendência | Situação |
|---|---|---|
| PD-070 | Provedor de WhatsApp | Parcial em 16/12/2026: Cloud API da Meta implementada para envio e webhook; faltam a conta comercial, o número oficial e a decisão de uso. Aberta (Fase 2) |
| PD-071 | Provedor de e-mail | Aberta (Fase 2) |
| PD-088 | Canais oficiais de "Ajuda com o aplicativo" (e-mail, WhatsApp, horários). Desde o PROMPT 10, a equipe cadastra os canais em Institucional (B27I) e a Ajuda os lê; sem canal cadastrado, a tela informa que serão divulgados. Falta a responsável informar os canais reais | Aberta, a responsável informa |
| PD-089 | Gravações autorizadas da narração do tutorial (voz humana, sem imitar o Padre Alex) e legendas WebVTT. Sem gravação o botão "Ouvir esta explicação" não aparece | Aberta |

## Infraestrutura do repositório

| ID | Pendência | Situação |
|---|---|---|
| PD-080 | A pasta do projeto não tem repositório git próprio: o git encontrado é o da pasta pessoal inteira (`/home/lucianadelavec`). Recomenda-se `git init` dentro de `365TODOSANTODIA` no PROMPT 03, com autorização | **Resolvida 05/12/2026**: repositório próprio criado e ligado a github.com/FloxHubTec/365todosantodia |
| PD-081 | Limite de monitoramento de arquivos da máquina esgotado (`fs.inotify.max_user_watches` = 65536). Solução definitiva exige sudo; hoje contornado por polling (DT-013) | Aberta |
| PD-082 | `_redirects` (enviado ao GitHub pela FloxHub) está na raiz. Num build Vite ele só chega ao `dist/` se ficar em `public/`. Mover quando o deploy for definido | **Resolvida 05/12/2026**: movido para `public/_redirects` a pedido da responsável |
| PD-083 | Prettier não foi configurado no PROMPT 03 (ARQUITETURA seção 8 previa). Lint e revisão mantêm o estilo; decidir se adota formatação automática | Aberta |
| PD-084 | Validar o prefixo `/app` nas rotas autenticadas do assinante (DT-024) | Aberta, validar com a responsável |
| PD-085 | Pacote JavaScript principal com 444 kB (139 kB comprimido) após o PROMPT 05. Avaliar divisão adicional (ícones, roteador) | Aberta, PROMPT 15 ou 16 |
| PD-086 | O e-mail configurado no git desta máquina parece provisório. Os commits locais saem com ele. Confirmar o e-mail correto do autor antes do primeiro envio ao GitHub | Aberta |
| PD-189 | O endereço do grupo de assinantes no WhatsApp está em `src/config/comunidade.ts`. Criar o cadastro em Institucional, com leitura liberada ao assinante, para trocar sem alterar código | Aberta |

## Suporte do ADM Master

| ID | Pendência | Situação |
|---|---|---|
| PD-090 | Partes da Central de suporte (C31) podem ser delegadas a administradores 365, por exemplo para atendimento de primeiro nível? | Resolvida em 16/12/2026: sim, conforme a matriz (`suporte`: visualizar, criar, editar, encaminhar); análise técnica e ocorrências técnicas seguem exclusivas do ADM Master |
| PD-091 | Transparência ao titular sobre sessões de suporte (aviso nos termos, consulta pelo próprio assinante) e prazo de retenção desses registros | Aberta, com PD-013 |

