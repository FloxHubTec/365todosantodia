# Página de vendas 365 Todo Santo Dia

## O que tem aqui
- `index.html`: a página completa (abre em qualquer navegador).
- `img/`: as imagens do app e da foto, tiradas do PDF.
- `obrigado.html`: página de retorno usada só pelas campanhas antigas com links do Asaas. A página nova não usa mais.
- `rastreamento.js`: códigos do Pixel da Meta e do Google Analytics.

## Como funciona o pagamento
Os botões dos planos levam a pessoa para **https://app.365todosantodia.com.br/cadastro**.
Lá ela cria a conta, escolhe o plano e paga (PIX ou cartão) dentro do próprio app.
A página de vendas não guarda chave nenhuma e não precisa de links de pagamento.

- O valor cobrado é o do plano cadastrado no app (o painel administrativo é a fonte).
- As ofertas de lançamento (cupom, vagas) são cadastradas como **cupom** no ADM do app, em Cupons, e não mais aqui na página.
- O acesso é liberado pelo próprio app quando o pagamento é aprovado.

## Ajustes rápidos no index.html (bloco `window.CHECKOUT`)
- `cadastro`: endereço para onde os botões levam. Troque só se o app mudar de domínio.
- `whatsapp`: número com DDI e DDD, só algarismos (ex: 5581999999999). Vazio = sem botão.
- `vagasCupom`, `vagasPixPromo` e `vagasTotal`: quantas vagas restam nas ofertas mostradas. Atualize à mão; com 0 a oferta some sozinha.
- `cupomAtivo` e `promoPixAtiva`: mude para `false` para desligar uma oferta.
- `live`: data e hora da live de lançamento (horário de Brasília), usada na contagem regressiva.

## Pixel da Meta e Google Analytics
Abra `rastreamento.js` e cole o número do Pixel em `metaPixel` e o ID do GA4 (G-XXXXXXXXXX) em `ga4`.
A página registra:
- **InitiateCheckout / begin_checkout** quando a pessoa clica num plano e vai para o cadastro.
- **Contact / generate_lead** no clique do WhatsApp.

O evento de compra (**Purchase**) deixou de sair daqui: quem conclui a compra é o app. Para medir a conversão, ele precisa ser disparado no app ou pelo servidor (API de Conversões).

## Publicar na Cloudflare Pages
A página vive neste repositório, em `pagina-vendas-365/` (o repositório antigo `FloxHubTec/nova-pagina-365-todo-santo-dia` continua no GitHub como histórico).
Na Cloudflare: Workers & Pages > Criar > Pages > Conectar ao Git, escolha o repositório `FloxHubTec/365todosantodia` e use:
- Branch de produção: `main`
- Root directory: `pagina-vendas-365`
- Framework: Nenhum
- Comando de build: deixe em branco
- Diretório de saída do build: `/`

Domínio em uso: lancamento.365todosantodia.com.br.
Cada alteração enviada ao GitHub entra no ar sozinha em cerca de um minuto.

## Antes de publicar, revisar
- Depoimentos: estão com textos entre [colchetes] para trocar pelos reais.
- Respostas do FAQ: são um rascunho, confira se batem com o que vocês oferecem.
- Preços: a tabela de planos deve bater com os planos ativos no app.
- Contagem regressiva: data no campo `live`.
