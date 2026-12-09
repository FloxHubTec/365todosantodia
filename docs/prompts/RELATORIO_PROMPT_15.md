# Relatório do PROMPT 15 · PWA, instalação, armazenamento local e offline

Data: 08/12/2026. Escopo em [PROMPT_15.md](PROMPT_15.md). Fonte oficial: [PWA_E_OFFLINE.md](../PWA_E_OFFLINE.md), com a matriz pedida na seção 27.

1. **Status:** concluído na Fase 1. Nenhum servidor conectado; tudo o que é guardado fica neste aparelho. Testado em emulação no Chrome do computador, não em celulares físicos (PD-172). Nenhuma compatibilidade integral com Android ou iPhone é declarada.
2. **Configuração (seções 2 e 3):** manifesto com nome, nome curto, rota inicial, escopo, abertura independente, cores e ícones comuns e mascaráveis gerados do logotipo oficial candidato, sem deformar e sem efeitos (DT-112). Arquivo vetorial do logotipo segue pendente (PD-001).
3. **Instalação (seções 4 a 6):** o convite do navegador passa a existir com manifesto e service worker; a tela Instalar (A11) já tinha botão, passo a passo por aparelho e "Fazer isso depois", e só declara instalado com confirmação do navegador. Áreas seguras e teclado em aparelho físico ficam na PD-172.
4. **Service worker (seção 7):** sem dependência nova; lista do que guardar gerada no build; estratégias distintas para arquivos da aplicação, páginas, mídias e dados privados; um cache por versão (DT-107, DT-109).
5. **Abertura sem internet (seção 8):** testada no navegador: recarga, aba nova e telas ainda não visitadas sem internet. Condições documentadas. Corrigido o `Vary` que impedia a reabertura (DT-108).
6. **Armazenamento local e diário e planner (seções 9 e 10):** IndexedDB versionado e isolado por titular, já existente; diário salvo sem internet e reaberto (testado).
7. **Downloads (seções 11 a 15):** downloads reais com progresso, cancelar, repetir e tocar sem internet (testado); Meus downloads com ordem por tamanho, remover um ou todos sem tocar em registros pessoais, remoção dos antigos e aviso de falta de espaço; download automático do áudio do dia com o aplicativo aberto; Wi-Fi só com informação do navegador (DT-113).
8. **Acesso e sessão sem internet (seções 16 e 17):** entrar, cadastrar e recuperar senha pedem internet; quem já entrou abre sem internet; troca de conta isola os registros (testado). Validade da autorização sem internet sem prazo definido (PD-171).
9. **Sincronização e conflitos (seções 18 e 19):** fila local já existente; regra de conflitos sem sobrescrita silenciosa (RN-13.10, testada).
10. **Conectividade e operações que exigem internet (seções 20 e 21):** mensagens simples; tela Sem internet (A79); pagamento, renovação e downloads novos bloqueados sem conexão; painéis avisam que os dados são deste aparelho.
11. **Segurança do armazenamento (seção 22):** nada privado no cache do service worker; limpar downloads não apaga registros; armazenamento local não substitui autorização (SEGURANCA_E_PRIVACIDADE 1.3, PD-174).
12. **Atualização (seção 23):** nova versão espera a escolha da pessoa e preserva os registros (DT-110, testado no navegador).
13. **Mídia (seção 24):** áudio baixado toca sem internet, com pausa e mini player (testado); controles do sistema pela Media Session já existentes; segundo plano e tela bloqueada dependem do aparelho (PD-172).
14. **Suporte ADM Master (seção 25):** diagnóstico do aparelho no pedido de ajuda e no Monitoramento, só com o que o navegador informa, sem nomes de arquivos (testado).
15. **Testes:** ver TESTES seção 4 (PROMPT 15): 907 automatizados, 6 do aplicativo instalável no build de produção e 1.210 verificações visuais, todos aprovados.
16. **Arquivos relevantes:** `public/{manifest.webmanifest,sw.js,icones/}`, `vite.config.ts` (lista offline), `src/pwa/registrar.ts`, `src/features/pwa/AvisoAtualizacao.tsx`, `src/features/conteudos/DownloadAutomatico.tsx`, `src/pages/assinante/{SemInternet,MeusConteudos}.tsx`, `src/utils/{downloadAutomatico,sincronizacao}.ts`, `tests-pwa/pwa.spec.ts`, `playwright.pwa.config.ts`.
17. **Pendências e decisões:** PD-171 (validade sem internet), PD-172 (celulares físicos), PD-173 (download com o aplicativo fechado), PD-174 (registros locais ao sair em aparelho compartilhado). Pacote principal maior (PD-151, otimização na autorização complementar).
18. **Validação local:** `npm run build` e `npx vite preview --port 4173`; abrir http://127.0.0.1:4173, entrar, esperar alguns segundos e desconectar pelo modo offline do navegador. No desenvolvimento (`npm run dev`) não há service worker.
19. **Preparação para o PROMPT 16:** a matriz de PWA_E_OFFLINE e as pendências PD-171 a PD-174 entram na homologação; o teste do aplicativo instalável roda separado da revisão visual.
