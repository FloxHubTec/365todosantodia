# Página de vendas 365 Todo Santo Dia, com checkout Asaas

## O que tem aqui
- `index.html`: a página completa (abre em qualquer navegador).
- `img/`: as imagens do app e da foto, tiradas do PDF.
- `obrigado.html`: página depois do pagamento, que também registra a compra no Pixel e no Analytics.
- `rastreamento.js`: códigos do Pixel da Meta e do Google Analytics.

## Como funciona o pagamento
Os botões dos planos levam a pessoa para **links de pagamento do Asaas**.
O pagamento acontece na página segura do Asaas, então o site não precisa de
servidor nem guarda a chave da API.

- **Mensal**: vai direto para o pagamento.
- **Trimestral**: abre uma janela com a opção de cupom. Com `365AGORA`, vai para o link de R$ 100/mês.
- **Anual**: abre uma janela para escolher Cartão (12x R$ 99) ou Pix à vista (R$ 1.097, ou R$ 1.000 enquanto a promoção estiver ligada).

## Passo 1: criar os 6 links no Asaas
No painel do Asaas, vá em **Cobranças > Links de pagamento > Criar link** e crie:

| Chave no código   | Nome sugerido                     | Forma de cobrança         | Valor        | Meio de pagamento |
|-------------------|-----------------------------------|---------------------------|--------------|-------------------|
| `mensal`          | 365 Mensal                        | Assinatura, mensal        | R$ 120,00    | Cartão            |
| `trimestral`      | 365 Trimestral                    | Parcelado, até 3x         | R$ 329,70    | Cartão e Pix      |
| `trimestralCupom` | 365 Trimestral (cupom 365AGORA)   | Parcelado, até 3x         | R$ 300,00    | Cartão e Pix      |
| `anualCartao`     | 365 Anual cartão                  | Parcelado, até 12x        | R$ 1.188,00  | Cartão            |
| `anualPix`        | 365 Anual Pix                     | Avulsa (à vista)          | R$ 1.097,00  | Pix               |
| `anualPixPromo`   | 365 Anual Pix (10 primeiras)      | Avulsa (à vista)          | R$ 1.000,00  | Pix               |

Em cada link, ative a **página de sucesso / redirecionamento** para uma página de
"obrigado" (se tiver) e deixe as notificações por e-mail ligadas.

> Parcelamento sem juros para o cliente: no Asaas você pode escolher quem paga
> os juros do parcelamento. Para manter "12x R$ 99", deixe sem juros para o cliente.

## Passo 2: colar os links no código
Abra `index.html` e procure o bloco `window.CHECKOUT` (logo no começo).
Cole cada link entre as aspas, por exemplo:

```js
mensal: "https://www.asaas.com/c/abc123xyz",
```

Enquanto um link estiver vazio, o botão mostra "O pagamento deste plano abre em breve".

## Passo 3: encerrar as ofertas das 10 primeiras pessoas
O Asaas não limita a quantidade de vendas de um link. Quando chegar a 10 vendas
(você vê em Cobranças), faça as duas coisas:
1. No Asaas, **desative** o link `365 Trimestral (cupom)` ou `365 Anual Pix (10 primeiras)`.
2. No código, mude `cupomAtivo` ou `promoPixAtiva` para `false`. A página esconde a oferta sozinha.

## Passo 4: liberar o acesso depois do pagamento
A liberação é automática pelo servidor do app (`servidor/lib/liberacaoCompra.ts`): o webhook do Asaas cria a conta, ativa o plano e envia o e-mail com o link de senha. O link leva a `https://app.365todosantodia.com.br/redefinir-senha`; a antiga `criar-senha.html` foi removida para não duplicar a tela do app.

## Ajustes rápidos no index.html (bloco `window.CHECKOUT`)
- `whatsapp`: número com DDI e DDD, só algarismos (ex: 5581999999999). Vazio = sem botão.
- `vagasCupom` e `vagasPixPromo`: quantas vagas ainda restam em cada oferta. Atualize à mão a cada venda; com 0 a oferta some sozinha.

## Pixel da Meta e Google Analytics
Abra `rastreamento.js` e cole o número do Pixel em `metaPixel` e o ID do GA4 (G-XXXXXXXXXX) em `ga4`.
A página registra:
- **InitiateCheckout / begin_checkout** quando a pessoa vai para o pagamento, com o valor do plano.
- **Purchase / purchase** na página `obrigado.html`.
- **Contact / generate_lead** no clique do WhatsApp.

Para a compra ser registrada, em cada link do Asaas ative o redirecionamento após o pagamento
para a página de obrigado, com o plano e o valor (a lista pronta está no começo de `obrigado.html`).
No Pix, nem sempre a pessoa volta para o site, então o número de compras do Asaas é o oficial.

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
- Contagem regressiva: configurada para 21/12 às 21h (Brasília), no campo `live`.
