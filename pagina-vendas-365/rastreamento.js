/* =====================================================================
   RASTREAMENTO (Pixel da Meta e Google Analytics 4)
   Cole os códigos abaixo. Enquanto estiverem vazios, nada é carregado.
   - metaPixel: só o número do Pixel (Gerenciador de Eventos da Meta)
   - ga4: o ID de medição, no formato G-XXXXXXXXXX
   ===================================================================== */
window.RASTREAMENTO = {
  metaPixel: "451285819657735",
  ga4: ""
};

(function () {
  var R = window.RASTREAMENTO;

  if (R.metaPixel) {
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', R.metaPixel);
    fbq('track', 'PageView');
  }

  if (R.ga4) {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(R.ga4);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', R.ga4);
  }

  // Eventos usados pelas páginas:
  //   rastrear('checkout', {plano:'anual', valor:1188})  quando a pessoa vai para o pagamento
  //   rastrear('compra',   {plano:'anual', valor:1188})  na página de obrigado
  //   rastrear('contato')                               no clique do WhatsApp
  window.rastrear = function (tipo, d) {
    d = d || {};
    var meta = { checkout: 'InitiateCheckout', compra: 'Purchase', contato: 'Contact' }[tipo];
    var ga = { checkout: 'begin_checkout', compra: 'purchase', contato: 'generate_lead' }[tipo];
    var dados = d.valor ? { value: d.valor, currency: 'BRL', content_name: d.plano } : {};
    try { if (window.fbq && meta) fbq('track', meta, dados); } catch (e) {}
    try {
      if (window.gtag && ga) gtag('event', ga, d.valor
        ? { value: d.valor, currency: 'BRL', items: [{ item_name: '365 ' + d.plano }] } : {});
    } catch (e) {}
  };
})();
