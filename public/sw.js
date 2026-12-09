/*
 * Service worker do 365 Todo Santo Dia (PROMPT 15, seção 7). Sem dependências.
 *
 * Estratégias por tipo de recurso:
 * - Arquivos da aplicação desta versão (lista gerada no build em /precache.json): guardados na
 *   instalação, servidos do cache. Cada versão tem o próprio cache; o anterior sai na ativação.
 * - Navegação (páginas): rede primeiro; sem rede, a casca da aplicação guardada (index.html).
 * - Fontes, ícones e imagens da aplicação: cache primeiro.
 * - Mídias (áudio, vídeo, documentos): nunca entram no cache do service worker. Downloads ficam
 *   na base do aplicativo, por pessoa, e são removidos por ela em Meus downloads.
 * - Qualquer outra coisa, inclusive outro domínio, método diferente de GET ou pedido com
 *   credenciais: direto para a rede, sem cache. Nada privado ou financeiro é guardado aqui.
 *
 * A nova versão espera a pessoa escolher "Atualizar agora" (mensagem ATUALIZAR) para não
 * interromper uma anotação em andamento.
 */
const VERSAO = new URL(self.location.href).searchParams.get('v') || 'local';
const PREFIXO = '365-app-';
const CACHE_APP = `${PREFIXO}${VERSAO}`;
const CASCA = '/index.html';

const ehMidia = (url) => url.pathname.startsWith('/midias-demo/') || /\.(mp3|m4a|aac|ogg|wav|mp4|webm|mov|pdf|epub|vtt)$/i.test(url.pathname);
const ehEstatico = (url) => url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icones/') || /\.(woff2?|png|webp|svg|ico|css|js|webmanifest)$/i.test(url.pathname);

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    (async () => {
      const resposta = await fetch('/precache.json', { cache: 'no-store' });
      const { arquivos } = await resposta.json();
      const cache = await caches.open(CACHE_APP);
      await cache.addAll(arquivos);
    })(),
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      const nomes = await caches.keys();
      await Promise.all(nomes.filter((n) => n.startsWith(PREFIXO) && n !== CACHE_APP).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (evento) => {
  if (evento.data === 'ATUALIZAR') self.skipWaiting();
  if (evento.data === 'VERSAO' && evento.ports[0]) evento.ports[0].postMessage({ versao: VERSAO, cache: CACHE_APP });
});

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET') return;
  const url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return;
  if (ehMidia(url) || pedido.headers.has('range')) return;

  if (pedido.mode === 'navigate') {
    evento.respondWith(
      (async () => {
        try {
          return await fetch(pedido);
        } catch {
          const casca = await caches.match(CASCA, { cacheName: CACHE_APP, ignoreVary: true });
          return casca ?? Response.error();
        }
      })(),
    );
    return;
  }

  if (ehEstatico(url)) {
    evento.respondWith(
      (async () => {
        // Arquivos com hash no nome nunca mudam: o cabeçalho Vary (Origin dos módulos) não importa.
        const guardado = await caches.match(pedido, { cacheName: CACHE_APP, ignoreVary: true });
        if (guardado) return guardado;
        const resposta = await fetch(pedido);
        if (resposta.ok && resposta.type === 'basic') {
          const cache = await caches.open(CACHE_APP);
          await cache.put(pedido, resposta.clone());
        }
        return resposta;
      })(),
    );
  }
});
