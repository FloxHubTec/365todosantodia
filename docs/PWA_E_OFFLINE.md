# Aplicativo instalável (PWA) e uso sem internet

Fonte oficial do PROMPT 15. Regras em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) RN-13; decisões DT-107 a DT-113; pendências PD-171 a PD-174. Fase 1: sem servidor; tudo o que é "guardado" fica neste aparelho.

## 1. Configuração

| Item | Valor | Onde |
|---|---|---|
| Manifesto | `/manifest.webmanifest`, ligado no `index.html` | `public/manifest.webmanifest` |
| Nome completo e abreviado | 365 Todo Santo Dia · 365 | manifesto |
| Rota inicial e escopo | `/?origem=instalado` (abre em Hoje com sessão, ou em Boas-vindas) · `/` | manifesto |
| Abertura | `standalone`; orientação livre (não trava a tela, WCAG 1.3.4) | manifesto |
| Cores | tema e fundo `#082B20` (verde do aplicativo) | manifesto e `index.html` |
| Ícones | 192 e 512 px, comuns e mascaráveis, gerados do logotipo oficial candidato sem deformar e sem efeitos; mascarável com o logotipo inteiro dentro da zona segura de 80% | `public/icones/` |
| Service worker | `/sw.js?v=<versão do build>`, só no build de produção | `public/sw.js`, `src/pwa/registrar.ts` |
| Lista do que é guardado | `/precache.json`, gerada no build com todos os arquivos emitidos e os públicos da aplicação | `vite.config.ts` (DT-107) |

O logotipo é raster e ainda candidato (PD-001). Ícone simplificado vetorial para tamanhos pequenos depende do arquivo oficial.

## 2. Estratégias de cache (seção 7)

| Recurso | Estratégia | Observação |
|---|---|---|
| Arquivos da aplicação desta versão (JavaScript, CSS, fontes, imagens, ícones, manifesto, casca HTML) | Guardados na instalação do service worker; servidos do cache | Um cache por versão (`365-app-<versão>`); o anterior sai na ativação |
| Páginas (navegação) | Rede primeiro; sem rede, a casca guardada | O roteamento é do próprio aplicativo |
| Mídias (áudio, vídeo, PDF, e-book, legendas) e pedidos com `Range` | Nunca no cache do service worker | Downloads ficam na base do aplicativo, por pessoa (IndexedDB), e saem em Meus downloads |
| Informações privadas e financeiras | Nunca no cache do service worker | Ficam só na base do aplicativo, isoladas por conta |
| Outro domínio, método diferente de GET | Direto para a rede | Nada é guardado |

Arquivos com hash no nome são buscados no cache ignorando o cabeçalho `Vary` (DT-108).

## 3. Atualização (seção 23)

A nova versão é baixada em segundo plano e espera. O aplicativo mostra "Há uma nova versão do 365" com "Atualizar agora" e "Depois". Só ao escolher atualizar a página recarrega. Anotações, planner, humor, favoritos, progresso e downloads ficam na base do aplicativo, que não muda com a atualização; mudanças de estrutura da base entram como migrações novas (`storage/bancoLocal.ts`). Se a nova versão falhar ao instalar, a anterior continua valendo.

## 4. Condições para abrir sem internet (seção 8)

1. Abrir o aplicativo uma vez com internet, no build de produção (o service worker não existe em desenvolvimento).
2. Esperar a preparação: o navegador baixa e guarda os arquivos da versão (alguns segundos).
3. Depois disso, fechar, desconectar e reabrir funciona, inclusive telas que ainda não tinham sido abertas.
4. Primeiro acesso, cadastro e recuperação de senha precisam de internet. Não é possível prometer primeiro acesso completo sem conexão.
5. O navegador ou o sistema podem apagar dados locais por falta de espaço; o aplicativo confere o arquivo antes de dizer que está disponível.

## 5. Matriz de funcionalidades

Testes: V = Vitest com jsdom; P = Playwright no Chrome do sistema (emulação no computador). Nenhum teste em celular físico foi feito (PD-172).

| Funcionalidade | Com internet | Sem internet | Condições | Limitações | Teste executado | Resultado | Depende da Fase 2 |
|---|---|---|---|---|---|---|---|
| Instalar (Android e Chrome) | Botão quando o navegador oferece; passo a passo | Não se aplica | Manifesto e service worker válidos | Só Chrome e derivados oferecem o convite | P: manifesto, ícones, abertura independente | Aprovado | Não |
| Instalar (iPhone) | Passo a passo pelo Compartilhar | Não se aplica | Safari | Sem convite automático no iOS | Revisão visual de `/instalar` | Aprovado (emulação) | Teste físico (PD-172) |
| Abrir e reabrir o aplicativo | Sim | Sim, depois da preparação | Seção 4 | Primeiro acesso exige internet | P: recarga e aba nova sem internet, tela ainda não aberta | Aprovado | Não |
| Navegar pelas telas | Sim | Sim (código guardado) | Preparação concluída | Conteúdo não baixado não toca | P: Diário e Planner sem internet | Aprovado | Não |
| Diário, planner, humor, gratidão | Sim | Sim, salvos neste aparelho | Sessão já aberta neste aparelho | Nada é sincronizado nesta fase | P: diário salvo sem internet e reaberto; V: suítes dos PROMPTS 07 e 15 | Aprovado | Sincronização (PD-061) |
| Progresso e favoritos | Sim | Sim, neste aparelho | Sessão aberta | Não vão para outro aparelho | V: suítes dos PROMPTS 05, 06 e 08 | Aprovado | Sincronização |
| Download de áudio | Sim, com progresso, cancelar e repetir | Toca o arquivo guardado | Conteúdo com download permitido | Arquivos de amostra | P: baixar e tocar sem internet; V: download, falha e nova tentativa | Aprovado | URLs assinadas (PD-060) |
| Download de vídeo e documentos | Sim | Abre o arquivo guardado | Formato suportado pelo navegador | Sem streaming | V: suítes do PROMPT 06 | Aprovado | URLs assinadas |
| Download automático do áudio do dia | Com o aplicativo aberto, se ligado | Espera a conexão | Preferência ligada; Wi-Fi só com informação do navegador; espaço livre | Nenhum navegador garante com o aplicativo fechado | V: regra e Hoje baixando, esperando Wi-Fi e sem internet | Aprovado | Agendamento no servidor (PD-173) |
| Só no Wi-Fi | Aplica quando o navegador informa o tipo | Não se aplica | `navigator.connection.type` | Safari e Firefox não informam: o download automático espera | V: regra | Aprovado | Não |
| Meus downloads | Lista, ordem por tamanho, remover um ou todos, remover antigos | Lista e remove | Nenhuma | Espaço total só quando o navegador informa | P: remover todos preserva o diário; V: limpeza, antigos e falta de espaço | Aprovado | Não |
| Troca de conta | Cada conta vê só os próprios registros | Igual | Sessão local | Registros de outra conta ficam no aparelho, isolados | P: Carla não vê o diário da Maria | Aprovado | Exclusão segura ao sair (PD-174) |
| Entrar, cadastrar, recuperar senha | Sim | Bloqueado com mensagem simples | Internet | Fase 1 confere localmente, mas a interface já trata como operação de servidor | V: suítes dos PROMPTS 04 e 08 | Aprovado | Autenticação real |
| Assinar, pagar, renovar | Simulado | Bloqueado com mensagem | Internet | Nada é cobrado | V: suítes do PROMPT 08 | Aprovado | Gateway real |
| Painéis administrativos | Sim | Abrem com aviso de que os dados são deste aparelho e podem estar desatualizados | Sessão aberta | Sem dados em tempo real | Revisão visual | Aprovado | Servidor |
| Atualização da aplicação | Aviso e escolha da pessoa | Espera a conexão | Nova versão publicada | Recarrega ao atualizar | P: nova versão espera, atualiza ao escolher e preserva o diário | Aprovado | Não |
| Diagnóstico para o ADM Master | No pedido de ajuda e no Monitoramento | Pedido fica para depois | Autorização da pessoa no pedido | Só o que o navegador informa | V: diagnóstico sem nomes de arquivos | Aprovado | Coleta no servidor |
| Reprodução de mídia | Pausa, retomada, avanço, mini player, controles do sistema (Media Session) | Arquivo guardado | Arquivo baixado | Segundo plano e tela bloqueada variam por aparelho | P: áudio, mini player e pausa (online e sem internet) | Aprovado | Teste físico (PD-172) |

## 6. Sincronização futura e conflitos (seções 18 e 19)

A fila local (`fila_sincronizacao`) guarda operação, coleção, identificador, versão, data, tentativas e última falha; nada é marcado como sincronizado nesta fase. A regra de comparação (`utils/sincronizacao.ts`) já decide, sem sobrescrever em silêncio:

| Situação | Decisão |
|---|---|
| Só um lado mudou desde a última versão em comum | Esse lado vence (enviar ou receber) |
| Os dois mudaram | Conflito: as duas versões ficam guardadas até a pessoa escolher |
| Um excluiu, o outro alterou | Conflito: nunca exclusão silenciosa |
| Mesmo registro criado nos dois lados | Uma cópia só |
| Aparelho com versão antiga | Conflito de versão desatualizada |
| Falha parcial ou operação atrasada | Nova tentativa com espera crescente (1, 2, 4, 8 minutos, até 1 hora), sem perder o registro local |

## 7. Segurança do armazenamento (seção 22)

Isolamento por titular em toda coleção pessoal; nada privado no cache do service worker; senhas nunca guardadas (só a derivação das contas de demonstração, DT-034); limpar downloads nunca apaga registros pessoais; sair da conta não apaga registros ainda não sincronizados. Armazenamento local não substitui autenticação nem autorização reais.
